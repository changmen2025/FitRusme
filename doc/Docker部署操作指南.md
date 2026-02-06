# FitResume Docker 部署操作指南（方案一）

## 📋 部署前准备

### 服务器要求
- **系统**：Ubuntu 20.04/22.04、CentOS 7/8 或 Debian
- **配置**：2核 CPU、4GB 内存（推荐 8GB，Puppeteer 需较多内存）
- **磁盘**：40GB 及以上
- **端口**：80（HTTP）、443（HTTPS，可选）、3306（MySQL 管理，可选）

### 本地准备
- 确保项目代码完整
- 准备好域名（可选，可用 IP 访问）
- 确认 DMX API 密钥有效

---

## 🚀 第一步：上传代码到服务器

### 方法 A：Git 克隆（推荐）

```bash
# SSH 连接服务器
ssh root@你的服务器IP

# 进入目录
cd /opt   # 或 /root、/home 等

# 克隆项目
git clone <你的仓库地址> fitresume
cd fitresume
```

### 方法 B：SCP 上传

```bash
# 在本地执行
cd /Users/changmen/Documents/FitResume
tar --exclude='node_modules' --exclude='.git' -czf fitresume.tar.gz .
scp fitresume.tar.gz root@你的服务器IP:/opt/

# 在服务器上解压
ssh root@你的服务器IP
cd /opt && mkdir -p fitresume && tar -xzf fitresume.tar.gz -C fitresume
```

---

## ⚙️ 第二步：配置环境变量

```bash
cd /opt/fitresume

# 复制环境变量模板
cp .env.example .env

# 编辑配置
nano .env
```

### 必须修改的配置

```env
# 生产环境
NODE_ENV=production

# JWT 密钥（必须修改！）
# 生成命令：openssl rand -hex 32
JWT_SECRET=替换为64位以上的随机字符串

# CORS 配置（改成你的域名或 IP）
# 示例：CORS_ORIGIN=https://fitresume.example.com
# 或：CORS_ORIGIN=http://你的服务器IP
CORS_ORIGIN=http://你的域名或IP

# 数据库密码（建议修改）
DB_ROOT_PASSWORD=强密码
DB_PASSWORD=强密码
```

### 可选配置

```env
# 数据库名和用户（可保持默认）
DB_NAME=fitresume
DB_USER=fitresume_user

# 时区
TZ=Asia/Shanghai
```

保存后退出（Ctrl+O → Enter → Ctrl+X）

---

## 📁 第三步：创建必要目录

```bash
cd /opt/fitresume

# 创建 SSL 证书目录（无证书时可留空）
mkdir -p ssl

# 创建上传和日志目录
mkdir -p backend/uploads backend/logs

# 设置权限
chmod -R 755 backend/uploads backend/logs
```

---

## 🐳 第四步：安装 Docker 和 Docker Compose

### 若未安装 Docker

```bash
# 一键安装 Docker
curl -fsSL https://get.docker.com | sh

# 启动并设置开机自启
systemctl start docker
systemctl enable docker

# 安装 Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# 验证
docker --version
docker-compose --version
```

---

## 🔨 第五步：构建并启动

```bash
cd /opt/fitresume

# 加载环境变量
export $(cat .env | xargs)

# 构建镜像（首次约 5-10 分钟）
docker-compose build

# 启动所有服务
docker-compose up -d

# 查看状态
docker-compose ps
```

### 预期输出

```
NAME                IMAGE               STATUS          PORTS
fitresume-app       fitresume-app       Up (healthy)    0.0.0.0:3000->3000/tcp
fitresume-mysql     mysql:8.0           Up (healthy)    0.0.0.0:3306->3306/tcp
fitresume-nginx     nginx:alpine        Up (healthy)    0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
```

---

## ✅ 第六步：验证部署

```bash
# 健康检查
curl http://localhost/health

# 或通过服务器 IP
curl http://你的服务器IP/health
```

### 浏览器访问

