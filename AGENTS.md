# AGENTS.md — tab-project 核心协作与架构红线

> **定位与分层说明**：本文件只保留每次对话必读的核心事实、安全红线、SDK 契约与源码入口导航。各模块细则、发布细节与专题长篇约束已按领域拆至 [docs/AGENT_MODULE_RULES.md](docs/AGENT_MODULE_RULES.md)、[docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) 与 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md)；历史迁移记录见 [docs/history/](docs/history/README.md)。判断当前能力以**现行源码与 `manifest.json`** 为准，严禁依据历史记录恢复已移除模块。

---

## 1. 核心架构与运行前提

- **产品形态**：桌面 Chromium Manifest V3 扩展（`kongzhuww/tab-project`）；版本以 `manifest.json` 和 `package.json` 为准。移动端 / Android / Capacitor 已移除，不恢复。
- **核心入口**：
  - 新标签页：`newtab-bootstrap.html` → `newtab.html` → `generated/vue-ui.js` → `src/intro/main.ts` / `src/App.vue`
  - Service Worker：`manifest.json` 加载 `generated/background.js`（源码 `src/background/index.ts`；构建产物由 `npm run build` 生成于 `generated/`，不跟踪进 Git）
  - 覆盖式侧栏：`sidepanel.html` / `src/sidepanel/SidePanelApp.vue` / `InPageSideDrawer.vue`（无浏览器原生 `sidePanel` 权限）
  - 注册中心：内置模块与全屏卡片以 `src/modules/builtins.ts` 为准；B 站 / GitHub / AI HOT 独立标签页为既有产品功能，不强行合并或关闭。
- **本机 AI 与退役链路**：
  - 现行 `manifest.json` 在 `optional_permissions` 中包含 `nativeMessaging`，`src/native-bridge/` 与 `native-host/`（`HOST_VERSION 1.3.1`）支持可选本机 AI CLI/ACP 与本机 `stdio` MCP 工具宿主。
  - 已彻底物理移除并严禁恢复：**海狸聊天室 (`chat`)、笔记本/Obsidian (`obsidian`)、QQ (`qq`)、YouTube (`youtube`)、模型评测 (`model`)、ArkPets/桌宠、独立同步/日历/频道模块、旧调试 CLI / Broker (`lw-cli`)**。

---

## 2. 安全、主题与交互铁律

1. **测试与质量门禁**：
   - 允许编写和运行单元测试、静态契约与隔离无头测试；禁止擅自启动用户浏览器调试、操作已有标签页、读取真实个人目录/凭据或访问外部付费/写入接口。
   - 代码改动后必须运行：`npm run check`、`npm test`、`git diff --check`。
2. **凭据与隐私**：严禁在代码、日志、输出或提交中写入明文 Token、Cookie、密钥、私有 IP 或个人目录信息。
3. **主题与色彩边界**：所有弹窗、菜单、卡片表面必须使用主题 CSS 变量（`var(--panel)`、`var(--surface)`、`var(--text)`、`var(--heading)`、`var(--border)`）；严禁硬编码 `#0f172a`、`#121212` 纯黑背景或旧紫蓝色；通用图标统一使用 `AppIcon.vue`。`var(--window-focus-color, #0ea5e9)` **仅用于窗口聚焦边框与拖拽落点高亮**，业务主按钮、激活态胶囊、分页与分组徽章应使用清晰的品牌高亮色（如亮蓝 `#0284c7` / `#00aeec`、翠绿 `#10b981`），避免被用户自定义的柔和/灰色窗口焦点色拖成灰蒙蒙的观感。
4. **默认无模态（Modeless by Default）**：常规弹窗/浮层优先无模态、可拖拽、支持点击外部与 `Esc` 收起；首页组件隐藏时保留原位；主界面大卡片避免重度 `backdrop-filter`。
5. **真实交付口径**：明确区分“已构建/单测通过”与“真实浏览器视觉/接口验收”；禁止把编译通过写成已浏览器验收。

---

## 3. 统一 SDK 与共享底座 (`src/sdk/`, `src/core/`)

新功能与模块重构必须优先复用 SDK 与核心工具，禁止重复造轮子：
- `src/sdk/ui`：`AppWindowFrame`、`ModuleSettingsPanel`、`PaginationBar`（统一 `.sdk-pagination` / `.sdk-page-*` 样式）、`BatchActionBar`、`useWindowDraggable`、`useViewportGridPageSize`（统一窗口骨架、设置容器、按屏分页、批量 bar 与拖拽）
- `src/sdk/collections`：`CancellableWriteQueue`、`ShortTtlTombstoneMap`、`PrefetchBuffer`、`runOptimisticUndoableRemoval`（统一分页缓冲池预取、短时防闪回墓碑与 0ms 乐观删除/补位/撤销回滚）
- `src/sdk/images`：`images.open({ source, title })`（全局共享看图浮层）
- `src/sdk/notifications`：`notifications.show` / `notifications.fetch`（统一非模态通知，已退役 `globals.ts` 中的遗留全局 Toast 垫片）
- `src/sdk/interactions`：`useContextMenu`、`InlineTitleInput`、`useInlineTitleEdit`（严禁使用浏览器 `prompt()`）
- `src/sdk/modules` & `src/sdk/slots`：`registerDockModule`、`pluginSlots`
- `src/core/`：`storage-repo.ts`（`readExtensionStorage` / `writeExtensionStorage` / `watchLocalStorageKeys`）、`http-timeout.ts`（`deadlineSignal` / `fetchWithTimeout`）、`read-session.ts`（`ReadSessionSlot`）、`runtime-protocol.ts`（`sendRuntimeMessage` / `createRuntimeMessageRouter`）、`url-utils.ts`（`toHttpsUrl`）

