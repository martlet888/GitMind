# IDE 配置示例

本文件包含在不同 IDE 中配置知识库 MCP 服务器的详细说明。

## 通用配置格式

所有支持 MCP 的 IDE 都使用类似的配置格式。

### 配置结构

```json
{
  "mcpServers": {
    "knowledge-base": {
      "command": "node",
      "args": ["/absolute/path/to/your/workspace/src/server.js"]
    }
  }
}
```

## 不同 IDE 的配置方法

### Cursor IDE

1. 打开设置（Cmd/Ctrl + ,）
2. 搜索 "MCP" 或 "Model Context Protocol"
3. 找到 MCP 配置文件位置
4. 添加上述配置，替换为正确的路径

### Windsurf IDE

1. 打开设置
2. 导航到 MCP 配置
3. 编辑配置文件，添加知识库服务器配置

### 其他 MCP 兼容 IDE

1. 查找 IDE 的 MCP 配置文档
2. 找到配置文件位置
3. 添加服务器配置

## 验证配置

配置完成后，重启 IDE 或重新加载 MCP 服务器，然后：

1. 查看 IDE 的 MCP 控制台，确认服务器已启动
2. 尝试使用工具，比如 `knowledge_get_info`
3. 检查是否能正常列出分类和文件

## 常见问题

### 服务器无法启动

- 确认 Node.js 已安装：`node --version`
- 确认路径正确，使用绝对路径
- 检查依赖是否已安装：在项目目录运行 `npm install`

### 工具没有响应

- 查看 IDE 的 MCP 日志面板
- 确认服务器路径配置正确
- 检查是否有其他错误信息

### 找不到文件

- 确认分类目录已创建
- 检查文件名拼写
- 使用 `knowledge_list_items` 查看现有文件

## 多工作区配置

如果您有多个工作区，可以分别配置多个服务器：

```json
{
  "mcpServers": {
    "personal-knowledge": {
      "command": "node",
      "args": ["/path/to/personal/workspace/src/server.js"]
    },
    "work-knowledge": {
      "command": "node",
      "args": ["/path/to/work/workspace/src/server.js"]
    }
  }
}
```
