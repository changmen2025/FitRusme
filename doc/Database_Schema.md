# FitResume 数据库结构设计文档

## 📋 概述

本文档详细描述了 FitResume 项目的 MySQL 数据库结构设计。该数据库支持用户注册、简历上传、岗位信息输入、AI 生成优化简历和求职话术等核心功能。

## 🎯 设计原则

- **功能分离**：简历生成和求职话术生成独立管理
- **用户友好**：支持文本输入和文件上传两种方式
- **扩展性强**：支持多种订阅模式和存储提供商
- **数据完整**：完整的外键约束和审计日志
- **性能优化**：合理的索引设计和视图优化

## 📊 数据库表结构

### 1. 用户表 (users)

**功能**：存储用户基本信息和订阅状态

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 用户ID | PRIMARY KEY, AUTO_INCREMENT |
| email | VARCHAR(255) | 用户邮箱 | UNIQUE, NOT NULL |
| password_hash | VARCHAR(255) | 密码哈希 | NOT NULL |
| username | VARCHAR(100) | 用户名 | - |
| phone | VARCHAR(20) | 手机号 | - |
| avatar_url | VARCHAR(500) | 头像URL | - |
| subscription_type | ENUM | 订阅类型 | 'free', 'basic', 'premium' |
| subscription_expires_at | DATETIME | 订阅到期时间 | - |
| daily_generation_count | INT | 今日生成次数 | DEFAULT 0 |
| daily_generation_reset_date | DATE | 生成次数重置日期 | DEFAULT CURDATE() |
| total_generation_count | INT | 总生成次数 | DEFAULT 0 |
| is_active | BOOLEAN | 账户是否激活 | DEFAULT TRUE |
| email_verified | BOOLEAN | 邮箱是否验证 | DEFAULT FALSE |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

**索引**：
- `idx_email` - 邮箱索引
- `idx_subscription` - 订阅类型索引
- `idx_created_at` - 创建时间索引

### 2. 岗位信息表 (job_positions)

**功能**：存储用户输入的岗位信息

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 岗位ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| job_title | VARCHAR(200) | 岗位标题 | NOT NULL |
| company_name | VARCHAR(200) | 公司名称 | NOT NULL |
| company_industry | VARCHAR(100) | 公司行业 | - |
| job_location | VARCHAR(100) | 工作地点 | - |
| salary_range | VARCHAR(100) | 薪资范围 | - |
| job_description | TEXT | 岗位描述 | NOT NULL |
| job_requirements | TEXT | 岗位要求 | - |
| job_responsibilities | TEXT | 工作职责 | - |
| experience_level | VARCHAR(50) | 经验要求 | - |
| education_level | VARCHAR(50) | 学历要求 | - |
| skills_required | JSON | 技能要求 | JSON数组 |
| benefits | TEXT | 福利待遇 | - |
| input_type | ENUM | 输入类型 | 'text', 'file' |
| source_file_url | VARCHAR(500) | 源文件URL | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

**外键关系**：
- `user_id` → `users(id)` ON DELETE CASCADE

**索引**：
- `idx_user_id` - 用户ID索引
- `idx_company_name` - 公司名称索引
- `idx_job_title` - 岗位标题索引
- `idx_input_type` - 输入类型索引

### 3. 简历表 (resumes)

**功能**：存储用户上传的原始简历文件

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 简历ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| original_filename | VARCHAR(255) | 原始文件名 | - |
| file_type | ENUM | 文件类型 | 'pdf', 'docx', 'doc', 'txt' |
| file_size | INT | 文件大小(字节) | - |
| file_url | VARCHAR(500) | 文件存储URL | - |
| resume_content | TEXT | 简历文本内容 | - |
| parsed_data | JSON | 解析后的结构化数据 | - |
| parsing_status | ENUM | 解析状态 | 'pending', 'success', 'failed' |
| parsing_error_message | TEXT | 解析错误信息 | - |
| parsed_at | TIMESTAMP | 解析时间 | - |
| is_default | BOOLEAN | 是否为默认简历 | DEFAULT FALSE |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

**外键关系**：
- `user_id` → `users(id)` ON DELETE CASCADE

**索引**：
- `idx_user_id` - 用户ID索引
- `idx_file_type` - 文件类型索引
- `idx_parsing_status` - 解析状态索引
- `idx_is_default` - 默认简历索引

### 4. 简历生成记录表 (resume_generations)

