const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const FileProcessor = require('../utils/fileProcessor');
const DMXAPIClient = require('../utils/dmxApiClient');
const JobInfoExtractor = require('../utils/jobInfoExtractor');
const { JobPosition, Resume, CoverLetterGeneration, AIUsageStats, SystemConfig } = require('../models/Generation');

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
 * 生成打招呼话术
 * POST /api/generate/cover-letter
 */
router.post('/cover-letter', [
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
        
        const { jdText, resumeText, jobTitle, companyName } = req.body;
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
        resumeContent = FileProcessor.truncateContent(resumeContent, 3000);
        
        // 创建岗位记录（如果有岗位描述）
        let jobPositionRecord = null;
        if (jdContent) {
            // 优先使用用户输入的目标岗位名称和目标公司名称
            let finalJobTitle = jobTitle || '';
            let finalCompanyName = companyName || '';
            
            // 添加调试信息
            console.log('用户输入的岗位信息:', {
                jobTitle: jobTitle,
                companyName: companyName,
                finalJobTitle: finalJobTitle,
                finalCompanyName: finalCompanyName
            });
            
            // 如果用户没有输入，则从JD内容中提取
            if (!finalJobTitle || !finalCompanyName) {
                const jobInfo = JobInfoExtractor.extractJobInfo(jdContent);
                finalJobTitle = finalJobTitle || jobInfo.jobTitle;
                finalCompanyName = finalCompanyName || jobInfo.companyName;
                
                console.log('从JD提取的岗位信息:', {
                    extractedJobTitle: jobInfo.jobTitle,
                    extractedCompanyName: jobInfo.companyName,
                    finalJobTitle: finalJobTitle,
                    finalCompanyName: finalCompanyName
                });
            }
            
            console.log('准备插入数据库的岗位信息:', {
                userId: req.user.id,
                jobTitle: finalJobTitle,
                companyName: finalCompanyName,
                jobDescription: jdContent.substring(0, 100) + '...'
            });
            
            jobPositionRecord = await JobPosition.create({
                userId: req.user.id,
                jobTitle: finalJobTitle,
                companyName: finalCompanyName,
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
            
            console.log('岗位记录创建成功:', {
                id: jobPositionRecord.id,
                jobTitle: jobPositionRecord.jobTitle,
                companyName: jobPositionRecord.companyName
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
                fileUrl: null, // 当前使用内存存储，文件URL为空
                resumeContent: resumeContent,
                parsedData: null, // 可以后续添加结构化解析
                parsingStatus: 'success',
                parsingErrorMessage: null,
                parsedAt: new Date(),
                isDefault: false
            });
        }
        
        // 创建生成记录，关联岗位和简历ID
        const generationRecord = await CoverLetterGeneration.create({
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
            // 调用DMX API生成话术
            const dmxClient = new DMXAPIClient();
            const coverLetter = await dmxClient.generateCoverLetter(jdContent, resumeContent, jobTitle, companyName);
            
            const processingTime = Math.round((Date.now() - startTime) / 1000);
            
            // 更新生成记录
            await CoverLetterGeneration.updateStatus(generationRecord.id, {
                status: 'completed',
                coverLetterContent: coverLetter,
                wordCount: coverLetter.length,
                aiTokensUsed: 0, // DMX API暂时无法获取token使用量
                processingTimeSeconds: processingTime
            });
            
            // 记录AI使用统计
            await AIUsageStats.create({
                userId: req.user.id,
                generationId: generationRecord.id,
                generationType: 'cover_letter',
                modelName: 'gpt-4o-mini',
                processingTimeMs: processingTime * 1000
            });
            
            // 更新用户生成次数
            await updateUserGenerationCount(req.user.id);
            
            // 返回结果
            res.json({
                success: true,
                message: '打招呼话术生成成功',
                data: {
                    generationId: generationRecord.id,
                    coverLetter: coverLetter,
                    wordCount: coverLetter.length,
                    generatedAt: new Date().toISOString()
                }
            });
            
        } catch (error) {
            // 更新生成记录为失败状态
            await CoverLetterGeneration.updateStatus(generationRecord.id, {
                status: 'failed',
                errorMessage: error.message
            });
            
            throw error;
        }
        
    } catch (error) {
        console.error('生成打招呼话术失败:', error);
        res.status(500).json({
            success: false,
            message: error.message || '生成打招呼话术失败，请稍后重试'
        });
    }
});

/**
 * 测试DMX API连接
 * GET /api/generate/test-connection
 */
router.get('/test-connection', authenticateToken, async (req, res) => {
    try {
        const dmxClient = new DMXAPIClient();
        const isConnected = await dmxClient.testConnection();
        
        res.json({
            success: true,
            message: isConnected ? 'API连接正常' : 'API连接异常',
            data: {
                connected: isConnected,
                testedAt: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('API连接测试失败:', error);
        res.status(500).json({
            success: false,
            message: 'API连接测试失败',
            error: error.message
        });
    }
});

/**
 * 获取生成历史
 * GET /api/generate/history
 */
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const { page = 1, limit = 10, type = 'cover_letter' } = req.query;
        const offset = (page - 1) * limit;
        
        let history = [];
        
        if (type === 'cover_letter') {
            history = await CoverLetterGeneration.findByUserId(req.user.id, parseInt(limit), parseInt(offset));
        }
        
        res.json({
            success: true,
            message: '获取生成历史成功',
            data: {
                history: history,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: history.length
                }
            }
        });
        
    } catch (error) {
        console.error('获取生成历史失败:', error);
        res.status(500).json({
            success: false,
            message: '获取生成历史失败'
        });
    }
});

/**
 * 增加复制次数
 * POST /api/generate/copy/:id
 */
router.post('/copy/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const success = await CoverLetterGeneration.incrementCopyCount(parseInt(id));
        
        if (success) {
            res.json({
                success: true,
                message: '复制次数已更新'
            });
        } else {
            res.status(404).json({
                success: false,
                message: '生成记录不存在'
            });
        }
        
    } catch (error) {
        console.error('更新复制次数失败:', error);
        res.status(500).json({
            success: false,
            message: '更新复制次数失败'
        });
    }
});

