@echo off
REM FitResume 后端服务启动脚本 (Windows)

echo 🚀 启动 FitResume 后端服务...

REM 检查Node.js是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js 未安装，请先安装 Node.js
    pause
    exit /b 1
)

REM 检查npm是否安装
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm 未安装，请先安装 npm
    pause
    exit /b 1
)

REM 检查MySQL是否运行
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ MySQL 未安装，请先安装 MySQL
    pause
    exit /b 1
)

REM 进入后端目录
cd /d "%~dp0"

REM 检查package.json是否存在
if not exist "package.json" (
    echo ❌ package.json 不存在，请确保在正确的目录中运行此脚本
    pause
    exit /b 1
)

REM 安装依赖（如果node_modules不存在）
if not exist "node_modules" (
    echo 📦 安装依赖包...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
)

REM 检查数据库连接
echo 🔍 检查数据库连接...
mysql -u root -p12345678 -e "SELECT 1;" >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 无法连接到MySQL数据库
    echo 请确保MySQL服务正在运行，并且用户名密码正确
    pause
    exit /b 1
)

REM 检查数据库是否存在
echo 🔍 检查数据库是否存在...
mysql -u root -p12345678 -e "USE fitresume;" >nul 2>&1
if %errorlevel% neq 0 (
    echo 📊 数据库不存在，正在创建...
    mysql -u root -p12345678 < database/init.sql
    if %errorlevel% neq 0 (
        echo ❌ 数据库初始化失败
        pause
        exit /b 1
    )
    echo ✅ 数据库初始化成功
)

REM 启动服务器
echo 🚀 启动服务器...
echo 📡 服务地址: http://localhost:3000
echo 🔗 API文档: http://localhost:3000/health
echo 🌍 环境: development
echo.
echo 按 Ctrl+C 停止服务器
echo.

npm run dev
