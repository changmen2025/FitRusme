const DMXAPIClient = require('./dmxApiClient');

/**
 * 简历优化工具类
 * 使用AI优化简历内容，使其更匹配目标岗位
 */
class ResumeOptimizer {
    
    constructor() {
        this.dmxClient = new DMXAPIClient();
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
            
            console.log('简历优化完成');
            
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
        return `你是一位专业的简历优化专家，请根据目标岗位要求优化以下简历内容：

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

请按照以下要求优化简历：

1. **结构优化**：
   - 保持简历的基本结构（个人信息、教育背景、工作经历、技能等）
   - 调整内容顺序，突出与岗位最相关的部分
   - 确保格式清晰，层次分明

2. **内容优化**：
   - 突出与目标岗位匹配的技能和经验
   - 用更专业、更有力的词汇描述工作成果
   - 量化工作成果，用具体数字和指标
   - 删除与目标岗位无关的内容
   - 强化与岗位要求相关的项目经验

3. **语言优化**：
   - 使用主动语态，避免被动语态
   - 使用动词开头描述工作职责
   - 语言简洁有力，避免冗余
   - 专业术语使用准确

4. **匹配度提升**：
   - 在技能部分突出岗位要求的技术栈
   - 在工作经历中强调相关项目
   - 在项目经验中体现解决问题的能力
   - 体现对目标行业的理解

请直接输出优化后的完整简历内容，不要包含其他解释文字。`;
    }
    
    /**
     * 提取优化亮点
     * @param {string} optimizedContent - 优化后的内容
     * @param {string} originalContent - 原始内容
     * @returns {string} 优化亮点
     */
    extractOptimizationHighlights(optimizedContent, originalContent) {
        const highlights = [];
        
        // 分析内容变化
        if (optimizedContent.length > originalContent.length) {
            highlights.push('增加了更多相关技能和项目经验描述');
        }
        
        if (optimizedContent.includes('负责') || optimizedContent.includes('主导') || optimizedContent.includes('管理')) {
            highlights.push('强化了领导力和管理经验');
        }
        
        if (optimizedContent.match(/\d+%|\d+万|\d+人|\d+年/g)) {
            highlights.push('增加了量化的工作成果');
        }
        
        if (optimizedContent.includes('优化') || optimizedContent.includes('提升') || optimizedContent.includes('改进')) {
            highlights.push('突出了优化和提升能力');
        }
        
        if (optimizedContent.includes('团队') || optimizedContent.includes('协作') || optimizedContent.includes('沟通')) {
            highlights.push('强调了团队协作能力');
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
        
        // 确保内容长度合理
        if (cleanedContent.length < 100) {
            throw new Error('优化后的简历内容过短，可能存在问题');
        }
        
        if (cleanedContent.length > 10000) {
            cleanedContent = cleanedContent.substring(0, 10000) + '...';
        }
        
        return cleanedContent;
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
