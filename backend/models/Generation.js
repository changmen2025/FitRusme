const { pool } = require('../config/database');

/**
 * 岗位信息模型
 */
class JobPosition {
    /**
     * 创建岗位信息
     * @param {Object} data - 岗位信息数据
     * @returns {Promise<Object>} 创建的岗位信息
     */
    static async create(data) {
        const {
            userId,
            jobTitle,
            companyName,
            companyIndustry,
            jobLocation,
            salaryRange,
            jobDescription,
            jobRequirements,
            jobResponsibilities,
            experienceLevel,
            educationLevel,
            skillsRequired,
            benefits,
            inputType = 'text',
            sourceFileUrl
        } = data;

        console.log('JobPosition.create 接收到的数据:', {
            userId,
            jobTitle,
            companyName,
            jobDescription: jobDescription ? jobDescription.substring(0, 100) + '...' : null
        });

        const query = `
            INSERT INTO job_positions (
                user_id, job_title, company_name, company_industry,
                job_location, salary_range, job_description, job_requirements,
                job_responsibilities, experience_level, education_level,
                skills_required, benefits, input_type, source_file_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            userId, 
            jobTitle || '岗位描述', 
            companyName || '目标公司', 
            companyIndustry || null,
            jobLocation || null, 
            salaryRange || null, 
            jobDescription, 
            jobRequirements || null,
            jobResponsibilities || null, 
            experienceLevel || null, 
            educationLevel || null,
            skillsRequired ? JSON.stringify(skillsRequired) : null,
            benefits || null, 
            inputType, 
            sourceFileUrl || null
        ];

        console.log('JobPosition.create 准备插入的值:', {
            jobTitle: values[1],
            companyName: values[2],
            jobDescription: values[6] ? values[6].substring(0, 100) + '...' : null
        });

        const [result] = await pool.execute(query, values);
        console.log('JobPosition.create 插入结果:', result);
        
        const createdRecord = await JobPosition.findById(result.insertId);
        console.log('JobPosition.create 创建后的记录:', {
            id: createdRecord.id,
            jobTitle: createdRecord.job_title,
            companyName: createdRecord.company_name
        });
        
        return createdRecord;
    }

    /**
     * 根据ID查找岗位信息
     * @param {number} id - 岗位ID
     * @returns {Promise<Object|null>} 岗位信息
     */
    static async findById(id) {
        const query = 'SELECT * FROM job_positions WHERE id = ?';
        const [rows] = await pool.execute(query, [id]);
        
        if (rows.length === 0) return null;
        
        const jobPosition = rows[0];
        if (jobPosition.skills_required) {
            jobPosition.skills_required = JSON.parse(jobPosition.skills_required);
        }
        
        return jobPosition;
    }
}

/**
 * 简历模型
 */
class Resume {
    /**
     * 创建简历记录
     * @param {Object} data - 简历数据
     * @returns {Promise<Object>} 创建的简历记录
     */
    static async create(data) {
        const {
            userId,
            originalFilename,
            fileType,
            fileSize,
            fileUrl,
            resumeContent,
            parsedData,
            parsingStatus = 'pending',
            parsingErrorMessage,
            isDefault = false
        } = data;

        const query = `
            INSERT INTO resumes (
                user_id, original_filename, file_type, file_size,
                file_url, resume_content, parsed_data, parsing_status,
                parsing_error_message, is_default
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            userId, originalFilename, fileType, fileSize,
            fileUrl, resumeContent,
            parsedData ? JSON.stringify(parsedData) : null,
            parsingStatus, parsingErrorMessage, isDefault
        ];

        const [result] = await pool.execute(query, values);
        return await Resume.findById(result.insertId);
    }

    /**
     * 根据ID查找简历
     * @param {number} id - 简历ID
     * @returns {Promise<Object|null>} 简历信息
     */
    static async findById(id) {
        const query = 'SELECT * FROM resumes WHERE id = ?';
        const [rows] = await pool.execute(query, [id]);
        
        if (rows.length === 0) return null;
        
        const resume = rows[0];
        if (resume.parsed_data) {
            resume.parsed_data = JSON.parse(resume.parsed_data);
        }
        
        return resume;
    }
}

