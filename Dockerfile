# 多阶段构建 - 后端
FROM node:18-alpine AS backend-builder

WORKDIR /app/backend

# 复制 package.json
COPY backend/package*.json ./

# 安装依赖
RUN npm ci --only=production

# 最终阶段 - 后端
FROM node:18-alpine

WORKDIR /app

# 安装 dumb-init 用于正确处理信号
RUN apk add --no-cache dumb-init

# 复制后端文件
COPY --from=backend-builder /app/backend/node_modules ./backend/node_modules
COPY backend ./backend

# 复制前端文件到后端的静态文件目录
COPY frontend ./backend/public

# 创建上传目录
RUN mkdir -p ./backend/uploads && chmod 755 ./backend/uploads

WORKDIR /app/backend

# 暴露端口
EXPOSE 3000

# 使用 dumb-init 启动应用
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
