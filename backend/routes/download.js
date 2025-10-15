const express = require('express');
const router = express.Router();
const PDFGenerator = require('../utils/pdfGenerator');
const path = require('path');
const fs = require('fs');

// 下载PDF简历
router.post('/pdf', async (req, res) => {
    try {
        const { content, jobTitle, companyName, userName } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                message: '简历内容不能为空'
            });
        }

        // 生成文件名：用户姓名_目标岗位_目标公司.pdf
        const safeUserName = (userName || '简历').replace(/[^\w\s\u4e00-\u9fa5-]/g, '').trim();
        const safeJobTitle = (jobTitle || '目标岗位').replace(/[^\w\s\u4e00-\u9fa5-]/g, '').trim();
        const safeCompanyName = (companyName || '目标公司').replace(/[^\w\s\u4e00-\u9fa5-]/g, '').trim();
        const filename = `${safeUserName}_${safeJobTitle}_${safeCompanyName}.pdf`;

        // 创建PDF生成器
        const pdfGenerator = new PDFGenerator();
        
        // 生成PDF文件
        const filePath = await pdfGenerator.generatePDF(content, filename, jobTitle, companyName, userName);

        // 设置响应头 - 返回PDF文件
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

        // 发送文件
        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);

        // 文件发送完成后清理临时文件
        fileStream.on('end', () => {
            pdfGenerator.cleanup(filePath);
        });

        fileStream.on('error', (error) => {
            console.error('文件流错误:', error);
            pdfGenerator.cleanup(filePath);
            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: '文件下载失败'
                });
            }
        });

    } catch (error) {
        console.error('生成PDF失败:', error);
        res.status(500).json({
            success: false,
            message: '生成PDF失败: ' + error.message
        });
    }
});

// 下载Word简历
router.post('/word', async (req, res) => {
    try {
        const { content, jobTitle, companyName } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                message: '简历内容不能为空'
            });
        }

        // 生成文件名
        const safeJobTitle = (jobTitle || '目标岗位').replace(/[^\w\s-]/g, '').trim();
        const safeCompanyName = (companyName || '目标公司').replace(/[^\w\s-]/g, '').trim();
        const filename = `${safeJobTitle}_${safeCompanyName}.html`;

        // 创建HTML内容
        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>简历</title>
    <style>
        body { 
            font-family: 'Microsoft YaHei', Arial, sans-serif; 
            line-height: 1.6; 
            margin: 40px; 
            color: #333;
            font-size: 14px;
        }
        .resume-content {
            white-space: pre-wrap;
            word-wrap: break-word;
        }
    </style>
</head>
<body>
    <div class="resume-content">${content}</div>
</body>
</html>`;

        // 设置响应头
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

        // 发送内容
        res.send(htmlContent);

    } catch (error) {
        console.error('生成Word失败:', error);
        res.status(500).json({
            success: false,
            message: '生成Word失败: ' + error.message
        });
    }
});

module.exports = router;
