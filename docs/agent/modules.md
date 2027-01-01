## 4. 现行核心模块与用户口令映射

| 用户口令 | 核心源码 | 当前默认与边界要点 |
| :--- | :--- | :--- |
| **时钟 / 标语 / 天气 / 播放器** | `src/clock/`、`src/weather/`、`src/music/HomeMusicCard.vue` | 纯首屏组件（统一 12 列网格布局、长按环形进度条进入编辑态、支持拖动与边框缩放）；默认白色 `light` 主题，启动动画与主题独立 |
| **搜索栏 / 急速搜索** | `src/search/SearchBox.vue`、`SearchLauncher.vue` | 浏览器默认引擎 (`chrome.search.query()`) + `/bm` 书签过滤 + B站/网易云/企查查；GitHub 模式本地检索不消耗 API；首屏网格可拖动/缩放 |
| **首页书签** | `src/bookmarks/`、`src/launcher/` | 书签看板、文件夹弹层、书签书籍（创建剪切/备注/跨书图片转移/悬浮预览气泡）与内联编辑（禁止 `prompt()`） |
| **dock / 设置** | `src/dock/AppDock.vue`、`src/settings/SettingsView.vue` | 支持 4 方位停靠、自动隐藏与模块管理；独立设置页位于 `options.html` |
| **todoist** | `src/todoist/TodoistWorkspace.vue`、`src/services/todoist-core.ts` / `todoist-timers.ts` / `todoist-workspace-loader.ts` | 待办看板、日历联动、离线快照缓存与番茄钟计时（无优先级 P1–P4 编辑） |
| **b站插件** | `src/bilibili/BilibiliWorkspace.vue`、`mini-player-store.ts`、`bili-notify.ts`、`src/services/bilibili.service.ts` / `bilibili-playback.ts` | 收藏夹预取缓冲与 0ms 乐观删除整理、多标签并行小窗、AI 字幕与评论区 `@` 提及预览；**B站订阅不预置 UP 主** |
| **github插件** | `src/github/GitHubWorkspaceCard.vue`、`GitHubStarsBoard.vue`、`api-client.ts`、`src/services/github.service.ts` / `github-star-ops.ts` | 免滚轮按屏自适应 4 列分页（Star 收藏）、0ms 乐观取消 Star 与预取补位、金黄文件夹树与 README 阅读（只读统一走 `api-client.ts`）；提问选仓库和 AI 选 Star 见 `github/repository-picker.ts`，历史个人分组仅保留同步兼容。 |
| **ai hot插件** | `src/launcher/LauncherAiHotCard.vue`、`src/aihot/aihot-feed-store.ts`、`src/aihot/rss.ts` | AIHOT 精选资讯流；自选 RSS/Atom 订阅集中于设置页管理 |
| **网易云 / 塞壬唱片** | `src/music/MusicWorkspaceDialog.vue`、`RhineMusicDialog.vue` | 浏览器官网会话只读连接（无本地节点/扫码提 Cookie），详情见 [docs/NETEASE_WEBSITE_SESSION.md](../NETEASE_WEBSITE_SESSION.md) |
| **AI 工作区** | `src/ai-workspace/AiWorkspaceDialog.vue`、`src/services/byok.service.ts`、`src/services/mcp-hub.service.ts`、`src/agents/` | **实验性，新用户默认关闭、需逐项启用**；多提供商模型中心、双传输 MCP 工具中心（远程 HTTP/SSE + 本机 `stdio` 与 `allow/ask/deny` 审批）、本机终端 Agent 与数字员工（含不可信数据防注入隔离与双协议分流）；AI / Todoist / 音源的侧栏入口跟随对应组件开关 |
| **表情包模块** | `src/stickers/StickersDialog.vue` | 仅作辅助窗口保留（12 张四列紧凑分页、同级排序、逐张确认删磁盘原图），详见 [docs/MODULE_INDEX.md](../MODULE_INDEX.md) |
| **壁纸沙箱** | `src/wallpaper/`、`wallpaper-sandbox.html` | OPFS 缓存 + DPR 锁 1 + 40FPS 节流等 7 项降温红线，详见 [docs/MODULE_INDEX.md](../MODULE_INDEX.md) |

模块边界查阅顺序：注册与启动入口见 `src/modules/builtins.ts`（独立页见对应 `*.html` / `standalone-main.ts`）；UI 与状态/服务源码见上表；数据键、同步分域与历史兼容边界见 [SYNC_DATA_POLICY.md](../SYNC_DATA_POLICY.md)；验证命令与测试目录见 [TESTING.md](../TESTING.md) 与 `tests/<domain>/`（`npm test` 通过 `scripts/run-tests.mjs` 递归发现）；不可修改的安全/数据红线以本表与 [MODULE_INDEX.md](../MODULE_INDEX.md) 为准。
