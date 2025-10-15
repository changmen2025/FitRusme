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
            aiModel: 'gpt-5',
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
                modelName: 'gpt-5',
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

/**
 * 解析简历结构
 * POST /api/generate/parse-resume
 */
router.post('/parse-resume', [
    authenticateToken,
    upload.single('resumeFile')
], async (req, res) => {
    try {
        console.log('=== 简历解析API被调用 ===');
        
        const { jdContent } = req.body;
        const resumeFile = req.file;
        
        // 验证输入
        if (!resumeFile) {
            return res.status(400).json({
                success: false,
                message: '请上传简历文件'
            });
        }
        
        // 验证文件类型
        if (!FileProcessor.validateFileType(resumeFile)) {
            return res.status(400).json({
                success: false,
                message: '简历文件类型不支持，请上传PDF、DOC、DOCX或TXT文件'
            });
        }
        
        // 验证文件大小
        if (!FileProcessor.validateFileSize(resumeFile)) {
            return res.status(400).json({
                success: false,
                message: '简历文件大小超过10MB限制'
            });
        }
        
        // 提取简历内容
        let resumeContent = '';
        try {
            resumeContent = await FileProcessor.extractContent(resumeFile);
        } catch (error) {
            console.error('简历内容提取失败:', error);
            return res.status(400).json({
                success: false,
                message: '简历内容提取失败，请检查文件格式'
            });
        }
        
        if (!resumeContent || resumeContent.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: '简历内容为空，请检查文件'
            });
        }
        
        console.log('简历内容提取成功，长度:', resumeContent.length);
        
        // 使用AI解析简历结构（使用GPT-5以确保准确性和完整性）
        const dmxClient = new DMXAPIClient('gpt-5');
        
        const parsePrompt = `你是一个专业的简历解析助手。请将以下简历内容完整、准确地解析成结构化的JSON数据。

**重要规则：**
1. 只做结构化提取，保持原文内容，不要优化、不要修改、不要润色
2. 必须提取简历中的所有项目，一个都不能遗漏
3. 项目名称必须完整保留，包括括号、英文、中文等所有字符

简历内容：
${resumeContent}

请返回以下JSON格式（只返回JSON，不要markdown代码块标记）：
{
  "personalInfo": {
    "name": "从简历中提取的姓名",
    "gender": "从简历中提取的性别",
    "age": 从简历中提取的年龄数字,
    "phone": "从简历中提取的手机号",
    "email": "从简历中提取的邮箱",
    "location": "从简历中提取的所在地",
    "experience": "从简历中提取的工作年限"
  },
  "advantage": "从简历中提取的个人优势原文，保持原文，不要修改",
  "workExperience": [
    {
      "position": "职位名称（原文）",
      "company": "公司名称（原文）",
      "startDate": "开始日期",
      "endDate": "结束日期",
      "duties": ["职责描述1（原文）", "职责描述2（原文）", "..."],
      "achievements": ["工作业绩1（原文）", "工作业绩2（原文）", "..."]
    }
  ],
  "projectExperience": [
    {
      "name": "项目名称（完整提取，如：chatax(财税大模型Ai)）",
      "startDate": "开始日期（YYYY.MM格式）",
      "endDate": "结束日期（YYYY.MM格式）",
      "description": "项目描述（项目背景、目标、规模等概述）",
      "achievements": [
        "项目业绩1（技术实现、个人职责、产生的价值）",
        "项目业绩2",
        "项目业绩3"
      ]
    },
    {
      "name": "第二个项目名称（完整提取）",
      "startDate": "开始日期",
      "endDate": "结束日期",
      "description": "项目描述",
      "achievements": ["业绩1", "业绩2"]
    },
    {
      "name": "第三个项目名称",
      "startDate": "开始日期",
      "endDate": "结束日期",
      "description": "项目描述",
      "achievements": ["业绩1", "业绩2"]
    }
    注意：简历中有几个项目就提取几个，不要限制数量，最少提取所有项目
  ],
  "education": {
    "degree": "学历（原文）",
    "major": "专业（原文）",
    "school": "学校（原文）",
    "startDate": "开始日期",
    "endDate": "结束日期",
    "courses": "主修课程（原文）"
  },
  "skills": {
    "professional": ["技能1（原文）", "技能2（原文）", "..."],
    "certificates": "证书描述（原文）"
  },
  "additionalSections": [
    {
      "title": "模块标题（如：获奖经历、论文发表、志愿者经历、语言能力等）",
      "content": "该模块的完整原文内容",
      "type": "text"
    }
  ]
}

**关键要求：**
1. **严格提取简历中的原始内容**，不要改写、不要优化、不要添加任何内容
2. **正确区分工作经历和项目经历**（重要！）：
   - **工作经历（workExperience）**：以公司+职位为单位
     * position: 职位名称（如：产品经理、高级产品经理）
     * company: 公司名称（如：橙遇科技、卡蜜互联网）
     * duties: 日常工作职责描述
     * achievements: 在该岗位取得的工作业绩
   - **项目经历（projectExperience）**：以具体项目为单位
     * name: 项目名称（如：chatax(财税大模型Ai)、联卡惠APP）
     * description: 项目背景、目标、规模等概述
     * achievements: 在该项目中的技术实现、个人职责、产生的价值
   - **区分标准**：如果简历中明确标注了"项目经历"章节，或者内容是以具体产品/系统名称开头的，应归类为项目经历
   - **绝对不能重复**：同一段内容只能归类到工作经历或项目经历其中之一，不能同时出现在两个模块中！
3. **项目名称**必须完整提取，包括括号、英文、标点等所有字符
   - 例如："chatax(财税大模型Ai)" 不要写成 "Chatax.cn"
   - 例如："XXX系统(v2.0版本)" 要保留括号和版本号
4. **必须提取所有项目**：
   - 简历中有几个项目就提取几个
   - 如果有6个项目，就要全部提取，一个都不能少
   - 不要因为内容相似就合并项目
   - 不要限制项目数量
5. **项目描述和业绩要分开**：
   - description: 只写项目背景、目标、规模等概述（1-2句话）
   - achievements: 使用的技术栈、个人职责、解决的问题、产生的价值、具体成果（列表形式）
6. **额外模块识别（additionalSections）**：
   - 如果简历中包含以下常见额外模块，请提取到 additionalSections 数组中：
     * 获奖经历 / 荣誉奖项
     * 论文发表 / 学术成果
     * 志愿者经历 / 社会活动
     * 语言能力 / 外语水平
     * 专业资格证书（除了skills中的技能证书）
     * 培训经历
     * 自我评价（如果不是个人优势）
     * 兴趣爱好
     * 其他任何不属于上述6个标准模块的内容
   - 每个额外模块应该包含：
     * title: 模块的标题（原文）
     * content: 模块的完整内容（原文）
     * type: 固定为 "text"
   - 如果没有额外模块，additionalSections 设为空数组 []
7. 如果简历中没有某个标准字段，该字段值设为空字符串""或空数组[]
8. 日期格式尽量保持简历原文格式
9. 只返回JSON数据，不要有其他内容

**再次强调：**
- **绝对不能重复提取内容**：项目经历的内容不能出现在工作经历中，工作经历的内容不能出现在项目经历中！
- 简历中有多少个项目就提取多少个，绝对不能遗漏任何一个项目！
- 所有不属于标准6模块的内容，都应该提取到 additionalSections 中，不能丢失任何信息！`;

        console.log('开始调用AI解析简历...');
        
        const aiResponse = await dmxClient.callDMXAPI(parsePrompt);
        let parsedContent = dmxClient.extractGeneratedContent(aiResponse);
        
        console.log('AI返回内容:', parsedContent.substring(0, 200));
        
        // 清理可能的markdown代码块标记
        parsedContent = parsedContent.trim();
        parsedContent = parsedContent.replace(/^```json\s*\n?/i, '');
        parsedContent = parsedContent.replace(/^```\s*\n?/i, '');
        parsedContent = parsedContent.replace(/\n?```\s*$/i, '');
        parsedContent = parsedContent.trim();
        
        // 解析JSON
        let structuredResume;
        try {
            structuredResume = JSON.parse(parsedContent);
        } catch (error) {
            console.error('JSON解析失败:', error);
            console.error('原始内容:', parsedContent);
            return res.status(500).json({
                success: false,
                message: 'AI返回的数据格式错误，请重试'
            });
        }
        
        console.log('简历解析成功');
        console.log('项目经历数量:', structuredResume.projectExperience?.length || 0);
        if (structuredResume.projectExperience && structuredResume.projectExperience.length > 0) {
            console.log('第一个项目名称:', structuredResume.projectExperience[0].name);
            console.log('第一个项目业绩数量:', structuredResume.projectExperience[0].achievements?.length || 0);
        }
        
        res.json({
            success: true,
            data: structuredResume
        });
        
    } catch (error) {
        console.error('简历解析失败:', error);
        res.status(500).json({
            success: false,
            message: '简历解析失败: ' + error.message
        });
    }
});

/**
 * AI优化简历单个模块
 * POST /api/generate/optimize-section
 */
router.post('/optimize-section', [
    authenticateToken
], async (req, res) => {
    try {
        console.log('=== 简历模块优化API被调用 ===');
        
        const { sectionContent, sectionType, jdContent } = req.body;
        
        // 验证输入
        if (!sectionContent) {
            return res.status(400).json({
                success: false,
                message: '请提供需要优化的内容'
            });
        }
        
        console.log('优化模块类型:', sectionType);
        console.log('原始内容长度:', sectionContent.length);
        
        // 使用AI优化内容
        const dmxClient = new DMXAPIClient('gpt-4o-mini');
        
        // 根据不同的模块类型定制优化提示词
        const sectionTypeMap = {
            'advantage': '个人优势',
            'work-duties': '工作职责',
            'work-achievements': '工作业绩',
            'project-desc': '项目描述',
            'project-achievements': '项目业绩',
            'education-courses': '教育经历',
            'skills': '技能证书'
        };
        
        // 检查是否为额外模块 (additional-0, additional-1, etc.)
        let sectionName = sectionTypeMap[sectionType];
        if (!sectionName && sectionType && sectionType.startsWith('additional-')) {
            sectionName = '额外模块内容';
        }
        sectionName = sectionName || '简历内容';
        
        // 根据是否有JD内容，使用不同的优化策略
        let optimizePrompt;
        
        if (jdContent && jdContent.trim()) {
            // 有JD内容：强调针对性匹配优化
            optimizePrompt = `你是一位专业的简历优化专家。你的任务是：分析目标岗位要求，在**不改变原始事实**的基础上，调整${sectionName}的表述方式，让内容更加匹配目标岗位。

**目标岗位描述（JD）：**
${jdContent}

**候选人的${sectionName}原始内容：**
${sectionContent}

**优化原则（非常重要）：**
1. ⚠️ **绝不改变事实**：不能捏造经历、不能夸大数据、不能添加候选人没有的技能或经验
2. 🚫 **禁止生硬添加**：不要在原内容基础上生硬地添加、插入或拼接不相关的内容
   - ❌ 错误示例："成功推动APP上线" → "成功推动APP上线，制定应用层的产品策略与规划"（后半句是生硬添加的）
   - ✅ 正确示例："成功推动APP上线" → "与浙江银联商务合作，成功推动银联商户优惠O2O产品'联卡惠'APP上线"（自然扩展）
3. 🎯 **针对性表述**：仔细分析JD中的关键词、技能要求、职责描述，调整表述方式突出匹配点
4. 📊 **优先展示匹配项**：把与JD要求最相关的内容放在前面，次要内容放在后面
5. 🔍 **关键词对齐**：如果原内容中有与JD相关的技能/经验，使用JD中的专业术语表述（但不添加新内容）
6. 💡 **STAR法则**：用"情境-任务-行动-结果"结构重新组织语言，突出成果和价值
7. 📈 **量化表述**：如果原内容中有模糊的成果描述，尝试用更具体的方式表达（但数据必须基于原文）
8. ✨ **自然流畅**：优化后的内容必须读起来自然连贯，不能有明显的拼接痕迹

**优化策略：**
- 如果原内容与JD高度匹配：强化表述，突出相关性（但不添加原文没有的内容）
- 如果原内容部分匹配：调整角度，从JD需求的视角重新描述（基于原文进行改写，而非添加）
- 如果原内容不太匹配：保持原样，只做语言润色，不强行关联

**输出格式要求（非常重要）：**
1. ✅ 以普通文本格式输出，**不要使用JSON格式**
2. ✅ **严格保留原内容的格式结构**：
   - 如果原文是分段的，保持相同的分段
   - 如果原文有编号（如"1. 2. 3."或"• • •"），保持相同的编号形式
   - 如果原文有换行，保持换行位置
   - 如果原文是列表，保持列表结构
3. ✅ 直接返回优化后的文本，不要添加任何说明、标注或解释
4. ✅ 优化后的内容长度与原内容相近，不要大幅增减

**输出示例：**
原文如果是：
"• 负责产品需求分析
• 完成原型设计
• 推动项目落地"

优化后应该是：
"• 负责XX产品的需求分析和竞品调研，输出XX份PRD文档
• 使用Axure完成XX个页面的高保真原型设计
• 推动XX项目成功落地，覆盖XX万用户"

**错误示例（避免生硬添加）：**
❌ 原文："与浙江银联商务合作，顺利上线'联卡惠'APP"
❌ 错误优化："与浙江银联商务合作，成功推动'联卡惠'APP的上线，制定应用层的产品策略与规划"
   （"制定应用层的产品策略与规划"是生硬添加的，与原文不连贯）

✅ 正确优化："与浙江银联商务合作，主导银联商户优惠O2O产品'联卡惠'APP的产品设计与上线"
   （基于原文自然扩展，保持语义连贯）

请开始优化：`;
        } else {
            // 没有JD内容：通用优化
            optimizePrompt = `你是一位专业的简历优化专家。请优化以下${sectionName}内容，使其更加专业、突出亮点。

**原始内容：**
${sectionContent}

**优化要求：**
1. ⚠️ **绝不改变事实**：不能捏造经历、不能夸大数据、不能添加候选人没有的技能或经验
2. 🚫 **禁止生硬添加**：不要在原内容基础上生硬地添加、插入或拼接不相关的内容
   - ❌ 错误示例："完成项目开发" → "完成项目开发，制定技术架构方案"（后半句是生硬添加的）
   - ✅ 正确示例："完成项目开发" → "主导完成XX项目的后端开发，采用Spring Boot架构"（自然扩展原文）
3. 💡 **STAR法则**：用"情境-任务-行动-结果"结构描述，突出成果和价值
4. 📊 **量化表述**：尽量用具体数据替代模糊描述（如"大幅提升"改为"提升30%"，但数据需基于原文）
5. 🎯 **突出亮点**：把最有价值的经验和技能放在前面
6. ✨ **专业表达**：使用行业通用的专业术语，避免口语化表述
7. 📝 **简洁有力**：去除冗余信息，每句话都要有价值
8. 🌊 **自然流畅**：优化后的内容必须读起来自然连贯，不能有明显的拼接痕迹

**输出格式要求（非常重要）：**
1. ✅ 以普通文本格式输出，**不要使用JSON格式**
2. ✅ **严格保留原内容的格式结构**：
   - 如果原文是分段的，保持相同的分段
   - 如果原文有编号（如"1. 2. 3."或"• • •"），保持相同的编号形式
   - 如果原文有换行，保持换行位置
   - 如果原文是列表，保持列表结构
3. ✅ 直接返回优化后的文本，不要添加任何说明、标注或解释
4. ✅ 优化后的内容长度与原内容相近

**输出示例：**
原文如果是：
"• 负责产品需求分析
• 完成原型设计
• 推动项目落地"

优化后应该是：
"• 负责XX产品的需求分析和竞品调研，输出XX份PRD文档
• 使用Axure完成XX个页面的高保真原型设计
• 推动XX项目成功落地，覆盖XX万用户"

**错误示例（避免生硬添加）：**
❌ 原文："完成系统性能优化"
❌ 错误优化："完成系统性能优化，制定技术架构方案，编写技术文档"
   （后面两项是生硬添加的，原文没有提到）

✅ 正确优化："通过数据库索引优化和缓存策略优化，将系统响应时间从2s降低至200ms"
   （基于原文"性能优化"自然扩展，添加具体方法和成果）

请开始优化：`;
        }

        console.log('开始调用AI优化...');
        
        const aiResponse = await dmxClient.callDMXAPI(optimizePrompt);
        const optimizedContent = dmxClient.extractGeneratedContent(aiResponse);
        
        console.log('优化完成，优化后长度:', optimizedContent.length);
        
        res.json({
            success: true,
            data: {
                originalContent: sectionContent,
                optimizedContent: optimizedContent.trim()
            }
        });
        
    } catch (error) {
        console.error('简历模块优化失败:', error);
        res.status(500).json({
            success: false,
            message: '优化失败: ' + error.message
        });
    }
});

// AI智能建议API - 分析简历内容并生成针对性优化建议
router.post('/get-smart-suggestion', [
    authenticateToken
], async (req, res) => {
    try {
        console.log('=== AI智能建议API被调用 ===');
        
        const { sectionContent, sectionType, jdContent } = req.body;
        
        // 验证输入
        if (!sectionContent) {
            return res.status(400).json({
                success: false,
                message: '请提供需要分析的内容'
            });
        }
        
        console.log('分析模块类型:', sectionType);
        console.log('内容长度:', sectionContent.length);
        console.log('是否有JD:', !!jdContent);
        
        // 使用AI生成智能建议
        const dmxClient = new DMXAPIClient('gpt-4o-mini');
        
        // 根据不同的模块类型定制建议提示词
        const sectionTypeMap = {
            'advantage': '个人优势',
            'work-duties': '工作职责',
            'work-achievements': '工作业绩',
            'project-desc': '项目描述',
            'project-achievements': '项目业绩',
            'education-courses': '教育经历',
            'skills': '技能证书'
        };
        
        const sectionName = sectionTypeMap[sectionType] || '简历内容';
        
        // 生成AI建议的提示词
        let suggestionPrompt;
        
        if (jdContent && jdContent.trim()) {
            // 有JD：基于JD生成针对性建议（专业版，80字以内）
            suggestionPrompt = `你是一名资深简历优化顾问，请基于目标岗位 JD 对候选人简历的指定模块提出优化建议。

【输入内容】
JD（岗位描述前500字）：
${jdContent.substring(0, 500)}

简历模块名称：
${sectionName}

简历模块内容：
${sectionContent}

【任务目标】
请针对该模块，基于 JD 要求，提出 1 条高价值的优化建议，用于提升该模块与岗位描述的匹配度。

【优化逻辑】
1️⃣ 判断模块类型（业绩 / 职责 / 技能 / 优势）
2️⃣ 根据模块类型选择对应策略：

- 如果模块为 **工作业绩 / 项目业绩**：
  - 优化重点：数据量化、影响力表达。
  - 可建议添加对比数据（如增长率、结果规模、覆盖范围）。
  - 禁止补充技能或工具描述。

- 如果模块为 **工作职责 / 项目描述**：
  - 优化重点：表述更具行动力和专业性。
  - 可建议补充 JD 关键词（技能、方法、技术栈）。
  - 禁止添加量化结果或业绩。

- 如果模块为 **个人优势 / 技能证书**：
  - 优化重点：补充 JD 中的技能关键词，调整排序，突出匹配度。

【输出要求】
- 只返回 1 条简明优化建议。
- 不超过 80 字。
- 必须符合该模块类型的范围。
- 输出 JSON 格式：
{
  "moduleType": "业绩/职责/技能/优势",
  "suggestion": "优化建议内容",
  "reason": "简短解释为什么这样优化"
}`;
        } else {
            // 无JD：通用优化建议（专业版，80字以内）
            suggestionPrompt = `你是一名资深简历优化顾问，请对候选人简历的指定模块提出优化建议。

【输入内容】
简历模块名称：
${sectionName}

简历模块内容：
${sectionContent}

【任务目标】
请针对该模块，提出 1 条高价值的优化建议，用于提升该模块的专业性和表达效果。

【优化逻辑】
1️⃣ 判断模块类型（业绩 / 职责 / 技能 / 优势）
2️⃣ 根据模块类型选择对应策略：

- 如果模块为 **工作业绩 / 项目业绩**：
  - 优化重点：数据量化、影响力表达。
  - 可建议添加对比数据（如增长率、结果规模、覆盖范围）。
  - 禁止补充技能或工具描述。

- 如果模块为 **工作职责 / 项目描述**：
  - 优化重点：表述更具行动力和专业性。
  - 可建议使用动词开头、明确技术栈、STAR法则。
  - 禁止添加量化结果或业绩。

- 如果模块为 **个人优势 / 技能证书**：
  - 优化重点：突出核心能力，量化成果。

【输出要求】
- 只返回 1 条简明优化建议。
- 不超过 80 字。
- 必须符合该模块类型的范围。
- 输出 JSON 格式：
{
  "moduleType": "业绩/职责/技能/优势",
  "suggestion": "优化建议内容",
  "reason": "简短解释为什么这样优化"
}`;
        }
        
        console.log('开始调用AI生成建议...');
        
        const aiResponse = await dmxClient.callDMXAPI(suggestionPrompt);
        const suggestions = dmxClient.extractGeneratedContent(aiResponse);
        
        console.log('建议生成完成，长度:', suggestions.length);
        
        // 尝试解析JSON格式的建议
        let parsedSuggestion = null;
        try {
            // 尝试解析JSON格式
            parsedSuggestion = JSON.parse(suggestions.trim());
        } catch (error) {
            console.log('AI返回的不是JSON格式，使用原始文本');
            // 如果不是JSON格式，使用原始文本作为建议
            parsedSuggestion = {
                moduleType: "通用",
                suggestion: suggestions.trim(),
                reason: "基于模块内容分析得出的优化建议"
            };
        }
        
        res.json({
            success: true,
            data: {
                suggestions: parsedSuggestion.suggestion,
                moduleType: parsedSuggestion.moduleType,
                reason: parsedSuggestion.reason,
                hasJD: !!(jdContent && jdContent.trim())
            }
        });
        
    } catch (error) {
        console.error('生成智能建议失败:', error);
        res.status(500).json({
            success: false,
            message: '生成建议失败: ' + error.message
        });
    }
});

/**
 * 保存/更新简历优化记录
 * POST /api/generate/save-generation-record
 */
router.post('/save-generation-record', [
    authenticateToken
], async (req, res) => {
    const { pool } = require('../config/database');
    
    try {
        console.log('=== 保存生成记录API被调用 ===');
        
        const userId = req.user.id;
        const { 
            resumeData,      // 结构化的简历JSON数据（包含优化内容）
            jobTitle,        // 目标岗位
            companyName,     // 目标公司
            jdContent,       // JD内容
            recordId         // 如果是更新已有记录，传入recordId
        } = req.body;

        console.log('用户ID:', userId);
        console.log('记录ID:', recordId || '新建');
        console.log('岗位:', jobTitle);
        console.log('公司:', companyName);

        if (!resumeData) {
            return res.status(400).json({
                success: false,
                message: '简历数据不能为空'
            });
        }

        if (recordId) {
            // 更新现有记录
            console.log('更新现有记录:', recordId);
            
            const updateQuery = `
                UPDATE resume_generations 
                SET resume_data = ?,
                    job_title = ?,
                    company_name = ?,
                    jd_content = ?,
                    updated_at = NOW()
                WHERE id = ? AND user_id = ?
            `;
            
            const [result] = await pool.execute(updateQuery, [
                JSON.stringify(resumeData),
                jobTitle || null,
                companyName || null,
                jdContent || null,
                recordId,
                userId
            ]);

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: '记录不存在或无权限'
                });
            }

            console.log('记录更新成功');
            res.json({
                success: true,
                message: '记录更新成功',
                data: { recordId: parseInt(recordId) }
            });
        } else {
            // 创建新记录
            console.log('创建新记录');
            
            const insertQuery = `
                INSERT INTO resume_generations (
                    user_id, 
                    resume_data, 
                    job_title, 
                    company_name, 
                    jd_content,
                    status,
                    created_at,
                    updated_at
                ) VALUES (?, ?, ?, ?, ?, 'completed', NOW(), NOW())
            `;
            
            const [result] = await pool.execute(insertQuery, [
                userId,
                JSON.stringify(resumeData),
                jobTitle || null,
                companyName || null,
                jdContent || null
            ]);

            console.log('新记录创建成功, ID:', result.insertId);
            res.json({
                success: true,
                message: '记录保存成功',
                data: { recordId: result.insertId }
            });
        }

    } catch (error) {
        console.error('保存记录失败:', error);
        res.status(500).json({
            success: false,
            message: '保存记录失败: ' + error.message
        });
    }
});

/**
 * 获取生成记录详情（用于继续编辑）
 * GET /api/generate/generation-record/:id
 */
router.get('/generation-record/:id', [
    authenticateToken
], async (req, res) => {
    const { pool } = require('../config/database');
    
    try {
        console.log('=== 获取生成记录详情API被调用 ===');
        
        const userId = req.user.id;
        const recordId = req.params.id;

        console.log('用户ID:', userId);
        console.log('记录ID:', recordId);

        const query = `
            SELECT 
                id,
                resume_data,
                job_title,
                company_name,
                jd_content,
                created_at,
                updated_at
            FROM resume_generations
            WHERE id = ? AND user_id = ?
        `;
        
        const [rows] = await pool.execute(query, [recordId, userId]);

        if (rows.length === 0) {
            console.log('记录不存在');
            return res.status(404).json({
                success: false,
                message: '记录不存在或无权限访问'
            });
        }

        const record = rows[0];
        console.log('记录获取成功');
        
        // resume_data 可能已经是对象（MySQL自动解析JSON类型）
        let resumeData = record.resume_data;
        if (typeof resumeData === 'string') {
            resumeData = JSON.parse(resumeData);
        }
        
        res.json({
            success: true,
            data: {
                recordId: record.id,
                resumeData: resumeData,
                jobTitle: record.job_title,
                companyName: record.company_name,
                jdContent: record.jd_content,
                createdAt: record.created_at,
                updatedAt: record.updated_at
            }
        });

    } catch (error) {
        console.error('获取记录失败:', error);
        res.status(500).json({
            success: false,
            message: '获取记录失败: ' + error.message
        });
    }
});

module.exports = router;