/**
 * 求职话术生成记录模型
 */
class CoverLetterGeneration {
    /**
     * 创建求职话术生成记录
     * @param {Object} data - 生成记录数据
     * @returns {Promise<Object>} 创建的生成记录
     */
    static async create(data) {
        const {
            userId,
            jobPositionId = null,
            resumeId = null,
            originalResumeContent = '',
            jobDescription = '',
            aiModel = 'gpt-5',
            status = 'pending'
        } = data;

        const query = `
            INSERT INTO cover_letter_generations (
                user_id, job_position_id, resume_id, original_resume_content,
                job_description, ai_model, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            userId || null, 
            jobPositionId || null, 
            resumeId || null, 
            originalResumeContent || '',
            jobDescription || '', 
            aiModel || 'gpt-5', 
            status || 'pending'
        ];

        const [result] = await pool.execute(query, values);
        return await CoverLetterGeneration.findById(result.insertId);
    }

    /**
     * 根据ID查找生成记录
     * @param {number} id - 生成记录ID
     * @returns {Promise<Object|null>} 生成记录
     */
    static async findById(id) {
        const query = 'SELECT * FROM cover_letter_generations WHERE id = ?';
        const [rows] = await pool.execute(query, [id]);
        return rows.length > 0 ? rows[0] : null;
    }

    /**
     * 更新生成记录状态和结果
     * @param {number} id - 生成记录ID
     * @param {Object} updateData - 更新数据
     * @returns {Promise<boolean>} 更新结果
     */
    static async updateStatus(id, updateData) {
        const {
            status,
            coverLetterContent,
            wordCount,
            aiTokensUsed,
            processingTimeSeconds,
            errorMessage
        } = updateData;

        const query = `
            UPDATE cover_letter_generations 
            SET status = ?, 
                cover_letter_content = ?, 
                word_count = ?,
                ai_tokens_used = ?,
                processing_time_seconds = ?,
                error_message = ?,
                completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END
            WHERE id = ?
        `;

        const values = [
            status || 'failed', 
            coverLetterContent || null, 
            wordCount || null,
            aiTokensUsed || null, 
            processingTimeSeconds || null, 
            errorMessage || null,
            status || 'failed', 
            id
        ];

        const [result] = await pool.execute(query, values);
        return result.affectedRows > 0;
    }

    /**
     * 根据用户ID查找生成记录列表
     * @param {number} userId - 用户ID
     * @param {number} limit - 限制数量
     * @param {number} offset - 偏移量
     * @returns {Promise<Array>} 生成记录列表
     */
    static async findByUserId(userId, limit = 10, offset = 0) {
        const query = `
            SELECT 
                clg.*, 
                COALESCE(clg.job_title, jp.job_title) as job_title, 
                COALESCE(clg.company_name, jp.company_name) as company_name, 
                r.original_filename
            FROM cover_letter_generations clg
            LEFT JOIN job_positions jp ON clg.job_position_id = jp.id
            LEFT JOIN resumes r ON clg.resume_id = r.id
            WHERE clg.user_id = ?
            ORDER BY clg.created_at DESC
            LIMIT ? OFFSET ?
        `;
        const [rows] = await pool.execute(query, [userId, limit, offset]);
        return rows;
    }

    /**
     * 增加复制次数
     * @param {number} id - 生成记录ID
     * @returns {Promise<boolean>} 更新结果
     */
    static async incrementCopyCount(id) {
        const query = `
            UPDATE cover_letter_generations 
            SET copy_count = copy_count + 1, 
                last_copied_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        const [result] = await pool.execute(query, [id]);
        return result.affectedRows > 0;
    }

