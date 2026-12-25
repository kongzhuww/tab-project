# tab-project 现行模块与组件索引

> **文档定位**：本文件是系统的**现行模块索引与子域关键不变量表**，仅保留当前源码中实际生效的入口、文件职责与硬规范。
> - **核心协作红线与开发规范**：请阅读根目录 [AGENTS.md](../AGENTS.md)。
> - **专题参考**：[TESTING.md](TESTING.md) · [EDGE_STORE_PUBLISH.md](EDGE_STORE_PUBLISH.md) · [MANIFEST_PERMISSION_AUDIT.md](MANIFEST_PERMISSION_AUDIT.md) · [NETEASE_WEBSITE_SESSION.md](NETEASE_WEBSITE_SESSION.md)。

---

## 1. 运行时入口清单

| 运行环境 / 入口 | 对应源文件与构建目标 | 核心职责与说明 |
| :--- | :--- | :--- |
| **新标签页主页 (SPA)** | `newtab.html` → `generated/vue-ui.js`<br>（由 `src/intro/main.ts` / `src/App.vue` 驱动） | 单根 Vue 3 SPA。集成首屏时钟、标语、天气、搜索、原生书签看板、底栏 Dock、全屏卡片与弹窗。 |
| **首绘主题引导** | `newtab.html` (内联) / `src/theme/theme-init.ts` | 极速同步执行，首帧确定主题变量（Light / Lonetrail / Dark），彻底杜绝白屏/黑屏闪烁。 |
| **后台服务 (Service Worker)** | `manifest.json` → `generated/background.js`<br>（源自 `src/background/index.ts`） | MV3 规范后台。负责扩展快捷键监听、侧边栏呼出、B站媒体跨域与防盗链代理、DNR 规则注入（含网站预览 frame 规则）、受限下载流管理。 |
| **覆盖式侧边栏 (In-Page Overlay Sidebar)** | 动态注入 / `sidepanel.html` → `generated/sidepanel-ui.js`<br>（源自 `src/sidepanel/SidePanelApp.vue` / `src/sidepanel/InPageSideDrawer.vue` / `src/sidepanel/index.ts`） | 覆盖式浮层侧边栏（不挤压网页宽度，不使用原生 `sidePanel` API），支持快捷键呼出（建议绑定 Alt+W），提供独立书签、小窗及 AI 网页助手。 |
| **极速搜索独立页** | `newtab-search.html` → `generated/search-ui.js`<br>（源自 `src/search/SearchLauncher.vue`） | 轻量零干扰搜索页，通用网页检索走 Chrome Search API（浏览器默认搜索引擎），支持本地历史与书签秒查。 |
| **全屏卡片独立标签页** | `bilibili.html`、`github.html` | 均为产品的正式既有入口，由 Vue 构建 bundle 独立装配运行，不强行与主页合并。 |
| **独立工具页** | `options.html` → `src/settings/SettingsView.vue`<br>`todoist-embedded.html`、`legal.html`、`offscreen-audio.html` | 独立全功能选项页（复用设置与 `WebDavSyncCard.vue` 同步卡片）、Todoist 嵌入页、法律声明与音频离屏页。 |
| **壁纸沙箱** | `wallpaper-sandbox.html` → `src/wallpaper/sandbox.ts` | 隔离沙盒页面。运行纯前端 Wallpaper Engine 运行时（OPFS 私有缓存、128 位对数音频频谱律动与 7 项硬件降温守护）。 |

---

## 2. 全局视觉、图标与主题基础设施 (`src/toolkit/`, `src/icons/`, `src/theme/`)

| 模块 | 对应源文件 | 核心职责 |
| :--- | :--- | :--- |
| **毛玻璃与滚轮工具库** | `src/toolkit/glass-surface.ts` / `glass-surface.css`<br>`src/toolkit/nested-wheel-scroll.ts` | 提供 `getGlassSurfaceProps`（`surface` / `menu` / `drawer` / `modal` 预设，三主题自适应）与 `attachNestedWheelScroll` 嵌套滚轮联动。 |
| **SVG 图标精灵系统** | `src/components/AppIcon.vue`<br>`src/icons/`（`line` / `weather` / `badge`） | 以 `src/icons/svg/` 为唯一真源编译为 `sprite-generated.ts`，全站统一通过 `<AppIcon />` 引用。 |
| **焦点色与首帧主题** | `src/theme/focus-color.ts`<br>`src/theme/theme-init.ts` | 管理并跨页同步 `--window-focus-color`（默认 `#0ea5e9`，仅用于窗口聚焦边框与拖拽落点高亮）；首帧同步注入主题变量避免闪烁。 |
| **通用 UI 与表单弹窗** | `src/sdk/ui.ts`（导出 `AppModalShell` / `AppWindowFrame` / `CustomSelect` / `AppPromptModal` / `EmptyState` / `SegmentedTabs` / `AppButton` / `AppSwitch` 等） | 统一毛玻璃弹窗/浮窗骨架、分组下拉选择器、非阻塞确认/输入弹窗以及标准化空状态、开关、分页和搜索控件。 |

