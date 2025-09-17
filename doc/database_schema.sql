-- FitResume 数据库结构设计
-- 基于原型图功能需求的MySQL数据库设计

-- 创建数据库
CREATE DATABASE IF NOT EXISTS fitresume CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fitresume;

-- 1. 用户表
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL COMMENT '用户邮箱',
    password_hash VARCHAR(255) NOT NULL COMMENT '密码哈希',
    username VARCHAR(100) COMMENT '用户名',
    phone VARCHAR(20) COMMENT '手机号',
    avatar_url VARCHAR(500) COMMENT '头像URL',
    subscription_type ENUM('free', 'basic', 'premium') DEFAULT 'free' COMMENT '订阅类型',
    subscription_expires_at DATETIME COMMENT '订阅到期时间',
    daily_generation_count INT DEFAULT 0 COMMENT '今日生成次数',
    daily_generation_reset_date DATE DEFAULT (CURDATE()) COMMENT '生成次数重置日期',
    total_generation_count INT DEFAULT 0 COMMENT '总生成次数',
    is_active BOOLEAN DEFAULT TRUE COMMENT '账户是否激活',
    email_verified BOOLEAN DEFAULT FALSE COMMENT '邮箱是否验证',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_subscription (subscription_type),
    INDEX idx_created_at (created_at)
) COMMENT '用户表';

-- 2. 岗位信息表
CREATE TABLE job_positions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    job_title VARCHAR(200) NOT NULL COMMENT '岗位标题',
    company_name VARCHAR(200) NOT NULL COMMENT '公司名称',
    company_industry VARCHAR(100) COMMENT '公司行业',
    job_location VARCHAR(100) COMMENT '工作地点',
    salary_range VARCHAR(100) COMMENT '薪资范围',
    job_description TEXT NOT NULL COMMENT '岗位描述',
    job_requirements TEXT COMMENT '岗位要求',
    job_responsibilities TEXT COMMENT '工作职责',
    experience_level VARCHAR(50) COMMENT '经验要求',
    education_level VARCHAR(50) COMMENT '学历要求',
    skills_required JSON COMMENT '技能要求(JSON数组)',
    benefits TEXT COMMENT '福利待遇',
    input_type ENUM('text', 'file') DEFAULT 'text' COMMENT '输入类型',
    source_file_url VARCHAR(500) COMMENT '源文件URL(如果是文件上传)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_company_name (company_name),
    INDEX idx_job_title (job_title),
    INDEX idx_input_type (input_type),
    INDEX idx_created_at (created_at)
) COMMENT '岗位信息表';

-- 3. 简历表
CREATE TABLE resumes (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    original_filename VARCHAR(255) COMMENT '原始文件名',
    file_type ENUM('pdf', 'docx', 'doc', 'txt') NOT NULL COMMENT '文件类型',
    file_size INT COMMENT '文件大小(字节)',
    file_url VARCHAR(500) COMMENT '文件存储URL',
    resume_content TEXT COMMENT '简历文本内容',
    parsed_data JSON COMMENT '解析后的结构化数据',
    parsing_status ENUM('pending', 'success', 'failed') DEFAULT 'pending' COMMENT '解析状态',
    parsing_error_message TEXT COMMENT '解析错误信息',
    parsed_at TIMESTAMP NULL COMMENT '解析时间',
    is_default BOOLEAN DEFAULT FALSE COMMENT '是否为默认简历',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_file_type (file_type),
    INDEX idx_parsing_status (parsing_status),
    INDEX idx_is_default (is_default),
    INDEX idx_created_at (created_at)
) COMMENT '简历表';

