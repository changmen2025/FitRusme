const DMXAPIClient = require('./dmxApiClient');

/**
 * 简历优化工具类
 * 使用AI优化简历内容，使其更匹配目标岗位
 * 采用多步骤拆解的方式进行优化
 */
class ResumeOptimizer {
    
    constructor() {
        this.dmxClient = new DMXAPIClient('gpt-4o');
    }
    
    /**
     * 多步骤优化简历内容
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {Promise<Object>} 优化结果
     */
    async optimizeResume(originalResume, jobDescription) {
        try {
            console.log('开始多步骤简历优化...');
            
            // 第1步：分析JD文案，提取岗位重点信息和关键诉求
            console.log('第1步：分析JD文案...');
            const jdAnalysis = await this.analyzeJobDescription(jobDescription);
            
            // 第2步：分析简历，列出需要优化的优化项
            console.log('第2步：分析简历，列出优化项...');
            const optimizationItems = await this.analyzeResumeForOptimization(originalResume, jdAnalysis);
            
            // 第3步：逐个优化项进行修改
            console.log('第3步：逐个优化项修改...');
            const optimizedItems = await this.optimizeItemsIndividually(originalResume, optimizationItems, jdAnalysis);
            
            // 第4步：整合所有内容，保持原简历结构
            console.log('第4步：整合所有内容...');
            const finalResume = await this.integrateOptimizedContent(originalResume, optimizedItems);
            
            // 提取优化亮点
            const highlights = this.extractOptimizationHighlights(finalResume, originalResume);
            
            // 验证和清理内容
            const cleanedContent = this.validateAndCleanContent(finalResume);
            
            console.log('多步骤简历优化完成');
            console.log('优化后长度:', cleanedContent.length, '原长度:', originalResume.length);
            
            return {
                optimizedContent: cleanedContent,
                highlights: highlights,
                originalLength: originalResume.length,
                optimizedLength: cleanedContent.length,
                improvementRatio: this.calculateImprovementRatio(originalResume, cleanedContent),
                optimizationSteps: {
                    jdAnalysis: jdAnalysis,
                    optimizationItems: optimizationItems,
                    optimizedItems: optimizedItems
                }
            };
            
        } catch (error) {
            console.error('多步骤简历优化失败:', error);
            throw new Error(`简历优化失败: ${error.message}`);
        }
    }
    
    /**
     * 第1步：分析JD文案，提取岗位重点信息和关键诉求
     * @param {string} jobDescription - 岗位描述
     * @returns {Promise<Object>} JD分析结果
     */
    async analyzeJobDescription(jobDescription) {
        const prompt = `你是一位专业的HR和招聘专家。请仔细分析以下岗位描述，提取出关键信息。

【岗位描述】
${jobDescription}

请按照以下格式输出分析结果：

【岗位基本信息】
- 岗位名称：
- 公司类型：
- 行业领域：
- 工作地点：
- 薪资范围：

【核心职责要求】
1. 
2. 
3. 
4. 
5. 

【关键技能要求】
1. 
2. 
3. 
4. 
5. 

【经验要求】
- 工作年限：
- 学历要求：
- 专业背景：
- 相关经验：

【软技能要求】
1. 
2. 
3. 
4. 

【关键诉求和期望】
1. 
2. 
3. 
4. 
5. 

【岗位关键词】
（列出10-15个最重要的关键词，用逗号分隔）

请确保分析全面、准确，为后续简历优化提供明确指导。`;

        try {
            const response = await this.dmxClient.callDMXAPI(prompt);
            const analysisResult = this.dmxClient.extractGeneratedContent(response);
            
            // 解析分析结果，提取关键词
            const keywords = this.extractKeywordsFromAnalysis(analysisResult);
            
            return {
                rawAnalysis: analysisResult,
                keywords: keywords,
                analyzedAt: new Date().toISOString()
            };
        } catch (error) {
            console.error('JD分析失败:', error);
            throw new Error(`JD分析失败: ${error.message}`);
        }
    }
    
    /**
     * 第2步：分析简历，列出需要优化的优化项
     * @param {string} originalResume - 原始简历内容
     * @param {Object} jdAnalysis - JD分析结果
     * @returns {Promise<Array>} 优化项列表
     */
    async analyzeResumeForOptimization(originalResume, jdAnalysis) {
        const prompt = `你是一位专业的简历优化专家。请根据JD分析结果，仔细分析以下简历，列出所有需要优化的项目。

【JD分析结果】
${jdAnalysis.rawAnalysis}

【原始简历内容】
${originalResume}

请按照以下格式列出所有优化项：

【需要优化的项目】

1. 【个人信息部分】
   - 优化建议：
   - 优化原因：
   - 优先级：高/中/低

2. 【工作经历部分】
   - 优化建议：
   - 优化原因：
   - 优先级：高/中/低

3. 【项目经验部分】
   - 优化建议：
   - 优化原因：
   - 优先级：高/中/低

4. 【技能部分】
   - 优化建议：
   - 优化原因：
   - 优先级：高/中/低

5. 【教育背景部分】
   - 优化建议：
   - 优化原因：
   - 优先级：高/中/低

【具体优化建议】
（为每个工作经历、项目经验等提供具体的优化建议）

【关键词匹配分析】
（分析简历中哪些内容需要增加JD中的关键词）

请确保：
1. 不遗漏任何需要优化的内容
2. 每个优化项都有明确的优化建议和原因
3. 优先级划分合理
4. 保持原有内容的完整性，只做增强和优化`;

        try {
            const response = await this.dmxClient.callDMXAPI(prompt);
            const optimizationList = this.dmxClient.extractGeneratedContent(response);
            
            // 解析优化项列表
            const parsedItems = this.parseOptimizationItems(optimizationList);
            
            return parsedItems;
        } catch (error) {
            console.error('简历分析失败:', error);
            throw new Error(`简历分析失败: ${error.message}`);
        }
    }
    
