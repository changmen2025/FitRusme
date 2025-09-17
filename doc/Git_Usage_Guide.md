# 📁 Git 版本控制指南

## 🔍 .gitignore 文件说明

本项目已创建 `.gitignore` 文件，用于忽略不需要版本控制的文件和目录。

### 📋 主要忽略内容

#### **Node.js 相关**
- `node_modules/` - 依赖包目录
- `npm-debug.log*` - npm 调试日志
- `yarn-debug.log*` - yarn 调试日志
- `.npm` - npm 缓存目录

#### **环境配置**
- `.env` - 环境变量文件
- `config.env` - 配置文件
- `.env.local` - 本地环境变量

#### **日志文件**
- `logs/` - 日志目录
- `*.log` - 所有日志文件
- `npm-debug.log*` - npm 调试日志

#### **系统文件**
- `.DS_Store` - macOS 系统文件
- `Thumbs.db` - Windows 缩略图文件
- `*.swp` - Vim 临时文件

#### **IDE 文件**
- `.vscode/` - VS Code 配置
- `.idea/` - IntelliJ IDEA 配置

#### **构建输出**
- `build/` - 构建目录
- `dist/` - 分发目录
- `coverage/` - 测试覆盖率

#### **上传文件**
- `uploads/` - 上传文件目录
- `public/uploads/` - 公共上传目录

## 🚀 Git 使用命令

### 1. 查看状态
```bash
# 查看当前状态
git status

# 查看被忽略的文件
git status --ignored

# 检查特定文件是否被忽略
git check-ignore <文件路径>
```

### 2. 添加文件到版本控制
```bash
# 添加所有文件（除了被忽略的）
git add .

# 添加特定文件
git add <文件路径>

# 添加所有修改的文件
git add -u
```

### 3. 提交更改
```bash
# 提交所有已添加的文件
git commit -m "提交信息"

# 提交并添加所有修改的文件
git commit -am "提交信息"
```

### 4. 查看忽略规则
```bash
# 查看 .gitignore 文件内容
cat .gitignore

# 检查文件是否被忽略
git check-ignore -v <文件路径>
```

## ⚠️ 重要注意事项

### **不要提交的文件**
- ❌ `node_modules/` - 依赖包（可通过 `npm install` 重新安装）
- ❌ `config.env` - 包含敏感信息的配置文件
- ❌ `logs/` - 日志文件
- ❌ `.DS_Store` - 系统文件
- ❌ `uploads/` - 用户上传的文件

### **应该提交的文件**
- ✅ `package.json` - 项目依赖配置
- ✅ `package-lock.json` - 依赖版本锁定
- ✅ 源代码文件（`.js`, `.html`, `.css`）
- ✅ 配置文件模板（`.env.example`）
- ✅ 文档文件（`.md`）

## 🔧 常见操作

### 1. 初始化 Git 仓库
```bash
# 如果还没有 Git 仓库
git init

# 添加远程仓库
git remote add origin <仓库URL>
```

### 2. 首次提交
```bash
# 添加所有文件
git add .

# 提交
git commit -m "Initial commit"

# 推送到远程仓库
git push -u origin main
```

### 3. 日常开发流程
```bash
# 1. 查看状态
git status

# 2. 添加修改的文件
git add .

# 3. 提交更改
git commit -m "描述更改内容"

# 4. 推送到远程仓库
git push
```

### 4. 拉取最新代码
```bash
# 拉取远程更改
git pull

# 或者先获取再合并
git fetch
git merge origin/main
```

## 🛠️ 故障排除

### 1. 误提交了应该忽略的文件
```bash
# 从版本控制中移除文件（但保留本地文件）
git rm --cached <文件路径>

# 提交移除操作
git commit -m "Remove ignored file"

# 推送到远程仓库
git push
```

### 2. 强制添加被忽略的文件
```bash
# 强制添加被忽略的文件
git add -f <文件路径>
```

### 3. 查看文件是否被忽略
```bash
# 检查文件是否被忽略
git check-ignore -v <文件路径>

# 查看所有被忽略的文件
git status --ignored
```

## 📊 项目结构建议

### **推荐的项目结构**
```
FitResume/
├── .gitignore          # Git 忽略规则
├── README.md           # 项目说明
├── package.json        # 项目配置
├── backend/            # 后端代码
│   ├── node_modules/   # 依赖包（被忽略）
│   ├── config.env      # 配置文件（被忽略）
│   └── ...
├── frontend/           # 前端代码
├── doc/               # 文档
└── prototype/         # 原型文件
```

### **环境配置管理**
```bash
# 创建配置模板
cp config.env config.env.example

# 在 config.env.example 中移除敏感信息
# 将 config.env.example 提交到版本控制
# 将 config.env 添加到 .gitignore
```

## 🔐 安全建议

1. **永远不要提交敏感信息**
   - 数据库密码
   - API 密钥
   - JWT 密钥
   - 用户凭据

2. **使用环境变量**
   - 将敏感信息存储在环境变量中
   - 使用 `.env` 文件管理环境变量
   - 将 `.env` 添加到 `.gitignore`

3. **定期检查**
   - 定期运行 `git status` 检查状态
   - 确保没有意外提交敏感文件
   - 使用 `git log` 查看提交历史

---

**注意**: 请根据项目需要调整 `.gitignore` 文件内容。
