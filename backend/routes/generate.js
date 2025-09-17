const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const FileProcessor = require('../utils/fileProcessor');
const DMXAPIClient = require('../utils/dmxApiClient');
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
        resumeContent = FileProcessor.truncateContent(resumeContent, 3000);
        
        // 创建生成记录（简化版本，暂时不关联岗位和简历表）
        const generationRecord = await CoverLetterGeneration.create({
            userId: req.user.id,
            jobPositionId: null,
            resumeId: null,
            originalResumeContent: resumeContent || '',
            jobDescription: jdContent || '',
            aiModel: 'gpt-4o-mini',
            status: 'processing'
        });
        
        const startTime = Date.now();
        
        try {
            // 调用DMX API生成话术
            const dmxClient = new DMXAPIClient();
            const coverLetter = await dmxClient.generateCoverLetter(jdContent, resumeContent);
            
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

module.exports = router;
