# 🔍 FitResume 服务状态检查命令手册

## 📋 概述

本文档提供了FitResume项目服务状态检查的完整命令集合，包括后端API服务、前端服务、数据库连接等各个组件的检查方法。

## 🚀 快速检查脚本

### 使用自动化检查脚本（推荐）
```bash
# 进入项目根目录
cd /Users/changmen/Documents/FitResume

# 运行服务状态检查脚本
./check-services.sh
```

## 📡 后端API服务检查

### 1. 检查服务进程
```bash
# 查看npm进程
ps aux | grep "npm run dev" | grep -v grep

# 查看node进程
ps aux | grep "node server.js" | grep -v grep

# 查看nodemon进程
ps aux | grep "nodemon" | grep -v grep
```

### 2. 检查端口占用
```bash
# 检查3000端口
lsof -i :3000

# 检查所有监听端口
netstat -an | grep LISTEN | grep 3000

# 使用ss命令（现代Linux系统）
ss -tlnp | grep :3000
```

### 3. 测试API健康检查
```bash
# 基本健康检查
curl http://localhost:3000/health

# 格式化输出（需要安装jq）
curl -s http://localhost:3000/health | jq .

# 详细输出
curl -v http://localhost:3000/health

# 检查响应时间
time curl -s http://localhost:3000/health > /dev/null
```

### 4. 测试API端点
```bash
# 测试用户注册
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'

# 测试用户登录
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}'

# 测试受保护的路由
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://localhost:3000/api/auth/me
```

## 🌐 前端服务检查

### 1. 检查服务进程
```bash
# 查看Python HTTP服务器进程
ps aux | grep "python3 -m http.server" | grep -v grep

# 查看8000端口进程
ps aux | grep ":8000" | grep -v grep
```

### 2. 检查端口占用
```bash
# 检查8000端口
lsof -i :8000

# 检查所有监听端口
netstat -an | grep LISTEN | grep 8000

# 使用ss命令
ss -tlnp | grep :8000
```

### 3. 测试前端页面
```bash
# 检查首页
curl -I http://localhost:8000

# 检查特定页面
curl -I http://localhost:8000/index.html
curl -I http://localhost:8000/login.html
curl -I http://localhost:8000/register.html

# 检查静态资源
curl -I http://localhost:8000/css/main.css
curl -I http://localhost:8000/js/main.js
```

## 🗄️ 数据库连接检查

### 1. MySQL服务状态
```bash
# 检查MySQL服务进程
ps aux | grep mysql | grep -v grep

# 检查MySQL端口
lsof -i :3306

# 使用systemctl（Linux）
systemctl status mysql

# 使用brew services（macOS）
brew services list | grep mysql
```

### 2. 数据库连接测试
```bash
# 基本连接测试
mysql -u root -p12345678 -e "SELECT 1;"

# 检查数据库是否存在
mysql -u root -p12345678 -e "SHOW DATABASES;" | grep fitresume

# 检查表结构
mysql -u root -p12345678 -e "USE fitresume; SHOW TABLES;"

# 检查用户表
mysql -u root -p12345678 -e "USE fitresume; DESCRIBE users;"
```

### 3. 数据库性能检查
```bash
# 检查连接数
mysql -u root -p12345678 -e "SHOW STATUS LIKE 'Threads_connected';"

# 检查查询缓存
mysql -u root -p12345678 -e "SHOW STATUS LIKE 'Qcache%';"

# 检查慢查询
mysql -u root -p12345678 -e "SHOW VARIABLES LIKE 'slow_query_log';"
```

## 🔧 系统资源检查

### 1. 内存使用情况
```bash
# 查看内存使用
free -h

# 查看进程内存使用
ps aux --sort=-%mem | head -10

# 查看Node.js进程内存
ps aux | grep node | awk '{print $2, $4, $6, $11}'
```

### 2. CPU使用情况
```bash
# 查看CPU使用
top -n 1

# 查看进程CPU使用
ps aux --sort=-%cpu | head -10

# 实时监控
htop
```

### 3. 磁盘空间
```bash
# 查看磁盘使用
df -h

# 查看目录大小
du -sh /Users/changmen/Documents/FitResume/*

# 查看日志文件大小
du -sh /Users/changmen/Documents/FitResume/backend/logs/*
```

## 📊 网络连接检查

### 1. 网络连接状态
```bash
# 查看所有网络连接
netstat -an

# 查看TCP连接
netstat -tuln

# 查看连接统计
ss -s
```

### 2. 防火墙检查
```bash
# 检查防火墙状态（macOS）
sudo pfctl -s rules

# 检查端口是否被阻止
telnet localhost 3000
telnet localhost 8000
```

## 🚨 故障排除命令