---

## 3. 首屏展台区与网格引擎 (Hero Launcher & Bookmarks)

全首屏组件统一托管于 `src/layout/AppLauncher.vue` + `src/launcher/HeroGridOverlay.vue` 12 列网格系统；长按页面空白或组件可经由环形进度环（`useHeroLayoutLongPress.ts`）进入布局编辑态，所有首屏组件支持拖动换位与边框缩放（`useHeroGridResize.ts` / `hero-placement-store.ts`）。

| 组件口令 | 对应源码文件 | 核心职责 |
| :--- | :--- | :--- |
| **时钟** | `src/clock/HeroClock.vue`<br>`src/clock/WidgetTypographySettings.vue` | 首屏大时钟与公历/农历日期展示；支持网格拖动、缩放与字体设置。 |
| **标语** | `src/clock/HeroMotto.vue`<br>`src/clock/MottoWidgetSettings.vue` | 首页标语组件。点击编辑、滚轮切换历史、右键菜单，支持网格拖动与缩放。 |
| **天气** | `src/weather/WeatherWidget.vue` | 首屏气温与城市天气预报卡片，支持网格拖动与缩放。 |
| **播放器** | `src/music/HomeMusicCard.vue` | 首屏 3D 旋转唱片与歌词卡片，随音乐/电台播放联动，支持网格拖动与缩放。 |
| **搜索栏** | `src/search/SearchBox.vue`<br>`src/search/browser-search.ts`<br>`src/services/search.service.ts` | 聚合搜索（历史 + 书签去重排序、`/bm` 限定、`chrome.search.query()` 网页检索及 GitHub/B站/网易云/企查查直达），支持网格拖动与缩放。 |
| **原生书签看板** | `src/bookmarks/HomeBookmarksSection.vue`<br>`src/bookmarks/BookmarkBoard.vue` / `BookmarkBoardSection.vue`<br>`src/bookmarks/BookmarkBookDialog.vue` / `bookmark-books.ts`<br>`src/bookmarks/BookmarkHoverBubble.vue` / `bookmark-hover-bubble.ts`<br>`src/bookmarks/BookmarkBoardMenu.vue` / `BookmarkFolderDialog.vue`<br>`src/launcher/WebSitePreviewModal.vue` | 基于浏览器书签树的桌面看板：顶部分区、大文件夹（`2×2`、`folder-size.ts`）、拖拽排序、内联标题/URL 编辑、网站预览小窗，以及书签书籍（创建即剪切、右下角删除、侧边备注、跨书图片转移与外放悬浮图片+备注气泡）。（原「常用网站 / `FavoriteSites`」已于 v1.0.30 移除） |

---

## 4. 全屏插件卡片 (Dock 栏中段 · 展开占满全屏)

注册事实以 `src/modules/builtins.ts` 及 `src/layout/AppWorkspaces.vue` 中的 card 注册模块为准：