-- 4. 简历生成记录表
CREATE TABLE resume_generations (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    job_position_id BIGINT NOT NULL COMMENT '岗位ID',
    resume_id BIGINT NOT NULL COMMENT '简历ID',
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending' COMMENT '生成状态',
    
    -- 输入数据
    original_resume_content TEXT COMMENT '原始简历内容',
    job_description TEXT COMMENT '岗位描述',
    
    -- 生成结果
    optimized_resume_content TEXT COMMENT '优化后的简历内容',
    optimization_highlights TEXT COMMENT '优化亮点说明',
    
    -- 文件存储
    optimized_resume_pdf_url VARCHAR(500) COMMENT '优化简历PDF文件URL',
    optimized_resume_word_url VARCHAR(500) COMMENT '优化简历Word文件URL',
    
    -- AI处理信息
    ai_model VARCHAR(100) COMMENT '使用的AI模型',
    ai_tokens_used INT COMMENT '消耗的AI tokens',
    processing_time_seconds INT COMMENT '处理时间(秒)',
    
    -- 错误处理
    error_message TEXT COMMENT '错误信息',
    retry_count INT DEFAULT 0 COMMENT '重试次数',
    
    -- 用户操作
    is_favorited BOOLEAN DEFAULT FALSE COMMENT '是否收藏',
    download_count INT DEFAULT 0 COMMENT '下载次数',
    last_downloaded_at TIMESTAMP NULL COMMENT '最后下载时间',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL COMMENT '完成时间',
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_position_id) REFERENCES job_positions(id) ON DELETE CASCADE,
    FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    
    INDEX idx_user_id (user_id),
    INDEX idx_job_position_id (job_position_id),
    INDEX idx_resume_id (resume_id),
    INDEX idx_status (status),
    INDEX idx_is_favorited (is_favorited),
    INDEX idx_created_at (created_at),
    INDEX idx_completed_at (completed_at)
) COMMENT '简历生成记录表';

-- 5. 求职话术生成记录表
CREATE TABLE cover_letter_generations (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    job_position_id BIGINT NOT NULL COMMENT '岗位ID',
    resume_id BIGINT NOT NULL COMMENT '简历ID',
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending' COMMENT '生成状态',
    
    -- 输入数据
    original_resume_content TEXT COMMENT '原始简历内容',
    job_description TEXT COMMENT '岗位描述',
    
    -- 生成结果
    cover_letter_content TEXT COMMENT '求职话术内容',
    word_count INT COMMENT '字数统计',
    
    -- AI处理信息
    ai_model VARCHAR(100) COMMENT '使用的AI模型',
    ai_tokens_used INT COMMENT '消耗的AI tokens',
    processing_time_seconds INT COMMENT '处理时间(秒)',
    
    -- 错误处理
    error_message TEXT COMMENT '错误信息',
    retry_count INT DEFAULT 0 COMMENT '重试次数',
    
    -- 用户操作
    is_favorited BOOLEAN DEFAULT FALSE COMMENT '是否收藏',
    copy_count INT DEFAULT 0 COMMENT '复制次数',
    last_copied_at TIMESTAMP NULL COMMENT '最后复制时间',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL COMMENT '完成时间',
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_position_id) REFERENCES job_positions(id) ON DELETE CASCADE,
    FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
    
    INDEX idx_user_id (user_id),
    INDEX idx_job_position_id (job_position_id),
    INDEX idx_resume_id (resume_id),
    INDEX idx_status (status),
    INDEX idx_is_favorited (is_favorited),
    INDEX idx_created_at (created_at),
    INDEX idx_completed_at (completed_at)
) COMMENT '求职话术生成记录表';

-- 6. 用户订阅记录表
CREATE TABLE user_subscriptions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    subscription_type ENUM('basic', 'premium') NOT NULL COMMENT '订阅类型',
    payment_method VARCHAR(50) COMMENT '支付方式',
    payment_id VARCHAR(255) COMMENT '支付平台订单ID',
    amount DECIMAL(10,2) NOT NULL COMMENT '支付金额',
    currency VARCHAR(10) DEFAULT 'CNY' COMMENT '货币类型',
    status ENUM('pending', 'paid', 'cancelled', 'refunded') DEFAULT 'pending' COMMENT '支付状态',
    starts_at TIMESTAMP NOT NULL COMMENT '订阅开始时间',
    expires_at TIMESTAMP NOT NULL COMMENT '订阅到期时间',
    auto_renew BOOLEAN DEFAULT TRUE COMMENT '是否自动续费',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_subscription_type (subscription_type),
    INDEX idx_status (status),
    INDEX idx_expires_at (expires_at),
    INDEX idx_created_at (created_at)
) COMMENT '用户订阅记录表';

