# 🔐 FitResume 环境配置管理指南

## 📋 配置文件说明

### `config.env` 文件包含以下配置：

#### 🔒 **安全配置**
- **JWT_SECRET**: JWT签名密钥（已更新为安全密钥）
- **JWT_EXPIRES_IN**: Token有效期（7天）

#### 🗄️ **数据库配置**
- **DB_HOST**: 数据库主机（localhost）
- **DB_PORT**: 数据库端口（3306）
- **DB_NAME**: 数据库名称（fitresume）
- **DB_USER**: 数据库用户名（root）
- **DB_PASSWORD**: 数据库密码（12345678）

#### 🖥️ **服务器配置**
- **PORT**: API服务端口（3000）
- **NODE_ENV**: 运行环境（development）

#### 📁 **文件配置**
- **MAX_FILE_SIZE**: 最大文件大小（10MB）
- **UPLOAD_PATH**: 文件上传路径

#### 🛡️ **安全限制**
- **BCRYPT_ROUNDS**: 密码加密轮数（12）
- **RATE_LIMIT_WINDOW_MS**: 请求限制时间窗口（15分钟）
- **RATE_LIMIT_MAX_REQUESTS**: 最大请求次数（100次）

#### 🌐 **CORS配置**
- **CORS_ORIGIN**: 允许的前端域名（http://localhost:8000）

## ⚠️ 重要安全提醒

### 🔐 JWT密钥管理
- **当前密钥**: 已更新为安全的随机密钥
- **保密性**: 绝对不要将JWT_SECRET泄露给任何人
- **版本控制**: 不要将config.env文件提交到Git仓库

### 🗄️ 数据库安全
- **密码**: 当前使用简单密码，生产环境请使用强密码
- **权限**: 确保数据库用户只有必要的权限
- **备份**: 定期备份数据库

## 🚀 不同环境配置

### 开发环境 (Development)
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
```

### 生产环境 (Production)
```env
NODE_ENV=production
PORT=80
DB_HOST=your-production-db-host
JWT_SECRET=your-production-secret-key
```

## 📝 配置管理最佳实践

### 1. 环境变量分离
- 开发环境：使用 `config.env`
- 生产环境：使用系统环境变量或Docker secrets

### 2. 密钥轮换
- 定期更换JWT_SECRET
- 更换后需要重新登录所有用户

### 3. 配置文件保护
```bash
# 设置文件权限（仅所有者可读写）
chmod 600 config.env
```

### 4. 版本控制
```bash
# 添加到.gitignore
echo "config.env" >> .gitignore
echo ".env" >> .gitignore
```

## 🔧 配置修改指南

### 修改JWT过期时间
```env
# 1小时
JWT_EXPIRES_IN=1h

# 1天
JWT_EXPIRES_IN=1d

# 30天
JWT_EXPIRES_IN=30d
```

### 修改请求限制
```env
# 每分钟最多10次请求
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=10
```

### 修改文件上传限制
```env
# 50MB
MAX_FILE_SIZE=52428800
```

## 🛠️ 故障排除

### 常见问题

1. **JWT Token无效**
   - 检查JWT_SECRET是否正确
   - 确认Token未过期

2. **数据库连接失败**
   - 检查MySQL服务是否运行
   - 验证用户名密码是否正确

3. **CORS错误**
   - 检查CORS_ORIGIN配置
   - 确认前端域名匹配

### 调试命令
```bash
# 检查环境变量
node -e "console.log(process.env)"

# 测试数据库连接
mysql -u root -p12345678 -e "SELECT 1;"

# 检查端口占用
lsof -i :3000
```

## 📞 支持

如有配置问题，请联系开发团队或查看项目文档。
