# 知识库 MCP 服务器

这是一个用于 IDE 工具的知识库系统，通过 MCP (Model Context Protocol) 协议进行同步。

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

### 可用工具

1. **create_knowledge_item** - 创建新的知识库项
2. **read_knowledge_item** - 读取知识库项
3. **update_knowledge_item** - 更新知识库项
4. **delete_knowledge_item** - 删除知识库项
5. **list_knowledge_items** - 列出分类下的所有知识库项
6. **search_knowledge** - 搜索知识库项

### 知识库分类

- `daily-logs` - 日常工作记录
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

## 使用示例

### 创建一个日常日志

使用 `create_knowledge_item` 工具：
- category: `daily-logs`
- filename: `2026-05-20.md`
- content: `# 2026年5月20日工作日志\n\n今天完成了知识库 MCP 服务器的开发...`

### 搜索技术笔记

使用 `search_knowledge` 工具：
- query: `MCP`
- category: `tech-notes` (可选)

## 资源访问

知识库项也可以通过资源 URI 访问，格式为：
`knowledge://<category>/<filename>`

例如：`knowledge://tech-notes/mcp-intro.md`

## 开发说明

### 启动开发模式

```bash
npm run dev
```

### 启动服务器

```bash
npm start
```

## 注意事项

- 所有知识库项默认以 Markdown 格式存储
- 文件名建议使用 `.md` 扩展名
- 搜索不区分大小写
- 支持跨分类搜索
