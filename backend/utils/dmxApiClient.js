const axios = require('axios');
const FormData = require('form-data');

/**
 * DMX API调用工具类
 * 用于调用DMX API生成打招呼话术
 */
class DMXAPIClient {
    
    constructor(model = 'gpt-5') {
        this.apiKey = process.env.DMX_API_KEY || 'sk-2EfQiLFhE8OMHMn2kM78VrcZbJFPhGWpXrIlPlsPwFPb33XO';
        this.apiUrl = 'https://www.dmxapi.cn/v1/responses';
        this.model = model;
    }
    
    /**
     * 生成打招呼话术
     * @param {string} jdContent - 岗位描述内容
     * @param {string} resumeContent - 简历内容
     * @param {string} jobTitle - 目标岗位名称
     * @param {string} companyName - 目标公司名称
     * @returns {Promise<string>} 生成的打招呼话术
     */
    async generateCoverLetter(jdContent, resumeContent, jobTitle = '', companyName = '') {
        try {
            // 构建提示词
            const prompt = this.buildPrompt(jdContent, resumeContent, jobTitle, companyName);
            
            // 调用DMX API
            const response = await this.callDMXAPI(prompt);
            
            // 提取生成的内容
            const generatedContent = this.extractGeneratedContent(response);
            
            // 验证和清理内容
            return this.validateAndCleanContent(generatedContent);
            
        } catch (error) {
            console.error('DMX API调用失败:', error);
            throw new Error(`生成打招呼话术失败: ${error.message}`);
        }
    }
    
    /**
     * 构建提示词
     * @param {string} jdContent - 岗位描述内容
     * @param {string} resumeContent - 简历内容
     * @param {string} jobTitle - 目标岗位名称
     * @param {string} companyName - 目标公司名称
     * @returns {string} 构建的提示词
     */
    buildPrompt(jdContent, resumeContent, jobTitle = '', companyName = '') {
        let prompt = `你是一位专业的求职顾问，请根据以下信息生成一段不超过300字的打招呼求职话术：

【目标岗位描述】
${jdContent}

【我的简历内容】
${resumeContent}`;

        // 如果有目标岗位名称，在提示词中强调
        if (jobTitle) {
            prompt += `

【目标岗位名称】
${jobTitle}`;
        }

        // 如果有目标公司名称，在提示词中强调
        if (companyName) {
            prompt += `

【目标公司名称】
${companyName}`;
        }

        prompt += `

请生成一段专业的打招呼话术，要求：
1. 长度控制在300字以内
2. 突出我的优势与岗位的匹配度
3. 语言自然、专业、有吸引力
4. 体现对岗位的了解和兴趣
5. 避免过于模板化的表达
6. 适合在BOSS直聘等平台发送给HR`;

        // 如果有目标岗位名称，在要求中强调使用
        if (jobTitle) {
            prompt += `
7. 在话术中明确提及目标岗位名称"${jobTitle}"`;
        }

        prompt += `

请直接输出打招呼话术内容，不要包含其他解释文字。`;

        return prompt;
    }
    