| 插件口令 | 对应源码文件 | 核心功能与当前状态 |
| :--- | :--- | :--- |
| **AI 工作区** | `src/ai-workspace/AiWorkspaceDialog.vue`<br>`AiSettings.vue` / `ModelProvidersPanel.vue` / `McpSettingsPanel.vue`<br>`McpMountPopover.vue` / `ProviderPicker.vue` / `NativeSettings.vue`<br>`AiSchedulePanel.vue` / `src/agents/EmployeesPanel.vue`<br>`src/agents/github-organizer.ts` / `GitHubOrganizerModal.vue` | 统一多提供商模型中心与搜索选择器、双传输 MCP 工具中心（远程 HTTP/SSE + 本机 Stdio 与 `allow/ask/deny` 内联审批）、本机 CLI/ACP 代理（Pi / Claude Code / Codex / OpenCode / ACP）、定时任务看板与极简数字员工（含 GitHub 仓库分类专员；模块 ID 保持 `multica` 以兼容已有存储）。 |
| **b站插件** | `src/bilibili/BilibiliWorkspace.vue`<br>`src/bilibili/rich-text.ts` / `BiliRichText.vue`<br>`src/bilibili/bili-notify.ts` | B站双栏收藏夹整理（接入 `sdk/collections` 预取缓冲池与 0ms 乐观删除/补位、`sdk/ui` `PaginationBar` 与 `BatchActionBar`）、AI 字幕提取、评论区 `@提及` 本地 UP 预览、刹那观察室订阅视频、小窗播放与电台系列管理。电台优先抓取 DASH 纯音频流（M4A，~3MB），防盗链与 8 秒卡顿自动切备用 CDN 源。 |
| **github插件** | `src/github/GitHubWorkspaceCard.vue`<br>`src/github/GitHubStarsBoard.vue` / `GitHubSidebarFolders.vue`<br>`src/github/GitHubMyRepos.vue` / `src/sdk/ui/useViewportGridPageSize.ts` | GitHub 工作区：Star 仓库与**「我的仓库」**免滚轮按屏自适应 4 列分页（`src/sdk/ui` `PaginationBar`）、0ms 乐观取消 Star 与预取缓冲补位（`sdk/collections`）、B 站风格金黄文件夹树与拖拽归类、开阔式 Markdown README 阅读与一键创建关联待办，以及远端 GitHub Topics 实时同步。 |

> **已退役**：`daily-aihot` 全屏插件及独立页 `aihot.html` 已退场；相关能力（24h/7d 时间窗口、自定义 RSS 频道切换、分页加载、刷新与右键加入书籍/阅读器）已迁入 Hero 小组件 `src/launcher/LauncherAiHotCard.vue`（阅读器仍由 `src/viewers/FloatingDocumentViewer.vue` 提供）。

---

## 5. 独立模块与弹窗 (Dock 栏右侧 · 独立非模态弹窗)

注册事实以 `src/modules/builtins.ts` 为准：当前已注册模块为 `multica`、`todoist`、`stickers`、`music`、`siren`、`card-github`、`daily-bilibili`（其中 `presentation: "card"` 的 3 项在第 4 节，`todoist` / `music` / `siren` / `stickers` 由 `DockModuleHost.vue` 承载）。

| 模块口令 | 对应源码文件 | 模组 ID | 状态与说明 |
| :--- | :--- | :--- | :--- |
| **todoist** | `src/todoist/TodoistWorkspace.vue` | `todoist` | 待办任务看板（已注册于 `builtins.ts` 窗口宿主）：0ms 本地离线直出、日历侧栏、任务详情抽屉与 GitHub 仓库关联任务。 |
| **网易云模块** | `src/music/MusicWorkspaceDialog.vue` | `music` | 纯粹的网易云音乐工作区弹窗（已注册于 `builtins.ts`），承载网易云官网会话、个人歌单与曲库搜索播放。 |
| **莱茵唱片** | `src/music/RhineMusicDialog.vue` | `siren` | 塞壬唱片官方原声独立模块（已注册于 `builtins.ts` 并在商店按需启用），提供专辑分组浏览、搜索、顶栏精简分页与曲目收藏。 |
| **我的表情包 / 表情库** | `src/stickers/StickersDialog.vue`<br>`src/stickers/StickerBoard.vue` | `stickers` | 已注册于 `builtins.ts`（`showInDock: false`，仅作辅助窗口，不在 Dock 和商店展示）；支持本地磁盘目录挂载与内置表情库管理。 |
| **模块商店** | `src/modules/PluginMarketDialog.vue`<br>`src/modules/PluginMarketPanel.vue` | `market` | 商店主弹窗 UI 与模块开关面板（由 Dock 商店入口或设置打开），管理内置模块启用与停用。 |
| **外部网页插件容器** | `src/modules/web-plugin-bridge.ts`<br>`src/modules/WebPluginFrame.vue` | `web-plugin-*` | 合规 MV3 的外部托管网页插件宿主：基于沙箱 `<iframe>` 隔离运行（`https:` 校验），通过严格校验 `source` / `origin` 的 `postMessage` 协议同步主题与插件隔离 KV 存储（`tab_project_web_plugin_kv:<pluginId>`）。 |

