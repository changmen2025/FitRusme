const DMXAPIClient = require('./dmxApiClient');

/**
 * 简历优化工具类
 * 使用AI优化简历内容，使其更匹配目标岗位
 * 采用一次性调用的方式进行优化
 */
class ResumeOptimizer {
    
    constructor() {
        this.dmxClient = new DMXAPIClient('gpt-5');
    }
    
    /**
     * 一次性优化简历内容
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {Promise<Object>} 优化结果
     */
    async optimizeResume(originalResume, jobDescription) {
        try {
            console.log('开始一次性简历优化...');
            
            // 构建优化提示词
            const prompt = this.buildOptimizationPrompt(originalResume, jobDescription);
            
            // 调用AI进行一次性优化
            const response = await this.dmxClient.callDMXAPI(prompt);
            const optimizedContent = this.dmxClient.extractGeneratedContent(response);
            
            // 验证和清理内容
            const cleanedContent = this.validateAndCleanContent(optimizedContent);
            
            // 提取优化亮点
            const highlights = this.extractOptimizationHighlights(cleanedContent, originalResume);
            
            console.log('一次性简历优化完成');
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
        return `你是专业的简历优化专家。根据目标岗位要求优化简历，严格遵守内容完整性和格式规范原则。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

【🚨 简历结构要求 - 必须按以下顺序排列 🚨】
1. 个人信息
2. 个人优势
3. 工作经历
4. 项目经历
5. 教育经历
6. 资格证书

【🚨 优化范围限制 - 只优化以下3个板块 🚨】
1. 个人优势 - 可以进行优化
2. 工作经历中的工作内容部分 - 可以进行优化（保留公司名称、时间、职位不变）
3. 项目经历中的项目描述内容 - 可以进行优化（保留项目名称、时间不变）

【其他板块限制】
- 个人信息：完全不动
- 工作经历中的公司名称、时间、职位：完全不动
- 项目经历中的项目名称、时间：完全不动
- 教育经历：完全不动
- 资格证书：完全不动

【核心要求】
1. 绝对禁止删除任何内容，必须保留原始简历的100%信息
2. 保持工作经历、项目经验、教育背景、证书的数量和基本信息不变
3. 只对允许优化的3个板块进行增强优化
4. 禁止添加任何说明性文字、注释或解释

【格式规范要求】
1. 保持原始的时间格式完整性：
   - 工作时间、项目时间必须完整保留，如"2017.10-2019.03"不能变成"10-2019.03"
   - 所有年份、月份、日期信息都必须完整保留
   - 时间格式保持一致，不要改变原有的时间表达方式

2. 保持句子完整性：
   - 不要在不合适的位置换行，确保每个句子都是完整的
   - 工作职责描述应该保持连贯性，不要被意外换行打断
   - 项目描述应该保持段落完整性

3. 严格按指定顺序排列各个板块：
   - 必须严格按照：个人信息 → 个人优势 → 工作经历 → 项目经历 → 教育经历 → 资格证书的顺序

【优化策略（仅针对允许优化的板块）】
- 融入岗位关键词重新描述个人优势
- 为工作内容增加量化指标和具体成果
- 为项目描述增加技术细节和成果
- 使用更专业的表达方式
- 强化与岗位要求相关的技能经验

【输出要求】
直接输出优化后的完整简历内容，确保：
- 包含原始简历100%的信息，一个字都不能少
- 严格按照指定的6个板块顺序排列
- 只对3个允许的板块进行优化，其他板块完全不动
- 不包含任何说明性文字、注释、解释或概述
- 不包含"岗位匹配强化"、"补充说明"、"与岗位相关"等说明性标题
- 直接输出简历内容，就像真实的简历一样
- 特别注意保持时间格式的完整性和句子的连贯性

优化后的简历：`;
    }
    
    /**
     * 构建更严格的优化提示词（用于重新生成）
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {string} 更严格的优化提示词
     */
    buildStrictOptimizationPrompt(originalResume, jobDescription) {
        return `你是一位专业的简历优化专家。请根据目标岗位要求优化以下简历内容，但必须严格遵守内容完整性和格式规范原则。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

【🚨 简历结构要求 - 必须按以下顺序排列 🚨】
1. 个人信息
2. 个人优势
3. 工作经历
4. 项目经历
5. 教育经历
6. 资格证书

【🚨 优化范围限制 - 只优化以下3个板块 🚨】
1. 个人优势 - 可以进行优化
2. 工作经历中的工作内容部分 - 可以进行优化（保留公司名称、时间、职位不变）
3. 项目经历中的项目描述内容 - 可以进行优化（保留项目名称、时间不变）

【其他板块限制】
- 个人信息：完全不动
- 工作经历中的公司名称、时间、职位：完全不动
- 项目经历中的项目名称、时间：完全不动
- 教育经历：完全不动
- 资格证书：完全不动

【🚨 极其重要的要求 - 必须严格遵守 🚨】

1. **绝对禁止删除任何内容**：
   - 原始简历中的每一个字都必须保留
   - 不能删除任何工作经历、项目经验、技能点
   - 不能删除任何公司名称、时间、职位信息
   - 不能删除任何教育背景、证书、技能列表
   - 不能删除任何联系方式、个人信息
   - 不能删除任何项目描述、工作职责
   - 每个工作经历都必须完整保留，包括公司名称、时间、职位、工作内容、业绩等
   - 如果原简历有9个工作经历，优化后也必须有9个工作经历

2. **格式规范要求**：
   - 保持原始的时间格式完整性：
     * 工作经历时间必须完整保留，如"2017.10-2019.03"不能变成"10-2019.03"
     * 所有年份、月份、日期信息都必须完整保留
     * 时间格式保持一致，不要改变原有的时间表达方式
   
   - 保持句子完整性：
     * 不要在不合适的位置换行，确保每个句子都是完整的
     * 工作职责描述应该保持连贯性，不要被意外换行打断
     * 项目描述应该保持段落完整性
   
   - 严格按指定顺序排列各个板块：
     * 必须严格按照：个人信息 → 个人优势 → 工作经历 → 项目经历 → 教育经历 → 资格证书的顺序
     * 每个工作经历的格式要统一：公司名称、时间、职位、工作内容
     * 每个项目经历的格式要统一：项目名称、时间、项目描述

3. 内容完整性检查：
   - 优化后的简历必须包含原始简历的所有信息
   - 优化后的简历长度应该与原简历相当或更长
   - 如果原简历有10个工作经历，优化后也必须有10个
   - 如果原简历有5个项目经验，优化后也必须有5个
   - 如果原简历有20个技能点，优化后也必须有20个
   - 每个工作经历的内容都必须完整保留，不能出现空白或缺失

4. **优化策略（仅针对允许优化的3个板块）**：
   - 融入岗位关键词重新描述个人优势
   - 为工作内容增加量化指标和具体成果
   - 为项目描述增加技术细节和成果
   - 强化与岗位要求相关的技能经验
   - 用更专业的词汇重新表达允许优化的内容
   - 其他板块完全保持原样

5. **格式要求**：
   - 使用纯文本格式
   - 保持清晰的段落结构
   - 确保所有原始信息都得到保留和增强
   - 严格按照指定的6个板块顺序排列
   - 禁止添加任何说明性文字、注释或解释

【输出要求】
请直接输出优化后的完整简历内容，确保：
- 包含原始简历的100%信息，一个字都不能少
- 严格按照指定的6个板块顺序排列：个人信息 → 个人优势 → 工作经历 → 项目经历 → 教育经历 → 资格证书
- 只对3个允许的板块进行优化，其他板块完全不动
- 内容长度与原简历相当或更长（建议增加20-50%的内容）
- 不包含任何解释文字、说明性内容或注释
- 保持专业和完整的简历格式
- 所有原始的工作经历、项目经验、教育背景、证书都必须保留
- 不包含"岗位匹配强化"、"补充说明"、"与岗位相关"等说明性标题
- 直接输出简历内容，就像真实的简历一样
- 特别注意保持时间格式的完整性和句子的连贯性

【重要提醒】
如果你删除了任何原始内容，这个优化就是失败的。你的任务是增强和优化，而不是精简。请确保优化后的简历比原简历更丰富、更详细、更匹配目标岗位，但不包含任何说明性文字。特别注意不要丢失时间信息中的年份，不要在不合适的位置换行。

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
        
        // 修复格式问题
        cleanedContent = this.fixFormattingIssues(cleanedContent);
        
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
     * 修复格式问题
     * @param {string} content - 原始内容
     * @returns {string} 修复后的内容
     */
    fixFormattingIssues(content) {
        let fixedContent = content;
        
        // 修复时间格式问题 - 确保年份完整
        // 匹配类似 "10-2019.03" 的模式，补全为 "2017.10-2019.03"
        fixedContent = fixedContent.replace(/(\d{1,2})\.(\d{1,2})-(\d{4})\.(\d{1,2})/g, (match, month, day, endYear, endMonth) => {
            // 如果开始时间没有年份，尝试从上下文推断
            // 这里假设是最近几年的工作经历
            const currentYear = new Date().getFullYear();
            const startYear = endYear - 2; // 假设工作经历为2年
            return `${startYear}.${month}.${day}-${endYear}.${endMonth}`;
        });
        
        // 修复不合理的换行 - 将句子中间的换行合并
        // 匹配以句号、逗号、分号等结尾的行，如果下一行不是新段落开始，则合并
        fixedContent = fixedContent.replace(/([。，；：])\s*\n\s*([^•\n\s])/g, '$1$2');
        
        // 修复工作经历中的不合理换行
        // 匹配工作职责描述中的换行，确保句子完整性
        fixedContent = fixedContent.replace(/([^。！？])\s*\n\s*([^•\n\s\d]{2,})/g, (match, p1, p2) => {
            // 如果下一行看起来是句子的一部分，则合并
            if (p2.length > 10 && !p2.match(/^[A-Z]/)) {
                return p1 + ' ' + p2;
            }
            return match;
        });
        
        // 确保工作经历时间格式的完整性
        // 匹配 "公司名称 时间 职位" 的模式
        fixedContent = fixedContent.replace(/([\u4e00-\u9fa5]+(?:公司|集团|科技|有限|股份))\s+(\d{1,2}\.\d{1,2}-\d{4}\.\d{1,2})\s+([\u4e00-\u9fa5]+)/g, (match, company, time, position) => {
            // 检查时间格式是否完整
            if (!time.match(/^\d{4}\.\d{1,2}-\d{4}\.\d{1,2}$/)) {
                // 如果不完整，尝试修复
                const parts = time.split('-');
                if (parts.length === 2) {
                    const startTime = parts[0];
                    const endTime = parts[1];
                    if (!startTime.match(/^\d{4}\./)) {
                        // 开始时间缺少年份，从结束时间推断
                        const endYear = endTime.split('.')[0];
                        const startYear = parseInt(endYear) - 2; // 假设工作2年
                        const fixedStartTime = startYear + '.' + startTime;
                        return `${company} ${fixedStartTime}-${endTime} ${position}`;
                    }
                }
            }
            return match;
        });
        
        return fixedContent;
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
