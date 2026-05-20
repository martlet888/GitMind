# 知识库 MCP 服务器

这是一个用于 IDE 工具的知识库系统，通过 MCP (Model Context Protocol) 协议进行同步，让您可以在 IDE 中轻松管理个人知识库。

## 目录结构

```
/workspace/
├── src/
│   └── server.js          # MCP 服务器主文件
├── daily-logs/            # 日常日志目录
├── meeting-records/       # 会议记录目录
├── project-ideas/         # 项目想法目录
├── tech-notes/            # 技术笔记目录
├── package.json           # 项目配置
└── mcp-config.json        # MCP 配置示例
```

## 功能特性

### 可用工具 (8个工具)

#### 创建操作
1. **knowledge_create_item** - 创建新的知识库项
2. **knowledge_append_to_daily_log** - 快速追加到今日日志

#### 读取操作
3. **knowledge_read_item** - 读取知识库项（含元数据）
4. **knowledge_list_items** - 列出分类下的所有知识库项（含元数据）
5. **knowledge_get_info** - 获取知识库统计信息
6. **knowledge_get_categories** - 获取分类信息和说明

#### 更新操作
7. **knowledge_update_item** - 更新知识库项（支持追加模式）

#### 删除操作
8. **knowledge_delete_item** - 删除知识库项

#### 搜索操作
9. **knowledge_search** - 搜索知识库项（支持限制结果数量）

### 知识库分类

- `daily-logs` - 日常工作记录（支持自动日期命名）
- `meeting-records` - 会议记录
- `project-ideas` - 项目想法和创意
- `tech-notes` - 技术学习笔记

## 安装和配置

### 1. 安装依赖

```bash
cd /workspace
npm install
```

### 2. 在 IDE 中配置 MCP 服务器

根据你的 IDE，配置 MCP 服务器。配置示例：

```json
{
  "mcpServers": {
    "knowledge-base": {
      "command": "node",
      "args": ["/workspace/src/server.js"]
    }
  }
}
```

## 快速开始

### 快速记录今日日志

最简单的方式是使用 `knowledge_append_to_daily_log` 工具：

```json
{
  "content": "完成了 MCP 服务器的优化工作",
  "header": "工作进展"
}
```

这会自动创建或更新今日的日志文件。

### 创建其他类型的知识项

使用 `knowledge_create_item` 工具：

```json
{
  "category": "tech-notes",
  "filename": "mcp-guide.md",
  "content": "# MCP 开发指南\n\n..."
}
```

### 搜索知识

使用 `knowledge_search` 工具搜索包含特定内容的文档：

```json
{
  "query": "MCP",
  "max_results": 10
}
```

## 使用示例

### 查看知识库概况

使用 `knowledge_get_info` 查看当前知识库的统计信息。

### 浏览某个分类

使用 `knowledge_list_items` 查看特定分类的所有文件：

```json
{
  "category": "tech-notes",
  "include_metadata": true
}
```

### 追加内容而不覆盖

使用 `knowledge_update_item` 的 append 模式：

```json
{
  "category": "daily-logs",
  "filename": "2026-05-20.md",
  "content": "下午继续优化服务器性能",
  "append": true
}
```

## 资源访问

知识库项也可以通过资源 URI 访问，格式为：
`knowledge://<category>/<filename>`

例如：`knowledge://tech-notes/mcp-introduction.md`

## 工具详细说明

### knowledge_append_to_daily_log
最便捷的日志记录方式，自动处理文件名、日期和格式。无需指定分类和文件名。

### knowledge_list_items
返回包含文件大小、创建时间、修改时间等元数据的完整文件列表。

### knowledge_search
支持跨分类搜索，返回每个匹配项的预览和匹配次数统计。

### knowledge_get_categories
查看所有可用分类及其用途说明，帮助您正确选择分类。

## 开发说明

### 启动服务器测试

```bash
cd /workspace
npm start
```

服务器将通过 stdio 协议运行，等待 MCP 客户端连接。

### 测试服务器

您可以使用 MCP Inspector 工具测试服务器功能：

```bash
# 如果已安装 MCP Inspector
npx @modelcontextprotocol/inspector node /workspace/src/server.js
```

## 注意事项

- 所有知识库项默认以 Markdown 格式存储
- 文件名建议使用 `.md` 扩展名
- 搜索不区分大小写
- 支持跨分类搜索
- 删除操作不可逆，请谨慎使用
- 工具返回统一的 JSON 格式响应，包含成功状态和错误建议

## 响应格式

所有工具返回 JSON 格式响应，包含以下字段：
- `success`: 操作是否成功
- `message`: 操作结果描述
- 其他特定于工具的信息字段

错误响应会包含 `suggestion` 字段，提供解决问题的建议。
