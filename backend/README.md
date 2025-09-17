# FitResume Backend API

FitResume 后端API服务器，提供用户注册、登录、简历生成等核心功能。

## 🚀 快速开始

### 环境要求

- Node.js >= 16.0.0
- MySQL >= 8.0
- npm 或 yarn

### 安装依赖

```bash
cd backend
npm install
```

### 配置环境变量

数据库配置已经预设好了，使用以下信息：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=fitresume
DB_USER=root
DB_PASSWORD=12345678

# JWT配置
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# 服务器配置
PORT=3000
NODE_ENV=development
```

> **注意**：请确保MySQL服务正在运行，并且用户名密码正确。

### 🔐 安全配置

**重要**：JWT密钥已自动生成并配置为安全值。请勿修改JWT_SECRET，否则会导致所有用户需要重新登录。

详细配置说明请查看：[CONFIG_GUIDE.md](./CONFIG_GUIDE.md)

### 初始化数据库

1. 确保MySQL服务正在运行
2. 执行数据库初始化脚本：

```bash
mysql -u root -p < database/init.sql
```

### 启动服务器

#### 方法一：使用启动脚本（推荐）
```bash
./start.sh
```

#### 方法二：手动启动
开发模式：
```bash
npm run dev
```

生产模式：
```bash
npm start
```

服务器将在 `http://localhost:3000` 启动

## 📚 API文档

### 认证相关接口

#### 用户注册
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123"
}
```

#### 用户登录
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

#### 获取用户信息
```
GET /api/auth/me
Authorization: Bearer <token>
```

#### 更新用户信息
```
PUT /api/auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "newusername",
  "email": "newemail@example.com"
}
```

#### 修改密码
```
PUT /api/auth/password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

#### 退出登录
```
POST /api/auth/logout
Authorization: Bearer <token>
```

#### 删除账户
```
DELETE /api/auth/account
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "password123"
}
```

### 响应格式

所有API响应都遵循统一格式：

```json
{
  "success": true,
  "message": "操作成功",
  "data": {
    // 具体数据
  }
}
```

错误响应：
```json
{
  "success": false,
  "message": "错误信息",
  "errors": [
    // 详细错误信息
  ]
}
```

## 🔧 技术栈

- **Node.js** - 运行时环境
- **Express.js** - Web框架
- **MySQL2** - 数据库驱动
- **JWT** - 身份认证
- **bcryptjs** - 密码加密
- **express-validator** - 数据验证
- **helmet** - 安全中间件
- **cors** - 跨域处理
- **express-rate-limit** - 请求限制

## 🏗️ 项目结构

```
backend/
├── config/
│   └── database.js          # 数据库配置
├── database/
│   └── init.sql            # 数据库初始化脚本
├── middleware/
│   └── auth.js             # 认证中间件
├── models/
│   └── User.js             # 用户模型
├── routes/
│   └── auth.js             # 认证路由
├── utils/
│   ├── jwt.js              # JWT工具
│   └── password.js         # 密码工具
├── config.env              # 环境配置
├── package.json            # 项目配置
└── server.js               # 服务器入口
```

## 🔒 安全特性

- **密码加密** - 使用bcryptjs加密存储
- **JWT认证** - 无状态身份认证
- **请求限制** - 防止暴力攻击
- **数据验证** - 严格的输入验证
- **SQL注入防护** - 使用参数化查询
- **CORS配置** - 跨域请求控制

## 🧪 测试

运行测试：
```bash
npm test
```

## 📝 开发说明

### 数据库设计

数据库设计遵循以下原则：
- 功能分离：简历生成和求职话术生成独立管理
- 用户友好：支持文本输入和文件上传两种方式
- 扩展性强：支持多种订阅模式和存储提供商
- 数据完整：完整的外键约束和审计日志

### 认证流程

1. 用户注册时密码被加密存储
2. 登录成功后生成JWT Token
3. 后续请求需要在Header中携带Token
4. 服务器验证Token并获取用户信息

### 错误处理

- 统一的错误响应格式
- 详细的错误日志记录
- 用户友好的错误信息
- 生产环境错误信息脱敏

## 🚀 部署

### Docker部署

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

### PM2部署

```bash
npm install -g pm2
pm2 start server.js --name fitresume-api
pm2 save
pm2 startup
```

## 📞 支持

如有问题，请联系开发团队或提交Issue。

---

**版本**: v1.0.0  
**维护**: FitResume开发团队
