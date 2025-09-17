#!/bin/bash

# FitResume 后端服务启动脚本

echo "🚀 启动 FitResume 后端服务..."

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 检查npm是否安装
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装，请先安装 npm"
    exit 1
fi

# 检查MySQL是否运行
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL 未安装，请先安装 MySQL"
    exit 1
fi

# 进入后端目录
cd "$(dirname "$0")"

# 检查package.json是否存在
if [ ! -f "package.json" ]; then
    echo "❌ package.json 不存在，请确保在正确的目录中运行此脚本"
    exit 1
fi

# 安装依赖（如果node_modules不存在）
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖包..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
fi

# 检查数据库连接
echo "🔍 检查数据库连接..."
mysql -u root -p12345678 -e "SELECT 1;" &> /dev/null
if [ $? -ne 0 ]; then
    echo "❌ 无法连接到MySQL数据库"
    echo "请确保MySQL服务正在运行，并且用户名密码正确"
    exit 1
fi

# 检查数据库是否存在
echo "🔍 检查数据库是否存在..."
mysql -u root -p12345678 -e "USE fitresume;" &> /dev/null
if [ $? -ne 0 ]; then
    echo "📊 数据库不存在，正在创建..."
    mysql -u root -p12345678 < database/init.sql
    if [ $? -ne 0 ]; then
        echo "❌ 数据库初始化失败"
        exit 1
    fi
    echo "✅ 数据库初始化成功"
fi

# 启动服务器
echo "🚀 启动服务器..."
echo "📡 服务地址: http://localhost:3000"
echo "🔗 API文档: http://localhost:3000/health"
echo "🌍 环境: development"
echo ""
echo "按 Ctrl+C 停止服务器"
echo ""

npm run dev
