const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const FileProcessor = require('../utils/fileProcessor');
const ResumeOptimizer = require('../utils/resumeOptimizer');
const JobInfoExtractor = require('../utils/jobInfoExtractor');
const { JobPosition, Resume, ResumeGeneration, AIUsageStats } = require('../models/Generation');

const router = express.Router();

// 更新用户生成次数
async function updateUserGenerationCount(userId) {
    const { pool } = require('../config/database');
    
    // 检查是否需要重置每日计数
    const resetQuery = `
        UPDATE users 
        SET daily_generation_count = 0, 
            daily_generation_reset_date = CURDATE()
        WHERE id = ? AND daily_generation_reset_date < CURDATE()
    `;
    await pool.execute(resetQuery, [userId]);
    
    // 增加生成次数
    const updateQuery = `
        UPDATE users 
        SET daily_generation_count = daily_generation_count + 1,
            total_generation_count = total_generation_count + 1
        WHERE id = ?
    `;
    await pool.execute(updateQuery, [userId]);
}

// 配置multer用于文件上传
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
        files: 2 // 最多2个文件
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
        const fileExtension = require('path').extname(file.originalname).toLowerCase();
        
        if (allowedTypes.includes(fileExtension)) {
            cb(null, true);
        } else {
            cb(new Error(`不支持的文件类型: ${fileExtension}`), false);
        }
    }
});

/**
 * 生成优化简历
 * POST /api/generate/resume
 */
