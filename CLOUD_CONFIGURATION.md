# 云端知识库 MCP 服务器配置

本文件说明如何配置 MCP 服务器连接到您的云端知识库系统。

## 环境变量配置

服务器通过环境变量配置云端API地址和认证信息。

### 配置步骤

1. **创建环境变量文件** (`.env`)

在项目根目录创建 `.env` 文件：

```bash
# 云端知识库 API 地址
KNOWLEDGE_BASE_API_URL=http://your-cloud-api.example.com/api

# API 认证密钥（如果有）
KNOWLEDGE_BASE_API_KEY=your-api-key-here
```

2. **或者在运行时设置环境变量**

Linux/Mac:
```bash
export KNOWLEDGE_BASE_API_URL=http://your-cloud-api.example.com/api
export KNOWLEDGE_BASE_API_KEY=your-api-key-here
node src/cloud-server.js
```

Windows:
```cmd
set KNOWLEDGE_BASE_API_URL=http://your-cloud-api.example.com/api
set KNOWLEDGE_BASE_API_KEY=your-api-key-here
node src/cloud-server.js
```

## IDE 配置

### 配置示例

```json
{
  "mcpServers": {
    "cloud-knowledge-base": {
      "command": "node",
      "args": ["/path/to/your/workspace/src/cloud-server.js"]
    }
  }
}
```

### 在不同 IDE 中的配置位置

#### Cursor IDE
- 设置 → 搜索 "MCP" → 编辑配置

#### Windsurf IDE
- 设置 → MCP → 添加服务器

#### Trae IDE
- 设置 → MCP Servers → 编辑配置

## API 端点要求

您的云端知识库系统需要实现以下 REST API 端点：

### 必需端点

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/documents` | 上传文档 |
| GET | `/api/documents?page=1&limit=20` | 列出文档 |
| GET | `/api/documents/:id` | 获取文档内容 |
| PUT | `/api/documents/:id` | 更新文档 |
| DELETE | `/api/documents/:id` | 删除文档 |
| GET | `/api/documents/search?q=keyword` | 搜索文档 |
| GET | `/api/categories` | 获取分类列表 |

### API 响应格式

服务器期望统一的 JSON 响应格式：

```json
{
  "success": true,
  "data": { ... }
}
```

或直接返回数据（数组或对象）。

### 认证

如果设置 `KNOWLEDGE_BASE_API_KEY`，服务器会在所有请求中添加：
```http
Authorization: Bearer your-api-key-here
```

## 使用示例

### 1. 上传文档

```javascript
// 调用 cloud_upload_document 工具
{
  "filename": "project-notes.md",
  "content": "# 项目笔记\n\n这是内容...",
  "category": "tech-notes",
  "tags": ["项目", "技术"]
}
```

### 2. 搜索文档

```javascript
// 调用 cloud_search_documents 工具
{
  "query": "MCP",
  "max_results": 10
}
```

### 3. 列出文档

```javascript
// 调用 cloud_list_documents 工具
{
  "category": "tech-notes",
  "page": 1,
  "limit": 20
}
```

## 测试 API 连接

在启动服务器前，可以先测试 API 是否可访问：

```bash
curl http://your-cloud-api.example.com/api/categories
```

或使用环境变量：

```bash
curl -H "Authorization: Bearer your-api-key-here" \
  http://your-cloud-api.example.com/api/documents
```

## 故障排除

### 连接失败

1. 检查 API URL 是否正确
2. 确认 API 服务是否运行
3. 检查网络连接

### 认证失败

1. 确认 API Key 正确
2. 检查 Authorization header 格式
3. 验证 API Key 权限

### 返回错误

查看服务器日志，错误信息会包含：
- HTTP 状态码
- 错误消息
- 解决建议
