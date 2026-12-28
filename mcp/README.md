# BookHub MCP Server（最小只读示例）

这是一个不依赖第三方包的 MCP stdio Server。它通过 BookHub 现有 REST API 工作，不直接访问数据库，也不需要改动后端。

## 提供的工具

- `search_books`：搜索站内书库
- `get_shelf`：读取书架和阅读进度
- `get_chapters`：读取章节目录
- `get_chapter_content`：读取章节正文
- `ask_bookhub_ai`：调用 BookHub AI（使用当前 RAG 和后端上下文）

## 准备

1. 启动 BookHub 后端（默认 `http://127.0.0.1:8082`）。
2. 登录获取 JWT：

```powershell
$login = Invoke-RestMethod -Method Post `
  -Uri "http://127.0.0.1:8082/api/auth/login" `
  -ContentType "application/json" `
  -Body '{"username":"你的账号","password":"你的密码"}'
$env:BOOKHUB_TOKEN = $login.data.token
$env:BOOKHUB_BASE_URL = "http://127.0.0.1:8082"
```

## 配置到 MCP 客户端

把下面配置加入支持 stdio MCP 的客户端：

```json
{
  "mcpServers": {
    "bookhub": {
      "command": "node",
      "args": [
        "C:\\Users\\User\\Desktop\\bookhub-worktrees\\ai-mcp\\mcp\\bookhub-mcp-server.mjs"
      ],
      "env": {
        "BOOKHUB_BASE_URL": "http://127.0.0.1:8082",
        "BOOKHUB_TOKEN": "登录返回的 JWT"
      }
    }
  }
}
```

不要把 `BOOKHUB_TOKEN` 提交到仓库。Server 的 stdout 只输出 MCP JSON-RPC，日志只写 stderr。

## 最小验证

```powershell
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}'
echo '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
```

把这两行通过 stdin 传给 `node mcp/bookhub-mcp-server.mjs`，应得到 JSON 响应。

## BookHub AI 作为 MCP Client（笔记示例）

BookHub AI 还可以连接外部 MCP Server。当前内置了一个本地笔记 MCP Server：

- `save_note`：保存读书笔记
- `list_notes`：查看最近笔记
- `search_notes`：搜索笔记

启动后端时打开开关：

```powershell
$env:BOOKHUB_MCP_ENABLED = "true"
$env:BOOKHUB_MCP_COMMAND = "node"
$env:BOOKHUB_MCP_SCRIPT = "mcp/bookhub-notes-mcp-server.mjs"
$env:BOOKHUB_NOTES_FILE = "C:\Users\User\Desktop\backend\.local\mcp-notes.json"
```

后端会把 MCP 工具列表转成 DeepSeek function calling tools，AI 调用工具后把结果交回模型生成最终回答。默认笔记文件是当前目录下的 `.local/mcp-notes.json`；`BOOKHUB_MCP_ENABLED` 默认关闭。