    /**
     * 第3步：逐个优化项进行修改
     * @param {string} originalResume - 原始简历内容
     * @param {Array} optimizationItems - 优化项列表
     * @param {Object} jdAnalysis - JD分析结果
     * @returns {Promise<Array>} 优化后的项目列表
     */
    async optimizeItemsIndividually(originalResume, optimizationItems, jdAnalysis) {
        const optimizedItems = [];
        
        for (let i = 0; i < optimizationItems.length; i++) {
            const item = optimizationItems[i];
            console.log(`正在优化第${i + 1}项: ${item.title}`);
            
            try {
                const optimizedItem = await this.optimizeSingleItem(originalResume, item, jdAnalysis);
                optimizedItems.push(optimizedItem);
            } catch (error) {
                console.error(`优化第${i + 1}项失败:`, error);
                // 如果单个项目优化失败，保留原始内容
                optimizedItems.push({
                    ...item,
                    optimizedContent: item.originalContent,
                    optimizationStatus: 'failed',
                    errorMessage: error.message
                });
            }
        }
        
        return optimizedItems;
    }
    
    /**
     * 优化单个项目
     * @param {string} originalResume - 原始简历内容
     * @param {Object} item - 优化项
     * @param {Object} jdAnalysis - JD分析结果
     * @returns {Promise<Object>} 优化后的项目
     */
    async optimizeSingleItem(originalResume, item, jdAnalysis) {
        const prompt = `你是一位专业的简历优化专家。请根据以下要求优化简历中的特定部分。

【JD分析结果】
${jdAnalysis.rawAnalysis}

【原始简历内容】
${originalResume}

【当前需要优化的项目】
标题：${item.title}
原始内容：${item.originalContent}
优化建议：${item.suggestion}
优化原因：${item.reason}
优先级：${item.priority}

【优化要求】
1. 只优化指定的项目内容，其他内容保持不变
2. 必须保留原始内容的所有信息，不能删除任何内容
3. 根据JD要求增强相关内容，增加关键词匹配
4. 使用更专业的表达方式
5. 增加量化指标和具体成果
6. 保持内容的逻辑性和连贯性

【输出格式】
请直接输出优化后的内容，不要包含任何解释文字。

优化后的内容：`;

        try {
            const response = await this.dmxClient.callDMXAPI(prompt);
            const optimizedContent = this.dmxClient.extractGeneratedContent(response);
            
            return {
                ...item,
                optimizedContent: optimizedContent,
                optimizationStatus: 'completed',
                optimizedAt: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`优化项目失败: ${error.message}`);
        }
    }
    
    /**
     * 第4步：整合所有内容，保持原简历结构
     * @param {string} originalResume - 原始简历内容
     * @param {Array} optimizedItems - 优化后的项目列表
     * @returns {Promise<string>} 最终整合的简历内容
     */
    async integrateOptimizedContent(originalResume, optimizedItems) {
        const prompt = `你是一位专业的简历整合专家。请将优化后的各个项目整合到原始简历中，保持原有的简历结构。

【原始简历内容】
${originalResume}

【优化后的项目列表】
${optimizedItems.map((item, index) => `
${index + 1}. 【${item.title}】
   优化后内容：${item.optimizedContent}
`).join('\n')}

【整合要求】
1. 保持原始简历的完整结构（个人信息、工作经历、项目经验、技能、教育背景等）
2. 将优化后的内容替换到对应位置
3. 保持原有的格式和排版
4. 确保所有原始信息都得到保留
5. 优化后的内容要自然融入，保持整体一致性
6. 不删除任何原始内容，只做增强和优化

【输出要求】
请直接输出最终整合后的完整简历内容，不要包含任何解释文字。

最终简历内容：`;

        try {
            const response = await this.dmxClient.callDMXAPI(prompt);
            const integratedContent = this.dmxClient.extractGeneratedContent(response);
            
            return integratedContent;
        } catch (error) {
            console.error('内容整合失败:', error);
            throw new Error(`内容整合失败: ${error.message}`);
        }
    }
    
    /**
     * 从分析结果中提取关键词
     * @param {string} analysisResult - 分析结果文本
     * @returns {Array} 关键词列表
     */
    extractKeywordsFromAnalysis(analysisResult) {
        const keywordMatch = analysisResult.match(/【岗位关键词】\s*（.*?）\s*([^\n]+)/);
        if (keywordMatch && keywordMatch[2]) {
            return keywordMatch[2].split(/[,，]/).map(keyword => keyword.trim()).filter(keyword => keyword);
        }
        return [];
    }
    
