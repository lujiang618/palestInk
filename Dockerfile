FROM node:20-bookworm

WORKDIR /app

# 安装 better-sqlite3 所需的构建工具和 Python
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm ci --omit=dev

# 复制应用代码
COPY . .

# 确保 data 目录存在
RUN mkdir -p /app/data

# 暴露端口
EXPOSE 8211

# 启动应用
CMD ["node", "server.js"]