    /**
     * 调用DMX API
     * @param {string} prompt - 提示词
     * @param {number} retries - 重试次数
     * @returns {Promise<Object>} API响应
     */
    async callDMXAPI(prompt, retries = 3) {
        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                const requestData = {
                    model: this.model,
                    input: prompt,
                    max_output_tokens: this.model === 'gpt-5-mini' ? 8000 : 16000,
                    temperature: 0.7,
                    stream: false
                };
                
                console.log(`DMX API请求数据 (尝试 ${attempt}/${retries}):`, JSON.stringify(requestData, null, 2));
                
                const response = await axios.post(this.apiUrl, requestData, {
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 300000, // 增加到300秒（5分钟）超时
                    maxRedirects: 5,
                    validateStatus: function (status) {
                        return status >= 200 && status < 300; // 只接受2xx状态码
                    }
                });
                
                console.log('DMX API响应状态:', response.status);
                console.log('DMX API响应数据:', JSON.stringify(response.data, null, 2));
                
                if (response.status !== 200) {
                    throw new Error(`API请求失败，状态码: ${response.status}`);
                }
                
                return response.data;
                
            } catch (error) {
                console.error(`DMX API调用错误 (尝试 ${attempt}/${retries}):`, error.message);
                
                // 如果是最后一次尝试，抛出错误
                if (attempt === retries) {
                    if (error.response) {
                        // API返回错误
                        console.error('API错误响应:', error.response.data);
                        const errorMessage = error.response.data?.message || error.response.data?.error || 'API调用失败';
                        throw new Error(`DMX API错误: ${errorMessage}`);
                    } else if (error.request) {
                        // 网络错误
                        console.error('网络请求错误:', error.request);
                        throw new Error('网络连接失败，请检查网络设置');
                    } else {
                        // 其他错误
                        console.error('其他错误:', error.message);
                        throw new Error(`请求配置错误: ${error.message}`);
                    }
                }
                
                // 等待一段时间后重试
                const waitTime = attempt * 5000; // 5秒, 10秒, 15秒
                console.log(`等待 ${waitTime}ms 后重试...`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }
    
    /**
     * 从API响应中提取生成的内容
     * @param {Object} response - API响应
     * @returns {string} 生成的内容
     */
    extractGeneratedContent(response) {
        try {
            console.log('开始提取生成内容，响应结构:', JSON.stringify(response, null, 2));
            
            // 根据实际API响应格式，内容在 output[1].content[0].text 中（gpt-5模型）
            if (response.output && Array.isArray(response.output) && response.output.length > 1) {
                // gpt-5模型第一个输出是reasoning，第二个是message
                const messageOutput = response.output.find(item => item.type === 'message');
                if (messageOutput && messageOutput.content && Array.isArray(messageOutput.content) && messageOutput.content.length > 0) {
                    const content = messageOutput.content[0];
                    if (content.type === 'output_text' && content.text) {
                        console.log('成功提取到内容:', content.text);
                        return content.text;
                    }
                }
            }
            
            // 兼容旧格式：根据实际API响应格式，内容在 output[0].content[0].text 中
            if (response.output && Array.isArray(response.output) && response.output.length > 0) {
                const output = response.output[0];
                if (output.content && Array.isArray(output.content) && output.content.length > 0) {
                    const content = output.content[0];
                    if (content.type === 'output_text' && content.text) {
                        console.log('成功提取到内容:', content.text);
                        return content.text;
                    }
                }
            }
            
            // 兼容其他可能的格式
            if (response.content && Array.isArray(response.content)) {
                const textOutput = response.content.find(item => 
                    item.type === 'output_text' && item.text
                );
                if (textOutput) {
                    return textOutput.text;
                }
            }
            
            // 如果content是字符串
            if (typeof response.content === 'string') {
                return response.content;
            }
            
            // 查找其他可能的字段
            if (response.text) {
                return response.text;
            }
            
            if (response.message) {
                return response.message;
            }
            
            if (response.response) {
                return response.response;
            }
            
            // 如果找不到内容，返回整个响应用于调试
            console.warn('无法从API响应中提取内容，响应结构:', JSON.stringify(response, null, 2));
            throw new Error('API响应格式异常，无法提取生成内容');
            
        } catch (error) {
            console.error('提取生成内容失败:', error);
            throw new Error(`内容提取失败: ${error.message}`);
        }
    }
    
    /**
     * 验证和清理生成的内容
     * @param {string} content - 原始内容
     * @returns {string} 清理后的内容
     */
    validateAndCleanContent(content) {
        if (!content || typeof content !== 'string') {
            throw new Error('生成的内容为空或格式错误');
        }
        
        // 清理内容
        let cleanedContent = content
            .replace(/^["']|["']$/g, '')  // 去除首尾引号
            .replace(/\n{3,}/g, '\n\n')   // 减少多余空行
            .replace(/[ \t]+/g, ' ')      // 减少多余空格
            .trim();                      // 去除首尾空白
        
        // 检查长度
        if (cleanedContent.length > 16000) {
            console.warn('生成内容超过16000字，进行截断');
            cleanedContent = this.truncateContent(cleanedContent, 16000);
        }
        
        if (cleanedContent.length < 50) {
            throw new Error('生成的内容过短，可能存在问题');
        }
        
        return cleanedContent;
    }
    
    /**
     * 截取内容到指定长度
     * @param {string} content - 原始内容
     * @param {number} maxLength - 最大长度
     * @returns {string} 截取后的内容
     */
    truncateContent(content, maxLength) {
        if (content.length <= maxLength) {
            return content;
        }
        
        // 尝试在句号处截断
        const truncated = content.substring(0, maxLength);
        const lastPeriod = truncated.lastIndexOf('。');
        const lastDot = truncated.lastIndexOf('.');
        const lastBreak = Math.max(lastPeriod, lastDot);
        
        if (lastBreak > maxLength * 0.8) {
            return truncated.substring(0, lastBreak + 1);
        }
        
        return truncated + '...';
    }
    
    /**
     * 测试API连接
     * @returns {Promise<boolean>} 连接是否正常
     */
    async testConnection() {
        try {
            const testPrompt = '你好，请简单回复一下';
            const response = await this.callDMXAPI(testPrompt);
            const content = this.extractGeneratedContent(response);
            console.log('API测试响应:', content);
            return content && content.length > 0;
        } catch (error) {
            console.error('API连接测试失败:', error);
            return false;
        }
    }
}

module.exports = DMXAPIClient;