- **HTTP**：`http://你的域名或IP`
- **首页**：`http://你的域名或IP/index.html`

---

## 🔧 常用管理命令

### 查看日志

```bash
# 所有服务
docker-compose logs -f

# 仅后端
docker-compose logs -f app

# 仅 Nginx
docker-compose logs -f nginx

# 仅 MySQL
docker-compose logs -f mysql
```

### 重启服务

```bash
# 重启全部
docker-compose restart

# 仅重启后端
docker-compose restart app
```

### 停止服务

```bash
docker-compose stop
```

### 启动服务

```bash
docker-compose start
```

### 完全停止并删除容器

```bash
docker-compose down
# 保留数据卷：docker-compose down
# 删除数据卷：docker-compose down -v
```

---

## 🔒 配置 HTTPS（可选）

### 1. 获取 SSL 证书

**Let's Encrypt（免费）：**

```bash
# 安装 certbot
apt install -y certbot

# 获取证书（需先停止 nginx 占用 80 端口，或使用 DNS 验证）
certbot certonly --standalone -d 你的域名.com
```

证书将保存在 `/etc/letsencrypt/live/你的域名/`

### 2. 配置 Nginx

```bash
# 复制证书到项目目录
mkdir -p /opt/fitresume/ssl
cp /etc/letsencrypt/live/你的域名/fullchain.pem /opt/fitresume/ssl/cert.pem
cp /etc/letsencrypt/live/你的域名/privkey.pem /opt/fitresume/ssl/key.pem
```

编辑 `nginx.conf`，取消 HTTPS 相关注释并配置证书路径，然后重启：

```bash
docker-compose restart nginx
```

---

## 🔄 更新部署

```bash
cd /opt/fitresume

# 拉取最新代码
git pull

# 重新构建并启动
docker-compose build --no-cache app
docker-compose up -d

# 查看日志确认
docker-compose logs -f app
```

---

## 🐛 故障排查

### 1. 容器无法启动

```bash
# 查看详细日志
docker-compose logs app

# 检查端口占用
netstat -tuln | grep -E '80|3000|3306'
```

### 2. 数据库连接失败

```bash
# 进入 MySQL 容器测试
docker-compose exec mysql mysql -u fitresume_user -pfitresume_pass123 -e "SELECT 1"

# 检查 MySQL 日志
docker-compose logs mysql
```

### 3. 前端页面 404

- 确认 `frontend` 目录已挂载到 nginx
- 检查 `docker-compose.yml` 中 nginx 的 volumes 配置

### 4. API 请求跨域错误

- 检查 `.env` 中 `CORS_ORIGIN` 是否与访问域名一致
- 确保包含协议（`http://` 或 `https://`）

### 5. Puppeteer 相关错误

- 确保服务器内存 ≥ 4GB
- 若需 Chromium，Dockerfile 需安装相关依赖（当前使用 alpine 可能需调整）

---

## 📊 部署架构说明

```
用户请求
    ↓
Nginx (80/443)
    ├── /          → 前端静态文件 (frontend/)
    ├── /api/      → 后端 API (app:3000)
    ├── /uploads/  → 上传文件
    └── /health    → 健康检查
    ↓
Node.js 应用 (app)
    ↓
MySQL (mysql:3306)
```

---

## 📌 部署检查清单

- [ ] 代码已上传到服务器
- [ ] `.env` 已配置，JWT_SECRET 已修改
- [ ] CORS_ORIGIN 已设置为实际访问地址
- [ ] `ssl`、`backend/uploads`、`backend/logs` 目录已创建
- [ ] Docker 和 Docker Compose 已安装
- [ ] `docker-compose up -d` 执行成功
- [ ] 健康检查 `/health` 返回正常
- [ ] 浏览器可访问首页
- [ ] 可完成注册、登录、生成简历等操作

---

**文档版本**：v1.0  
**更新日期**：2026-02-06  
**适用项目**：FitResume
