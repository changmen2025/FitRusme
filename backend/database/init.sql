-- FitResume 数据库初始化脚本
-- 创建数据库和表结构

-- 创建数据库
CREATE DATABASE IF NOT EXISTS fitresume CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fitresume;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    username VARCHAR(100),
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    subscription_type ENUM('free', 'basic', 'premium') DEFAULT 'free',
    subscription_expires_at DATETIME,
    daily_generation_count INT DEFAULT 0,
    daily_generation_reset_date DATE DEFAULT (CURDATE()),
    total_generation_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_subscription (subscription_type),
    INDEX idx_created_at (created_at),
    INDEX idx_username (username)
);

-- 2. 岗位信息表
CREATE TABLE IF NOT EXISTS job_positions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    job_title VARCHAR(200) NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    company_industry VARCHAR(100),
    job_location VARCHAR(100),
    salary_range VARCHAR(100),
    job_description TEXT NOT NULL,
    job_requirements TEXT,
    job_responsibilities TEXT,
    experience_level VARCHAR(50),
    education_level VARCHAR(50),
    skills_required JSON,
    benefits TEXT,
    input_type ENUM('text', 'file') DEFAULT 'text',
    source_file_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_company_name (company_name),
    INDEX idx_job_title (job_title),
    INDEX idx_input_type (input_type)
);

-- 3. 简历表
CREATE TABLE IF NOT EXISTS resumes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    original_filename VARCHAR(255),
    file_type ENUM('pdf', 'docx', 'doc', 'txt'),
    file_size INT,
    file_url VARCHAR(500),
    resume_content TEXT,
    parsed_data JSON,
    parsing_status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
    parsing_error_message TEXT,
    parsed_at TIMESTAMP NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_file_type (file_type),
    INDEX idx_parsing_status (parsing_status),
    INDEX idx_is_default (is_default)
);

-- 4. 简历生成记录表
CREATE TABLE IF NOT EXISTS resume_generations (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    job_position_id BIGINT NOT NULL,
    resume_id BIGINT NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    original_resume_content TEXT,
    job_description TEXT,
    optimized_resume_content TEXT,
    optimization_highlights TEXT,
    optimized_resume_pdf_url VARCHAR(500),
    optimized_resume_word_url VARCHAR(500),
    ai_model VARCHAR(100),
    ai_tokens_used INT,
    processing_time_seconds INT,
    error_message TEXT,
    retry_count INT DEFAULT 0,
    is_favorited BOOLEAN DEFAULT FALSE,
    download_count INT DEFAULT 0,
    last_downloaded_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_position_id) REFERENCES job_positions(id) ON DELETE CASCADE,
    FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_job_position_id (job_position_id),
    INDEX idx_resume_id (resume_id),
    INDEX idx_status (status),
    INDEX idx_is_favorited (is_favorited)
);

-- 5. 求职话术生成记录表
CREATE TABLE IF NOT EXISTS cover_letter_generations (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    job_position_id BIGINT NOT NULL,
    resume_id BIGINT NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    original_resume_content TEXT,
    job_description TEXT,
    cover_letter_content TEXT,
    word_count INT,
    ai_model VARCHAR(100),
    ai_tokens_used INT,
    processing_time_seconds INT,
    error_message TEXT,
    retry_count INT DEFAULT 0,
    is_favorited BOOLEAN DEFAULT FALSE,
    copy_count INT DEFAULT 0,
    last_copied_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_position_id) REFERENCES job_positions(id) ON DELETE CASCADE,
    FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_job_position_id (job_position_id),
    INDEX idx_resume_id (resume_id),
    INDEX idx_status (status),
    INDEX idx_is_favorited (is_favorited)
);

-- 6. 用户订阅记录表
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    subscription_type ENUM('basic', 'premium') NOT NULL,
    payment_method VARCHAR(50),
    payment_id VARCHAR(255),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'CNY',
    status ENUM('pending', 'paid', 'cancelled', 'refunded') DEFAULT 'pending',
    starts_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    auto_renew BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_expires_at (expires_at)
);

-- 7. 系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value TEXT,
    config_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    description VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_config_key (config_key),
    INDEX idx_is_active (is_active)
);

