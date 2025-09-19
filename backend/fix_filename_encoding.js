const mysql = require('mysql2/promise');

async function fixFilenameEncoding() {
    const connection = await mysql.createConnection({
        host: 'localhost',
        port: 3306,
        user: 'root',
        password: '12345678',
        database: 'fitresume'
    });
    
    try {
        console.log('开始修复文件名编码...');
        
        // 获取所有简历记录
        const [rows] = await connection.execute(`
            SELECT id, original_filename 
            FROM resumes 
            WHERE original_filename LIKE '%å%' OR original_filename LIKE '%ä%' OR original_filename LIKE '%ç%'
        `);
        
        console.log(`找到 ${rows.length} 个需要修复的文件名`);
        
        for (const row of rows) {
            try {
                // 尝试修复编码
                const buffer = Buffer.from(row.original_filename, 'latin1');
                const decoded = buffer.toString('utf8');
                
                if (decoded !== row.original_filename) {
                    console.log(`修复文件名: "${row.original_filename}" -> "${decoded}"`);
                    
                    // 更新数据库
                    await connection.execute(
                        'UPDATE resumes SET original_filename = ? WHERE id = ?',
                        [decoded, row.id]
                    );
                }
            } catch (error) {
                console.error(`修复文件名失败 (ID: ${row.id}):`, error.message);
            }
        }
        
        console.log('文件名编码修复完成！');
        
    } catch (error) {
        console.error('修复过程失败:', error.message);
    } finally {
        await connection.end();
    }
}

fixFilenameEncoding();
