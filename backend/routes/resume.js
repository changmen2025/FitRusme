const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const FileProcessor = require('../utils/fileProcessor');
const ResumeOptimizer = require('../utils/resumeOptimizer');
const JobInfoExtractor = require('../utils/jobInfoExtractor');
const { JobPosition, Resume, ResumeGeneration, AIUsageStats } = require('../models/Generation');
const { pool } = require('../config/database');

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
        fileSize: 50 * 1024 * 1024, // 50MB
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
router.post('/', (req, res, next) => {
    console.log('=== 简历生成路由被匹配 ===');
    next();
}, [
    authenticateToken,
    upload.fields([
        { name: 'jdFile', maxCount: 1 },
        { name: 'resumeFile', maxCount: 1 }
    ])
], async (req, res) => {
    console.log('=== 简历生成API被调用 ===');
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
        
        const { jdText, resumeText, jobTitle, companyName, resumeId } = req.body;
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
        console.log('简历生成请求参数:', { 
            resumeText: !!resumeText, 
            resumeFile: !!resumeFile, 
            resumeId, 
            resumeIdType: typeof resumeId,
            jdText: !!jdText, 
            jdFile: !!jdFile 
        });
        if (!resumeText && !resumeFile && !resumeId) {
            console.log('验证失败: 没有提供简历内容');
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
                message: 'JD文件大小超过50MB限制'
            });
        }
        
        if (resumeFile && !FileProcessor.validateFileSize(resumeFile)) {
            return res.status(400).json({
                success: false,
                message: '简历文件大小超过50MB限制'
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
        
        if (resumeId) {
            // 从已保存的简历中获取内容
            console.log('尝试从数据库获取简历内容, resumeId:', resumeId, 'userId:', req.user.id);
            try {
                const resumeQuery = 'SELECT resume_content FROM resumes WHERE id = ? AND user_id = ?';
                const [resumeRows] = await pool.execute(resumeQuery, [resumeId, req.user.id]);
                console.log('数据库查询结果:', resumeRows.length, '条记录');
                
                if (resumeRows.length > 0) {
                    resumeContent = resumeRows[0].resume_content;
                    console.log('成功获取简历内容, 长度:', resumeContent ? resumeContent.length : 0);
                } else {
                    console.log('简历不存在或无权限访问');
                    return res.status(400).json({
                        success: false,
                        message: '指定的简历不存在或无权限访问'
                    });
                }
            } catch (error) {
                console.error('获取已保存简历内容失败:', error);
                return res.status(500).json({
                    success: false,
                    message: '获取简历内容失败'
                });
            }
        } else if (resumeFile) {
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
        resumeContent = FileProcessor.truncateContent(resumeContent, 50000);
        
        // 创建岗位记录（如果有岗位描述）
        let jobPositionRecord = null;
        if (jdContent) {
            // 优先使用前端传递的目标岗位名称和目标公司名称
            const finalJobTitle = jobTitle || '';
            const finalCompanyName = companyName || '';
            
            // 如果前端没有提供，则从JD内容中提取
            const jobInfo = JobInfoExtractor.extractJobInfo(jdContent);
            const extractedJobTitle = jobInfo.jobTitle || '';
            const extractedCompanyName = jobInfo.companyName || '';
            
            jobPositionRecord = await JobPosition.create({
                userId: req.user.id,
                jobTitle: finalJobTitle || extractedJobTitle,
                companyName: finalCompanyName || extractedCompanyName,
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
        
        console.log('JobPosition.create 完成，准备创建简历记录');
        
        // 创建简历记录（如果有简历文件或文本）
        let resumeRecord = null;
        if (resumeId) {
            // 使用已保存的简历
            console.log('查找简历记录, resumeId:', resumeId, 'userId:', req.user.id, 'userIdType:', typeof req.user.id);
            try {
                console.log('准备调用 Resume.findById，参数:', resumeId);
                resumeRecord = await Resume.findById(resumeId);
                console.log('Resume.findById 调用成功，结果:', resumeRecord);
            } catch (error) {
                console.error('Resume.findById 调用失败:', error);
                throw error;
            }
            console.log('找到的简历记录:', resumeRecord);
            if (!resumeRecord || resumeRecord.user_id != req.user.id) {
                console.log('权限检查失败:', {
                    resumeRecord: !!resumeRecord,
                    resumeUserId: resumeRecord ? resumeRecord.userId : 'N/A',
                    requestUserId: req.user.id,
                    userIdMatch: resumeRecord ? resumeRecord.userId === req.user.id : false
                });
                return res.status(400).json({
                    success: false,
                    message: '指定的简历不存在或无权限访问'
                });
            }
        } else if (resumeFile || resumeText) {
            // 处理文件名编码问题
            let filename = resumeFile ? resumeFile.originalname : 'text_input.txt';
            try {
                // 尝试修复文件名编码
                if (resumeFile && resumeFile.originalname) {
                    // 如果文件名包含乱码，尝试修复
                    const buffer = Buffer.from(resumeFile.originalname, 'latin1');
                    const decoded = buffer.toString('utf8');
                    if (decoded !== resumeFile.originalname) {
                        filename = decoded;
                    }
                }
            } catch (error) {
                console.warn('文件名编码修复失败，使用原始文件名:', error.message);
            }
            
            resumeRecord = await Resume.create({
                userId: req.user.id,
                originalFilename: filename,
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
            aiModel: 'gpt-5',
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
                modelName: 'gpt-5',
                processingTimeMs: processingTime * 1000
            });
            
            // 更新用户生成次数
            await updateUserGenerationCount(req.user.id);
            
            // 返回结果
            res.json({
                success: true,
                message: '多步骤简历优化生成成功',
                data: {
                    generationId: generationRecord.id,
                    optimizedResume: optimizationResult.optimizedContent,
                    highlights: optimizationResult.highlights,
                    originalLength: optimizationResult.originalLength,
                    optimizedLength: optimizationResult.optimizedLength,
                    improvementRatio: optimizationResult.improvementRatio,
                    generatedAt: new Date().toISOString(),
                    optimizationSteps: {
                        step1_jdAnalysis: {
                            title: 'JD文案分析',
                            description: '提取岗位重点信息和关键诉求',
                            completed: true,
                            result: '已分析目标岗位要求，提取关键技能和职责'
                        },
                        step2_resumeAnalysis: {
                            title: '简历分析',
                            description: '列出需要优化的优化项',
                            completed: true,
                            result: '已识别简历中的优化点，包括关键词匹配、量化成果等'
                        },
                        step3_optimization: {
                            title: '逐个优化',
                            description: '对每个优化项进行修改',
                            completed: true,
                            result: '已完成内容优化，增强岗位匹配度'
                        },
                        step4_integration: {
                            title: '内容整合',
                            description: '整合所有内容，保持原简历结构',
                            completed: true,
                            result: '内容已成功整合到最终简历中'
                        }
                    }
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
        const { page = 1, limit = 20, timeRange, type } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const offset = (pageNum - 1) * limitNum;
        
        // 计算时间范围
        let dateCondition = '';
        let dateParams = [];
        
        if (timeRange && timeRange !== '全部时间') {
            const now = new Date();
            let startDate;
            
            switch (timeRange) {
                case '今天':
                    // 使用本地时间创建今天的开始时间
                    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    break;
                case '本周':
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - now.getDay());
                    startDate.setHours(0, 0, 0, 0);
                    break;
                case '本月':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                default:
                    startDate = null;
            }
            
            if (startDate) {
                dateCondition = 'AND created_at >= ?';
                // 使用本地时间格式，避免时区问题
                const year = startDate.getFullYear();
                const month = String(startDate.getMonth() + 1).padStart(2, '0');
                const day = String(startDate.getDate()).padStart(2, '0');
                const dateParam = `${year}-${month}-${day} 00:00:00`;
                dateParams.push(dateParam);
                console.log('时间筛选调试:', {
                    timeRange,
                    startDate: startDate.toISOString(),
                    dateParam,
                    now: new Date().toISOString(),
                    localDate: `${year}-${month}-${day}`
                });
            }
        }
        
        console.log('历史记录API调用 - 用户ID:', req.user.id, '类型:', typeof req.user.id);
        console.log('筛选参数 - 时间范围:', timeRange, '类型:', type);
        
        const { pool } = require('../config/database');
        
        // 根据类型筛选决定查询哪些表
        let resumeCondition = '';
        let coverLetterCondition = '';
        let resumeParams = [req.user.id, ...dateParams];
        let coverLetterParams = [req.user.id, ...dateParams];
        
        if (type === 'resume') {
            // 只查询简历记录
            resumeCondition = 'SELECT id FROM resume_generations WHERE user_id = ? ' + dateCondition.replace('created_at', 'created_at');
            coverLetterCondition = 'SELECT NULL as id WHERE 1=0'; // 空查询
            coverLetterParams = []; // 清空参数
        } else if (type === 'cover_letter') {
            // 只查询话术记录
            resumeCondition = 'SELECT NULL as id WHERE 1=0'; // 空查询
            resumeParams = []; // 清空参数
            coverLetterCondition = 'SELECT id FROM cover_letter_generations WHERE user_id = ? ' + dateCondition.replace('created_at', 'created_at');
        } else {
            // 查询所有类型
            resumeCondition = 'SELECT id FROM resume_generations WHERE user_id = ? ' + dateCondition.replace('created_at', 'created_at');
            coverLetterCondition = 'SELECT id FROM cover_letter_generations WHERE user_id = ? ' + dateCondition.replace('created_at', 'created_at');
        }
        
        // 获取总记录数（根据类型筛选）
        const countQuery = `
            SELECT COUNT(*) as total FROM (
                ${resumeCondition}
                UNION ALL
                ${coverLetterCondition}
            ) as combined_records
        `;
        const [countRows] = await pool.execute(countQuery, [...resumeParams, ...coverLetterParams]);
        const totalRecords = countRows[0].total;
        
        console.log('总记录数查询结果:', totalRecords);
        
        // 先测试简单的查询
        const simpleQuery = `SELECT COUNT(*) as count FROM resume_generations WHERE user_id = ?`;
        const [simpleResult] = await pool.execute(simpleQuery, [req.user.id]);
        console.log('简单查询结果:', simpleResult);
        
        // 根据类型筛选获取记录
        let resumeRecords = [];
        let coverLetterRecords = [];
        
        if (type !== 'cover_letter') {
            // 获取简历生成记录（应用时间筛选）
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
                    rg.updated_at,
                    COALESCE(rg.job_title, jp.job_title) as job_title,
                    COALESCE(rg.company_name, jp.company_name) as company_name
                FROM resume_generations rg
                LEFT JOIN job_positions jp ON rg.job_position_id = jp.id
                WHERE rg.user_id = ? ${dateCondition.replace('created_at', 'rg.created_at')}
                ORDER BY rg.created_at DESC
            `;
            
            const [resumeResult] = await pool.execute(resumeQuery, [req.user.id, ...dateParams]);
            resumeRecords = resumeResult;
            console.log('简历记录数:', resumeRecords.length);
        }
        
        if (type !== 'resume') {
            // 获取打招呼话术记录（应用时间筛选）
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
                    clg.updated_at,
                    jp.job_title,
                    jp.company_name
                FROM cover_letter_generations clg
                LEFT JOIN job_positions jp ON clg.job_position_id = jp.id
                WHERE clg.user_id = ? ${dateCondition.replace('created_at', 'clg.created_at')}
                ORDER BY clg.created_at DESC
            `;
            
            const [coverLetterResult] = await pool.execute(coverLetterQuery, [req.user.id, ...dateParams]);
            coverLetterRecords = coverLetterResult;
            console.log('话术记录数:', coverLetterRecords.length);
        }
        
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

// 获取用户的简历列表
router.get('/my-resumes', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const query = `
            SELECT id, original_filename as name, file_type, file_size, created_at, updated_at
            FROM resumes 
            WHERE user_id = ? 
            ORDER BY created_at DESC
        `;
        
        const [rows] = await pool.execute(query, [userId]);
        
        res.json({
            success: true,
            resumes: rows
        });
        
    } catch (error) {
        console.error('获取简历列表失败:', error);
        res.status(500).json({
            success: false,
            message: '获取简历列表失败'
        });
    }
});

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

/**
 * 获取多步骤优化进度
 * GET /api/resume/optimization-progress/:id
 */
router.get('/optimization-progress/:id', authenticateToken, async (req, res) => {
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
        
        // 根据状态返回不同的进度信息
        let progress = {
            currentStep: 0,
            totalSteps: 4,
            steps: [
                {
                    step: 1,
                    title: 'JD文案分析',
                    description: '提取岗位重点信息和关键诉求',
                    status: 'pending',
                    completed: false
                },
                {
                    step: 2,
                    title: '简历分析',
                    description: '列出需要优化的优化项',
                    status: 'pending',
                    completed: false
                },
                {
                    step: 3,
                    title: '逐个优化',
                    description: '对每个优化项进行修改',
                    status: 'pending',
                    completed: false
                },
                {
                    step: 4,
                    title: '内容整合',
                    description: '整合所有内容，保持原简历结构',
                    status: 'pending',
                    completed: false
                }
            ]
        };
        
        if (record.status === 'processing') {
            // 处理中状态，可以根据需要返回当前步骤
            progress.currentStep = 2; // 假设当前在第2步
            progress.steps[0].status = 'completed';
            progress.steps[0].completed = true;
            progress.steps[1].status = 'in_progress';
        } else if (record.status === 'completed') {
            // 已完成状态
            progress.currentStep = 4;
            progress.steps.forEach(step => {
                step.status = 'completed';
                step.completed = true;
            });
        } else if (record.status === 'failed') {
            // 失败状态
            progress.steps.forEach(step => {
                step.status = 'failed';
            });
        }
        
        res.json({
            success: true,
            message: '获取优化进度成功',
            data: {
                generationId: id,
                status: record.status,
                progress: progress,
                createdAt: record.created_at,
                completedAt: record.completed_at
            }
        });
        
    } catch (error) {
        console.error('获取优化进度失败:', error);
        res.status(500).json({
            success: false,
            message: `获取优化进度失败: ${error.message}`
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
            data: {
                ...record,
                jobTitle: record.job_title,
                companyName: record.company_name,
                optimizedResumeContent: record.optimized_resume_content,
                optimizationHighlights: record.optimization_highlights,
                originalResumeContent: record.original_resume_content,
                jobDescription: record.job_description,
                aiModel: record.ai_model,
                aiTokensUsed: record.ai_tokens_used,
                processingTimeSeconds: record.processing_time_seconds,
                errorMessage: record.error_message,
                isFavorited: record.is_favorited,
                downloadCount: record.download_count,
                lastDownloadedAt: record.last_downloaded_at,
                createdAt: record.created_at,
                updatedAt: record.updated_at,
                completedAt: record.completed_at,
                originalFilename: record.original_filename
            }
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

// 上传简历文件
router.post('/upload', [
    authenticateToken,
    upload.single('file')
], async (req, res) => {
    try {
        const { name } = req.body;
        const file = req.file;
        
        if (!name || !file) {
            return res.status(400).json({
                success: false,
                message: '简历名称和文件都是必填项'
            });
        }
        
        // 验证文件类型
        const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
        const fileExtension = require('path').extname(file.originalname).toLowerCase();
        
        if (!allowedTypes.includes(fileExtension)) {
            return res.status(400).json({
                success: false,
                message: '不支持的文件类型，请上传PDF、DOC、DOCX或TXT文件'
            });
        }
        
        // 验证文件大小
        if (!FileProcessor.validateFileSize(file)) {
            return res.status(400).json({
                success: false,
                message: '文件大小超过50MB限制'
            });
        }
        
        // 提取文件内容
        let resumeContent = '';
        try {
            resumeContent = await FileProcessor.extractContent(file);
        } catch (error) {
            console.error('文件内容提取失败:', error);
            return res.status(400).json({
                success: false,
                message: '文件内容提取失败，请检查文件格式'
            });
        }
        
        if (!resumeContent || resumeContent.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: '文件内容为空，请检查文件'
            });
        }
        
        // 截取过长的内容
        resumeContent = FileProcessor.truncateContent(resumeContent, 50000);
        
        // 处理文件名编码问题
        let filename = name;
        try {
            // 确保文件名使用正确的编码
            if (name && typeof name === 'string') {
                // 检查是否包含乱码字符
                const hasGarbledChars = /[^\x00-\x7F\u4e00-\u9fff]/.test(name);
                if (hasGarbledChars) {
                    // 尝试修复编码
                    const buffer = Buffer.from(name, 'latin1');
                    const decoded = buffer.toString('utf8');
                    if (decoded !== name) {
                        filename = decoded;
                    }
                }
            }
        } catch (error) {
            console.warn('文件名编码修复失败，使用原始文件名:', error.message);
        }
        
        // 保存到数据库
        const insertQuery = `
            INSERT INTO resumes (user_id, original_filename, file_type, file_size, resume_content, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, NOW(), NOW())
        `;
        
        const [result] = await pool.execute(insertQuery, [
            req.user.id,
            filename, // 使用处理后的文件名
            fileExtension.substring(1), // 去掉点号
            file.size,
            resumeContent
        ]);
        
        console.log('简历上传成功，插入结果:', result);
        console.log('简历ID:', result.insertId, '用户ID:', req.user.id);
        
        res.json({
            success: true,
            message: '简历上传成功',
            resume: {
                id: result.insertId,
                name: name,
                file_type: fileExtension.substring(1),
                file_size: file.size,
                created_at: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('上传简历失败:', error);
        res.status(500).json({
            success: false,
            message: '上传简历失败'
        });
    }
});

// 更新简历名称
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const resumeId = req.params.id;
        const { name } = req.body;
        
        if (!name || name.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: '简历名称不能为空'
            });
        }
        
        // 检查简历是否存在且属于当前用户
        const checkQuery = 'SELECT id FROM resumes WHERE id = ? AND user_id = ?';
        const [checkRows] = await pool.execute(checkQuery, [resumeId, req.user.id]);
        
        if (checkRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: '简历不存在或无权限访问'
            });
        }
        
        // 更新简历名称
        const updateQuery = 'UPDATE resumes SET original_filename = ?, updated_at = NOW() WHERE id = ? AND user_id = ?';
        await pool.execute(updateQuery, [name.trim(), resumeId, req.user.id]);
        
        res.json({
            success: true,
            message: '简历名称更新成功'
        });
        
    } catch (error) {
        console.error('更新简历名称失败:', error);
        res.status(500).json({
            success: false,
            message: '更新简历名称失败'
        });
    }
});

// 删除简历文件
router.delete('/resume/:id', authenticateToken, async (req, res) => {
    try {
        const resumeId = req.params.id;
        
        // 检查简历是否存在且属于当前用户
        const checkQuery = 'SELECT id FROM resumes WHERE id = ? AND user_id = ?';
        const [checkRows] = await pool.execute(checkQuery, [resumeId, req.user.id]);
        
        if (checkRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: '简历不存在或无权限访问'
            });
        }
        
        // 删除简历
        const deleteQuery = 'DELETE FROM resumes WHERE id = ? AND user_id = ?';
        await pool.execute(deleteQuery, [resumeId, req.user.id]);
        
        res.json({
            success: true,
            message: '简历删除成功'
        });
        
    } catch (error) {
        console.error('删除简历失败:', error);
        res.status(500).json({
            success: false,
            message: '删除简历失败'
        });
    }
});

// 获取简历详情
router.get('/resume/:id', authenticateToken, async (req, res) => {
    try {
        const resumeId = req.params.id;
        
        const query = `
            SELECT id, name, file_type, file_size, content, original_filename, created_at, updated_at
            FROM resumes 
            WHERE id = ? AND user_id = ?
        `;
        
        const [rows] = await pool.execute(query, [resumeId, req.user.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: '简历不存在或无权限访问'
            });
        }
        
        res.json({
            success: true,
            resume: rows[0]
        });
        
    } catch (error) {
        console.error('获取简历详情失败:', error);
        res.status(500).json({
            success: false,
            message: '获取简历详情失败'
        });
    }
});

module.exports = router;