    /**
     * 切换收藏状态
     * @param {number} id - 生成记录ID
     * @param {boolean} isFavorited - 是否收藏
     * @returns {Promise<boolean>} 更新结果
     */
    static async toggleFavorite(id, isFavorited) {
        const query = 'UPDATE cover_letter_generations SET is_favorited = ? WHERE id = ?';
        const [result] = await pool.execute(query, [isFavorited, id]);
        return result.affectedRows > 0;
    }
}

/**
 * AI使用统计模型
 */
class AIUsageStats {
    /**
     * 记录AI使用统计
     * @param {Object} data - 统计数据
     * @returns {Promise<Object>} 创建的统计记录
     */
    static async create(data) {
        const {
            userId,
            generationId,
            generationType,
            modelName,
            promptTokens = 0,
            completionTokens = 0,
            totalTokens = 0,
            costAmount = 0,
            processingTimeMs = 0
        } = data;

        const query = `
            INSERT INTO ai_usage_stats (
                user_id, generation_id, generation_type, model_name,
                prompt_tokens, completion_tokens, total_tokens,
                cost_amount, processing_time_ms, request_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE())
        `;

        const values = [
            userId, generationId, generationType, modelName,
            promptTokens, completionTokens, totalTokens,
            costAmount, processingTimeMs
        ];

        const [result] = await pool.execute(query, values);
        return { id: result.insertId };
    }
}

/**
 * 系统配置模型
 */
class SystemConfig {
    /**
     * 获取系统配置
     * @param {string} key - 配置键
     * @returns {Promise<any>} 配置值
     */
    static async get(key) {
        const query = 'SELECT config_value, config_type FROM system_configs WHERE config_key = ? AND is_active = TRUE';
        const [rows] = await pool.execute(query, [key]);
        
        if (rows.length === 0) return null;
        
        const { config_value, config_type } = rows[0];
        
        switch (config_type) {
            case 'number':
                return parseInt(config_value);
            case 'boolean':
                return config_value === 'true';
            case 'json':
                return JSON.parse(config_value);
            default:
                return config_value;
        }
    }
}

/**
 * 简历生成记录模型
 */
class ResumeGeneration {
    /**
     * 创建简历生成记录
     * @param {Object} data - 简历生成数据
     * @returns {Promise<Object>} 创建的简历生成记录
     */
    static async create(data) {
        const {
            userId,
            jobPositionId,
            resumeId,
            originalResumeContent,
            jobDescription,
            aiModel = 'gpt-5',
            status = 'pending'
        } = data;

        const query = `
            INSERT INTO resume_generations (
                user_id, job_position_id, resume_id, status,
                original_resume_content, job_description, ai_model
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            userId,
            jobPositionId,
            resumeId,
            status,
            originalResumeContent || '',
            jobDescription || '',
            aiModel
        ];

        try {
            const [result] = await pool.execute(query, values);
            return { id: result.insertId, ...data };
        } catch (error) {
            console.error('创建简历生成记录失败:', error);
            throw new Error(`创建简历生成记录失败: ${error.message}`);
        }
    }

    /**
     * 更新简历生成状态
     * @param {number} id - 记录ID
     * @param {Object} updateData - 更新数据
     * @returns {Promise<boolean>} 更新结果
     */
    static async updateStatus(id, updateData) {
        const {
            status,
            optimizedResumeContent,
            optimizationHighlights,
            optimizedResumePdfUrl,
            optimizedResumeWordUrl,
            aiTokensUsed,
            processingTimeSeconds,
            errorMessage,
            completedAt
        } = updateData;

        const query = `
            UPDATE resume_generations SET
                status = ?,
                optimized_resume_content = ?,
                optimization_highlights = ?,
                optimized_resume_pdf_url = ?,
                optimized_resume_word_url = ?,
                ai_tokens_used = ?,
                processing_time_seconds = ?,
                error_message = ?,
                completed_at = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;

        const values = [
            status,
            optimizedResumeContent || null,
            optimizationHighlights || null,
            optimizedResumePdfUrl || null,
            optimizedResumeWordUrl || null,
            aiTokensUsed || null,
            processingTimeSeconds || null,
            errorMessage || null,
            completedAt || null,
            id
        ];

        try {
            const [result] = await pool.execute(query, values);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('更新简历生成状态失败:', error);
            throw new Error(`更新简历生成状态失败: ${error.message}`);
        }
    }

