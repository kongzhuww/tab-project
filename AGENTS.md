# AGENTS.md — tab-project 协作准则与系统架构唯一入口

> **定位**：本文件为 AI 协作者与开发者的**唯一核心规则与架构入口**。具体模块文件路径与子域硬规范见 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md)，专题参考见 `docs/`（[TESTING.md](docs/TESTING.md)、[EDGE_STORE_PUBLISH.md](docs/EDGE_STORE_PUBLISH.md)、[MANIFEST_PERMISSION_AUDIT.md](docs/MANIFEST_PERMISSION_AUDIT.md)、[NETEASE_WEBSITE_SESSION.md](docs/NETEASE_WEBSITE_SESSION.md)）。历史演进已留存于 Git 提交记录；判断当前能力以**现行源码与 `manifest.json`** 为准，严禁恢复已移除模块。

---

## 1. 核心架构与运行前提

- **产品形态**：桌面 Chromium Manifest V3 扩展（`kongzhuww/tab-project`）；版本以 `manifest.json` 和 `package.json` 为准。移动端 / Android / Capacitor 已移除，不恢复。
- **核心入口**：
  - 新标签页：`newtab-bootstrap.html` → `newtab.html` → `generated/vue-ui.js` → `src/intro/main.ts` / `src/App.vue`（首帧由 `generated/theme-init.js` 与 `generated/newtab-init.js` 初始化主题与状态，规避 MV3 CSP 拦截）
  - Service Worker：`manifest.json` 加载 `generated/background.js`（源码 `src/background/index.ts`；构建产物由 `npm run check` 生成于 `generated/`，不跟踪进 Git）
  - 覆盖式侧栏：`sidepanel.html` / `src/sidepanel/SidePanelApp.vue` / `InPageSideDrawer.vue`（`src/background/web-side-drawer.ts` 按需注入，无浏览器原生 `sidePanel` 权限）
  - 注册中心：内置模块与全屏卡片以 `src/modules/builtins.ts` 为准；B 站 (`bilibili.html`) / GitHub (`github.html`) / AI HOT (`aihot.html`) 独立标签页为既有产品功能，不强行合并或关闭。
- **本机 AI 与退役链路**：
  - 现行 `manifest.json` 在 `optional_permissions` 中包含 `nativeMessaging`，`src/native-bridge/` 与 `native-host/`（`HOST_VERSION 1.3.1`）支持可选本机 AI CLI/ACP 与本机 `stdio` MCP 工具宿主；`debugger` 为 `optional_permissions` 按需申请。
  - 已彻底物理移除并严禁恢复：**海狸聊天室 (`chat`)、笔记本/Obsidian (`obsidian`)、QQ (`qq`)、YouTube (`youtube`)、模型评测 (`model`)、ArkPets/桌宠、原「常用网站 (`FavoriteSites`)」、经典皮肤 (`src/legacy-home/`)、独立同步/日历/频道模块、旧调试 CLI / Broker (`lw-cli`)**。
- **四层正向依赖与服务契约**：
  - `View (Vue SFC / src/toolkit/)` → `Store & Controller (reactive + useCardActivity)` → `Domain Service (Zero DOM + AbortSignal)` → `Infrastructure (chrome.storage.local / IndexedDB / OPFS / DNR)`。
  - 遵循 **Thin Facade**（门面不写长逻辑）、**Draft-Commit**（纯读取 + 活动校验提交）、**Activity-Guarded Sessions**（切页立即中止旧请求）、**Fail-Fast Storage**（检查 `chrome.runtime?.lastError`）。

---

## 2. 安全、主题与交互铁律

1. **测试与质量门禁**：
   - 允许编写和运行单元测试、静态契约与隔离无头测试；禁止擅自启动用户浏览器调试、操作已有标签页、读取真实个人目录/凭据或访问外部付费/写入接口。
   - 代码改动后必须运行：`npm run check`、`npm test`、`git diff --check`。