---

## 4. 现行核心模块与用户口令映射

| 用户口令 | 核心源码 | 当前默认与边界要点 |
| :--- | :--- | :--- |
| **时钟 / 标语 / 天气 / 播放器** | `src/clock/`、`src/weather/`、`src/music/HomeMusicCard.vue` | 纯首屏组件；默认白色 `light` 主题，启动动画与主题独立 |
| **搜索栏 / 急速搜索** | `src/search/SearchBox.vue`、`SearchLauncher.vue` | Web/B站/网易云/企查查、`/bm` 书签过滤；GitHub 模式本地检索不消耗 API |
| **首页书签 / Dawn Launch** | `src/bookmarks/`、`src/launcher/` | 书签看板、文件夹弹层与内联编辑（禁止 `prompt()`） |
| **dock / 设置** | `src/dock/MacDock.vue`、`src/settings/SettingsView.vue` | 支持 4 方位停靠、自动隐藏与模块管理 |
| **todoist** | `src/todoist/TodoistWorkspace.vue`、`src/services/todoist-core.ts` / `todoist-timers.ts` / `todoist-workspace-loader.ts` | 待办看板、日历联动、离线快照缓存与番茄钟计时（无优先级 P1–P4 编辑） |
| **b站插件** | `src/bilibili/BilibiliWorkspace.vue`、`mini-player-store.ts`、`bili-notify.ts`、`src/services/bilibili.service.ts` / `bilibili-playback.ts` | 收藏夹预取缓冲与 0ms 乐观删除整理、多标签并行小窗、AI 字幕与评论区 `@` 提及预览；**B站订阅不预置 UP 主** |
| **github插件** | `src/github/GitHubWorkspaceCard.vue`、`GitHubStarsBoard.vue`、`api-client.ts`、`src/services/github.service.ts` / `github-star-ops.ts` | 免滚轮按屏自适应 4 列分页（Stars / 我的仓库）、0ms 乐观取消 Star 与预取补位、金黄文件夹树与 README 阅读（只读统一走 `api-client.ts`） |
| **ai hot插件** | `src/aihot/AihotFeed.vue` | AIHOT 精选与自选 RSS/Atom 频道 |
| **网易云 / 塞壬唱片** | `src/music/MusicWorkspaceDialog.vue`、`RhineMusicDialog.vue` | 浏览器官网会话只读连接（无本地节点/扫码提 Cookie），详情见 `docs/NETEASE_WEBSITE_SESSION.md` |
| **AI 工作区 / Multica** | `src/ai-workspace/AiWorkspaceDialog.vue`、`src/services/byok.service.ts`（`byok-presets.ts` / `byok-streaming.ts`）、`src/services/mcp-hub.service.ts`（`mcp-schema.ts` / `mcp-transport.ts`） | 多提供商模型中心、双传输 MCP 工具中心（远程 HTTP/SSE + 本机 Stdio 与 `allow/ask/deny` 审批）、本机终端 Agent 与精简数字员工（含 GitHub 仓库分类专员） |
| **表情包模块** | `src/stickers/StickersDialog.vue` | 仅作辅助窗口保留（12 张四列紧凑分页、同级排序、删除确认），详见 `docs/AGENT_MODULE_RULES.md` 第 9 节 |
| **壁纸沙箱** | `src/wallpaper/`、`wallpaper-sandbox.html` | OPFS 缓存 + DPR 锁 1 + 40FPS 节流，详见 `docs/AGENT_MODULE_RULES.md` 第 10 节 |

---

## 5. 按需深读文档索引

- 完整模块细则、商店发布与表情包/壁纸硬规范：[docs/AGENT_MODULE_RULES.md](docs/AGENT_MODULE_RULES.md)
- 现行入口全景导航：[docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) 与 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md)
- Edge / Chrome 商店发布流：[docs/EDGE_STORE_PUBLISH.md](docs/EDGE_STORE_PUBLISH.md)
- 测试与构建说明：[docs/TESTING.md](docs/TESTING.md)、[docs/DEVELOPMENT_BUILD.md](docs/DEVELOPMENT_BUILD.md)、[docs/RELEASE_BUILD.md](docs/RELEASE_BUILD.md)