    /**
     * 解析优化项列表
     * @param {string} optimizationList - 优化项列表文本
     * @returns {Array} 解析后的优化项数组
     */
    parseOptimizationItems(optimizationList) {
        const items = [];
        const sections = optimizationList.split(/【.*?】/);
        
        // 这里简化处理，实际可以根据需要更精确地解析
        const itemTitles = ['个人信息部分', '工作经历部分', '项目经验部分', '技能部分', '教育背景部分'];
        
        itemTitles.forEach((title, index) => {
            if (sections[index + 1]) {
                items.push({
                    id: index + 1,
                    title: title,
                    originalContent: '', // 这里需要从原始简历中提取对应部分
                    suggestion: sections[index + 1].trim(),
                    reason: '根据JD要求进行优化',
                    priority: '中'
                });
            }
        });
        
        return items;
    }
    
    /**
     * 构建优化提示词
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {string} 优化提示词
     */
    buildOptimizationPrompt(originalResume, jobDescription) {
        return `你是一位专业的简历优化专家。请根据目标岗位要求优化以下简历内容，但必须严格遵守内容完整性原则。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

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

2. **内容完整性检查**：
   - 优化后的简历必须包含原始简历的所有信息
   - 优化后的简历长度应该与原简历相当或更长
   - 如果原简历有10个工作经历，优化后也必须有10个
   - 如果原简历有5个项目经验，优化后也必须有5个
   - 如果原简历有20个技能点，优化后也必须有20个
   - 每个工作经历的内容都必须完整保留，不能出现空白或缺失

3. **优化策略（在保留所有内容的基础上）**：
   - 使用岗位描述中的关键词重新描述相关经历
   - 为工作经历增加量化指标和具体成果
   - 强化与岗位要求相关的技能和经验
   - 用更专业的词汇重新表达现有内容
   - 调整内容顺序，突出最匹配的部分
   - 为每个工作经历增加更多相关描述
   - 为每个项目经验增加更多技术细节

4. **格式要求**：
   - 使用纯文本格式
   - 保持清晰的段落结构
   - 确保所有原始信息都得到保留和增强
   - 保持原有的简历结构（个人信息、工作经历、项目经验、技能等）

【输出要求】
请直接输出优化后的完整简历内容，确保：
- 包含原始简历的100%信息，一个字都不能少
- 内容长度与原简历相当或更长（建议增加20-50%的内容）
- 不包含任何解释文字
- 保持专业和完整的简历格式
- 所有原始的工作经历、项目经验、技能都必须保留

【重要提醒】
如果你删除了任何原始内容，这个优化就是失败的。你的任务是增强和优化，而不是精简。请确保优化后的简历比原简历更丰富、更详细、更匹配目标岗位。

优化后的简历：`;
    }
    
    /**
     * 构建更严格的优化提示词（用于重新生成）
     * @param {string} originalResume - 原始简历内容
     * @param {string} jobDescription - 岗位描述
     * @returns {string} 更严格的优化提示词
     */
    buildStrictOptimizationPrompt(originalResume, jobDescription) {
        return `你是一位专业的简历优化专家。请根据目标岗位要求优化以下简历内容，但必须严格遵守内容完整性原则。

【目标岗位描述】
${jobDescription}

【原始简历内容】
${originalResume}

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

2. **内容完整性检查**：
   - 优化后的简历必须包含原始简历的所有信息
   - 优化后的简历长度应该与原简历相当或更长
   - 如果原简历有10个工作经历，优化后也必须有10个
   - 如果原简历有5个项目经验，优化后也必须有5个
   - 如果原简历有20个技能点，优化后也必须有20个
   - 每个工作经历的内容都必须完整保留，不能出现空白或缺失

3. **优化策略（在保留所有内容的基础上）**：
   - 使用岗位描述中的关键词重新描述相关经历
   - 为工作经历增加量化指标和具体成果
   - 强化与岗位要求相关的技能和经验
   - 用更专业的词汇重新表达现有内容
   - 调整内容顺序，突出最匹配的部分
   - 为每个工作经历增加更多相关描述
   - 为每个项目经验增加更多技术细节

4. **格式要求**：
   - 使用纯文本格式
   - 保持清晰的段落结构
   - 确保所有原始信息都得到保留和增强
   - 保持原有的简历结构（个人信息、工作经历、项目经验、技能等）

【输出要求】
请直接输出优化后的完整简历内容，确保：
- 包含原始简历的100%信息，一个字都不能少
- 内容长度与原简历相当或更长（建议增加20-50%的内容）
- 不包含任何解释文字
- 保持专业和完整的简历格式
- 所有原始的工作经历、项目经验、技能都必须保留

【重要提醒】
如果你删除了任何原始内容，这个优化就是失败的。你的任务是增强和优化，而不是精简。请确保优化后的简历比原简历更丰富、更详细、更匹配目标岗位。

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
