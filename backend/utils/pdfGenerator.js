const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

class PDFGenerator {
    constructor() {
        // 不需要PDFKit实例
    }

    // 生成PDF文件 - 使用Puppeteer直接生成PDF
    async generatePDF(content, filename, jobTitle = '', companyName = '', userName = '') {
        let browser;
        try {
            console.log('开始生成PDF，内容长度:', content.length);
            
            // 生成HTML内容
            const htmlContent = this.generateHTML(content, jobTitle, companyName, userName);
            console.log('HTML内容生成完成，长度:', htmlContent.length);
            
            // 生成文件路径
            const outputPath = path.join(__dirname, '../temp', filename.replace('.html', '.pdf'));
            console.log('PDF输出路径:', outputPath);
            
            // 确保temp目录存在
            const tempDir = path.dirname(outputPath);
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }

            // 启动浏览器
            browser = await puppeteer.launch({
                headless: true,
                args: [
                    '--no-sandbox', 
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu'
                ]
            });
            
            const page = await browser.newPage();
            
            // 设置视口大小
            await page.setViewport({ width: 1200, height: 800 });
            
            // 设置页面内容
            await page.setContent(htmlContent, { 
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });
            
            // 等待页面完全加载
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 生成PDF
            const pdfBuffer = await page.pdf({
                format: 'A4',
                printBackground: true,
                margin: {
                    top: '20mm',
                    right: '15mm',
                    bottom: '20mm',
                    left: '15mm'
                },
                preferCSSPageSize: false
            });
            
            // 直接写入文件
            fs.writeFileSync(outputPath, pdfBuffer);
            console.log('PDF文件写入完成，大小:', pdfBuffer.length, 'bytes');
            
            await browser.close();
            console.log('PDF生成成功:', outputPath);
            return outputPath;

        } catch (error) {
            if (browser) {
                await browser.close();
            }
            throw error;
        }
    }

    // 生成HTML内容
    generateHTML(content, jobTitle = '', companyName = '', userName = '') {
        const title = userName ? `${userName}的简历 - ${jobTitle} - ${companyName}` : `简历 - ${jobTitle} - ${companyName}`;
        const headerTitle = userName ? `${userName} | ${jobTitle} @ ${companyName}` : `${jobTitle} - ${companyName}`;
        
        const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
            .header { page-break-after: avoid; }
        }
        body { 
            font-family: 'Microsoft YaHei', 'SimSun', Arial, sans-serif; 
            line-height: 1.8; 
            margin: 0;
            padding: 20px;
            color: #333;
            font-size: 14px;
            background: white;
            width: 100%;
            box-sizing: border-box;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #40C9C6;
            padding-bottom: 20px;
        }
        .header h1 {
            font-size: 18px;
            margin: 0;
            color: #333;
        }
        .resume-content {
            line-height: 1.8;
        }
        .resume-content h1,
        .resume-content h2,
        .resume-content h3 {
            color: #333;
            margin-top: 20px;
            margin-bottom: 10px;
        }
        .resume-content h2 {
            font-size: 18px;
            border-bottom: 2px solid #40C9C6;
            padding-bottom: 8px;
            margin-bottom: 15px;
        }
        .resume-content p {
            margin: 6px 0;
            line-height: 1.8;
        }
        .resume-content p:empty {
            display: none;
        }
        .resume-content div:empty {
            display: none;
        }
        /* 小标题样式：工作职责、工作业绩等 */
        .resume-content div[style*="font-weight: bold"] {
            font-weight: bold;
            color: #4b5563;
            margin-top: 12px;
            margin-bottom: 6px;
            font-size: 14px;
        }
        /* 普通div段落样式 */
        .resume-content div:not([style*="font-weight: bold"]) {
            margin: 4px 0;
            line-height: 1.8;
        }
        /* 确保列表项正确显示 */
        .resume-content div:contains("•") {
            margin: 2px 0;
            padding-left: 0;
        }
        .resume-content > div {
            margin-bottom: 20px;
        }
        /* 工作/项目经历样式 */
        .resume-content .experience-item {
            margin-bottom: 15px;
            padding: 12px;
            background: #f9fafb;
            border-radius: 6px;
        }
        .resume-content .font-semibold {
            font-weight: bold;
            color: #1f2937;
        }
        /* 技能标签样式 */
        .resume-content span[style*="bg-blue"] {
            display: inline-block;
            background: #dbeafe;
            color: #1e40af;
            padding: 4px 8px;
            border-radius: 4px;
            margin: 2px;
            font-size: 13px;
        }
        .print-button {
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #40C9C6 0%, #2D9CDB 100%);
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            transition: all 0.3s;
            z-index: 1000;
        }
        .print-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 12px rgba(0,0,0,0.15);
        }
        @media print {
            .print-button { display: none; }
        }
    </style>
</head>
<body>
    <button class="print-button no-print" onclick="window.print()">🖨️ 打印为PDF</button>
    
    <div class="resume-content">${content}</div>
    
    <script>
        // 如果需要自动打印，可以取消注释下面的代码
        // window.onload = function() {
        //     setTimeout(() => {
        //         window.print();
        //     }, 1000);
        // };
    </script>
</body>
</html>`;
        
        return htmlContent;
    }

    // 清理临时文件
    cleanup(filePath) {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        } catch (error) {
            console.error('清理临时文件失败:', error);
        }
    }
}

module.exports = PDFGenerator;
