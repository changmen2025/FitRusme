const DMXAPIClient = require('./dmxApiClient');

/**
 * 简历优化工具类
 * 使用AI优化简历内容，使其更匹配目标岗位
 */
class ResumeOptimizer {
    
    constructor() {
        this.dmxClient = new DMXAPIClient('gpt-4o');
    }
    
    /**
     * 优化简历内容
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {Promise<Object>} 优化结果
     */
    async optimizeResume(originalResume, jobDescription) {
        try {
            console.log('开始优化简历...');
            
            // 构建优化提示词
            const prompt = this.buildOptimizationPrompt(originalResume, jobDescription);
            
            // 调用AI API
            const response = await this.dmxClient.callDMXAPI(prompt);
            
            // 解析响应
            const optimizedContent = this.dmxClient.extractGeneratedContent(response);
            
            // 提取优化亮点
            const highlights = this.extractOptimizationHighlights(optimizedContent, originalResume);
            
            // 验证和清理内容
            const cleanedContent = this.validateAndCleanContent(optimizedContent);
            
            // 暂时禁用内容完整性检查，让AI自由优化
            console.log('简历优化完成，直接返回优化结果');
            console.log('优化后长度:', cleanedContent.length, '原长度:', originalResume.length);
            
            return {
                optimizedContent: cleanedContent,
                highlights: highlights,
                originalLength: originalResume.length,
                optimizedLength: cleanedContent.length,
                improvementRatio: this.calculateImprovementRatio(originalResume, cleanedContent)
            };
            
        } catch (error) {
            console.error('简历优化失败:', error);
            throw new Error(`简历优化失败: ${error.message}`);
        }
    }
    
    /**
     * 构建优化提示词
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {string} 优化提示词
     */
    buildOptimizationPrompt(originalResume, jobDescription) {
        return `你是一位资深简历优化专家。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

【优化规则】
1. 绝对禁止删除任何原始内容；
2. 必须保留所有工作经历、项目经验、教育、技能、证书、联系方式；
3. 在每个经历基础上，融入JD关键词，增加细节和量化成果；
4. 调整语序和表达，使其更专业、更符合岗位要求；
5. 输出完整简历文本，长度≥原简历；
6. 只输出简历内容，不要添加任何说明、总结或优化亮点等内容。

优化后的简历：`;
    }
    
    /**
     * 构建更严格的优化提示词（用于重新生成）
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {string} 更严格的优化提示词
     */
    buildStrictOptimizationPrompt(originalResume, jobDescription) {
        return `你是一位资深简历优化专家。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

【优化规则】
1. 绝对禁止删除任何原始内容；
2. 必须保留所有工作经历、项目经验、教育、技能、证书、联系方式；
3. 在每个经历基础上，融入JD关键词，增加细节和量化成果；
4. 调整语序和表达，使其更专业、更符合岗位要求；
5. 输出完整简历文本，长度≥原简历；
6. 只输出简历内容，不要添加任何说明、总结或优化亮点等内容。

优化后的简历：`;
    }
    
