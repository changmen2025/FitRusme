-- FitResume 数据库迁移脚本
-- 功能：为 resume_generations 表添加结构化简历数据字段
-- 日期：2025-10-13
-- 用途：支持简历编辑后再次编辑功能，避免重复解析

USE fitresume;

-- 修改 job_position_id 和 resume_id 为可选字段（新的保存流程不需要这些字段）
ALTER TABLE resume_generations 
MODIFY COLUMN job_position_id BIGINT NULL,
MODIFY COLUMN resume_id BIGINT NULL;

-- 添加 resume_data 字段（如果已存在会报错，但不影响）
ALTER TABLE resume_generations 
ADD COLUMN resume_data JSON COMMENT '结构化简历数据（包含优化内容）' AFTER optimized_resume_word_url;

-- 添加 job_title 字段
ALTER TABLE resume_generations 
ADD COLUMN job_title VARCHAR(255) COMMENT '目标岗位' AFTER resume_data;

-- 添加 company_name 字段
ALTER TABLE resume_generations 
ADD COLUMN company_name VARCHAR(255) COMMENT '目标公司' AFTER job_title;

-- 添加 jd_content 字段
ALTER TABLE resume_generations 
ADD COLUMN jd_content TEXT COMMENT 'JD内容' AFTER company_name;

-- 验证字段
SELECT 
    COLUMN_NAME, 
    DATA_TYPE, 
    COLUMN_COMMENT 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'fitresume' 
  AND TABLE_NAME = 'resume_generations'
  AND COLUMN_NAME IN ('resume_data', 'job_title', 'company_name', 'jd_content');

SELECT '✅ 数据库迁移完成！' AS status;
