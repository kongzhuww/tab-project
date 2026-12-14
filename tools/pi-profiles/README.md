# 项目内 Pi 启动预设（Pi 1.10）

## AI 调用入口

AI 判断任务需要的能力，不从用户文本匹配关键词。`tools/pi-profiles/route inspect` 仅返回 JSON 计划，不启动模型。已获准委派时，用 `tools/pi-profiles/route --run inspect < task.txt` 从标准输入交给一次性 Pi 进程。只传任务所需信息，不传凭据。当前对话能直接完成的工作不要另起模型。

能力可组合，按最大需求选择：`inspect` → review；`edit`、`shell`、`lsp` → lean；`extension`、`skill` → discover；`mcp` → full。`lsp` 只提供运行 CLI 所需的 shell，任务内说明查询目标，不会自动启动服务。组合能力会增加权限，纯只读任务只用 inspect。子进程沿用 Pi 默认模型（需要扩展提供商时指定 extension），不切换当前 Orca 会话，非 Orca 监督式 worker。`PI_PROJECT_CHILD` 阻止通过本入口重复派生，不是安全沙箱。

从仓库根目录运行，保持原工作目录、模型选择与项目 AGENTS.md 加载规则。仅影响本次新进程，不改变 Orca 已打开的聊天或全局默认值。不要在已有智能体中嵌套启动。

```sh
tools/pi-profiles/pi-project lean       # 日常开发，使用 Pi 内置提供商
tools/pi-profiles/pi-project review     # 浏览代码，不提供 bash/edit/write，不存会话
tools/pi-profiles/pi-project discover   # 需要扩展提供商或动态查找工具时
tools/pi-profiles/pi-project full       # 原样运行 Pi；需要 MCP 时使用
```

- `lean` / `review`：关闭扩展、MCP 和 Skills 自动发现，不关闭上下文文件。也会跳过扩展提供的审批、通知、配额、别名和自定义提供商（如 Antigravity）。依赖扩展安全策略时不要使用。`review` 是工具选择，不是文件系统沙箱。`lean` 可通过 bash 按需运行 [Vue LSP CLI](../vue-lsp-cli/README.md)，不会预启动服务。
- `discover`：保留扩展注册、生命周期和 Skills，不连接 MCP；请求模型先用 `tool_search` 查找未声明工具。扩展自身仍可能动态改变工具列表。找不到工具时换 `full`。这不是禁用插件或隔离插件执行。
- `full` 与直接使用 `pi` 相同。所有预设都原样转发后续参数，不要叠加冲突的工具选择参数。

## 取舍与回退

Orca 负责工作区、终端和智能体编排；仅需这些功能时无需另开 Herdr 或 Mesh。保留 Mesh 的多设备和文件传输能力。标题、通知、配额和主题属于交互层，不能仅凭包名判断它们占用模型上下文。包管理、联网、图片和图表能力按任务启用；不卸载任何包。关闭预设启动的会话，直接运行 `pi` 即恢复原入口。

这些预设不是上一轮实验的逐字复刻（保留项目规则、开发模式开放编辑）。没有使用真实模型测量这组预设的 Token 差值。