**功能**：记录AI优化简历的生成过程

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 生成记录ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| job_position_id | BIGINT | 岗位ID | FOREIGN KEY, NOT NULL |
| resume_id | BIGINT | 简历ID | FOREIGN KEY, NOT NULL |
| status | ENUM | 生成状态 | 'pending', 'processing', 'completed', 'failed' |
| original_resume_content | TEXT | 原始简历内容 | - |
| job_description | TEXT | 岗位描述 | - |
| optimized_resume_content | TEXT | 优化后的简历内容 | - |
| optimization_highlights | TEXT | 优化亮点说明 | - |
| optimized_resume_pdf_url | VARCHAR(500) | 优化简历PDF文件URL | - |
| optimized_resume_word_url | VARCHAR(500) | 优化简历Word文件URL | - |
| ai_model | VARCHAR(100) | 使用的AI模型 | - |
| ai_tokens_used | INT | 消耗的AI tokens | - |
| processing_time_seconds | INT | 处理时间(秒) | - |
| error_message | TEXT | 错误信息 | - |
| retry_count | INT | 重试次数 | DEFAULT 0 |
| is_favorited | BOOLEAN | 是否收藏 | DEFAULT FALSE |
| download_count | INT | 下载次数 | DEFAULT 0 |
| last_downloaded_at | TIMESTAMP | 最后下载时间 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |
| completed_at | TIMESTAMP | 完成时间 | - |

**外键关系**：
- `user_id` → `users(id)` ON DELETE CASCADE
- `job_position_id` → `job_positions(id)` ON DELETE CASCADE
- `resume_id` → `resumes(id)` ON DELETE CASCADE

**索引**：
- `idx_user_id` - 用户ID索引
- `idx_job_position_id` - 岗位ID索引
- `idx_resume_id` - 简历ID索引
- `idx_status` - 生成状态索引
- `idx_is_favorited` - 收藏状态索引

### 5. 求职话术生成记录表 (cover_letter_generations)

**功能**：记录AI生成求职话术的过程

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 生成记录ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| job_position_id | BIGINT | 岗位ID | FOREIGN KEY, NOT NULL |
| resume_id | BIGINT | 简历ID | FOREIGN KEY, NOT NULL |
| status | ENUM | 生成状态 | 'pending', 'processing', 'completed', 'failed' |
| original_resume_content | TEXT | 原始简历内容 | - |
| job_description | TEXT | 岗位描述 | - |
| cover_letter_content | TEXT | 求职话术内容 | - |
| word_count | INT | 字数统计 | - |
| ai_model | VARCHAR(100) | 使用的AI模型 | - |
| ai_tokens_used | INT | 消耗的AI tokens | - |
| processing_time_seconds | INT | 处理时间(秒) | - |
| error_message | TEXT | 错误信息 | - |
| retry_count | INT | 重试次数 | DEFAULT 0 |
| is_favorited | BOOLEAN | 是否收藏 | DEFAULT FALSE |
| copy_count | INT | 复制次数 | DEFAULT 0 |
| last_copied_at | TIMESTAMP | 最后复制时间 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |
| completed_at | TIMESTAMP | 完成时间 | - |

**外键关系**：
- `user_id` → `users(id)` ON DELETE CASCADE
- `job_position_id` → `job_positions(id)` ON DELETE CASCADE
- `resume_id` → `resumes(id)` ON DELETE CASCADE

**索引**：
- `idx_user_id` - 用户ID索引
- `idx_job_position_id` - 岗位ID索引
- `idx_resume_id` - 简历ID索引
- `idx_status` - 生成状态索引
- `idx_is_favorited` - 收藏状态索引

### 6. 用户订阅记录表 (user_subscriptions)

**功能**：管理用户的付费订阅

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 订阅记录ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| subscription_type | ENUM | 订阅类型 | 'basic', 'premium' |
| payment_method | VARCHAR(50) | 支付方式 | - |
| payment_id | VARCHAR(255) | 支付平台订单ID | - |
| amount | DECIMAL(10,2) | 支付金额 | NOT NULL |
| currency | VARCHAR(10) | 货币类型 | DEFAULT 'CNY' |
| status | ENUM | 支付状态 | 'pending', 'paid', 'cancelled', 'refunded' |
| starts_at | TIMESTAMP | 订阅开始时间 | NOT NULL |
| expires_at | TIMESTAMP | 订阅到期时间 | NOT NULL |
| auto_renew | BOOLEAN | 是否自动续费 | DEFAULT TRUE |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

**外键关系**：
- `user_id` → `users(id)` ON DELETE CASCADE

### 7. 系统配置表 (system_configs)

**功能**：存储系统配置参数

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | INT | 配置ID | PRIMARY KEY, AUTO_INCREMENT |
| config_key | VARCHAR(100) | 配置键 | UNIQUE, NOT NULL |
| config_value | TEXT | 配置值 | - |
| config_type | ENUM | 配置类型 | 'string', 'number', 'boolean', 'json' |
| description | VARCHAR(500) | 配置描述 | - |
| is_active | BOOLEAN | 是否启用 | DEFAULT TRUE |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

### 8. 用户操作日志表 (user_activity_logs)

**功能**：记录用户操作行为

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 日志ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| activity_type | VARCHAR(50) | 操作类型 | NOT NULL |
| activity_description | VARCHAR(500) | 操作描述 | - |
| ip_address | VARCHAR(45) | IP地址 | - |
| user_agent | TEXT | 用户代理 | - |
| request_data | JSON | 请求数据 | - |
| response_data | JSON | 响应数据 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |

### 9. 文件存储表 (file_storage)

