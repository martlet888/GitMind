# 知识库 HTTP API 文档

## 概述

知识库系统提供了一个简单的 HTTP API，用于外部访问和管理知识库内容。

## 启动服务器

```bash
npm run http
```

服务器默认运行在 http://localhost:3000

## API 端点

### 健康检查

#### GET /health
检查 API 服务器是否正常运行

**响应示例：**
```json
{
  "status": "ok",
  "message": "Knowledge Base API is running"
}
```

### 配置管理

#### GET /config
获取当前服务器配置

**响应示例：**
```json
{
  "config": {
    "knowledgeBasePath": "/workspace",
    "categories": ["daily-logs", "meeting-records", "project-ideas", "tech-notes"]
  }
}
```

### 分类管理

#### GET /categories
获取所有可用的知识库分类

**响应示例：**
```json
{
  "categories": ["daily-logs", "meeting-records", "project-ideas", "tech-notes"]
}
```

### 项目管理

#### GET /items/:category
列出指定分类中的所有知识库项目

**路径参数：**
- `category` - 分类名称

**响应示例：**
```json
{
  "category": "daily-logs",
  "items": ["2026-05-20.md", "2026-05-21.md"]
}
```

#### GET /items/:category/:filename
读取特定知识库项目的内容

**路径参数：**
- `category` - 分类名称
- `filename` - 项目文件名

**响应示例：**
```json
{
  "category": "daily-logs",
  "filename": "2026-05-20.md",
  "content": "# 2026年5月20日工作日志\n\n## 今日任务..."
}
```

#### POST /items/:category/:filename
创建新的知识库项目

**路径参数：**
- `category` - 分类名称
- `filename` - 项目文件名

**请求体：**
```json
{
  "content": "# 新文档\n\n这是新创建的文档内容"
}
```

**响应示例：**
```json
{
  "message": "Created new-file.md in daily-logs"
}
```

#### PUT /items/:category/:filename
更新现有知识库项目

**路径参数：**
- `category` - 分类名称
- `filename` - 项目文件名

**请求体：**
```json
{
  "content": "# 更新后的文档\n\n这是更新后的文档内容"
}
```

**响应示例：**
```json
{
  "message": "Updated existing-file.md in daily-logs"
}
```

#### DELETE /items/:category/:filename
删除知识库项目

**路径参数：**
- `category` - 分类名称
- `filename` - 项目文件名

**响应示例：**
```json
{
  "message": "Deleted file-to-delete.md from daily-logs"
}
```

### 搜索功能

#### GET /search
搜索知识库内容

**查询参数：**
- `q` - 搜索查询（必填）
- `category` - 限制搜索范围的分类（可选）
- `useRegex` - 是否使用正则表达式搜索（可选，默认 false）
- `sortByRelevance` - 是否按相关度排序结果（可选，默认 true）

**示例请求：**
```
GET /search?q=MCP
GET /search?q=MCP&category=tech-notes
GET /search?q=^#.*MCP&useRegex=true
```

**响应示例：**
```json
{
  "query": "MCP",
  "results": [
    {
      "category": "tech-notes",
      "filename": "mcp-introduction.md",
      "preview": "# MCP (Model Context Protocol) 简介\n\n...",
      "relevanceScore": 4
    },
    {
      "category": "daily-logs",
      "filename": "2026-05-20.md",
      "preview": "# 2026年5月20日工作日志\n\n...",
      "relevanceScore": 2
    }
  ]
}
```

### 资源列表

#### GET /resources
获取所有可用资源的列表

**响应示例：**
```json
{
  "resources": [
    {
      "uri": "knowledge://daily-logs/2026-05-20.md",
      "name": "2026-05-20.md",
      "description": "daily-logs knowledge item",
      "mimeType": "text/markdown"
    }
  ]
}
```

## 测试示例

使用 curl 命令测试 API：

```bash
# 健康检查
curl http://localhost:3000/health

# 查看配置
curl http://localhost:3000/config

# 获取分类
curl http://localhost:3000/categories

# 列出项目
curl http://localhost:3000/items/daily-logs

# 读取项目
curl http://localhost:3000/items/daily-logs/2026-05-20.md

# 创建项目
curl -X POST http://localhost:3000/items/daily-logs/2026-05-21.md \
  -H "Content-Type: application/json" \
  -d '{"content":"# 2026年5月21日\n\n今日任务：..."}'

# 更新项目
curl -X PUT http://localhost:3000/items/daily-logs/2026-05-21.md \
  -H "Content-Type: application/json" \
  -d '{"content":"# 2026年5月21日（已更新）\n\n..."}'

# 搜索
curl "http://localhost:3000/search?q=MCP"

# 删除项目
curl -X DELETE http://localhost:3000/items/daily-logs/2026-05-21.md
```

## 注意事项

- API 支持 CORS，可以从任何域名访问
- 所有响应都是 JSON 格式
- 默认端口是 3000，可以通过环境变量 `PORT` 修改
- 文件名支持包含路径分隔符，例如 `subdir/file.md`