*(注：原 ArkPets 桌宠、监控模块、N8N 模块、Obsidian 笔记本、旧 QQ 模块、海狸聊天室、独立日历/同步弹窗与 Firecrawl 提取弹窗均已彻底物理移除，严禁恢复；云同步位于设置页 `src/sync/WebDavSyncCard.vue`，Todoist 日历侧栏位于 `src/todoist/TodoistCalendarSidebar.vue`)*

---

## 6. 核心服务与 SDK (`src/sdk/`, `src/services/`)

### 6.1 统一 SDK (`src/sdk/`)
* **`src/sdk/images`**：单例全局图片查看器（支持平移缩放、Blob 自动释放），禁止自造模态大图弹窗。
* **`src/sdk/ui`**：无遮罩非模态窗口骨架（`AppWindowFrame`）、通用弹窗壳（`AppModalShell`、`AppPromptModal`）、就地设置面板（`ModuleSettingsPanel`）、通用控件（`PaginationBar`、`BatchActionBar`、`EmptyState`、`SegmentedTabs`、`AppButton`、`AppSwitch`、`SearchInput`、`ContextMenuSurface`、`CustomSelect`、`AccountSetupGuide`、`WindowControls`）、按屏自适应计算（`useViewportGridPageSize`）与多视口避让拖拽钩子（`useWindowDraggable`）。
* **`src/sdk/collections`**：下一页缓冲池预取（`PrefetchBuffer`）、短时防闪回墓碑（`ShortTtlTombstoneMap`）、可中止限频写队列（`CancellableWriteQueue`）与 0ms 乐观移出/补位/撤销回滚协调器（`runOptimisticUndoableRemoval`）。
* **`src/sdk/notifications`**：统一非模态通知队列与自动回收。
* **`src/sdk/interactions`**：边缘自动避让右键菜单（`useContextMenu`）与无感内联编辑（`InlineTitleInput`、`useInlineTitleEdit`）。
* **`src/sdk/slots`**：系统挂载槽（搜索提供者带 1500ms 超时熔断，立方体自定义面隔离）。

### 6.2 核心数据服务 (`src/services/`)
* **`byok.service.ts`（`byok-presets.ts` / `byok-streaming.ts`） / `model-capabilities.ts`**：多提供商模型注册表（`byokConfigV1.providers`）、厂商预设与 URL 校验、模型拉取合并、连通性测试、JSON 导入、SSE 流式对话、Tool Turn 与模型能力/上下文窗口推断（凭据仅存本机）。
* **`mcp-hub.service.ts`（`mcp-schema.ts` / `mcp-transport.ts`） / `native-bridge.service.ts`**：双传输 MCP 中心（远程 `StreamableHTTP`/`SSE` + `native-host` v1.4.0 `stdio`）、标准 `mcpServers` JSON 导入导出、工具 Schema 编译、`allow/ask/deny` 权限管理与本机 AI CLI/ACP 桥接客户端。
* **`bilibili.service.ts`（`bilibili-playback.ts`） / `bilibili-channel.service.ts`**：B站 API 门面、WBI 鉴权、DASH 纯音频/视频流解析、字幕轨道与频道/关注流读取。
* **`todoist.service.ts` / `todoist-core.ts`（`todoist-timers.ts` / `todoist-workspace-loader.ts`）**：Todoist REST API 封装、离线快照与在线多视图聚合、番茄钟计时状态、结构化错误与限流冷却重试控制。
* **`github.service.ts`（`github-star-ops.ts`） / `my-repos-store.ts`**：GitHub Star 仓库分页读取与乐观取消/回滚、分类缓存、个人仓库读取与 GitHub Topics 远端实时同步更新。
* **`src/services/webdav.service.ts`（`webdav-shard-sync.ts`） / `sync.service.ts` / `sync-schema.ts`**：WebDAV 协议客户端、v3 多分域增量三方合并同步、统一同步 Schema / 连接组事实源与本地数据快照序列化。
* **`src/core/storage-repo.ts`**：Promise 化扩展存储适配器（`readExtensionStorage` / `writeExtensionStorage` / `removeExtensionStorage` / `watchLocalStorageKeys`，统一 `chrome.storage.local` 权威读写、变更监听与 `localStorage` 回退）。
* **`src/core/http-timeout.ts` & `src/core/read-session.ts` & `src/core/url-utils.ts`**：统一请求超时截止控制（`deadlineSignal` / `fetchWithTimeout`）、读取会话排他控制（`ReadSessionSlot`）与 HTTPS 图片/资源 URL 规范化工具（`toHttpsUrl`）。
* **`src/core/runtime-protocol.ts`**：强类型后台消息协议、`sendRuntimeMessage` 与表驱动 `createRuntimeMessageRouter` 分发器。
* **`src/backpack/BackpackDialog.vue` / `BackpackArticleReaderDrawer.vue` / `backpack-helpers.ts` / `backpack-dialog.css`**：提示词与文章资料库，已拆分异步 Markdown 阅读抽屉与纯辅助函数。
* **`src/assets/styles.css`**：通过 `@layer base, themes, components, layout, utilities;` 管理全站 CSS 层叠顺序；拆分的全局样式位于 `src/styles/`（如 `dock.css`、`hero.css`、`search.css`、`bookmarks.css`、`core-overlays.css`、`music-dialog.css`、`notes-dialog.css`、`quick-add-dialog.css` 等）。
* **`src/core/origin-permissions.ts`**：运行时自定义域名权限按需申请与校验（`optional_host_permissions`）。
* **`src/bookmarks/board-data.ts` / `folder-size.ts`**：渐进式书签目录扫描、书签视图投影与大文件夹显示尺寸管理。
* **`bookmarks.service.ts`**：Chrome 原生书签树遍历与 Web Worker 拼音/模糊全文分流搜索。
* **`wallpaper.service.ts`**：壁纸运行时驱动服务、OPFS 活跃包持久化、多设备 WebDAV 同步，以及双向握手与硬件休眠控制。

