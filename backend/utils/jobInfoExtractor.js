/**
 * 岗位信息提取工具
 * 从岗位描述文案中提取岗位名称和公司名称
 */

class JobInfoExtractor {
    /**
     * 从JD文案中提取岗位信息
     * @param {string} jdContent - 岗位描述内容
     * @returns {Object} 包含岗位名称和公司名称的对象
     */
    static extractJobInfo(jdContent) {
        if (!jdContent || typeof jdContent !== 'string') {
            return {
                jobTitle: '目标岗位',
                companyName: '目标公司'
            };
        }

        const jobTitle = this.extractJobTitle(jdContent);
        const companyName = this.extractCompanyName(jdContent);

        return {
            jobTitle: jobTitle || '目标岗位',
            companyName: companyName || '目标公司'
        };
    }

    /**
     * 提取岗位名称
     * @param {string} content - JD内容
     * @returns {string|null} 岗位名称
     */
    static extractJobTitle(content) {
        // 清理内容
        const cleanContent = content.replace(/\s+/g, ' ').trim();
        
        // 常见的岗位名称模式（按优先级排序）
        const patterns = [
            // 1. 标题行模式 - 通常在第一行
            /^([^，。\n\r]+?)(?:工程师|经理|总监|专员|助理|主管|产品|开发|设计|运营|销售|市场|财务|人事|行政|架构师|分析师|顾问|专家|师|员)$/im,
            
            // 2. 招聘 + 岗位名称
            /招聘\s*([^，。\n\r]+?)(?:工程师|经理|总监|专员|助理|主管|产品|开发|设计|运营|销售|市场|财务|人事|行政|架构师|分析师|顾问|专家|师|员)/i,
            
            // 3. 职位描述开头
            /([^，。\n\r]+?)(?:工程师|经理|总监|专员|助理|主管|产品|开发|设计|运营|销售|市场|财务|人事|行政|架构师|分析师|顾问|专家|师|员)\s*职位描述/i,
            
            // 4. 职位 + 冒号
            /职位\s*[:：]\s*([^，。\n\r]+)/i,
            
            // 5. 岗位 + 冒号
            /岗位\s*[:：]\s*([^，。\n\r]+)/i,
            
            // 6. 包含"招聘"的行
            /招聘\s*([^，。\n\r]+)/i,
            
            // 7. 通用模式 - 任何包含职业关键词的短语
            /([^，。\n\r]{2,20}?)(?:工程师|经理|总监|专员|助理|主管|产品|开发|设计|运营|销售|市场|财务|人事|行政|架构师|分析师|顾问|专家|师|员)/i
        ];

        for (const pattern of patterns) {
            const match = cleanContent.match(pattern);
            if (match && match[1]) {
                let title = match[1].trim();
                
                // 清理标题
                title = title.replace(/[【】\[\]()（）"''""]/g, '').trim();
                title = title.replace(/^[：:]\s*/, '').trim(); // 移除开头的冒号
                
                // 验证标题长度和内容
                if (title.length >= 2 && title.length <= 20 && 
                    !title.includes('职位') && 
                    !title.includes('岗位') && 
                    !title.includes('描述') &&
                    !title.includes('要求') &&
                    !title.includes('职责')) {
                    return title;
                }
            }
        }

        return null;
    }

    /**
     * 提取公司名称
     * @param {string} content - JD内容
     * @returns {string|null} 公司名称
     */
    static extractCompanyName(content) {
        // 清理内容
        const cleanContent = content.replace(/\s+/g, ' ').trim();
        
        // 常见的公司名称模式（按优先级排序）
        const patterns = [
            // 1. 公司名称 + 招聘（最常见）
            /([^，。\n\r]+?)(?:有限公司|股份有限公司|科技有限公司|网络科技有限公司|信息科技有限公司|软件有限公司|数据科技有限公司|智能科技有限公司|互联网科技有限公司|电子商务有限公司|教育科技有限公司|医疗科技有限公司|金融科技有限公司|文化传媒有限公司|广告有限公司|咨询有限公司|投资有限公司|贸易有限公司|实业有限公司|集团|公司)\s*招聘/i,
            
            // 2. 招聘 + 公司名称
            /招聘\s*([^，。\n\r]+?)(?:有限公司|股份有限公司|科技有限公司|网络科技有限公司|信息科技有限公司|软件有限公司|数据科技有限公司|智能科技有限公司|互联网科技有限公司|电子商务有限公司|教育科技有限公司|医疗科技有限公司|金融科技有限公司|文化传媒有限公司|广告有限公司|咨询有限公司|投资有限公司|贸易有限公司|实业有限公司|集团|公司)/i,
            
            // 3. 公司名称在开头
            /^([^，。\n\r]+?)(?:有限公司|股份有限公司|科技有限公司|网络科技有限公司|信息科技有限公司|软件有限公司|数据科技有限公司|智能科技有限公司|互联网科技有限公司|电子商务有限公司|教育科技有限公司|医疗科技有限公司|金融科技有限公司|文化传媒有限公司|广告有限公司|咨询有限公司|投资有限公司|贸易有限公司|实业有限公司|集团|公司)/im,
            
            // 4. 包含"公司"的行
            /([^，。\n\r]+?)(?:有限公司|股份有限公司|科技有限公司|网络科技有限公司|信息科技有限公司|软件有限公司|数据科技有限公司|智能科技有限公司|互联网科技有限公司|电子商务有限公司|教育科技有限公司|医疗科技有限公司|金融科技有限公司|文化传媒有限公司|广告有限公司|咨询有限公司|投资有限公司|贸易有限公司|实业有限公司|集团|公司)/i,
            
            // 5. 公司名称 + 职位
            /([^，。\n\r]+?)(?:有限公司|股份有限公司|科技有限公司|网络科技有限公司|信息科技有限公司|软件有限公司|数据科技有限公司|智能科技有限公司|互联网科技有限公司|电子商务有限公司|教育科技有限公司|医疗科技有限公司|金融科技有限公司|文化传媒有限公司|广告有限公司|咨询有限公司|投资有限公司|贸易有限公司|实业有限公司|集团|公司)\s*[职位岗位]/i
        ];

        for (const pattern of patterns) {
            const match = cleanContent.match(pattern);
            if (match && match[1]) {
                let companyName = match[1].trim();
                
                // 清理公司名称
                companyName = companyName.replace(/[【】\[\]()（）"''""]/g, '').trim();
                companyName = companyName.replace(/^[：:]\s*/, '').trim(); // 移除开头的冒号
                
                // 验证公司名称长度和内容
                if (companyName.length >= 2 && companyName.length <= 30 && 
                    !companyName.includes('招聘') && 
                    !companyName.includes('职位') && 
                    !companyName.includes('岗位') && 
                    !companyName.includes('描述') &&
                    !companyName.includes('要求') &&
                    !companyName.includes('职责') &&
                    !companyName.includes('工作') &&
                    !companyName.includes('经验')) {
                    return companyName;
                }
            }
        }

        return null;
    }

    /**
     * 使用AI提取岗位信息（备用方案）
     * @param {string} jdContent - JD内容
     * @returns {Promise<Object>} 岗位信息
     */
    static async extractJobInfoWithAI(jdContent) {
        try {
            const DMXAPIClient = require('./dmxApiClient');
            const dmxClient = new DMXAPIClient();
            
            const prompt = `请从以下岗位描述中提取岗位名称和公司名称：

${jdContent}

请按照以下格式返回：
岗位名称：[提取的岗位名称，如果没有则返回"目标岗位"]
公司名称：[提取的公司名称，如果没有则返回"目标公司"]

只返回这两行，不要包含其他内容。`;

            const response = await dmxClient.callDMXAPI(prompt);
            const content = dmxClient.extractGeneratedContent(response);
            
            // 解析AI返回的内容
            const jobTitleMatch = content.match(/岗位名称[：:]\s*(.+)/);
            const companyNameMatch = content.match(/公司名称[：:]\s*(.+)/);
            
            return {
                jobTitle: jobTitleMatch ? jobTitleMatch[1].trim() : '目标岗位',
                companyName: companyNameMatch ? companyNameMatch[1].trim() : '目标公司'
            };
        } catch (error) {
            console.error('AI提取岗位信息失败:', error);
            return {
                jobTitle: '目标岗位',
                companyName: '目标公司'
            };
        }
    }
}

module.exports = JobInfoExtractor;
