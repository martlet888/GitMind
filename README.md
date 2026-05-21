# 知识库 MCP 服务器

这是一个用于 IDE 工具的知识库系统，通过 MCP (Model Context Protocol) 协议进行同步。

## 目录结构

```
/workspace/
├── src/
│   ├── server.js          # MCP 服务器主文件
│   ├── knowledgeService.js # 知识库服务模块
│   ├── configManager.js   # 配置管理模块
│   └── __tests__/         # 测试文件目录
├── daily-logs/            # 日常日志目录
├── meeting-records/       # 会议记录目录
├── project-ideas/         # 项目想法目录
├── tech-notes/            # 技术学习笔记目录
├── package.json           # 项目配置
├── mcp-config.json        # MCP 配置示例
└── config.example.json    # 配置文件示例
```

## 功能特性

### 可用工具

1. **create_knowledge_item** - 创建新的知识库项
2. **read_knowledge_item** - 读取知识库项
3. **update_knowledge_item** - 更新知识库项
4. **delete_knowledge_item** - 删除知识库项
5. **list_knowledge_items** - 列出分类下的所有知识库项
6. **search_knowledge** - 搜索知识库项（支持正则表达式）
7. **get_config** - 获取当前配置
8. **add_category** - 添加新的分类
9. **remove_category** - 删除现有分类

### 知识库分类（默认）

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

### 2. 配置知识库（可选）

复制配置示例并根据需要进行修改：

```bash
cp config.example.json config.json
```

编辑 `config.json` 来：
- 自定义知识库路径
- 添加或修改分类

### 3. 在 IDE 中配置 MCP 服务器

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

### 搜索技术笔记（支持正则表达式）

使用 `search_knowledge` 工具：
- query: `MCP`
- category: `tech-notes` (可选)
- useRegex: `false` (默认)
- sortByRelevance: `true` (默认)

使用正则表达式搜索：
- query: `^#.*MCP`
- useRegex: `true`

### 管理配置

查看当前配置：
- 使用 `get_config` 工具

添加新分类：
- 使用 `add_category` 工具：
  - category: `personal-notes`

## 资源访问

知识库项也可以通过资源 URI 访问，格式为：
`knowledge://<category>/<filename>`

例如：`knowledge://tech-notes/mcp-intro.md`

## 开发说明

### 运行测试

```bash
npm test
```

### 启动 MCP 服务器

```bash
# 生产模式
npm start

# 开发模式（带文件监听）
npm run dev
```

### 启动 HTTP API 服务器

为了方便外部访问和测试，我们还提供了 HTTP API 服务器：

```bash
npm run http
```

HTTP 服务器默认运行在 http://localhost:3000

有关 HTTP API 的详细使用说明，请参阅 [API.md](file:///workspace/API.md)

## 注意事项

- 所有知识库项默认以 Markdown 格式存储
- 文件名建议使用 `.md` 扩展名
- 搜索不区分大小写
- 支持跨分类搜索
- 支持正则表达式搜索
- 搜索结果按相关度排序
- 配置文件 `config.json` 不会提交到版本控制