-- 7. 系统配置表
CREATE TABLE system_configs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) UNIQUE NOT NULL COMMENT '配置键',
    config_value TEXT COMMENT '配置值',
    config_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string' COMMENT '配置类型',
    description VARCHAR(500) COMMENT '配置描述',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_config_key (config_key),
    INDEX idx_is_active (is_active)
) COMMENT '系统配置表';

-- 8. 用户操作日志表
CREATE TABLE user_activity_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    activity_type VARCHAR(50) NOT NULL COMMENT '操作类型',
    activity_description VARCHAR(500) COMMENT '操作描述',
    ip_address VARCHAR(45) COMMENT 'IP地址',
    user_agent TEXT COMMENT '用户代理',
    request_data JSON COMMENT '请求数据',
    response_data JSON COMMENT '响应数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_activity_type (activity_type),
    INDEX idx_created_at (created_at)
) COMMENT '用户操作日志表';

-- 9. 文件存储表
CREATE TABLE file_storage (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    file_name VARCHAR(255) NOT NULL COMMENT '文件名',
    file_path VARCHAR(500) NOT NULL COMMENT '文件路径',
    file_size INT NOT NULL COMMENT '文件大小(字节)',
    file_type VARCHAR(100) NOT NULL COMMENT '文件类型',
    mime_type VARCHAR(100) COMMENT 'MIME类型',
    storage_provider ENUM('local', 'aws_s3', 'aliyun_oss', 'qcloud_cos') DEFAULT 'local' COMMENT '存储提供商',
    storage_key VARCHAR(500) COMMENT '存储键',
    is_public BOOLEAN DEFAULT FALSE COMMENT '是否公开访问',
    download_count INT DEFAULT 0 COMMENT '下载次数',
    expires_at TIMESTAMP NULL COMMENT '过期时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_file_type (file_type),
    INDEX idx_storage_provider (storage_provider),
    INDEX idx_is_public (is_public),
    INDEX idx_expires_at (expires_at),
    INDEX idx_created_at (created_at)
) COMMENT '文件存储表';

-- 10. AI模型使用统计表
CREATE TABLE ai_usage_stats (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    generation_id BIGINT COMMENT '生成记录ID',
    generation_type ENUM('resume', 'cover_letter') NOT NULL COMMENT '生成类型',
    model_name VARCHAR(100) NOT NULL COMMENT 'AI模型名称',
    prompt_tokens INT DEFAULT 0 COMMENT '输入tokens',
    completion_tokens INT DEFAULT 0 COMMENT '输出tokens',
    total_tokens INT DEFAULT 0 COMMENT '总tokens',
    cost_amount DECIMAL(10,6) DEFAULT 0 COMMENT '成本金额',
    processing_time_ms INT DEFAULT 0 COMMENT '处理时间(毫秒)',
    request_date DATE NOT NULL COMMENT '请求日期',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_generation_id (generation_id),
    INDEX idx_generation_type (generation_type),
    INDEX idx_model_name (model_name),
    INDEX idx_request_date (request_date),
    INDEX idx_created_at (created_at)
) COMMENT 'AI模型使用统计表';

-- 插入初始系统配置
INSERT INTO system_configs (config_key, config_value, config_type, description) VALUES
('daily_free_generations', '2', 'number', '每日免费生成次数'),
('max_file_size_mb', '10', 'number', '最大文件上传大小(MB)'),
('supported_file_types', '["pdf", "docx", "doc", "txt"]', 'json', '支持的文件类型'),
('ai_model_default', 'gpt-4', 'string', '默认AI模型'),
('file_retention_days', '30', 'number', '文件保留天数'),
('max_resume_length', '5000', 'number', '简历最大长度'),
('max_cover_letter_length', '200', 'number', '求职话术最大长度'),
('max_job_description_length', '10000', 'number', '岗位描述最大长度');

-- 创建视图：用户生成统计
CREATE VIEW user_generation_stats AS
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
CREATE VIEW daily_generation_stats AS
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
