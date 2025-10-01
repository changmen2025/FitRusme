const fs = require('fs');
const path = require('path');

class PDFGenerator {
    constructor() {
        // 不需要PDFKit实例
    }

    // 生成PDF文件 - 使用HTML格式，浏览器可以打印为PDF
    generatePDF(content, filename, jobTitle = '', companyName = '') {
        return new Promise((resolve, reject) => {
            try {
                // 生成HTML内容
                const htmlContent = this.generateHTML(content, jobTitle, companyName);
                
                // 生成文件路径
                const outputPath = path.join(__dirname, '../temp', filename);
                
                // 确保temp目录存在
                const tempDir = path.dirname(outputPath);
                if (!fs.existsSync(tempDir)) {
                    fs.mkdirSync(tempDir, { recursive: true });
                }

                // 写入HTML文件
                fs.writeFileSync(outputPath, htmlContent, 'utf8');
                
                resolve(outputPath);

            } catch (error) {
                reject(error);
            }
        });
    }

    // 生成HTML内容
    generateHTML(content, jobTitle = '', companyName = '') {
        const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>简历 - ${jobTitle} - ${companyName}</title>
    <style>
        @media print {
            body { margin: 0; }
            .no-print { display: none; }
        }
        body { 
            font-family: 'Microsoft YaHei', 'SimSun', Arial, sans-serif; 
            line-height: 1.6; 
            margin: 40px; 
            color: #333;
            font-size: 14px;
            background: white;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
        }
        .header h1 {
            font-size: 18px;
            margin: 0;
            color: #333;
        }
        .resume-content {
            white-space: pre-wrap;
            word-wrap: break-word;
            line-height: 1.8;
        }
        .print-button {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #007bff;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 14px;
        }
        .print-button:hover {
            background: #0056b3;
        }
        @media print {
            .print-button { display: none; }
        }
    </style>
</head>
<body>
    <button class="print-button no-print" onclick="window.print()">打印为PDF</button>
    
    <div class="header">
        <h1>${jobTitle} - ${companyName}</h1>
    </div>
    
    <div class="resume-content">${content}</div>
    
    <script>
        // 自动打印（可选）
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