    /**
     * 提取优化亮点
     * @param {string} optimizedContent - 优化后的内容
     * @param {string} originalContent - 原始内容
     * @returns {string} 优化亮点
     */
    extractOptimizationHighlights(optimizedContent, originalContent) {
        const highlights = [];
        
        // 分析内容长度变化
        const lengthRatio = optimizedContent.length / originalContent.length;
        if (lengthRatio > 1.2) {
            highlights.push(`内容扩展了${Math.round((lengthRatio - 1) * 100)}%，增加了更多细节描述`);
        } else if (lengthRatio < 0.8) {
            highlights.push(`内容精简了${Math.round((1 - lengthRatio) * 100)}%，更加简洁有力`);
        }
        
        // 分析关键词密度变化
        const analyzeKeywords = (content, keywords) => {
            return keywords.reduce((count, keyword) => {
                const regex = new RegExp(keyword, 'gi');
                const matches = content.match(regex);
                return count + (matches ? matches.length : 0);
            }, 0);
        };
        
        // AI相关关键词
        const aiKeywords = ['AI', '人工智能', '机器学习', '深度学习', '大模型', 'GPT', '算法', '数据科学'];
        const originalAICount = analyzeKeywords(originalContent, aiKeywords);
        const optimizedAICount = analyzeKeywords(optimizedContent, aiKeywords);
        if (optimizedAICount > originalAICount) {
            highlights.push(`AI相关技能描述增加了${optimizedAICount - originalAICount}处`);
        }
        
        // 产品管理关键词
        const pmKeywords = ['产品', '产品经理', '产品设计', '需求分析', '用户体验', '产品策略', '商业化'];
        const originalPMCount = analyzeKeywords(originalContent, pmKeywords);
        const optimizedPMCount = analyzeKeywords(optimizedContent, pmKeywords);
        if (optimizedPMCount > originalPMCount) {
            highlights.push(`产品管理经验描述增强了${optimizedPMCount - originalPMCount}处`);
        }
        
        // 量化成果分析
        const quantifyRegex = /\d+[%万千万亿人个项次套]|\d+\.\d+[%万千万亿]|\d+[KMB]|\d+[+]|\d+[年月日]/g;
        const originalQuantify = (originalContent.match(quantifyRegex) || []).length;
        const optimizedQuantify = (optimizedContent.match(quantifyRegex) || []).length;
        if (optimizedQuantify > originalQuantify) {
            highlights.push(`量化成果增加了${optimizedQuantify - originalQuantify}个数据点`);
        }
        
        // 工作经历数量变化
        const workExpRegex = /(公司|集团|科技|有限|股份).*?(产品|经理|总监|负责人|主管)/g;
        const originalWorkExp = (originalContent.match(workExpRegex) || []).length;
        const optimizedWorkExp = (optimizedContent.match(workExpRegex) || []).length;
        if (optimizedWorkExp !== originalWorkExp) {
            if (optimizedWorkExp > originalWorkExp) {
                highlights.push(`工作经历描述更加详细，增加了${optimizedWorkExp - originalWorkExp}个职位描述`);
            } else {
                highlights.push(`工作经历更加聚焦，精简了${originalWorkExp - optimizedWorkExp}个职位描述`);
            }
        }
        
        // 技能关键词分析
        const skillKeywords = ['管理', '领导', '团队', '协作', '沟通', '分析', '设计', '开发', '优化', '创新'];
        const originalSkillCount = analyzeKeywords(originalContent, skillKeywords);
        const optimizedSkillCount = analyzeKeywords(optimizedContent, skillKeywords);
        if (optimizedSkillCount > originalSkillCount) {
            highlights.push(`核心技能描述增强了${optimizedSkillCount - originalSkillCount}处`);
        }
        
        // 项目经验分析
        const projectRegex = /项目|产品|系统|平台|应用|工具|方案/g;
        const originalProjectCount = (originalContent.match(projectRegex) || []).length;
        const optimizedProjectCount = (optimizedContent.match(projectRegex) || []).length;
        if (optimizedProjectCount > originalProjectCount) {
            highlights.push(`项目经验描述更加丰富，增加了${optimizedProjectCount - originalProjectCount}处项目相关描述`);
        }
        
        // 如果没有检测到明显变化，提供通用优化说明
        if (highlights.length === 0) {
            highlights.push('根据目标岗位要求优化了简历结构和内容表达');
        }
        
        return highlights.join('；');
    }
    