router.post('/', [
    authenticateToken,
    upload.fields([
        { name: 'jdFile', maxCount: 1 },
        { name: 'resumeFile', maxCount: 1 }
    ])
], async (req, res) => {
    try {
        // 验证输入数据
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: '输入数据验证失败',
                errors: errors.array()
            });
        }
        
        const { jdText, resumeText } = req.body;
        const jdFile = req.files?.jdFile?.[0];
        const resumeFile = req.files?.resumeFile?.[0];
        
        // 验证至少有一种JD输入方式
        if (!jdText && !jdFile) {
            return res.status(400).json({
                success: false,
                message: '请提供岗位描述（文本或文件）'
            });
        }
        
        // 验证至少有一种简历输入方式
        if (!resumeText && !resumeFile) {
            return res.status(400).json({
                success: false,
                message: '请提供简历内容（文本或文件）'
            });
        }
        
        // 验证文件类型和大小
        if (jdFile && !FileProcessor.validateFileType(jdFile)) {
            return res.status(400).json({
                success: false,
                message: 'JD文件类型不支持，请上传PDF、DOC、DOCX或TXT文件'
            });
        }
        
        if (resumeFile && !FileProcessor.validateFileType(resumeFile)) {
            return res.status(400).json({
                success: false,
                message: '简历文件类型不支持，请上传PDF、DOC、DOCX或TXT文件'
            });
        }
        
        if (jdFile && !FileProcessor.validateFileSize(jdFile)) {
            return res.status(400).json({
                success: false,
                message: 'JD文件大小超过10MB限制'
            });
        }
        
        if (resumeFile && !FileProcessor.validateFileSize(resumeFile)) {
            return res.status(400).json({
                success: false,
                message: '简历文件大小超过10MB限制'
            });
        }
        
        // 提取文件内容
        let jdContent = jdText || '';
        
        if (jdFile) {
            try {
                const extractedJD = await FileProcessor.extractContent(jdFile);
                jdContent += (jdContent ? '\n\n' : '') + extractedJD;
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: `JD文件内容提取失败: ${error.message}`
                });
            }
        }
        
        let resumeContent = resumeText || '';
        
        if (resumeFile) {
            try {
                const extractedResume = await FileProcessor.extractContent(resumeFile);
                resumeContent += (resumeContent ? '\n\n' : '') + extractedResume;
            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: `简历文件内容提取失败: ${error.message}`
                });
            }
        }
        
        // 清理和验证内容
        jdContent = FileProcessor.cleanContent(jdContent);
        resumeContent = FileProcessor.cleanContent(resumeContent);
        
        if (!jdContent.trim()) {
            return res.status(400).json({
                success: false,
                message: '岗位描述内容为空'
            });
        }
        
        if (!resumeContent.trim()) {
            return res.status(400).json({
                success: false,
                message: '简历内容为空'
            });
        }
        
        // 截取过长的内容
        jdContent = FileProcessor.truncateContent(jdContent, 3000);
        resumeContent = FileProcessor.truncateContent(resumeContent, 5000);
        
        // 创建岗位记录（如果有岗位描述）
        let jobPositionRecord = null;
        if (jdContent) {
            // 提取岗位信息
            const jobInfo = JobInfoExtractor.extractJobInfo(jdContent);
            
            jobPositionRecord = await JobPosition.create({
                userId: req.user.id,
                jobTitle: jobInfo.jobTitle,
                companyName: jobInfo.companyName,
                companyIndustry: null,
                jobLocation: null,
                salaryRange: null,
                jobDescription: jdContent,
                jobRequirements: null,
                jobResponsibilities: null,
                experienceLevel: null,
                educationLevel: null,
                skillsRequired: null,
                benefits: null,
                inputType: jdFile ? 'file' : 'text',
                sourceFileUrl: null
            });
        }
        
        // 创建简历记录（如果有简历文件或文本）
        let resumeRecord = null;
        if (resumeFile || resumeText) {
            resumeRecord = await Resume.create({
                userId: req.user.id,
                originalFilename: resumeFile ? resumeFile.originalname : 'text_input.txt',
                fileType: resumeFile ? FileProcessor.getFileType(resumeFile.originalname) : 'txt',
                fileSize: resumeFile ? resumeFile.size : resumeContent.length,
                fileUrl: null,
                resumeContent: resumeContent,
                parsedData: null,
                parsingStatus: 'success',
                parsingErrorMessage: null,
                parsedAt: new Date(),
                isDefault: false
            });
        }
        
        // 创建简历生成记录
        const generationRecord = await ResumeGeneration.create({
            userId: req.user.id,
            jobPositionId: jobPositionRecord ? jobPositionRecord.id : null,
            resumeId: resumeRecord ? resumeRecord.id : null,
            originalResumeContent: resumeContent || '',
            jobDescription: jdContent || '',
            aiModel: 'gpt-4o-mini',
            status: 'processing'
        });
        
        const startTime = Date.now();
        
        try {
            // 调用简历优化服务
            const resumeOptimizer = new ResumeOptimizer();
            const optimizationResult = await resumeOptimizer.optimizeResume(resumeContent, jdContent);
            
            const processingTime = Math.round((Date.now() - startTime) / 1000);
            
            // 更新生成记录
            await ResumeGeneration.updateStatus(generationRecord.id, {
                status: 'completed',
                optimizedResumeContent: optimizationResult.optimizedContent,
                optimizationHighlights: optimizationResult.highlights,
                optimizedResumePdfUrl: null, // 暂时不生成文件
                optimizedResumeWordUrl: null,
                aiTokensUsed: 0, // DMX API暂时无法获取token使用量
                processingTimeSeconds: processingTime,
                completedAt: new Date()
            });
            
            // 记录AI使用统计
            await AIUsageStats.create({
                userId: req.user.id,
                generationId: generationRecord.id,
                generationType: 'resume',
                modelName: 'gpt-4o-mini',
                processingTimeMs: processingTime * 1000
            });
            
            // 更新用户生成次数
            await updateUserGenerationCount(req.user.id);
            
            // 返回结果
            res.json({
                success: true,
                message: '简历优化生成成功',
                data: {
                    generationId: generationRecord.id,
                    optimizedResume: optimizationResult.optimizedContent,
                    highlights: optimizationResult.highlights,
                    originalLength: optimizationResult.originalLength,
                    optimizedLength: optimizationResult.optimizedLength,
                    improvementRatio: optimizationResult.improvementRatio,
                    generatedAt: new Date().toISOString()
                }
            });
            
        } catch (error) {
            await ResumeGeneration.updateStatus(generationRecord.id, {
                status: 'failed',
                errorMessage: error.message
            });
            throw error;
        }
        
    } catch (error) {
        console.error('简历生成失败:', error);
        res.status(500).json({
            success: false,
            message: `简历生成失败: ${error.message}`
        });
    }
});