/**
 * 切换收藏状态
 * POST /api/generate/favorite/:id
 */
router.post('/favorite/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { isFavorited } = req.body;
        
        const success = await CoverLetterGeneration.toggleFavorite(parseInt(id), isFavorited);
        
        if (success) {
            res.json({
                success: true,
                message: isFavorited ? '已添加到收藏' : '已取消收藏'
            });
        } else {
            res.status(404).json({
                success: false,
                message: '生成记录不存在'
            });
        }
        
    } catch (error) {
        console.error('切换收藏状态失败:', error);
        res.status(500).json({
            success: false,
            message: '切换收藏状态失败'
        });
    }
});

/**
 * 获取统计数据
 * GET /api/generate/stats
 */
router.get('/stats', async (req, res) => {
    try {
        const { pool } = require('../config/database');
        
        // 获取简历生成总数
        const resumeQuery = 'SELECT COUNT(*) as count FROM resume_generations WHERE status = "completed"';
        const [resumeRows] = await pool.execute(resumeQuery);
        const resumeCount = resumeRows[0].count;
        
        // 获取话术生成总数
        const coverLetterQuery = 'SELECT COUNT(*) as count FROM cover_letter_generations WHERE status = "completed"';
        const [coverLetterRows] = await pool.execute(coverLetterQuery);
        const coverLetterCount = coverLetterRows[0].count;
        
        res.json({
            success: true,
            message: '获取统计数据成功',
            data: {
                resumeCount: resumeCount,
                coverLetterCount: coverLetterCount,
                totalCount: resumeCount + coverLetterCount
            }
        });
        
    } catch (error) {
        console.error('获取统计数据失败:', error);
        res.status(500).json({
            success: false,
            message: '获取统计数据失败'
        });
    }
});

/**
 * 获取打招呼话术生成详情
 * GET /api/generate/cover-letter/:id
 */
router.get('/cover-letter/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { pool } = require('../config/database');
        
        const query = `
            SELECT 
                clg.*,
                jp.job_title,
                jp.company_name,
                r.original_filename
            FROM cover_letter_generations clg
            LEFT JOIN job_positions jp ON clg.job_position_id = jp.id
            LEFT JOIN resumes r ON clg.resume_id = r.id
            WHERE clg.id = ? AND clg.user_id = ?
        `;
        
        const [rows] = await pool.execute(query, [id, req.user.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: '记录不存在'
            });
        }
        
        const record = rows[0];
        
        res.json({
            success: true,
            message: '获取打招呼话术详情成功',
            data: {
                id: record.id,
                status: record.status,
                jobTitle: record.job_title,
                companyName: record.company_name,
                coverLetterContent: record.cover_letter_content,
                originalResumeContent: record.original_resume_content,
                jobDescription: record.job_description,
                wordCount: record.word_count,
                aiModel: record.ai_model,
                aiTokensUsed: record.ai_tokens_used,
                processingTimeSeconds: record.processing_time_seconds,
                errorMessage: record.error_message,
                isFavorited: record.is_favorited,
                copyCount: record.copy_count,
                lastCopiedAt: record.last_copied_at,
                createdAt: record.created_at,
                updatedAt: record.updated_at,
                completedAt: record.completed_at,
                originalFilename: record.original_filename
            }
        });
        
    } catch (error) {
        console.error('获取打招呼话术详情失败:', error);
        res.status(500).json({
            success: false,
            message: `获取打招呼话术详情失败: ${error.message}`
        });
    }
});

module.exports = router;
