# 🔐 JWT配置管理 - 快速参考

## 当前配置状态

✅ **JWT_SECRET**: 已更新为安全密钥  
✅ **JWT_EXPIRES_IN**: 7天  
✅ **服务状态**: 正常运行  

## 🚨 重要提醒

### ⚠️ 不要修改JWT_SECRET
- 修改会导致所有现有Token失效
- 用户需要重新登录
- 如果必须修改，请通知所有用户

### 🔒 安全建议
1. **保密性**: 不要将JWT_SECRET泄露
2. **版本控制**: 不要提交config.env到Git
3. **权限**: 设置文件权限 `chmod 600 config.env`

## 📊 配置参数说明

| 参数 | 当前值 | 说明 | 可修改 |
|------|--------|------|--------|
| JWT_SECRET | 安全密钥 | Token签名密钥 | ❌ 不建议 |
| JWT_EXPIRES_IN | 7d | Token有效期 | ✅ 可以 |
| PORT | 3000 | API服务端口 | ✅ 可以 |
| DB_PASSWORD | 12345678 | 数据库密码 | ✅ 可以 |

## 🛠️ 常用操作

### 查看当前配置
```bash
cat config.env
```

### 修改Token有效期
```bash
# 编辑config.env文件
JWT_EXPIRES_IN=1d  # 改为1天
```

### 重启服务应用配置
```bash
# 停止服务
pkill -f "npm run dev"

# 重新启动
npm run dev
```

### 检查服务状态
```bash
curl http://localhost:3000/health
```

## 📞 需要帮助？

- 查看详细配置指南: `CONFIG_GUIDE.md`
- 查看项目文档: `README.md`
- 联系开发团队