    /**
     * 获取用户的简历生成记录
     * @param {number} userId - 用户ID
     * @param {number} limit - 限制数量
     * @param {number} offset - 偏移量
     * @returns {Promise<Array>} 简历生成记录列表
     */
    static async getByUserId(userId, limit = 20, offset = 0) {
        // 确保参数是整数
        userId = parseInt(userId);
        limit = parseInt(limit);
        offset = parseInt(offset);
        
        console.log('ResumeGeneration.getByUserId 参数:', { userId, limit, offset });
        
        const query = `
            SELECT 
                rg.*, 
                COALESCE(rg.job_title, jp.job_title) as job_title, 
                COALESCE(rg.company_name, jp.company_name) as company_name, 
                r.original_filename
            FROM resume_generations rg
            LEFT JOIN job_positions jp ON rg.job_position_id = jp.id
            LEFT JOIN resumes r ON rg.resume_id = r.id
            WHERE rg.user_id = ${userId}
            ORDER BY rg.created_at DESC
            LIMIT ${limit} OFFSET ${offset}
        `;

        try {
            console.log('执行SQL查询:', query);
            const [rows] = await pool.execute(query);
            console.log('查询结果数量:', rows.length);
            return rows;
        } catch (error) {
            console.error('获取简历生成记录失败:', error);
            throw new Error(`获取简历生成记录失败: ${error.message}`);
        }
    }

    /**
     * 根据ID获取简历生成记录
     * @param {number} id - 记录ID
     * @returns {Promise<Object|null>} 简历生成记录
     */
    static async getById(id) {
        const query = `
            SELECT 
                rg.*,
                COALESCE(rg.job_title, jp.job_title) as job_title,
                COALESCE(rg.company_name, jp.company_name) as company_name,
                r.original_filename
            FROM resume_generations rg
            LEFT JOIN job_positions jp ON rg.job_position_id = jp.id
            LEFT JOIN resumes r ON rg.resume_id = r.id
            WHERE rg.id = ?
        `;

        try {
            const [rows] = await pool.execute(query, [id]);
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error('获取简历生成记录失败:', error);
            throw new Error(`获取简历生成记录失败: ${error.message}`);
        }
    }

    /**
     * 增加下载次数
     * @param {number} id - 记录ID
     * @returns {Promise<boolean>} 更新结果
     */
    static async incrementDownloadCount(id) {
        const query = `
            UPDATE resume_generations SET
                download_count = download_count + 1,
                last_downloaded_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;

        try {
            const [result] = await pool.execute(query, [id]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('增加下载次数失败:', error);
            throw new Error(`增加下载次数失败: ${error.message}`);
        }
    }

    /**
     * 切换收藏状态
     * @param {number} id - 记录ID
     * @returns {Promise<boolean>} 更新结果
     */
    static async toggleFavorite(id) {
        const query = `
            UPDATE resume_generations SET
                is_favorited = NOT is_favorited,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;

        try {
            const [result] = await pool.execute(query, [id]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('切换收藏状态失败:', error);
            throw new Error(`切换收藏状态失败: ${error.message}`);
        }
    }

    /**
     * 根据ID删除简历生成记录
     * @param {number} id - 记录ID
     * @returns {Promise<boolean>} 删除结果
     */
    static async deleteById(id) {
        const query = `DELETE FROM resume_generations WHERE id = ?`;

        try {
            const [result] = await pool.execute(query, [id]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('删除简历生成记录失败:', error);
            throw new Error(`删除简历生成记录失败: ${error.message}`);
        }
    }
}

module.exports = {
    JobPosition,
    Resume,
    CoverLetterGeneration,
    ResumeGeneration,
    AIUsageStats,
    SystemConfig
};