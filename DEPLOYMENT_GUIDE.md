# 云端部署完整指南

本文档说明如何将您的知识库系统部署为可通过网络访问的云端服务。

## 快速开始

### 1. 安装依赖

```bash
cd /workspace
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置您的 API 密钥：

```env
PORT=3000
API_KEY=your-secret-api-key-here
KNOWLEDGE_BASE_PATH=/workspace
```

### 3. 启动 API 服务器

开发模式（自动重载）：
```bash
npm run start:api
```

生产模式：
```bash
node src/api-server.js
```

服务器将在 `http://localhost:3000` 启动。

## API 地址说明

### 本地开发
- **API 地址**: `http://localhost:3000/api`
- **健康检查**: `http://localhost:3000/api/health`

### 云端部署
部署到云服务器后，将 `localhost` 替换为您的服务器 IP 或域名。

示例：
- `http://your-server-ip:3000/api`
- `https://api.your-domain.com/api`

## API 端点一览

### 基础端点

| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/health` | 健康检查（无需认证） |
| GET | `/api/categories` | 获取分类列表 |

### 文档操作

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/documents` | 上传文档 |
| GET | `/api/documents` | 列出文档（支持分页） |
| GET | `/api/documents/:id` | 获取文档内容 |
| PUT | `/api/documents/:id` | 更新文档 |
| DELETE | `/api/documents/:id` | 删除文档 |
| GET | `/api/documents/search?q=xxx` | 搜索文档 |

## 使用示例

### 使用 curl

```bash
# 健康检查
curl http://localhost:3000/api/health

# 获取分类
curl -H "Authorization: Bearer your-api-key" \
  http://localhost:3000/api/categories

# 上传文档
curl -X POST \
  -H "Authorization: Bearer your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"filename":"test.md","content":"# Test","category":"tech-notes"}' \
  http://localhost:3000/api/documents

# 列出文档
curl -H "Authorization: Bearer your-api-key" \
  "http://localhost:3000/api/documents?category=tech-notes&page=1&limit=10"

# 搜索文档
curl -H "Authorization: Bearer your-api-key" \
  "http://localhost:3000/api/documents/search?q=MCP&limit=5"
```

## 云端部署选项

### 选项 1: 部署到云服务器

1. **购买云服务器**（如阿里云、腾讯云、AWS等）
2. **安装 Node.js**：
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```
3. **克隆代码**：
   ```bash
   git clone <your-repo-url>
   cd knowledge-base-mcp-server
   npm install
   ```
4. **配置环境变量**：
   ```bash
   cp .env.example .env
   nano .env  # 编辑配置
   ```
5. **使用 PM2 启动**：
   ```bash
   npm install -g pm2
   pm2 start src/api-server.js --name knowledge-api
   pm2 startup
   pm2 save
   ```
6. **配置防火墙**：开放 3000 端口

### 选项 2: 使用 Docker 部署

创建 `Dockerfile`：

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "start:api"]
```

构建和运行：

```bash
docker build -t knowledge-base-api .
docker run -d -p 3000:3000 \
  -e API_KEY=your-secret-key \
  knowledge-base-api
```

### 选项 3: 使用反向代理（Nginx）

```nginx
server {
    listen 80;
    server_name api.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

并启用 HTTPS：

```nginx
server {
    listen 443 ssl;
    server_name api.your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        # ... 其他 proxy 设置
    }
}
```

## 配置 MCP 客户端

当 API 服务器运行在 `http://your-server:3000` 时，配置 MCP 客户端：

### 1. 创建 .env 配置

```bash
KNOWLEDGE_BASE_API_URL=http://your-server:3000/api
KNOWLEDGE_BASE_API_KEY=your-secret-api-key
```

### 2. IDE MCP 配置

```json
{
  "mcpServers": {
    "cloud-knowledge-base": {
      "command": "node",
      "args": ["/path/to/src/cloud-server.js"]
    }
  }
}
```

### 3. 启动 MCP 服务器

```bash
npm run start:cloud
```

## 安全建议

1. **使用强 API 密钥**：生产环境务必修改默认密钥
   ```bash
   openssl rand -hex 32
   ```

2. **启用 HTTPS**：生产环境必须使用 HTTPS

3. **限制速率**：API 已内置速率限制，可根据需要调整

4. **定期备份**：定期备份知识库文件

5. **监控日志**：使用 PM2 或其他工具监控服务器状态

## 故障排除

### API 无法访问

1. 检查服务器防火墙是否开放端口
2. 确认服务是否正在运行：`pm2 list` 或 `ps aux | grep node`
3. 查看日志：`pm2 logs` 或 `journalctl -u your-service`

### 认证失败

1. 确认请求中包含正确的 Authorization header
2. 检查 API 密钥是否匹配
3. 验证 API_KEY 环境变量是否正确设置

### 文档上传失败

1. 检查目录权限：`ls -la /workspace`
2. 确认分类目录存在
3. 检查磁盘空间

## 维护

### 查看服务器状态

```bash
pm2 status
pm2 logs knowledge-api
```

### 重启服务器

```bash
pm2 restart knowledge-api
```

### 更新代码

```bash
git pull
npm install
pm2 restart knowledge-api
```

### 备份数据

```bash
tar -czf backup-$(date +%Y%m%d).tar.gz /workspace
```

## 技术栈

- **运行时**: Node.js 20+
- **框架**: Express.js
- **文件操作**: fs-extra
- **安全**: cors, express-rate-limit
- **协议**: RESTful API

## 支持

如遇问题，请检查：
1. Node.js 版本（需 v20+）
2. 依赖是否完整安装
3. 端口是否被占用
4. 防火墙设置
5. 环境变量配置