2. **凭据与隐私**：严禁在代码、日志、输出或提交中写入明文 Token、Cookie、密钥、私有 IP 或个人目录信息；`chrome.storage.local` 不自动加密，BYOK / MCP 凭据默认仅留本机，调用对应服务时才发往目标端点。
   - **新增持久化数据必须分类**：遵循 [同步数据规则](docs/SYNC_DATA_POLICY.md)，用户资料/偏好经审核接入 `BACKUP_MODULES`；本机授权、凭据、缓存须明确 local-only/cache 边界。同步白名单从模块清单生成，不维护第二份。资料交付必须覆盖快照、恢复、层级/关联、附件、删除、冲突与离线往返测试；账号或目录不等于自动完整同步。
3. **主题、图标与色彩边界**：
   - 支持 `light`（默认白色）、`dark`、`lonetrail`（暖纸色）；开机动画 `startupAnimationStyle`（`rhinelab` / `endfield`）与页面主题相互独立。
   - 所有弹窗、菜单、卡片表面必须使用主题 CSS 变量（`var(--panel)`、`var(--surface)`、`var(--text)`、`var(--heading)`、`var(--border)`）及 `src/toolkit/` 的 `getGlassSurfaceProps` / `attachNestedWheelScroll`；严禁硬编码 `#0f172a`、`#121212` 纯黑背景或 `#6366f1` / `#7569ec` / `#4f46e5` 旧强调色。
   - `var(--window-focus-color, #0ea5e9)`（由 `src/theme/focus-color.ts` 管理）**仅用于窗口聚焦边框与拖拽落点高亮**；业务主按钮、激活态胶囊、分页与分组徽章应使用清晰的品牌高亮色（如亮蓝 `#0284c7` / `#00aeec`、翠绿 `#10b981`）。
   - UI 小图标唯一真源为 `src/icons/svg/`（`line/` / `weather/` / `badge/`），增删后运行 `npm run icons:build` 更新精灵表，统一用 `<AppIcon />` 引用；禁止手写散落 `<svg>` 或裸动作 Emoji；`tools/icon-manager/` 严禁塞入正式扩展页面。
4. **默认无模态与克制界面（Modeless by Default）**：
   - 常规弹窗/浮层优先无模态、可拖拽、支持点击外部与 `Esc` 收起；首页组件隐藏时保留原位；主界面大卡片避免重度 `backdrop-filter`；自定义弹窗勿复用 `.settings-dialog`。
   - 首屏与常规弹窗优先依靠浏览器刷新或增量更新，不无故堆砌多余刷新按钮。
5. **真实交付口径**：明确区分“已构建/单测通过”与“真实浏览器视觉/接口验收”；禁止把编译通过写成已浏览器验收。

---

## 3. 统一 SDK 与共享底座 (`src/sdk/`, `src/core/`)

新功能与模块重构必须优先复用 SDK 与核心工具，禁止重复造轮子：
- `src/sdk/ui`：`AppWindowFrame`（浮窗壳）、`AppModalShell`（通用模态/居中弹窗壳）、`WindowControls`、`ModuleSettingsPanel`、`PaginationBar`（`.sdk-pagination` / `.sdk-page-*`）、`BatchActionBar`、`ContextMenuSurface`、`SearchInput`、`EmptyState`、`SegmentedTabs`、`AppButton`、`AppSwitch`、`CustomSelect`、`AppPromptModal`、`AccountSetupGuide`、`useWindowDraggable`、`useViewportGridPageSize`
- `src/sdk/collections`：`CancellableWriteQueue`、`ShortTtlTombstoneMap`、`PrefetchBuffer`、`runOptimisticUndoableRemoval`（统一分页缓冲池预取、短时防闪回墓碑与 0ms 乐观删除/补位/撤销回滚）
- `src/sdk/images`：`images.open({ source, title })`（全局共享看图浮层）
- `src/sdk/notifications`：`notifications.show` / `notifications.fetch`（统一非模态通知）
- `src/sdk/interactions`：`useContextMenu`、`InlineTitleInput`、`useInlineTitleEdit`（严禁使用浏览器 `prompt()`）
- `src/sdk/modules` & `src/sdk/slots`：`registerDockModule`、`pluginSlots`
- `src/core/`：`storage-repo.ts`（`readExtensionStorage` / `writeExtensionStorage` / `watchLocalStorageKeys`）、`http-timeout.ts`（`deadlineSignal` / `fetchWithTimeout`）、`read-session.ts`（`ReadSessionSlot`）、`runtime-protocol.ts`（`sendRuntimeMessage` / `createRuntimeMessageRouter`）、`url-utils.ts`（`toHttpsUrl`）