### 1. 服务启动失败
```bash
# 查看错误日志
tail -f /Users/changmen/Documents/FitResume/backend/logs/error.log

# 查看npm错误
npm run dev 2>&1 | tee debug.log

# 检查端口冲突
lsof -i :3000
lsof -i :8000
```

### 2. 数据库连接失败
```bash
# 检查MySQL错误日志
tail -f /usr/local/var/mysql/*.err

# 测试数据库连接
mysql -u root -p12345678 -h localhost -P 3306

# 检查MySQL配置
mysql -u root -p12345678 -e "SHOW VARIABLES LIKE 'port';"
```

### 3. 前端资源加载失败
```bash
# 检查文件权限
ls -la /Users/changmen/Documents/FitResume/frontend/

# 检查文件是否存在
find /Users/changmen/Documents/FitResume/frontend/ -name "*.html"
find /Users/changmen/Documents/FitResume/frontend/ -name "*.css"
find /Users/changmen/Documents/FitResume/frontend/ -name "*.js"
```

## 🔄 服务管理命令

### 1. 启动服务
```bash
# 启动后端服务
cd /Users/changmen/Documents/FitResume/backend
npm run dev

# 启动前端服务
cd /Users/changmen/Documents/FitResume/frontend
python3 -m http.server 8000

# 后台启动
nohup npm run dev > backend.log 2>&1 &
nohup python3 -m http.server 8000 > frontend.log 2>&1 &
```

### 2. 停止服务
```bash
# 停止后端服务
pkill -f "npm run dev"
pkill -f "node server.js"
pkill -f "nodemon"

# 停止前端服务
pkill -f "python3 -m http.server"

# 停止所有相关服务
pkill -f "npm run dev" && pkill -f "python3 -m http.server"
```

### 3. 重启服务
```bash
# 重启后端
pkill -f "npm run dev" && cd backend && npm run dev &

# 重启前端
pkill -f "python3 -m http.server" && cd frontend && python3 -m http.server 8000 &

# 重启所有服务
pkill -f "npm run dev" && pkill -f "python3 -m http.server"
cd backend && npm run dev &
cd frontend && python3 -m http.server 8000 &
```

## 📈 性能监控命令

### 1. 实时监控
```bash
# 监控系统资源
top

# 监控网络连接
watch -n 1 'netstat -an | grep :3000'

# 监控进程
watch -n 1 'ps aux | grep -E "(npm|node|python)" | grep -v grep'
```

### 2. 日志监控
```bash
# 监控后端日志
tail -f /Users/changmen/Documents/FitResume/backend/logs/app.log

# 监控错误日志
tail -f /Users/changmen/Documents/FitResume/backend/logs/error.log

# 监控访问日志
tail -f /Users/changmen/Documents/FitResume/backend/logs/access.log
```

## 🛠️ 开发调试命令

### 1. 调试模式启动
```bash
# 调试模式启动后端
cd backend
DEBUG=* npm run dev

# 详细日志模式
NODE_ENV=development npm run dev
```

### 2. 测试命令
```bash
# 运行测试
cd backend
npm test

# 代码检查
npm run lint

# 构建检查
npm run build
```

## 📝 常用组合命令

### 1. 一键检查所有服务
```bash
#!/bin/bash
echo "=== FitResume 服务状态检查 ==="
echo "后端API (3000): $(curl -s http://localhost:3000/health > /dev/null && echo '✅ 正常' || echo '❌ 异常')"
echo "前端服务 (8000): $(curl -s http://localhost:8000 > /dev/null && echo '✅ 正常' || echo '❌ 异常')"
echo "数据库连接: $(mysql -u root -p12345678 -e 'SELECT 1;' > /dev/null 2>&1 && echo '✅ 正常' || echo '❌ 异常')"
```

### 2. 服务健康检查
```bash
#!/bin/bash
# 检查服务健康状态
check_service() {
    local port=$1
    local name=$2
    if lsof -i :$port > /dev/null 2>&1; then
        echo "✅ $name 运行正常"
    else
        echo "❌ $name 未运行"
    fi
}

check_service 3000 "后端API"
check_service 8000 "前端服务"
check_service 3306 "MySQL数据库"
```

## 📚 参考信息

### 默认端口配置
- **后端API**: 3000
- **前端服务**: 8000
- **MySQL数据库**: 3306

### 默认数据库配置
- **主机**: localhost
- **端口**: 3306
- **数据库名**: fitresume
- **用户名**: root
- **密码**: 12345678

### 服务访问地址
- **前端首页**: http://localhost:8000
- **API健康检查**: http://localhost:3000/health
- **用户注册**: http://localhost:3000/api/auth/register
- **用户登录**: http://localhost:3000/api/auth/login

---

**注意**: 请根据实际环境调整命令中的路径和配置参数。
