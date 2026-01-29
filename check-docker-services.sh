#!/bin/bash

# FitResume Docker服务状态检查脚本
# 用于检查ECS服务器上的Docker容器状态
# 使用方法: ./check-docker-services.sh

echo "🐳 FitResume Docker服务状态检查"
echo "================================"
echo ""

# 检查Docker是否运行
echo "📦 Docker服务状态:"
if systemctl is-active --quiet docker 2>/dev/null || docker ps > /dev/null 2>&1; then
    echo "  ✅ Docker服务运行中"
    echo ""
    
    # 检查所有容器状态
    echo "📋 容器运行状态:"
    docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAMES|fitresume" || echo "  ⚠️  未找到fitresume相关容器"
    echo ""
    
    # 检查后端容器
    echo "🔧 后端容器 (fitresume-backend):"
    if docker ps --format "{{.Names}}" | grep -q "fitresume-backend"; then
        echo "  ✅ 容器运行中"
        CONTAINER_ID=$(docker ps --format "{{.ID}}" --filter "name=fitresume-backend" | head -1)
        echo "  📊 容器信息:"
        docker inspect --format='   - ID: {{.Id}}' fitresume-backend 2>/dev/null | head -1
        docker inspect --format='   - 状态: {{.State.Status}}' fitresume-backend 2>/dev/null
        docker inspect --format='   - 启动时间: {{.State.StartedAt}}' fitresume-backend 2>/dev/null
        echo ""
        echo "  📈 资源使用:"
        docker stats --no-stream --format "   - CPU: {{.CPUPerc}}\n   - 内存: {{.MemUsage}}" fitresume-backend 2>/dev/null || echo "   (无法获取资源信息)"
        echo ""
        echo "  🔍 健康检查:"
        if curl -s http://localhost:3000/health > /dev/null 2>&1; then
            echo "  ✅ API响应正常"
            curl -s http://localhost:3000/health | head -c 200
            echo ""
        else
            echo "  ❌ API无响应"
        fi
    else
        echo "  ❌ 容器未运行"
        if docker ps -a --format "{{.Names}}" | grep -q "fitresume-backend"; then
            echo "  ⚠️  容器存在但已停止"
            echo "  💡 启动命令: docker start fitresume-backend"
        else
            echo "  ⚠️  容器不存在"
            echo "  💡 创建命令: docker-compose up -d"
        fi
    fi
    echo ""
    
    # 检查前端容器
    echo "🌐 前端容器 (fitresume-frontend):"
    if docker ps --format "{{.Names}}" | grep -q "fitresume-frontend"; then
        echo "  ✅ 容器运行中"
        echo "  📊 容器信息:"
        docker inspect --format='   - 状态: {{.State.Status}}' fitresume-frontend 2>/dev/null
        echo ""
        echo "  🔍 健康检查:"
        if curl -s http://localhost:80 > /dev/null 2>&1 || curl -s http://localhost > /dev/null 2>&1; then
            echo "  ✅ 前端页面响应正常"
        else
            echo "  ❌ 前端页面无响应"
        fi
    else
        echo "  ❌ 容器未运行"
        if docker ps -a --format "{{.Names}}" | grep -q "fitresume-frontend"; then
            echo "  ⚠️  容器存在但已停止"
            echo "  💡 启动命令: docker start fitresume-frontend"
        else
            echo "  ⚠️  容器不存在"
        fi
    fi
    echo ""
    
    # 检查MySQL容器
    echo "🗄️  MySQL容器 (fitresume-mysql):"
    if docker ps --format "{{.Names}}" | grep -q "fitresume-mysql"; then
        echo "  ✅ 容器运行中"
        echo "  📊 容器信息:"
        docker inspect --format='   - 状态: {{.State.Status}}' fitresume-mysql 2>/dev/null
        echo ""
        echo "  🔍 数据库连接测试:"
        if docker exec fitresume-mysql mysql -u root -proot_pass -e "SELECT 1;" > /dev/null 2>&1; then
            echo "  ✅ 数据库连接正常"
        else
            echo "  ❌ 数据库连接失败"
        fi
    else
        echo "  ❌ 容器未运行"
        if docker ps -a --format "{{.Names}}" | grep -q "fitresume-mysql"; then
            echo "  ⚠️  容器存在但已停止"
            echo "  💡 启动命令: docker start fitresume-mysql"
        else
            echo "  ⚠️  容器不存在（可能使用外部数据库）"
        fi
    fi
    echo ""
    
    # 检查Docker Compose状态
    echo "📦 Docker Compose状态:"
    if [ -f "docker-compose.yml" ]; then
        echo "  ✅ docker-compose.yml 存在"
        if command -v docker-compose > /dev/null 2>&1; then
            echo "  📊 服务状态:"
            docker-compose ps 2>/dev/null || echo "  (无法获取compose状态)"
        fi
    else
        echo "  ⚠️  docker-compose.yml 不存在"
    fi
    echo ""
    
    # 检查端口占用
    echo "🔌 端口占用情况:"
    echo "  端口 3000 (后端):"
    if netstat -tuln 2>/dev/null | grep -q ":3000 " || ss -tuln 2>/dev/null | grep -q ":3000 "; then
        echo "    ✅ 端口已监听"
    else
        echo "    ❌ 端口未监听"
    fi
    echo "  端口 80 (前端):"
    if netstat -tuln 2>/dev/null | grep -q ":80 " || ss -tuln 2>/dev/null | grep -q ":80 "; then
        echo "    ✅ 端口已监听"
    else
        echo "    ❌ 端口未监听"
    fi
    echo ""
    
    # 检查最近的日志
    echo "📝 最近日志 (最后10行):"
    if docker ps --format "{{.Names}}" | grep -q "fitresume-backend"; then
        echo "  后端日志:"
        docker logs --tail 10 fitresume-backend 2>/dev/null | sed 's/^/    /' || echo "    (无法获取日志)"
    fi
    echo ""
    
else
    echo "  ❌ Docker服务未运行"
    echo "  💡 启动命令: systemctl start docker"
    echo ""
fi

# 检查系统资源
echo "💻 系统资源使用:"
echo "  CPU使用率:"
top -bn1 | grep "Cpu(s)" | sed 's/^/    /' || echo "    (无法获取)"
echo "  内存使用:"
free -h | grep -E "Mem|Swap" | sed 's/^/    /' || echo "    (无法获取)"
echo "  磁盘使用:"
df -h / | tail -1 | sed 's/^/    /' || echo "    (无法获取)"
echo ""

echo "================================"
echo "📋 常用管理命令:"
echo "  查看所有容器: docker ps -a"
echo "  查看容器日志: docker logs -f fitresume-backend"
echo "  重启容器: docker restart fitresume-backend"
echo "  停止容器: docker stop fitresume-backend"
echo "  启动容器: docker start fitresume-backend"
echo "  使用Compose: docker-compose up -d"
echo "  查看Compose状态: docker-compose ps"
echo "  查看Compose日志: docker-compose logs -f"
echo ""