// 删除重复的stats API

/**
 * 获取所有生成历史（包括打招呼话术和超级简历）
 * GET /api/resume/history
 */
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;
        
        console.log('历史记录API调用 - 用户ID:', req.user.id, '类型:', typeof req.user.id);
        
        const { pool } = require('../config/database');
        
        // 获取总记录数（包括两种类型）
        const countQuery = `
            SELECT COUNT(*) as total FROM (
                SELECT id FROM resume_generations WHERE user_id = ?
                UNION ALL
                SELECT id FROM cover_letter_generations WHERE user_id = ?
            ) as combined_records
        `;
        const [countRows] = await pool.execute(countQuery, [req.user.id, req.user.id]);
        const totalRecords = countRows[0].total;
        
        console.log('总记录数查询结果:', totalRecords);
        
        // 先测试简单的查询
        const simpleQuery = `SELECT COUNT(*) as count FROM resume_generations WHERE user_id = ?`;
        const [simpleResult] = await pool.execute(simpleQuery, [req.user.id]);
        console.log('简单查询结果:', simpleResult);
        
        // 获取简历生成记录（简化查询）
        const resumeQuery = `
            SELECT 
                'resume' as generation_type,
                rg.id,
                rg.user_id,
                rg.status,
                rg.job_description,
                rg.optimized_resume_content as content,
                rg.optimization_highlights as highlights,
                rg.created_at,
                jp.job_title,
                jp.company_name
            FROM resume_generations rg
            LEFT JOIN job_positions jp ON rg.job_position_id = jp.id
            WHERE rg.user_id = ?
            ORDER BY rg.created_at DESC
        `;
        
        const [resumeRecords] = await pool.execute(resumeQuery, [req.user.id]);
        console.log('简历记录数:', resumeRecords.length);
        
        // 获取打招呼话术记录（简化查询）
        const coverLetterQuery = `
            SELECT 
                'cover_letter' as generation_type,
                clg.id,
                clg.user_id,
                clg.status,
                clg.job_description,
                clg.cover_letter_content as content,
                NULL as highlights,
                clg.created_at,
                jp.job_title,
                jp.company_name
            FROM cover_letter_generations clg
            LEFT JOIN job_positions jp ON clg.job_position_id = jp.id
            WHERE clg.user_id = ?
            ORDER BY clg.created_at DESC
        `;
        
        const [coverLetterRecords] = await pool.execute(coverLetterQuery, [req.user.id]);
        console.log('话术记录数:', coverLetterRecords.length);
        
        // 合并记录并按时间排序
        const allRecords = [...resumeRecords, ...coverLetterRecords];
        allRecords.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        // 应用分页
        const records = allRecords.slice(0, limitNum);
        
        console.log('当前页记录数:', records.length);
        
        res.json({
            success: true,
            message: '获取生成历史成功',
            data: {
                records: records,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: totalRecords,
                    totalPages: Math.ceil(totalRecords / parseInt(limit))
                }
            }
        });
        
    } catch (error) {
        console.error('获取生成历史失败:', error);
        res.status(500).json({
            success: false,
            message: `获取生成历史失败: ${error.message}`
        });
    }
});

