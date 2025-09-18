const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * 文件处理工具类
 * 支持PDF、DOC、DOCX、TXT文件的内容提取
 */
class FileProcessor {
    
    /**
     * 获取文件类型
     * @param {string} filename - 文件名
     * @returns {string} 文件类型
     */
    static getFileType(filename) {
        const fileExtension = path.extname(filename).toLowerCase();
        switch (fileExtension) {
            case '.pdf':
                return 'pdf';
            case '.doc':
                return 'doc';
            case '.docx':
                return 'docx';
            case '.txt':
                return 'txt';
            default:
                return 'txt';
        }
    }
    
    /**
     * 提取文件内容
     * @param {Object} file - multer文件对象
     * @returns {Promise<string>} 文件内容
     */
    static async extractContent(file) {
        if (!file) {
            throw new Error('文件对象不能为空');
        }
        
        const fileExtension = path.extname(file.originalname).toLowerCase();
        
        try {
            switch (fileExtension) {
                case '.pdf':
                    return await this.extractPDFContent(file);
                case '.doc':
                case '.docx':
                    return await this.extractWordContent(file);
                case '.txt':
                    return await this.extractTextContent(file);
                default:
                    throw new Error(`不支持的文件类型: ${fileExtension}`);
            }
        } catch (error) {
            console.error('文件内容提取失败:', error);
            throw new Error(`文件内容提取失败: ${error.message}`);
        }
    }
    
    /**
     * 提取PDF文件内容
     * @param {Object} file - multer文件对象
     * @returns {Promise<string>} PDF内容
     */
    static async extractPDFContent(file) {
        try {
            const dataBuffer = file.buffer;
            const data = await pdfParse(dataBuffer);
            return data.text;
        } catch (error) {
            throw new Error(`PDF文件解析失败: ${error.message}`);
        }
    }
    
    /**
     * 提取Word文档内容
     * @param {Object} file - multer文件对象
     * @returns {Promise<string>} Word文档内容
     */
    static async extractWordContent(file) {
        try {
            const dataBuffer = file.buffer;
            const result = await mammoth.extractRawText({ buffer: dataBuffer });
            return result.value;
        } catch (error) {
            throw new Error(`Word文档解析失败: ${error.message}`);
        }
    }
    
    /**
     * 提取文本文件内容
     * @param {Object} file - multer文件对象
     * @returns {Promise<string>} 文本内容
     */
    static async extractTextContent(file) {
        try {
            return file.buffer.toString('utf-8');
        } catch (error) {
            throw new Error(`文本文件读取失败: ${error.message}`);
        }
    }
    
    /**
     * 验证文件类型
     * @param {Object} file - multer文件对象
     * @param {Array} allowedTypes - 允许的文件类型
     * @returns {boolean} 是否支持
     */
    static validateFileType(file, allowedTypes = ['.pdf', '.doc', '.docx', '.txt']) {
        if (!file) return false;
        
        const fileExtension = path.extname(file.originalname).toLowerCase();
        return allowedTypes.includes(fileExtension);
    }
    
    /**
     * 验证文件大小
     * @param {Object} file - multer文件对象
     * @param {number} maxSizeMB - 最大文件大小(MB)
     * @returns {boolean} 是否在限制内
     */
    static validateFileSize(file, maxSizeMB = 10) {
        if (!file) return false;
        
        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        return file.size <= maxSizeBytes;
    }
    
    /**
     * 清理文本内容
     * @param {string} content - 原始内容
     * @returns {string} 清理后的内容
     */
    static cleanContent(content) {
        if (!content) return '';
        
        return content
            .replace(/\r\n/g, '\n')           // 统一换行符
            .replace(/\r/g, '\n')            // 统一换行符
            .replace(/\n{3,}/g, '\n\n')        // 减少多余空行
            .replace(/[ \t]+/g, ' ')          // 减少多余空格
            .trim();                          // 去除首尾空白
    }
    
    /**
     * 截取文本摘要
     * @param {string} content - 原始内容
     * @param {number} maxLength - 最大长度
     * @returns {string} 截取后的内容
     */
    static truncateContent(content, maxLength = 5000) {
        if (!content) return '';
        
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
}

module.exports = FileProcessor;