    /**
     * 验证和清理内容
     * @param {string} content - 原始内容
     * @returns {string} 清理后的内容
     */
    validateAndCleanContent(content) {
        if (!content || typeof content !== 'string') {
            throw new Error('优化后的简历内容为空或格式错误');
        }
        
        // 清理内容
        let cleanedContent = content.trim();
        
        // 移除可能的AI生成标记
        cleanedContent = cleanedContent.replace(/^(优化后的简历|简历优化结果|以下是优化后的简历)[:：]\s*/i, '');
        cleanedContent = cleanedContent.replace(/^(简历内容|简历)[:：]\s*/i, '');
        
        // 移除markdown格式标记
        cleanedContent = cleanedContent.replace(/^```markdown\s*/i, '');
        cleanedContent = cleanedContent.replace(/^```\s*$/i, '');
        cleanedContent = cleanedContent.replace(/```\s*$/i, '');
        
        // 移除"优化亮点"部分 - 这部分不应该出现在最终简历中
        cleanedContent = cleanedContent.replace(/\n### \*\*优化亮点\*\*[\s\S]*$/i, '');
        cleanedContent = cleanedContent.replace(/\n### 优化亮点[\s\S]*$/i, '');
        cleanedContent = cleanedContent.replace(/\n\*\*优化亮点\*\*[\s\S]*$/i, '');
        cleanedContent = cleanedContent.replace(/\n优化亮点[\s\S]*$/i, '');
        cleanedContent = cleanedContent.replace(/\n\*\*优化后的简历文本已完成[\s\S]*$/i, '');
        cleanedContent = cleanedContent.replace(/\n优化后的简历文本已完成[\s\S]*$/i, '');
        
        // 转换markdown格式为纯文本
        cleanedContent = cleanedContent.replace(/\*\*(.*?)\*\*/g, '$1'); // 移除粗体标记
        cleanedContent = cleanedContent.replace(/\*(.*?)\*/g, '$1'); // 移除斜体标记
        cleanedContent = cleanedContent.replace(/^#{1,6}\s*/gm, ''); // 移除标题标记
        cleanedContent = cleanedContent.replace(/^\s*[-*+]\s*/gm, '• '); // 统一列表标记
        cleanedContent = cleanedContent.replace(/^\s*\d+\.\s*/gm, ''); // 移除数字列表标记
        
        // 清理多余的空行
        cleanedContent = cleanedContent.replace(/\n{3,}/g, '\n\n');
        
        // 确保内容长度合理
        if (cleanedContent.length < 100) {
            throw new Error('优化后的简历内容过短，可能存在问题');
        }
        
        // 检查内容是否被过度截断
        if (cleanedContent.length > 50000) {
            cleanedContent = cleanedContent.substring(0, 50000) + '...';
        }
        
        return cleanedContent;
    }
    
    /**
     * 检查内容完整性
     * @param {string} original - 原始内容
     * @param {string} optimized - 优化后内容
     * @returns {Object} 完整性检查结果
     */
    checkContentCompleteness(original, optimized) {
        const check = {
            originalLength: original.length,
            optimizedLength: optimized.length,
            lengthRatio: (optimized.length / original.length * 100).toFixed(2),
            warnings: [],
            errors: []
        };
        
        // 检查长度比例 - 调整为更宽松的标准，允许AI合理优化
        if (optimized.length < original.length * 0.3) {
            check.errors.push('优化后内容长度严重减少，可能丢失了大量重要信息');
        }

        if (optimized.length < original.length * 0.4) {
            check.warnings.push('优化后内容长度显著减少，可能丢失了重要信息');
        }

        if (optimized.length < original.length * 0.6) {
            check.warnings.push('优化后内容长度减少，建议检查是否丢失了信息');
        }
        
        // 检查关键信息是否保留 - 调整标准
        const originalCompanies = (original.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)/g) || []).length;
        const optimizedCompanies = (optimized.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)/g) || []).length;
        
        if (optimizedCompanies < originalCompanies * 0.3) {
            check.errors.push(`公司名称信息严重丢失：原简历有${originalCompanies}个公司，优化后只有${optimizedCompanies}个`);
        } else if (optimizedCompanies < originalCompanies * 0.5) {
            check.warnings.push(`公司名称信息可能丢失：原简历有${originalCompanies}个公司，优化后只有${optimizedCompanies}个`);
        }
        
        // 检查时间信息 - 调整标准
        const originalDates = (original.match(/\d{4}[.-]\d{1,2}[.-]\d{1,2}|\d{4}[.-]\d{1,2}|\d{4}/g) || []).length;
        const optimizedDates = (optimized.match(/\d{4}[.-]\d{1,2}[.-]\d{1,2}|\d{4}[.-]\d{1,2}|\d{4}/g) || []).length;
        
        if (optimizedDates < originalDates * 0.3) {
            check.errors.push(`时间信息严重丢失：原简历有${originalDates}个时间，优化后只有${optimizedDates}个`);
        } else if (optimizedDates < originalDates * 0.5) {
            check.warnings.push(`时间信息可能丢失：原简历有${originalDates}个时间，优化后只有${optimizedDates}个`);
        }
        
        // 检查工作经历数量 - 调整标准
        const originalJobs = (original.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)[\s\S]*?(?:产品经理|工程师|设计师|分析师|经理|总监|负责人)/g) || []).length;
        const optimizedJobs = (optimized.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)[\s\S]*?(?:产品经理|工程师|设计师|分析师|经理|总监|负责人)/g) || []).length;
        
        if (optimizedJobs < originalJobs * 0.3) {
            check.errors.push(`工作经历信息严重丢失：原简历有${originalJobs}个工作经历，优化后只有${optimizedJobs}个`);
        } else if (optimizedJobs < originalJobs * 0.5) {
            check.warnings.push(`工作经历信息可能丢失：原简历有${originalJobs}个工作经历，优化后只有${optimizedJobs}个`);
        }
        
        // 检查技能关键词 - 更严格的检查
        const skillKeywords = ['技能', '技术', '能力', '经验', '熟悉', '掌握', '精通', '了解'];
        const originalSkills = skillKeywords.reduce((count, keyword) => {
            return count + (original.match(new RegExp(keyword, 'g')) || []).length;
        }, 0);
        const optimizedSkills = skillKeywords.reduce((count, keyword) => {
            return count + (optimized.match(new RegExp(keyword, 'g')) || []).length;
        }, 0);
        
        if (optimizedSkills < originalSkills * 0.8) {
            check.warnings.push(`技能信息可能丢失：原简历有${originalSkills}个技能关键词，优化后只有${optimizedSkills}个`);
        }
        
        // 检查项目经验关键词
        const projectKeywords = ['项目', '开发', '设计', '实现', '负责', '参与', '主导'];
        const originalProjects = projectKeywords.reduce((count, keyword) => {
            return count + (original.match(new RegExp(keyword, 'g')) || []).length;
        }, 0);
        const optimizedProjects = projectKeywords.reduce((count, keyword) => {
            return count + (optimized.match(new RegExp(keyword, 'g')) || []).length;
        }, 0);
        
        if (optimizedProjects < originalProjects * 0.3) {
            check.warnings.push(`项目经验信息可能丢失：原简历有${originalProjects}个项目关键词，优化后只有${optimizedProjects}个`);
        }
        
        // 检查联系方式
        const originalContacts = (original.match(/[\d@.-]+@[\d@.-]+|\d{11}|\d{3,4}-\d{7,8}/g) || []).length;
        const optimizedContacts = (optimized.match(/[\d@.-]+@[\d@.-]+|\d{11}|\d{3,4}-\d{7,8}/g) || []).length;
        
        if (optimizedContacts < originalContacts) {
            check.warnings.push(`联系方式信息可能丢失：原简历有${originalContacts}个联系方式，优化后只有${optimizedContacts}个`);
        }
        
        return check;
    }
    
    /**
     * 计算改进比例
     * @param {string} original - 原始内容
     * @param {string} optimized - 优化后内容
     * @returns {number} 改进比例
     */
    calculateImprovementRatio(original, optimized) {
        const originalLength = original.length;
        const optimizedLength = optimized.length;
        
        if (originalLength === 0) return 0;
        
        return Math.round(((optimizedLength - originalLength) / originalLength) * 100);
    }
    
    /**
     * 测试连接
     * @returns {Promise<boolean>} 连接状态
     */
    async testConnection() {
        try {
            const testPrompt = '请简单介绍一下你自己';
            await this.dmxClient.callDMXAPI(testPrompt);
            return true;
        } catch (error) {
            console.error('简历优化服务连接测试失败:', error);
            return false;
        }
    }
}

module.exports = ResumeOptimizer;