/**
 * 获取用户统计信息（区分两种生成类型）
 * GET /api/resume/stats
 */
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const { pool } = require('../config/database');
        
        // 获取用户统计信息（简化版本）
        const userQuery = `SELECT total_generation_count, daily_generation_count, subscription_type FROM users WHERE id = ?`;
        const [userRows] = await pool.execute(userQuery, [req.user.id]);
        const user = userRows[0] || {};
        
        // 获取简历生成统计
        const resumeQuery = `SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed FROM resume_generations WHERE user_id = ?`;
        const [resumeRows] = await pool.execute(resumeQuery, [req.user.id]);
        const resumeStats = resumeRows[0] || { total: 0, completed: 0 };
        
        // 获取打招呼话术统计
        const coverLetterQuery = `SELECT COUNT(*) as total, COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed FROM cover_letter_generations WHERE user_id = ?`;
        const [coverLetterRows] = await pool.execute(coverLetterQuery, [req.user.id]);
        const coverLetterStats = coverLetterRows[0] || { total: 0, completed: 0 };
        
        // 计算总统计
        const totalGenerations = resumeStats.total + coverLetterStats.total;
        const totalCompleted = resumeStats.completed + coverLetterStats.completed;
        
        // 获取今日剩余次数（基于订阅类型）
        const dailyLimit = user.subscription_type === 'free' ? 2 : 
                          user.subscription_type === 'basic' ? 10 : 50;
        const remainingToday = Math.max(0, dailyLimit - (user.daily_generation_count || 0));
        
        res.json({
            success: true,
            message: '获取用户统计信息成功',
            data: {
                totalGenerations: totalGenerations,
                dailyGenerations: user.daily_generation_count || 0,
                remainingToday: remainingToday,
                subscriptionType: user.subscription_type || 'free',
                resumeGenerations: resumeStats.total,
                coverLetterGenerations: coverLetterStats.total,
                completedResumes: resumeStats.completed,
                completedCoverLetters: coverLetterStats.completed,
                favoritedResumes: 0,
                favoritedCoverLetters: 0
            }
        });
        
    } catch (error) {
        console.error('获取用户统计信息失败:', error);
        res.status(500).json({
            success: false,
            message: `获取用户统计信息失败: ${error.message}`
        });
    }
});

/**
 * 获取简历生成详情
 * GET /api/resume/:id
 */
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const record = await ResumeGeneration.getById(id);
        
        if (!record) {
            return res.status(404).json({
                success: false,
                message: '简历生成记录不存在'
            });
        }
        
        // 检查权限
        if (record.user_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: '无权访问此记录'
            });
        }
        
        res.json({
            success: true,
            message: '获取简历生成详情成功',
            data: record
        });
        
    } catch (error) {
        console.error('获取简历生成详情失败:', error);
        res.status(500).json({
            success: false,
            message: `获取简历生成详情失败: ${error.message}`
        });
    }
});

/**
 * 切换简历收藏状态
 * POST /api/generate/resume/:id/favorite
 */
router.post('/:id/favorite', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const record = await ResumeGeneration.getById(id);
        
        if (!record) {
            return res.status(404).json({
                success: false,
                message: '简历生成记录不存在'
            });
        }
        
        // 检查权限
        if (record.user_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: '无权访问此记录'
            });
        }
        
        await ResumeGeneration.toggleFavorite(id);
        
        res.json({
            success: true,
            message: '收藏状态更新成功'
        });
        
    } catch (error) {
        console.error('切换收藏状态失败:', error);
        res.status(500).json({
            success: false,
            message: `切换收藏状态失败: ${error.message}`
        });
    }
});

/**
 * 删除简历生成记录
 * DELETE /api/resume/:id
 */
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const record = await ResumeGeneration.getById(id);
        
        if (!record) {
            return res.status(404).json({
                success: false,
                message: '简历生成记录不存在'
            });
        }
        
        // 检查权限
        if (record.user_id !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: '无权删除此记录'
            });
        }
        
        // 删除记录
        await ResumeGeneration.deleteById(id);
        
        res.json({
            success: true,
            message: '简历生成记录删除成功'
        });
        
    } catch (error) {
        console.error('删除简历生成记录失败:', error);
        res.status(500).json({
            success: false,
            message: `删除简历生成记录失败: ${error.message}`
        });
    }
});

// 删除重复的stats API

/**
 * 测试简历优化服务连接
 * GET /api/resume/test
 */
router.get('/test', authenticateToken, async (req, res) => {
    try {
        const resumeOptimizer = new ResumeOptimizer();
        const isConnected = await resumeOptimizer.testConnection();
        
        res.json({
            success: true,
            message: isConnected ? '简历优化服务连接正常' : '简历优化服务连接失败',
            data: {
                connected: isConnected,
                timestamp: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('简历优化服务测试失败:', error);
        res.status(500).json({
            success: false,
            message: `简历优化服务测试失败: ${error.message}`
        });
    }
});

module.exports = router;
