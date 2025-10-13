#!/bin/bash

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🧪 简历再次编辑功能 - 快速验证脚本"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 检查数据库字段
echo "1️⃣ 检查数据库字段..."
FIELDS=$(mysql -u root -p12345678 fitresume -e "DESCRIBE resume_generations;" 2>/dev/null | grep -c "resume_data\|job_title\|company_name\|jd_content")
if [ "$FIELDS" -ge 4 ]; then
    echo "   ✅ 数据库字段已添加 (4/4)"
else
    echo "   ❌ 数据库字段缺失"
    exit 1
fi
echo ""

# 检查后端服务
echo "2️⃣ 检查后端服务..."
BACKEND=$(curl -s http://localhost:3000/health | grep -c "success")
if [ "$BACKEND" -ge 1 ]; then
    echo "   ✅ 后端服务运行正常"
else
    echo "   ❌ 后端服务异常"
    exit 1
fi
echo ""

# 检查前端服务
echo "3️⃣ 检查前端服务..."
FRONTEND=$(lsof -i :8080 | grep -c "LISTEN")
if [ "$FRONTEND" -ge 1 ]; then
    echo "   ✅ 前端服务运行正常"
else
    echo "   ❌ 前端服务未启动"
    exit 1
fi
echo ""

# 检查关键文件
echo "4️⃣ 检查关键文件..."
FILES=(
    "backend/routes/generate.js"
    "frontend/resume-editor.html"
    "frontend/js/history.js"
    "backend/database/migration_add_resume_data.sql"
    "doc/Resume_Edit_Flow.md"
    "doc/Resume_Edit_Test_Guide.md"
)

ALL_EXIST=true
for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "   ✅ $file"
    else
        echo "   ❌ $file (缺失)"
        ALL_EXIST=false
    fi
done
echo ""

if [ "$ALL_EXIST" = true ]; then
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "🎉 部署验证通过！"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "📝 下一步操作："
    echo "   1. 打开浏览器: http://localhost:8080/index.html"
    echo "   2. 登录账号"
    echo "   3. 上传简历并生成"
    echo "   4. 在编辑器中优化并保存"
    echo "   5. 进入'我的记录'点击'继续编辑' ⭐"
    echo ""
    echo "📚 详细测试指南: doc/Resume_Edit_Test_Guide.md"
    echo ""
else
    echo "❌ 部署验证失败！请检查缺失的文件"
    exit 1
fi

