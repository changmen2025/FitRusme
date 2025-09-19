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
            
            // 检查内容完整性
            const completenessCheck = this.checkContentCompleteness(originalResume, cleanedContent);
            
            console.log('简历优化完成');
            console.log('内容完整性检查:', completenessCheck);
            
            return {
                optimizedContent: cleanedContent,
                highlights: highlights,
                originalLength: originalResume.length,
                optimizedLength: cleanedContent.length,
                improvementRatio: this.calculateImprovementRatio(originalResume, cleanedContent),
                completenessCheck: completenessCheck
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

1. **严格保留全部内容**：
   - 必须保留用户简历的每一个工作经历、项目经验、技能点
   - 绝对不能删除、省略或简化任何原始内容
   - 所有工作经历的时间、公司、职位都必须完整保留
   - 所有项目经验、教育背景、技能列表都必须完整保留
   - 在原有内容基础上进行优化和增强，而不是删除

2. **内容完整性要求**：
   - 如果原始简历有5个工作经历，优化后也必须包含这5个工作经历
   - 如果原始简历有10个项目，优化后也必须包含这10个项目
   - 如果原始简历有20个技能点，优化后也必须包含这20个技能点
   - 不能因为内容过长而省略任何部分

3. **优化方式**：
   - 用更专业、更有力的词汇重新描述现有内容
   - 为现有工作经历增加量化指标和具体成果
   - 强化现有项目经验与目标岗位的关联性
   - 优化语言表达，使其更加专业和有力
   - 调整内容顺序，突出与岗位最相关的部分

4. **格式要求**：
   - 使用纯文本格式，不要使用markdown语法
   - 保持清晰的段落结构和层次
   - 确保所有原始信息都得到保留和优化

请直接输出优化后的完整简历内容，确保包含原始简历的所有信息，不要包含其他解释文字。`;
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
        if (optimizedContent.length > originalContent.length * 1.1) {
            highlights.push('增加了更多相关技能和项目经验描述');
        }
        
        if (optimizedContent.includes('负责') || optimizedContent.includes('主导') || optimizedContent.includes('管理')) {
            highlights.push('强化了领导力和管理经验');
        }
        
        if (optimizedContent.match(/\d+%|\d+万|\d+人|\d+年|\d+个|\d+项/g)) {
            highlights.push('增加了量化的工作成果');
        }
        
        if (optimizedContent.includes('优化') || optimizedContent.includes('提升') || optimizedContent.includes('改进')) {
            highlights.push('突出了优化和提升能力');
        }
        
        if (optimizedContent.includes('团队') || optimizedContent.includes('协作') || optimizedContent.includes('沟通')) {
            highlights.push('强调了团队协作能力');
        }
        
        if (optimizedContent.includes('AI') || optimizedContent.includes('人工智能') || optimizedContent.includes('机器学习')) {
            highlights.push('突出了AI相关技术能力');
        }
        
        if (optimizedContent.includes('产品') || optimizedContent.includes('产品经理') || optimizedContent.includes('产品设计')) {
            highlights.push('强化了产品管理相关经验');
        }
        
        if (optimizedContent.includes('数据分析') || optimizedContent.includes('数据驱动') || optimizedContent.includes('数据挖掘')) {
            highlights.push('强调了数据分析能力');
        }
        
        return highlights.length > 0 ? highlights.join('；') : '根据目标岗位要求优化了简历结构和内容表达';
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
            warnings: []
        };
        
        // 检查长度比例
        if (optimized.length < original.length * 0.7) {
            check.warnings.push('优化后内容长度显著减少，可能丢失了重要信息');
        }
        
        // 检查关键信息是否保留
        const originalCompanies = (original.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)/g) || []).length;
        const optimizedCompanies = (optimized.match(/[\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份)/g) || []).length;
        
        if (optimizedCompanies < originalCompanies * 0.8) {
            check.warnings.push('公司名称信息可能丢失');
        }
        
        // 检查时间信息
        const originalDates = (original.match(/\d{4}[.-]\d{1,2}[.-]\d{1,2}|\d{4}[.-]\d{1,2}|\d{4}/g) || []).length;
        const optimizedDates = (optimized.match(/\d{4}[.-]\d{1,2}[.-]\d{1,2}|\d{4}[.-]\d{1,2}|\d{4}/g) || []).length;
        
        if (optimizedDates < originalDates * 0.7) {
            check.warnings.push('时间信息可能丢失');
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