---

## 4. 现行核心模块与用户口令映射

| 用户口令 | 核心源码 | 当前默认与边界要点 |
| :--- | :--- | :--- |
| **时钟 / 标语 / 天气 / 播放器** | `src/clock/`、`src/weather/`、`src/music/HomeMusicCard.vue` | 纯首屏组件（统一 12 列网格布局、长按环形进度条进入编辑态、支持拖动与边框缩放）；默认白色 `light` 主题，启动动画与主题独立 |
| **搜索栏 / 急速搜索** | `src/search/SearchBox.vue`、`SearchLauncher.vue` | 浏览器默认引擎 (`chrome.search.query()`) + `/bm` 书签过滤 + B站/网易云/企查查；GitHub 模式本地检索不消耗 API；首屏网格可拖动/缩放 |
| **首页书签 / Dawn Launch** | `src/bookmarks/`、`src/launcher/` | 书签看板、文件夹弹层、书签书籍（创建剪切/备注/跨书图片转移/悬浮预览气泡）与内联编辑（禁止 `prompt()`） |
| **dock / 设置** | `src/dock/MacDock.vue`、`src/settings/SettingsView.vue` | 支持 4 方位停靠、自动隐藏与模块管理；独立设置页位于 `options.html` |
| **todoist** | `src/todoist/TodoistWorkspace.vue`、`src/services/todoist-core.ts` / `todoist-timers.ts` / `todoist-workspace-loader.ts` | 待办看板、日历联动、离线快照缓存与番茄钟计时（无优先级 P1–P4 编辑） |
| **b站插件** | `src/bilibili/BilibiliWorkspace.vue`、`mini-player-store.ts`、`bili-notify.ts`、`src/services/bilibili.service.ts` / `bilibili-playback.ts` | 收藏夹预取缓冲与 0ms 乐观删除整理、多标签并行小窗、AI 字幕与评论区 `@` 提及预览；**B站订阅不预置 UP 主** |
| **github插件** | `src/github/GitHubWorkspaceCard.vue`、`GitHubStarsBoard.vue`、`api-client.ts`、`src/services/github.service.ts` / `github-star-ops.ts` | 免滚轮按屏自适应 4 列分页（Stars / 我的仓库）、0ms 乐观取消 Star 与预取补位、金黄文件夹树与 README 阅读（只读统一走 `api-client.ts`） |
| **ai hot插件** | `src/aihot/AihotFeed.vue` | AIHOT 精选与自选 RSS/Atom 频道 |
| **网易云 / 塞壬唱片** | `src/music/MusicWorkspaceDialog.vue`、`RhineMusicDialog.vue` | 浏览器官网会话只读连接（无本地节点/扫码提 Cookie），详情见 [docs/NETEASE_WEBSITE_SESSION.md](docs/NETEASE_WEBSITE_SESSION.md) |
| **AI 工作区 / Multica** | `src/ai-workspace/AiWorkspaceDialog.vue`、`src/services/byok.service.ts`、`src/services/mcp-hub.service.ts`、`src/agents/` | **实验性，新用户默认关闭、需逐项启用**；多提供商模型中心、双传输 MCP 工具中心（远程 HTTP/SSE + 本机 `stdio` 与 `allow/ask/deny` 审批）、本机终端 Agent 与数字员工（含不可信数据防注入隔离与双协议分流）；AI / Todoist / 音源的侧栏入口跟随对应组件开关 |
| **表情包模块** | `src/stickers/StickersDialog.vue` | 仅作辅助窗口保留（12 张四列紧凑分页、同级排序、逐张确认删磁盘原图），详见 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md) |
| **壁纸沙箱** | `src/wallpaper/`、`wallpaper-sandbox.html` | OPFS 缓存 + DPR 锁 1 + 40FPS 节流等 7 项降温红线，详见 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md) |
