# 🚀 快速入门指南

## 您的云端知识库 API 地址

根据您的项目配置，**您的云端 API 地址是**：

```
http://localhost:3000/api
```

当您将服务部署到云端后，地址将变为：
```
http://<您的服务器IP>:3000/api
```

## 快速启动

### 方式 1：使用快速启动脚本（推荐）

```bash
./quickstart.sh
```

### 方式 2：手动启动

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件设置您的 API 密钥

# 3. 启动 API 服务器
npm run start:api
```

## 立即可用的 API 端点

启动服务器后，您可以立即使用以下端点：

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/health` | GET | 健康检查（无需认证）|
| `/api/categories` | GET | 获取分类列表 |
| `/api/documents` | GET | 列出文档 |
| `/api/documents` | POST | 上传文档 |
| `/api/documents/search?q=xxx` | GET | 搜索文档 |

## 配置 IDE 连接

### 1. 设置环境变量

创建 `.env` 文件：
```bash
KNOWLEDGE_BASE_API_URL=http://localhost:3000/api
KNOWLEDGE_BASE_API_KEY=您设置的API密钥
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

### 3. 启动 MCP 客户端

```bash
npm run start:cloud
```

## 文档分类

您的知识库支持以下分类：
- `daily-logs` - 日常日志
- `meeting-records` - 会议记录
- `project-ideas` - 项目想法
- `tech-notes` - 技术笔记

## 下一步

1. **部署到云端**：参考 [DEPLOYMENT_GUIDE.md](file:///workspace/DEPLOYMENT_GUIDE.md)
2. **详细配置**：参考 [CLOUD_CONFIGURATION.md](file:///workspace/CLOUD_CONFIGURATION.md)
3. **IDE 配置示例**：参考 [IDE_CONFIG_EXAMPLES.md](file:///workspace/IDE_CONFIG_EXAMPLES.md)

## 常用命令

```bash
# 启动 API 服务器
npm run start:api

# 启动 MCP 客户端
npm run start:cloud

# 开发模式（自动重载）
npm run dev:api
npm run dev:cloud

# 测试 API
curl http://localhost:3000/api/health
```

## 常见问题

**Q: API 无法访问？**
A: 检查服务器是否启动，防火墙是否开放 3000 端口。

**Q: 认证失败？**
A: 确认请求中包含正确的 Authorization header：
```bash
curl -H "Authorization: Bearer your-api-key" \
  http://localhost:3000/api/categories
```

**Q: 如何部署到云端？**
A: 参考 [DEPLOYMENT_GUIDE.md](file:///workspace/DEPLOYMENT_GUIDE.md) 的详细步骤。

## 获取帮助

- 📖 完整文档：[DEPLOYMENT_GUIDE.md](file:///workspace/DEPLOYMENT_GUIDE.md)
- 💻 API 配置：[CLOUD_CONFIGURATION.md](file:///workspace/CLOUD_CONFIGURATION.md)
- ⚙️ IDE 设置：[IDE_CONFIG_EXAMPLES.md](file:///workspace/IDE_CONFIG_EXAMPLES.md)
