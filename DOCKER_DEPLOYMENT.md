# FitResume Docker 部署指南（宝塔面板）

## 📋 部署流程概览

1. ✅ 已完成：在宝塔面板安装 Docker
2. 上传项目代码到服务器
3. 配置环境变量
4. 构建和启动 Docker 容器
5. 配置宝塔面板反向代理
6. 配置 SSL 证书
7. 完成上线

---

## 🚀 第一步：上传项目代码

### **方法 A：通过 Git 克隆（推荐）**

在宝塔面板的**终端**中执行：

```bash
# 进入网站目录
cd /www/wwwroot

# 克隆项目
git clone <你的GitHub仓库地址> fitresume

# 进入项目目录
cd fitresume

# 查看文件是否完整
ls -la
```

### **方法 B：通过宝塔文件管理器上传**

1. 宝塔面板 → **文件**
2. 进入 `/www/wwwroot`
3. 上传项目压缩包
4. 解压到 `fitresume` 文件夹

---

## ⚙️ 第二步：配置环境变量

在宝塔面板的**终端**中执行：

```bash
cd /www/wwwroot/fitresume

# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件
nano .env
```

修改以下内容：

```env
# Node.js 环境
NODE_ENV=production

# 数据库配置（可以保持默认或修改）
DB_ROOT_PASSWORD=root123456
DB_NAME=fitresume
DB_USER=fitresume_user
DB_PASSWORD=fitresume_pass123

# JWT 密钥（必须修改！生成强密钥）
JWT_SECRET=生成一个64位以上的随机字符串

# CORS 配置（改成你的域名或 IP）
CORS_ORIGIN=http://你的域名.com

# 时区
TZ=Asia/Shanghai
```

**生成强密钥的方法：**
```bash
# 在终端执行
openssl rand -hex 32
```

保存文件（Ctrl+O → Enter → Ctrl+X）

---

## 🐳 第三步：构建 Docker 镜像

在宝塔面板的**终端**中执行：

```bash
cd /www/wwwroot/fitresume

# 构建镜像（第一次会比较慢，需要 5-10 分钟）
docker-compose build

# 查看构建结果
docker images | grep fitresume
```

---

## 🚀 第四步：启动 Docker 容器

```bash
cd /www/wwwroot/fitresume

# 启动所有容器（后台运行）
docker-compose up -d

# 查看容器状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

**预期输出：**
```
NAME                    STATUS              PORTS
fitresume-mysql         Up (healthy)        3306/tcp
fitresume-app           Up (healthy)        3000/tcp
fitresume-nginx         Up (healthy)        0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
```

---

## ✅ 第五步：验证容器运行

### **检查容器健康状态**

```bash
# 查看详细状态
docker-compose ps

# 查看应用日志
docker-compose logs app

# 查看 MySQL 日志
docker-compose logs mysql

# 查看 Nginx 日志
docker-compose logs nginx
```

### **测试 API 连接**

```bash
# 测试健康检查端点
curl http://localhost/health

# 或在浏览器中访问
http://你的服务器IP/health
```

---

## 🌐 第六步：配置宝塔面板反向代理

虽然 Docker 已经配置了 Nginx，但为了更好的管理，可以在宝塔面板中添加反向代理：

1. 宝塔面板 → **网站**
2. 点击 **+ 新建网站**
3. 选择 **静态网站**
4. 填写信息：
   ```
   域名: 你的域名.com
   网站根目录: /www/wwwroot/fitresume/frontend
   ```
5. 点击**提交**

### **配置反向代理**

1. 找到刚创建的网站，点击**设置**
2. 点击 **反向代理**
3. 点击 **+ 新增反向代理**
4. 填写：
   ```
   代理名称: docker-app
   代理目录: /
   目标 URL: http://127.0.0.1:80
   ```
5. 点击**提交**

---

## 🔒 第七步：配置 SSL 证书

### **方法 A：使用宝塔面板申请（推荐）**

1. 宝塔面板 → **网站** → 找到你的网站
2. 点击 **设置** → **SSL**
3. 选择 **Let's Encrypt 免费证书**
4. 输入你的邮箱
5. 点击**申请**

### **方法 B：手动配置 SSL**

如果已有 SSL 证书，可以复制到 Docker 容器：

```bash
# 创建 SSL 目录
mkdir -p /www/wwwroot/fitresume/ssl

# 复制证书文件
cp /path/to/cert.pem /www/wwwroot/fitresume/ssl/
cp /path/to/key.pem /www/wwwroot/fitresume/ssl/

# 修改 nginx.conf 中的 SSL 配置
# 取消注释以下行：
# ssl_certificate /etc/nginx/ssl/cert.pem;
# ssl_certificate_key /etc/nginx/ssl/key.pem;

