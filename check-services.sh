#!/bin/bash

# FitResume 服务状态检查脚本
# 使用方法: ./check-services.sh

echo "🔍 FitResume 服务状态检查"
echo "================================"

# 检查后端服务
echo "📡 后端API服务 (端口3000):"
if lsof -i :3000 > /dev/null 2>&1; then
    echo "  ✅ 服务运行中"
    echo "  📍 地址: http://localhost:3000"
    
    # 测试健康检查
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo "  ✅ API响应正常"
        echo "  📊 服务信息:"
        curl -s http://localhost:3000/health | jq . 2>/dev/null || echo "    (无法解析JSON响应)"
    else
        echo "  ❌ API无响应"
    fi
else
    echo "  ❌ 服务未运行"
    echo "  💡 启动命令: cd backend && npm run dev"
fi

echo ""

# 检查前端服务
echo "🌐 前端服务 (端口8080):"
if lsof -i :8080 > /dev/null 2>&1; then
    echo "  ✅ 服务运行中"
    echo "  📍 地址: http://localhost:8080"
    
    # 测试前端页面
    if curl -s http://localhost:8080 > /dev/null 2>&1; then
        echo "  ✅ 页面响应正常"
    else
        echo "  ❌ 页面无响应"
    fi
else
    echo "  ❌ 服务未运行"
    echo "  💡 启动命令: cd frontend && python3 -m http.server 8080"
fi

echo ""

# 检查数据库连接
echo "🗄️ 数据库连接:"
if mysql -u root -p12345678 -e "SELECT 1;" > /dev/null 2>&1; then
    echo "  ✅ MySQL连接正常"
else
    echo "  ❌ MySQL连接失败"
    echo "  💡 请检查MySQL服务是否启动"
fi

echo ""
echo "================================"
echo "📋 服务管理命令:"
echo "  启动后端: cd backend && npm run dev"
echo "  启动前端: cd frontend && python3 -m http.server 8080"
echo "  停止服务: pkill -f 'npm run dev' && pkill -f 'python3 -m http.server'"
echo "  查看日志: tail -f backend/logs/app.log"