-- 8. 用户操作日志表
CREATE TABLE IF NOT EXISTS user_activity_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    activity_type VARCHAR(50) NOT NULL,
    activity_description VARCHAR(500),
    ip_address VARCHAR(45),
    user_agent TEXT,
    request_data JSON,
    response_data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_activity_type (activity_type),
    INDEX idx_created_at (created_at)
);

-- 9. 文件存储表
CREATE TABLE IF NOT EXISTS file_storage (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    mime_type VARCHAR(100),
    storage_provider ENUM('local', 'aws_s3', 'aliyun_oss', 'qcloud_cos') DEFAULT 'local',
    storage_key VARCHAR(500),
    is_public BOOLEAN DEFAULT FALSE,
    download_count INT DEFAULT 0,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_file_type (file_type),
    INDEX idx_storage_provider (storage_provider),
    INDEX idx_expires_at (expires_at)
);

-- 10. AI模型使用统计表
CREATE TABLE IF NOT EXISTS ai_usage_stats (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    generation_id BIGINT,
    generation_type ENUM('resume', 'cover_letter'),
    model_name VARCHAR(100) NOT NULL,
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    total_tokens INT DEFAULT 0,
    cost_amount DECIMAL(10,6) DEFAULT 0,
    processing_time_ms INT DEFAULT 0,
    request_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_generation_type (generation_type),
    INDEX idx_model_name (model_name),
    INDEX idx_request_date (request_date)
);

-- 插入默认系统配置
INSERT INTO system_configs (config_key, config_value, config_type, description) VALUES
('daily_free_generations', '2', 'number', '每日免费生成次数'),
('max_file_size_mb', '10', 'number', '最大文件上传大小(MB)'),
('supported_file_types', '["pdf", "docx", "doc", "txt"]', 'json', '支持的文件类型'),
('ai_model_default', 'gpt-5', 'string', '默认AI模型'),
('file_retention_days', '30', 'number', '文件保留天数'),
('max_resume_length', '5000', 'number', '简历最大长度'),
('max_cover_letter_length', '200', 'number', '求职话术最大长度'),
('max_job_description_length', '10000', 'number', '岗位描述最大长度')
ON DUPLICATE KEY UPDATE config_value = VALUES(config_value);

-- 创建视图：用户生成统计
CREATE OR REPLACE VIEW user_generation_stats AS
SELECT 
    u.id as user_id,
    u.email,
    u.subscription_type,
    COUNT(DISTINCT rg.id) as total_resume_generations,
    COUNT(DISTINCT clg.id) as total_cover_letter_generations,
    COUNT(CASE WHEN rg.status = 'completed' THEN 1 END) as completed_resume_generations,
    COUNT(CASE WHEN clg.status = 'completed' THEN 1 END) as completed_cover_letter_generations,
    COUNT(CASE WHEN rg.is_favorited = TRUE THEN 1 END) as favorited_resumes,
    COUNT(CASE WHEN clg.is_favorited = TRUE THEN 1 END) as favorited_cover_letters,
    SUM(COALESCE(rg.download_count, 0)) as total_resume_downloads,
    SUM(COALESCE(clg.copy_count, 0)) as total_cover_letter_copies,
    GREATEST(MAX(rg.created_at), MAX(clg.created_at)) as last_generation_at
FROM users u
LEFT JOIN resume_generations rg ON u.id = rg.user_id
LEFT JOIN cover_letter_generations clg ON u.id = clg.user_id
GROUP BY u.id, u.email, u.subscription_type;

-- 创建视图：每日生成统计
CREATE OR REPLACE VIEW daily_generation_stats AS
SELECT 
    generation_date,
    SUM(total_generations) as total_generations,
    SUM(completed_generations) as completed_generations,
    SUM(failed_generations) as failed_generations,
    COUNT(DISTINCT active_users) as active_users
FROM (
    SELECT 
        DATE(created_at) as generation_date,
        COUNT(*) as total_generations,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_generations,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_generations,
        user_id as active_users
    FROM resume_generations
    GROUP BY DATE(created_at), user_id
    
    UNION ALL
    
    SELECT 
        DATE(created_at) as generation_date,
        COUNT(*) as total_generations,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_generations,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_generations,
        user_id as active_users
    FROM cover_letter_generations
    GROUP BY DATE(created_at), user_id
) combined_stats
GROUP BY generation_date
ORDER BY generation_date DESC;

-- 显示创建结果
SELECT 'Database and tables created successfully!' as message;