# 重启 Nginx 容器
docker-compose restart nginx
```

---

## 🔧 常用 Docker 命令

### **查看容器状态**
```bash
cd /www/wwwroot/fitresume
docker-compose ps
```

### **查看实时日志**
```bash
# 查看所有日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f app
docker-compose logs -f mysql
docker-compose logs -f nginx
```

### **重启容器**
```bash
# 重启所有容器
docker-compose restart

# 重启特定容器
docker-compose restart app
docker-compose restart nginx
```

### **停止容器**
```bash
# 停止所有容器
docker-compose stop

# 停止特定容器
docker-compose stop app
```

### **启动容器**
```bash
# 启动所有容器
docker-compose start

# 启动特定容器
docker-compose start app
```

### **删除容器**
```bash
# 停止并删除所有容器
docker-compose down

# 删除容器和数据卷
docker-compose down -v
```

### **进入容器**
```bash
# 进入应用容器
docker-compose exec app sh

# 进入 MySQL 容器
docker-compose exec mysql bash

# 进入 Nginx 容器
docker-compose exec nginx sh
```

---

## 📊 监控和维护

### **查看容器资源使用**
```bash
docker stats
```

### **查看容器详细信息**
```bash
docker inspect fitresume-app
```

### **备份数据库**
```bash
# 导出数据库
docker-compose exec mysql mysqldump -u fitresume_user -pfitresume_pass123 fitresume > backup.sql

# 导入数据库
docker-compose exec -T mysql mysql -u fitresume_user -pfitresume_pass123 fitresume < backup.sql
```

### **查看磁盘使用**
```bash
docker system df
```

### **清理未使用的镜像和容器**
```bash
docker system prune -a
```

---

## 🚨 常见问题排查

### **问题 1：容器无法启动**
```bash
# 查看详细错误日志
docker-compose logs app

# 检查端口是否被占用
netstat -tlnp | grep 3000
netstat -tlnp | grep 80
```

### **问题 2：数据库连接失败**
```bash
# 检查 MySQL 容器是否运行
docker-compose ps mysql

# 进入 MySQL 容器测试连接
docker-compose exec mysql mysql -u fitresume_user -pfitresume_pass123 -e "SELECT 1"
```

### **问题 3：API 返回 502 错误**
```bash
# 检查应用容器日志
docker-compose logs app

# 检查 Nginx 日志
docker-compose logs nginx

# 重启应用容器
docker-compose restart app
```

### **问题 4：文件上传失败**
```bash
# 检查上传目录权限
docker-compose exec app ls -la /app/backend/uploads

# 修改权限
docker-compose exec app chmod 755 /app/backend/uploads
```

### **问题 5：无法访问网站**
```bash
# 检查防火墙规则
# 宝塔面板 → 安全 → 防火墙
# 确保开放了 80、443 端口

# 检查 Nginx 是否运行
docker-compose ps nginx

# 测试 Nginx 连接
curl http://localhost
```

---

## 📈 性能优化

### **增加容器资源限制**

编辑 `docker-compose.yml`，在 `app` 服务中添加：

```yaml
app:
  # ... 其他配置
  deploy:
    resources:
      limits:
        cpus: '1'
        memory: 1G
      reservations:
        cpus: '0.5'
        memory: 512M
```

### **启用 Nginx 缓存**

在 `nginx.conf` 中已配置了 Gzip 压缩和缓存。

### **数据库优化**

```bash
# 进入 MySQL 容器
docker-compose exec mysql bash

# 连接数据库
mysql -u fitresume_user -pfitresume_pass123 fitresume

# 查看表大小
SELECT table_name, ROUND(((data_length + index_length) / 1024 / 1024), 2) AS size_mb
FROM information_schema.tables
WHERE table_schema = 'fitresume'
ORDER BY size_mb DESC;
```

---

## 🔄 更新应用

### **更新代码**
```bash
cd /www/wwwroot/fitresume

# 拉取最新代码
git pull origin main

# 重新构建镜像
docker-compose build

# 重启容器
docker-compose up -d
```

### **更新依赖**
```bash
cd /www/wwwroot/fitresume

# 更新 npm 依赖
docker-compose exec app npm update

# 重启应用
docker-compose restart app
```

---

## 🎉 完成！

现在你的应用已经通过 Docker 部署到阿里云！

**访问地址：**
- 前端：`http://你的域名.com` 或 `http://你的服务器IP`
- API：`http://你的域名.com/api`
- 健康检查：`http://你的域名.com/health`

**管理工具：**
- 宝塔面板：`http://你的服务器IP:8888`
- Docker 容器：通过 `docker-compose` 命令管理

---

## 📞 需要帮助？

如果遇到问题，可以：
1. 查看容器日志：`docker-compose logs -f`
2. 检查容器状态：`docker-compose ps`
3. 进入容器调试：`docker-compose exec app sh`