---

## 7. 关键子域运行不变量（合并摘要）

1. **GitHub 只读唯一入口与账号引导**：
   - 所有只读 GitHub API 必须走 `src/github/api-client.ts`，Token 仅发往固定 `https://api.github.com`，严禁转发至第三方趋势源、镜像或 AI。
   - `AccountSetupGuide` 严格区分 `accountConfigured: boolean | null`（`null` 未确认，`false` 未配置），绝不将网络失败或 401/403 误判为“未配置”；趋势与资源专区不受账号引导封锁。
2. **B 站与 AI 提示词安全边界**：
   - B 站订阅不预置 UP 主；电台优先 `fnval=16` DASH 纯音频流并接入 8s 看门狗与有限备用 CDN 切换；缓存目录设置在工作区内 `BiliCacheSettingsView.vue` 完成；`bili-notify.ts` 区分 `bili-video` 与 `bili-messages`。
   - `src/agents/` 与 `src/github/trending-digest.ts` 拼入外部标题/简介/评论/字幕/README 前均带不可信数据隔离约束；`employee-tools.ts` 区分 `native-tools` 与 `json-protocol` 两种输出协议。
3. **表情包辅助窗口边界 (`src/stickers/`)**：
   - `showInDock: false`（不在 Dock 与商店展示）；桌面基准宽度 820px（左栏 205px 独立滚动），每页 12 张四列紧凑卡，右列决定窗口高度；左栏固定 `返回上一级` / `全部表情`，仅同级拖动排序；删除分类不删图，删除磁盘原图须逐张确认并核对真实文件句柄/元信息；预览 URL 限 120 / 并发 2，索引读写带 revision CAS 与 `ReadSessionSlot`。
4. **Wallpaper Engine 7 项能耗与降温红线 (`src/wallpaper/`)**：
   - OPFS 完整镜像活跃包免冷启动二次授权；外层 `wallpaper-sandbox.html` + 内层 iframe 内联脚本样式过审 CSP，通过 `WE_SANDBOX_READY` / `ACK` 握手。
   - 必须守住：**DPR 强制锁 1**、**40 FPS 上限**（~24ms 节流）、**`shadowBlur <= 12`**、**音频频谱纯事件驱动且空闲 `audioCtx.suspend()`**、**禁止每帧 `elementFromPoint` 强制回流**（宿主鼠标 33ms 节流）、**弹窗开启时派发 `WE_PAUSE: true` 休眠**、**卡片 `<video>` 仅 hover 解码播放**。