**功能**：统一管理文件存储信息

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 文件ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| file_name | VARCHAR(255) | 文件名 | NOT NULL |
| file_path | VARCHAR(500) | 文件路径 | NOT NULL |
| file_size | INT | 文件大小(字节) | NOT NULL |
| file_type | VARCHAR(100) | 文件类型 | NOT NULL |
| mime_type | VARCHAR(100) | MIME类型 | - |
| storage_provider | ENUM | 存储提供商 | 'local', 'aws_s3', 'aliyun_oss', 'qcloud_cos' |
| storage_key | VARCHAR(500) | 存储键 | - |
| is_public | BOOLEAN | 是否公开访问 | DEFAULT FALSE |
| download_count | INT | 下载次数 | DEFAULT 0 |
| expires_at | TIMESTAMP | 过期时间 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

### 10. AI模型使用统计表 (ai_usage_stats)

**功能**：统计AI模型使用情况和成本

| 字段名 | 类型 | 说明 | 约束 |
|--------|------|------|------|
| id | BIGINT | 统计ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | 用户ID | FOREIGN KEY, NOT NULL |
| generation_id | BIGINT | 生成记录ID | - |
| generation_type | ENUM | 生成类型 | 'resume', 'cover_letter' |
| model_name | VARCHAR(100) | AI模型名称 | NOT NULL |
| prompt_tokens | INT | 输入tokens | DEFAULT 0 |
| completion_tokens | INT | 输出tokens | DEFAULT 0 |
| total_tokens | INT | 总tokens | DEFAULT 0 |
| cost_amount | DECIMAL(10,6) | 成本金额 | DEFAULT 0 |
| processing_time_ms | INT | 处理时间(毫秒) | DEFAULT 0 |
| request_date | DATE | 请求日期 | NOT NULL |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |

## 📈 视图设计

### 1. 用户生成统计视图 (user_generation_stats)

**功能**：提供用户生成数据的汇总统计

```sql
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
```

### 2. 每日生成统计视图 (daily_generation_stats)

**功能**：提供每日生成数据的统计

```sql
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
```

## ⚙️ 系统配置

### 默认配置参数

| 配置键 | 配置值 | 类型 | 说明 |
|--------|--------|------|------|
| daily_free_generations | 2 | number | 每日免费生成次数 |
| max_file_size_mb | 10 | number | 最大文件上传大小(MB) |
| supported_file_types | ["pdf", "docx", "doc", "txt"] | json | 支持的文件类型 |
| ai_model_default | gpt-4 | string | 默认AI模型 |
| file_retention_days | 30 | number | 文件保留天数 |
| max_resume_length | 5000 | number | 简历最大长度 |
| max_cover_letter_length | 200 | number | 求职话术最大长度 |
| max_job_description_length | 10000 | number | 岗位描述最大长度 |

## 🔄 业务流程

### 1. 用户注册流程
```
用户注册 → users表插入记录 → 设置默认订阅类型为'free'
```

### 2. 简历上传流程
```
用户上传简历 → resumes表插入记录 → 解析简历内容 → 更新parsing_status
```

### 3. 岗位信息输入流程
```
用户输入岗位信息 → job_positions表插入记录 → 支持文本或文件输入
```

### 4. 简历生成流程
```
用户选择生成简历 → resume_generations表插入记录 → AI处理 → 更新状态和结果
```

### 5. 求职话术生成流程
```
用户选择生成求职话术 → cover_letter_generations表插入记录 → AI处理 → 更新状态和结果
```

## 🚀 扩展性设计

### 1. 订阅模式扩展
- 支持多种订阅类型
- 灵活的订阅到期时间管理
- 自动续费功能

### 2. 存储提供商扩展
- 支持本地存储
- 支持云存储（AWS S3、阿里云OSS、腾讯云COS）
- 统一的文件管理接口

### 3. AI模型扩展
- 支持多种AI模型
- 详细的token使用统计
- 成本计算和管理

### 4. 文件类型扩展
- 支持多种简历文件格式
- 支持岗位描述文件上传
- 灵活的文件解析机制

## 📊 性能优化

### 1. 索引优化
- 为常用查询字段建立索引
- 复合索引优化多条件查询
- 外键索引保证关联查询性能

### 2. 分区策略
- 按时间分区日志表
- 按用户ID分区大表
- 定期清理过期数据

### 3. 缓存策略
- 系统配置缓存
- 用户信息缓存
- 生成结果缓存

## 🔒 数据安全

### 1. 数据完整性
- 外键约束保证数据一致性
- 非空约束保证必要数据
- 枚举约束保证数据有效性

### 2. 数据备份
- 定期全量备份
- 增量备份策略
- 跨地域备份

### 3. 访问控制
- 用户权限管理
- API访问控制
- 敏感数据加密

## 📝 维护建议

### 1. 定期维护
- 清理过期文件
- 优化数据库性能
- 更新系统配置

### 2. 监控指标
- 数据库连接数
- 查询响应时间
- 存储空间使用率
- AI token消耗量

### 3. 扩展规划
- 分库分表策略
- 读写分离
- 缓存层设计
- 微服务架构

---

**文档版本**：v1.0  
**最后更新**：2024年1月  
**维护人员**：FitResume开发团队
