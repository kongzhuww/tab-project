# AGENTS.md — tab-project 协作准则与系统架构规范

> **现行产品与发布入口**：产品名为 **tab-project 新标签页**，正式仓库为 `kongzhuww/tab-project`；`tab-project-next` 和 `LogicWeaver` 是历史名称，现存内部标识不据此批量重命名。仓库版本以 `manifest.json` 与 `package.json` 为准；商店上线状态与本地源码分开核对。产品已上架 Microsoft Edge 加载项商店，正式安装入口：https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco 。自动提交规则见第 6.1 节及 `docs/EDGE_STORE_PUBLISH.md`。

> **当前范围优先**：本仓库源自旧 2.3.0 代码的全新历史迁移副本，旧版本号仅说明来源，不是当前产品版本。按用户要求已彻底移除 ArkPets、Neuro / Evil、Web Mascot、Spine、角色素材、桌宠快捷栏、独立设置页和控制命令。下文历史台账中的桌宠描述不代表当前能力，禁止据此恢复代码、素材或依赖。旧仓库与本地个人预览图不迁移；公开前检查参见 `docs/PUBLICATION_REVIEW.md`。

> **网易云登录链路**：网易云模块提供“官网登录”和“连接官网账户”，使用固定 music.163.com 的浏览器会话只读请求；不提取 Cookie、不连接旧 localhost 节点、不生成第三方二维码。未接入的写入/历史/榜单操作不假称支持，详情见 docs/NETEASE_WEBSITE_SESSION.md。

> **移动端已移除**：用户当前只维护桌面 Chromium 扩展；独立 Android / Capacitor 应用、mobile 运行时、移动端构建命令和依赖已删除，不根据历史台账恢复。桌面窗口的窄屏响应式布局保留；手机实机、旧仓库与旧发布目录未操作。

> **最新默认行为**：海狸聊天室、YouTube 模块、Firecrawl 提取窗、独立同步工作区、独立日历工作台及旧版清理存根均已彻底物理移除。工作台不预置演示视频或自动播放。主页已移除旧顶栏及其标签管理入口；天气、常用网站、书签、资讯和音乐可分别隐藏，隐藏时保留原位置。B站订阅不预置 UP 主；网易云与塞壬播放队列分开，无上下文的主页播放按钮不默认播放。AI 工作区、数字员工及可选本机 Native Host 当前存在；不能根据下方旧台账重新删除或复原功能。

> **面向 AI 助手与开发者的核心准则**：在当前仓库执行任何开发、重构或调试时，必须严格遵守本规范。
> 先用 [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) 定位现行入口；现行模块架构见 [docs/MODULE_INDEX.md](docs/MODULE_INDEX.md)，历史演进与迁移台账已归档至 [docs/history/](docs/history/README.md)。
> 索引和历史记录可能保留旧模块、旧入口及阶段性方案；判断当前行为必须核对现行源码与用户最新要求，不能凭旧记录恢复已移除的功能。

---

## 1. 核心架构事实与运行前提

1. **Chromium Manifest V3 扩展运行架构**：
   - 新标签页入口以 manifest 为准：`newtab-bootstrap.html` → `newtab.html` → `generated/vue-ui.js` → `src/intro/main.ts` / `src/App.vue`；不要因旧文档省略引导页；
   - B站、GitHub、AI HOT、设置等**独立标签页为产品既有功能**，拥有独立入口，切勿强行合并或随意关闭用户已有标签；已有主页时优先切回，避免凭空新建第二个主页；
   - manifest 当前加载 `generated/background.js`，源文件为 `src/background/index.ts`；根 `background.js` 也是构建输出，但不是 manifest 当前入口。MV3 Service Worker 会被浏览器回收，不依赖永久驻留或仅内存状态；
   - 当前仅维护桌面 Chromium 扩展；独立移动端应用已按用户要求删除，不提供 Android / iOS 构建或 APK 更新入口。
2. **验证与安全铁律**：
   - **测试现行授权**：允许编写与运行断言、单元测试、集成测试、静态契约检查和隔离的无头 E2E；`tests/` 是现有自动化测试套件。覆盖范围以实际测试为准。
   - **分层与隔离**：优先覆盖纯逻辑、模块注册、Manifest 入口、权限清单、构建产物与发布保护；浏览器测试仅使用独立临时配置和虚构数据，不复用日常浏览器资料、真实 Token、Cookie、任务或聊天历史。不得为了测试恢复已退役的调试 CLI/Broker 或任意脚本执行通道；现行可选 Native Host 不代表获准操作用户本机。
   - **外部副作用仍须授权**：测试不得擅自操作用户现有标签页、读取真实个人目录、使用真实账号、发起付费请求、写入云端、部署、发布或提交商店审核。需要此类验证时，先说明目标与影响并取得明确授权；默认使用受控 mock/fixture，不把模拟通过当作真实接口验收。
   - **质量门禁**：运行 `npm test`（`node --test tests/*.test.mjs`）；发布工作流使用 Node 22，涉及发布时也要在 Node 22 验证。保留 `npm run check`（类型检查 + 构建）与 `git diff --check`，按需执行针对性测试及语法检查。不把构建或模拟通过当作真实环境验收；
   - **严禁黑色起手与主题/色彩边界**：所有窗口、卡片、菜单与浮层必须继承主题系统 CSS 变量（`var(--panel)`、`var(--surface)`、`var(--text)`、`var(--heading)`、`var(--border)` 等），在明亮（Light）、米纸（Lonetrail）及暗色模式下均自适应且对比度舒适；严禁硬编码 `#0f172a`、`#121212` 纯黑背景或旧 `#6366f1` / `#7569ec` 强调色。`var(--window-focus-color, #0ea5e9)`（由 `src/theme/focus-color.ts` 管理）**仅用于窗口聚焦边框与拖拽落点高亮**，业务主按钮、激活态胶囊、分页与分组徽章应使用清晰品牌高亮色（如 `#0284c7` / `#00aeec` / `#10b981`）。通用图标使用 `AppIcon.vue`，浮层使用 `src/toolkit` 毛玻璃预设，常规下拉框优先使用 `CustomSelect.vue`。
   - **默认无模态偏好（Modeless by Default）**：
     - **默认优先无模态**：项目中的常规弹窗、对话框、输入框及设置小面板默认优先采用无模态（Modeless）设计，尽量避免不必要的全屏暗化/模糊遮罩阻断页面视线；当交互确实需要强聚焦、沉浸阅读或不可误触的二次确认时，可按场景合理使用模态或原生 `<dialog>` 遮罩；
     - 主界面天气、首页书签、资讯和音乐支持用户分别调节背景透明度与毛玻璃效果，不能一律强制不透明。菜单和小型浮层仍应保持文字清晰、避免与底层内容重叠，优先使用主题面板变量。
     - **轻巧交互收口**：无模态弹窗推荐采用**点击外部空白就地收起（Click-Outside）**与 **`Esc` 键快捷收起**，配合拖拽手柄自由移动，保持页面轻盈、通透与极速响应；
   - **绝对凭据保护**：禁止在日志、输出、提交或代码中明文写入 Token、Cookie、私有 IP、密钥或本地绝对路径。
   - **浏览器操作须另行授权**：用户不希望助手擅自启动浏览器调试；修 UI 不等于授权操作现有标签页、刷新扩展、启动 Broker 或调用页面桥接。优先读截图和源码，完成后让用户刷新验收；不得拿编译通过代替视觉或真实数据验收。

---

## 2. tab-project SDK 规范 (`src/sdk/`)

为防止每个模块“重复造轮子”导致界面风格分裂、弹窗混乱与内存泄漏，项目已建立统一轻量 SDK。**新功能或模块改造必须优先通过 SDK 接入**：

| SDK 子路径 | 核心能力与导出品 | 规范与使用场景 |
| :--- | :--- | :--- |
| `src/sdk/images` | `images.open({ source, title })` | 全局共享图片查看器（单例非模态浮层），支持平移、缩放与自建 Blob 生命周期自动释放，禁止每个模块重复引入模态大图弹窗。 |
| `src/sdk/ui` | `AppWindowFrame`<br>`ModuleSettingsPanel`<br>`useWindowDraggable` | 统一的无遮罩非模态窗口骨架、模块就地设置面板容器与多视口避让拖拽钩子。 |
| `src/sdk/modules` | `registerDockModule`<br>`DockModuleDefinition`<br>`dockModuleRegistry` | 内置模块唯一注册中心，提供轻量元数据与动态挂载契约。 |
| `src/sdk/notifications` | `notifications.show`<br>`notifications.fetch` | 统一非模态通知队列与自动回收句柄，禁止自造遮挡屏幕的 alert/toast。 |
| `src/sdk/interactions` | `useContextMenu`<br>`InlineTitleInput`<br>`useInlineTitleEdit`<br>`InlineEditStatus` | 交互层标准套件：<br>1. `useContextMenu`：边缘自动避让与防漂移测量菜单；<br>2. `InlineTitleInput` + `useInlineTitleEdit`：接管常用网站标题/URL编辑，防 IME 冲突、防连击互斥、会话失效保护，**严禁使用浏览器 `prompt()`**。 |
| `src/sdk/slots` | `pluginSlots`（搜索建议、右键菜单项、滚动立方体面） | 系统级扩展挂载槽：搜索提供者带 1500ms 超时熔断与优先权合并；立方体自定义面带独立注销句柄隔离。 |

---

## 3. 全景界面视觉命名与源码映射标准字典（用户口令权威定义）

在与用户沟通或编写代码时，**必须严格采用以下标准口令与源码映射**，严禁使用自造修饰词：

### 3.1 旧顶栏区域（已移除）

以下组件名可能仍有其他用途或遗留源码，不代表主页顶栏入口仍存在；不要据此恢复头像、通知中心、书签、播放条、标签管理或设置顶栏。
| 用户口令 | 对应源码文件 | 作用位置与说明 |
| :--- | :--- | :--- |
| **头像 / 通知中心 / 标签管理** | `src/profile/` 等保留源码按实际用途核对 | 旧主页顶栏入口已移除，不恢复持久通知中心入口；标签管理仅指移除该入口 |
| **书签** | `src/bookmarks/` 和首页相关组件 | 旧顶栏书签条已移除；首页书签模块及其独立显隐设置保留 |
| **工作区（已移除）** | 原 `src/layout/AppTopBar.vue` 的 `#workspace-bar` | 用户已要求整条及课表/热点/VPS/Phone Link专属链路删除，不恢复；与常用网站工作区、工作区导航不是同一功能 |
| **滚动立方体** | 旧顶栏入口 | 旧主页顶栏已移除；不要因为历史描述重建入口 |
| **桌宠快捷栏（已移除）** | 无入口 | 新仓库按用户要求整套删除，严禁恢复 |
| **监控快捷栏（已移除）** | 无入口 | 原 `AgentLaunchers.vue` 与专属服务探针已彻底移除，严禁恢复 |
| **设置** | `src/settings/SettingsDialog.vue` / `SettingsView.vue` | 设置功能保留；不恢复旧顶栏入口 |
| **主题** | `src/settings/SettingsView.vue` | 主题和壁纸在设置中管理；`endfield` 是启动动画而非页面主题 |

### 3.2 首屏展台区（Hero Launcher）
| 用户口令 | 对应源码文件 | 作用位置与说明 |
| :--- | :--- | :--- |
| **时钟** | `src/clock/HeroClock.vue` | 首屏大时钟与公历日期展示 |
| **标语** | `src/clock/HeroMotto.vue` | 首页标语，支持点击编辑、滚轮切换历史与右键菜单 |
| **天气** | `src/weather/WeatherWidget.vue` | 首屏气温与城市天气卡片 |
| **播放器** | `src/music/HomeMusicCard.vue` | 首屏 3D 旋转唱片与歌词卡片（仅保留纯粹音乐欣赏与歌词，已移除点播） |
| **搜索栏** | `src/search/SearchBox.vue`<br>`src/services/search.service.ts` | 首屏多引擎聚合搜索：<br>1. **Web / B站 / 网易云 / 企查查 (qcc)** 聚合直达；保留 `/bm`（书签）快捷过滤（原「常用网站 / `/sites`」已于 v1.0.30 移除）；已按指示移除网页提炼 (`/extract`) 与 AI 语义搜索 (`/ai`)；<br>2. **GitHub 搜索模式**：按键输入仅本地检索（**零 API 消耗**）；点击首项「在 GitHub 搜索」按右侧规则在线检索并**在下拉框直接展示仓库列表**；仅按 **Enter** 跳转外部网页版。 |
| **急速搜索** | `src/search/SearchLauncher.vue` / `newtab-search.html` | 独立极速搜索页，秒启联想直达 |
| **首页书签** | `src/bookmarks/HomeBookmarksSection.vue`<br>`src/launcher/` | 首屏书签磁贴、大文件夹与分组视图，支持非模态内联标题与 URL 实时修改 |

### 3.3 底栏与侧栏
| 用户口令 | 对应源码文件 | 作用位置与说明 |
| :--- | :--- | :--- |
| **dock** | `src/dock/MacDock.vue` | 底部全局 MacDock 栏 |
| **侧边栏** | `src/sidepanel/SidePanelApp.vue` / `InPageSideDrawer.vue` / `src/background/web-side-drawer.ts` | 统一覆盖式无模态侧栏，不挤压视口；普通网页按需注入隔离容器与经授权的扩展 iframe，首页页面内挂载。已移除原生 side_panel 注册及 sidePanel 权限，不恢复原生挤压入口；受保护页面不支持注入。见 docs/SIDE_DRAWER.md。不要补建旧 Popup 入口 |

### 3.4 全屏插件（Dock 栏左侧/中段大看板 · 展开占满全屏）
| 用户口令 | 对应源码文件 | 核心功能与当前状态 |
| :--- | :--- | :--- |
| **todoist** | `src/todoist/TodoistWorkspace.vue` | `todoist` | 独立可拖动待办看板：支持本地 0ms 离线缓存直出；支持 GitHub 任务区按关联仓库自动分层排版；未配置 Token 时显示引导卡片 |
| **b站插件** | `src/bilibili/BilibiliWorkspace.vue` | 收藏夹整理、AI 字幕、评论区 `@` 提及本地 UP 预览、用户自行添加的订阅视频与小窗播放；不硬编码默认 UP 主 |
| **github插件** | `src/github/GitHubWorkspaceCard.vue` | GitHub Star / 我的仓库免滚轮按屏自适应 4 列分页与金黄文件夹树、资源专区（原Awesome专区）、开阔式标准 Markdown README 阅读与一键创建关联任务 |
| **ai hot插件** | `src/aihot/AihotFeed.vue` / `RssChannels.vue` | AIHOT 精选、模型榜、日报及用户自选 RSS / Atom 频道；AIHOT 为默认来源 |
| **模型插件** | *已彻底移除* | 退役 | ❌ 彻底移除模型评测与价格看板，保持专注 |
| **youtube插件** | 已移除 | 不依据旧台账恢复 |

### 3.5 独立模块与商店（Dock 栏右侧 · 独立非模态弹窗）

以下保留用户口令，不代表全部当前启用。注册事实以 `src/modules/builtins.ts` 为准；注册不等于独立入口可见，`showInDock: false` 的辅助窗口不显示 Dock 图标。不要依据旧模块数量或仅存在的源码文件擅自恢复 Dock 入口。

| 用户口令 | 对应源码文件 | 模组 ID | 状态与说明 |
| :--- | :--- | :--- | :--- |
| **海狸聊天室** / **聊天室** | *已移除* | `chat` | ❌ 已于 `v1.0.28` 彻底物理移除客户端及入口，严禁恢复 |
| **商店** / **模块商店** | `src/modules/PluginMarketDialog.vue` | `market` | 内置模块开关与展示管理，已接入标题栏拖拽与主题适配 |
| **笔记本模块** | *已移除* | `obsidian` | ❌ 已于本次重构中彻底移除笔记本/Obsidian 模块，保持系统清爽轻量 |
| **塞壬唱片模块** | `src/music/RhineMusicDialog.vue` | `siren` | 塞壬唱片官方原声独立模块（已于 v1.0.31 从网易云拆出，在商店按需启用） |
| **网易云模块** | `src/music/MusicWorkspaceDialog.vue` | `music` | 网易云个人歌单、搜索与播放 |
| **QQ模块** | *已移除* | `qq` | ❌ 已移除旧 NapCat/QQ 模块，严禁恢复 |
| **arkpets模块（已移除）** | 无源码或素材 | 退役 | 新仓库已删除整套桌宠、运行时和素材，不恢复 |
| **监控模块** | *历史模块，当前无注册入口* | `monitor` | 旧 `src/monitor/` 已不存在，不按旧索引恢复；现存探针等能力需独立核对源码 |
| **N8N模块** | *历史模块，当前无注册入口* | `workflow` | 旧 `src/workflow/` 已不存在，不根据历史快照重建或自动连接 n8n |
| **壁纸模块** | `src/wallpaper/WallpaperWorkspace.vue` | `wallpaper` | 动态/静态壁纸库与沙箱源码仍在；当前未在 builtins 注册，不等于壁纸渲染已移除 |
| **表情包模块** | `src/stickers/StickersDialog.vue` / `StickerBoard.vue` / `StickerFolderCards.vue` | `stickers` | 已从 Dock 和商店独立模块列表隐藏，作为辅助窗口保留；不删除源码或图库。具体交互与存储边界见第 9 节 |
| **AI 工作区 / Multica** | `src/ai-workspace/AiWorkspaceDialog.vue` | `multica` | 当前已注册的 AI 工作区，包含多提供商模型中心、双传输 MCP 工具中心（远程 HTTP/SSE + 本机 Stdio 与工具审批）、本机 CLI/ACP 代理与精简数字员工（含 GitHub 仓库分类专员）；功能以源码为准 |
| ~~**同步 / 日历独立模块**~~ | *已删除* | *sync / calendar* | ❌ 独立同步与日历工作台已移除；云同步位于设置页 `WebDavSyncCard.vue` 与 `sync-bridge.html`，Todoist 日历侧栏位于 `src/todoist/TodoistCalendarSidebar.vue`。 |
| ~~**频道模块**~~ | *已删除* | *channels* | ❌ 独立频道模块已移除，不得恢复 `src/channels/` 或注册独立模块。 |

---

## 4. B站模块现代化架构规范 (`src/bilibili/`)

`src/services/bilibili-channel.service.ts` 是解耦后的业务门面（Facade），职责与边界优先于会随维护变化的行数。所有子系统严格遵循以下领域边界：

| 领域模块 | 文件位置 | 核心职责 | 存储与依赖 |
| :--- | :--- | :--- | :--- |
| **契约与格式化** | `channel-types.ts` / `channel-format.ts` | 强类型定义、时长/播放量/时间戳分段算法，纯计算无副作用。 | 无外部依赖 |
| **个性推荐流** | `recommendations.ts` (`BiliRecommendations`) | 换一批、分页加载、15 秒整轮超时与 AbortSignal 取消。 | 独立流，防覆盖 |
| **正在关注流** | `following-service.ts` + `following-reader.ts` | `BiliFollowingCoordinator` 负责关注流与分组聚合分页会话、30秒超时与本地缓存。 | `biliFollowingGroupsV1` |
| **AI 字幕订阅台** | `subscription-service.ts` + `subscription-reader.ts` + `subscription-chapters.ts` | `BiliSubscriptionCoordinator` 负责订阅配置、60秒超时、视频归档串行写入队列与智能章节切分。 | `biliSubCustomChannelsV1`<br>`biliSubVideoArchivesV1` |
| **关注分组与树** | `up-group-tree.ts` + `up-group-manager-actions.ts` | 树结构计算、MIDs 提取与 `validateBiliGroupMove` 前置合法性守卫（防环形/移入后代）。 | 纯算法与 UI 解耦 |
| **UP 主能力** | `up-relation.ts` + `up-videos.ts` + `up-preview.ts` | 关注/取关 API、投稿/动态双源降级读取与防出界预览卡片。 | 300s 内存短缓存 |
| **收藏与离线缓存** | `default-favorite.ts` + `organizer-actions.ts` + `embedded-playback.ts` | 收集箱/默认收藏夹匹配、本地视频缓存管理、画中画进度记忆。 | `biliCachedVideosV1` |
| **分发与门面** | `channel-actions-router.ts` + `bilibili-channel.service.ts` | 动作路由分发；主服务保持 100% 向后兼容委托，严禁堆砌长逻辑。 | 统一业务对外入口 |

### 核心架构铁律：
1. **Thin Facade**：门面层只负责装配协调器，严禁手写业务长逻辑；
2. **Draft-Commit Pattern**：网络读取模块（Reader）纯函数无副作用，仅在会话未失效时由协调器原子提交；
3. **Activity-Guarded Sessions**：利用 `useCardActivity` 在页面切走/组件卸载时立即中止请求，防止迟到数据覆盖；
4. **Fail-Fast Storage**：底层读写必须显式校验 `chrome.runtime?.lastError`，拒绝静默吞错。
5. **缓存设置与目录**：缓存页“缓存设置”进入同一工作区的 `BiliCacheSettingsView.vue` 专属页面，复用 `BiliSettingsPanel.vue` 目录表单，不打开全局设置。选择立即保存；`cache-directory.ts` 将句柄留在本机 IndexedDB，新缓存保留 `directoryId`，旧记录仍需授权实际目录。不自动扫描、搬动或删除文件，不伪装本地播放成功。真实目录授权/下载仍须人工验收。
6. **消息与通知中心（BiliMessagePanel）**：
   - 支持回复、@我、点赞、系统与私信五大分类，未读数与头像及 `profileService` 联动。
   - 私信图片解析：私信中的图片附件（含 `url` 的 JSON）解析为 `[图片]` 摘要与独立缩略图卡片，点击调用 SDK `images.open` 浮层放大查看，不再裸露 JSON 字符串。头像限定在直接子级 34x34，缩略图受独立样式保护不被变形。
   - 已读状态真实同步与持久化：点击单项或“一键已读”时，私信向 B站接口 `session_svr/v1/session_svr/update_ack` 提交带 `bili_jct` CSRF 的已读确认；同时通过 `BILI_LOCAL_KNOWN_KEY` 持久化到 `chrome.storage.local` 并更新 `profileService` 投影。刷新页面后保持已读状态，不再回弹出现已读红点。未运行断言/无头测试，真实接口交互仍需人工验收。

---

## 5. 本机通信与开源安全规范

1. **调试桥接已彻底退役（开发版和商店版一致）**：
   - 用户要求删除内建 CLI / Broker、页面与后台长轮询、任意 JavaScript 执行入口及 Jev 页面协作桥接；不保留开发开关或自动重连。
   - 已移除 `scripts/lw-cli.mjs`、`npm run lw` 和相应执行器。历史文档中的 CLI 命令仅是旧记录，禁止照抄运行或恢复。
   - 保留正常业务通信、快捷键、页面内控制器、聊天与同步功能；调试工具退役不等于允许清除用户存储、停止外部进程、刷新浏览器或扩大删除范围。
   - 构建后检查源码、新生成入口与隔离发布包不含退役通道。历史发布目录不覆写，已打开的旧页面不会自动更新；仍由用户另行刷新验收。
2. **可选本机 AI 与浏览器能力**：
   - 现行 `manifest.json` 在 `optional_permissions` 中包含 `nativeMessaging`，`src/services/native-bridge.service.ts`、`src/native-bridge/` 与 `native-host/`（`v1.3.0`）支持可选本机 AI CLI/ACP 与本机 `stdio` MCP 工具宿主（`mcp_probe` / `mcp_call` 及 ACP `mcpServers` 透传）；早期伴侣进程与 `legacy-companion-stub.ts` 存根文件已彻底清理。
   - 表情包和视频缓存使用浏览器文件系统 API；旧手机短信、电话与设备探针链路不因本机 AI 功能恢复。
   - 安装宿主、启动本机进程、执行命令或操作用户文件须遵守现有授权边界；不擅自新增提权或后台常驻依赖。

---

## 6. 开发与提交规范

- **提交消息格式**：`feat: ...`、`fix: ...`、`refactor: ...`、`docs: ...` 配清晰中文说明；
- **最小变动原则**：严禁无理由的整仓大面积重写，遵循 `git status --short` 检查改动范围；
- **文档真实性**：明确区分“用户要求”“当前源码已实现”“用户已认可”“尚待人工验收”和“后续规划”。保留用户已认可的界面，不得凭印象重新设计后声称恢复原版；文档不能把构建通过写成浏览器验收成功。
- **每轮交付要求**：完成代码修改后，必须运行 `npm run check` 与 `git diff --check`，并在回复中清晰列出：
  1. 本轮完成的具体内容；
  2. 仍存在的已知边界或待人工验收项；
  3. 下一步建议的 1–3 个明确方向。

---

### 6.1 Edge 商店、GitHub 发行与描述维护

- **三个描述位置分开维护**：GitHub About 是仓库简介，README 是使用说明，`manifest.json.description` 是安装包内描述；工具栏悬停提示由 `action.default_title` 决定。Partner Center 的商店详情、截图等元数据另在后台维护；修改 README 或 manifest 不等于已修改在线商店详情。
- **正式发布链路**：`.github/workflows/release.yml` 在正式版本 Tag 推送后完成检查、隔离构建和 GitHub Release，再调用 `.github/workflows/edge-store.yml` 与 `.github/workflows/chrome-store.yml` 分别上传同一发行 ZIP 并尝试提交审核；普通 main 提交和 PR 不自动送审。两家商店结果须分别确认。
- **补交已有正式版本**：可手动触发 `Submit to Edge Add-ons` 并提供 Release Tag；先检查 Partner Center，不重复提交正在审核或已上线的相同版本。上传/提交结果不明时不自动重试写请求、不假称撤回。
- **凭据边界**：发布凭据仅放 GitHub Actions Secrets 的 `EDGE_CLIENT_ID`、`EDGE_API_KEY`；后台产品 ID 放 Actions Variable `EDGE_PRODUCT_ID`，不得与公开扩展 ID 混用。不将真实凭据、个人后台信息或聊天中提供的密钥复制进文档、源码、日志与构建包；轮换只更新 Secret，不改代码。
- **发行包不可偷换**：现行 Release 工作流仅创建新发行，拒绝覆盖/编辑/补写已有版本（含草稿和预发布版），不使用 `--clobber`；校验集合/哈希/manifest/构建来源和远端 Tag，查询失败应停止。相关测试直接执行工作流内联校验逻辑，不维护另一份影子策略。该保护不等于已开启服务端不可变发行或 Tag 保护。Tag、package 与 manifest 版本必须一致。发布过的版本或审核中的 ZIP 不因本地改动而自动变新；描述修订默认纳入后续版本，未经明确授权不覆盖已发行附件、不移动旧 Tag、不取消当前审核。提交、发布 Tag 和商店送审须符合用户当次授权范围。
- **校验与状态口径**：提交前验证正式 Release、目标 ZIP 校验和、根 manifest 的 MV3 与版本。API 的 202、上传 Succeeded、提交 Succeeded、审核通过、商店公开上线及用户浏览器更新是不同阶段；只能报告实际确认的阶段，不把 Actions 绿灯当成审核通过。
- **用户更新行为**：商店安装在新版审核发布后由 Edge 检查并自动更新，不承诺立即到达；权限增加时可能需要用户确认。保留原扩展 ID 与存储兼容性，不要求用户卸载重装。解压安装不跟随商店自动更新；切换商店版可能不同 ID，先备份并保留原安装，不自动迁移或清空用户数据。
- **已验证基线**：v1.0.8 的上传与提交操作已在 Actions 实际返回 Succeeded（运行 41451858658）；这只是一次提交验证记录，不代表未来版本或当前商店审核结果。后续状态仍需核对后台。

## 7. 海狸聊天室（已于 v1.0.28 移除）

> 海狸聊天室客户端（`src/chat/`）、Dock/商店入口、分享菜单、`lw_private_chat_v1` 同步链路及清理存根已彻底物理移除，严禁恢复旧客户端或通信链路。历史设计细节已归档至 `docs/history/CHAT_*.md`。

---

## 8. 主题、账号引导与刷新反馈

### 8.1 默认白色主题，不混淆启动动画

- 用户偏好白色的**明亮（`light`）主题**。默认行为以 `src/theme/theme-init.ts` 和 `src/theme/system-theme.ts` 为准；不要覆盖用户已保存的主题。
- 系统主题统一由全局设置面板「04 主题与外观」进行切换与壁纸定制，支持白天模式 (`light`)、夜晚模式 (`dark`) 和暖纸色 (`lonetrail`，兼容旧配置)；旧版终末地界面主题回退到夜晚模式。
- 独立开机启动动画由 `startupAnimationStyle` 控制：莱茵生命 (`rhinelab`) 与终末地 (`endfield`)，**启动动效与页面主题不是同一设置**。
- 用户看到不同颜色时先区分已保存主题、首帧初始化和启动动画，不要用硬编码白色绕过主题 CSS 变量。

### 8.2 GitHub / todoist 未配置时的引导

- GitHub 与 todoist 复用 `src/core/AccountSetupGuide.vue`，参考 B站登录提示的“图标、简短标题、说明、操作按钮”居中卡片。不得退回只有红色报错条和空列表的初次使用体验。
- **GitHub**：仅在 Star 收藏且确认用户名与 Token 均未配置时显示引导；用户名即可读取公开 Star，**Token 可选**。按钮打开现有模块设置；趋势榜单和 Awesome 不应被账号引导一起封锁。
- **todoist**：确认缺少 Token 后显示引导，提供模块设置与获取 Token 的链接。在 `TodoistWorkspace.vue` 模块设置保存 Token 后立即通知工作台加载任务；不要要求用户重开整个插件才生效。
- 配置状态使用显式 `accountConfigured: boolean | null`：`null` 为尚未确认，`false` 才是未配置。存储读取失败、Token 无效、401/403、网络错误和“配置完整但没有内容”不能统统归为未配置；保留原有错误反馈，绝不打印 Token 排查。

### 浏览器侧边栏与快捷键

- Alt+W 用于覆盖式侧边栏，不是新标签页内的书签面板或浏览器原生 sidePanel。manifest 的 `open-side-panel` 命令建议 Alt+W，与扩展图标共用切换入口；主页直接切换页面内抽屉，普通 HTTP(S) 网页按需注入容器与 `sidepanel.html`。不挤压网页，不恢复 `side_panel` / `sidePanel` 权限，不用 Alt+W 关闭其他窗口、工作区或轮盘。
- 浏览器级绑定从chrome.commands.getAll读取，在Edge/Chrome的extensions/shortcuts页面修改；不要假称页面录制框可改浏览器级命令，或把manifest建议键当作实际绑定。设置提供实际按键展示和浏览器管理入口；页面书签面板保留独立录制配置。
- manifest命令变更须用户重载扩展后验收；未分配或冲突时由用户在浏览器管理页调整，不自动改用户已有绑定或启动浏览器。

### GitHub 收藏状态提示位置

- 普通读取/统计进度和读取失败提示都放在GitHubHero的“全部/当前文件夹”标题旁，单行、限宽、超长省略并可悬停查看完整内容；错误用独立颜色和alert语义，共享原有标题行，不再在仓库列表上方单独插入提示条撑动布局。
- GitHubStatus仅保留AI任务/结果未确认的核对和停止入口；不能为了紧凑删掉付费任务风险提醒。此布局已通过构建，实际效果仍待用户刷新验收。
- 仓库详情右侧“任务”栏在创建表单上方展示未完成的关联Todoist任务，多个卡片单列限高滚动；左圆圈是独立完成按钮，正文才走既有插件内任务详情。完成调用既有Todoist完成接口、确认后隐藏并更新相关显示；未确认提示核对，不自动重试。不复制/移动云端任务、不新增删除操作。统一识别API v1 checked与旧is_completed，已完成项刷新后不继续展示，保留原关联记录。反向查本机repository-links记录，按已关联ID只读取任务，不依赖当前Todoist看板或任务区名称；未配置/失效关联/读取失败应明确提示，不静默移除关联。

### 通知中心B站目标（历史记录，主页通知中心入口已移除）

- 视频通知保存受限的bili-video目标（BV或AV编号），通知中心与即时通知均打开对应插件视频小窗；私信/回复/提及汇总显式保存bili-messages，仍打开消息面板。普通B站操作不再仅凭appType一律跳消息中心。现由 `src/bilibili/bili-notify.ts`（通过 `sdk/notifications`）统一派发与透传 target/url/视频编号（原 `globals.ts` 全局 `showBiliToast` 垫片已退役），不能把即时onClick回调误当成可持久化目标。
- 旧通知仅在自身包含唯一、合法的B站视频完整链接时恢复视频目标；没有编号或有多个候选时不猜当前视频、不自动联网补全。未保存目标的历史记录不保证可修复，禁止为演示清空用户通知。

### GitHub 读取架构

- GitHub API只读请求统一走 `src/github/api-client.ts`，调用方必须明确提供已加载账号/表单草稿/已保存账号或匿名请求头。禁止组件、详情、分析再各自实现GitHub fetch；业务解析和会话提交守卫仍由原领域所有者负责。
- Token仅发固定https://api.github.com；禁止转发到第三方趋势源、raw、镜像或AI。GET客户端无自动重试；列表既有有限重试在业务层，Star PUT/DELETE、AI POST、Webhook写不套用GET策略。详情/分析的整体时限仍保留。
- 请求层不包含全应用HTTP迁移或消除全部any，预算见 docs/GITHUB_API_CLIENT.md。轻量读取会话首批接入详情/只读分析/开源发现与图库，规则和未迁移路径见 docs/READ_SESSIONS.md；未授权不使用真实凭据/API/浏览器作验收。

### 右键菜单字体一致性

- 用户指定“菜单同款字体”时，以B站收藏夹普通菜单按钮的实际字体参数为准；不要凭截图断言为Segoe UI或把字号相同当作字体相同。原生button可能保留浏览器控件字体，而font:inherit会改为页面正文字体。
- Vue父组件scoped规则不自动覆盖子组件内部；给子组件内部按钮加同名class不能声称已复用父样式。ChatShareMenu的match-menu-item模式从同菜单原生按钮读取computed字体参数，触发项与房间选项共用；图标规则由子组件明确声明。保留用户认可的普通菜单项，不批量改掉它们来掩盖差异。构建通过仍不等于浏览器视觉验收。

### 工作台入口与网站形式

- 用户已认可B站收藏夹菜单字体修复；ai hot文章菜单沿用原生按钮11.5px/500，ChatShareMenu启用match-menu-item。todoist任务菜单及项目/循环选项同样采用原生按钮字体，不继承正文font-family；标题和辅助徽标保留各自层级。
- ai hot文章和todoist任务的右键菜单新增“移动到工作台”。此处是添加本地引用/任务快照，不删除原文、不移动或删除Todoist远端任务。文章进入“常用网站 / 参考”，按URL去重；任务进入顶部待办条，按todoist任务ID去重，保留完成状态、优先级和日期；工作台勾选不会自动同步回Todoist。异步导入前先捕获目标快照，不能改投后来右键的内容。
- 工作台常用网站按主界面同款“圆角图标在上、单行名称在下”网格展示，复用LauncherTileContent/LauncherFavicon，不退回地球图标横排链接列表。新添加的网站保留自定义图标；悬停/键盘聚焦可移除，触屏显示移除按钮，仅移除工作台引用。截图中的文件夹形态不代表已支持从常用网站发送整组文件夹。
- 本轮已通过类型检查、构建和背景脚本语法检查；ai hot/todoist新入口、图标加载及网格仍待用户刷新做视觉/交互验收，不自动操作浏览器或真实账号。

### 顶栏工作区整条与专属设备链路已删除

- 用户确认完整移除整条工作区及专属链路：课表导入/本地回退/向Google批量同步、热点流量、VPS探针、手机状态/短信与系统通知。已删除schedule/traffic/system/phone视图与store/runtime/service，App启动、Overlay、island注册、全局桥接、命令及专属CSS不再引用。
- AppTopBar不留工作区占位，顶栏高度变量从92px收紧为64px并去掉42px底部预留。保留头像/书签/滚动立方体/设置/主题、Dock、大屏/工作台、通用天气及Google/Todoist日历；桌宠快捷栏与监控快捷栏已按后续要求移除，不恢复；WeatherWidget独立初始化天气，不依赖旧工作区runtime。
- 通用日历只投影原有Google事件与Todoist任务，不再读取ClassIsland私有JSON或课程配置，不导入/批量创建课程事件，已存在云端事件原样保留。个人classisland-schedule.local.json未读/未删，Git忽略且干净发布输入排除；公开示例已删除。旧浏览器存储不读取、不迁移、不自动清空，不为“清理”触碰真实凭据。
- 手机文件通知、短信、电话和旧设备探针属于已移除的历史链路；现行本机 AI 使用的 `native-host/` 和 `nativeMessaging` 是后续接入，不应混淆或误删。
- 干净发布排除 .local/.env 与旧 generated 块；不要清空整个 generated、Git 历史、本机配置或已有发布目录。构建/编译和静态核对不代替真实浏览器/硬件/云端验收。

- 本轮最终npm run check、git diff --check、背景脚本语法与原生C#编译通过；干净release:build也已通过。发现并修复隔离构建漏拷贝公开server/private-chat/protocol.json，仅纳入构建输入，不复制整个server或其私有配置。128个当前输出均未引用的96个旧工作区构建块已定向删除；源码/当前运行产物/新干净扩展包的退役链路标记零匹配，宿主二进制的短信读取标记零匹配，新扩展包私有配置/密钥容器文件名检查为0。Git发布候选文件名核对仅命中公开.env.example；.gitignore补充全局.env/.env.*排除并保留.env.example。文件名/标记检查不等于秘密内容与Git历史的完整审计。新干净目录为dist-extension/v2.2.2-xmhelK/extension，未上传、未覆盖旧发布目录；失败的首次隔离构建副本保留供排查，不误当可发布包。

### 设置窗口拖动性能与图库待定

- 拖动卡顿那轮仅修设置拖动；后续用户已明确批准精简图库设置界面，见9.6。本地目录图库能力保留，不删除原图、分类或索引，不把界面精简当作数据清理授权。
- SettingsView的现有就地拖动保留4px阈值、原有边界与双击回中；开始时只读取一次窗口几何并固定尺寸/坐标，移动事件只计算目标位置，通过requestAnimationFrame合并后更新临时translate3d变量；结束时一次提交left/top，不逐事件读取offsetWidth或触发Vue表单状态更新。
- settings-dragging临时类只在拖动中启用will-change:transform，结束去掉；dragged固定position:fixed，不能丢失视口坐标语义。拖动柄touch-action:none，不影响正文滚动/输入。
- 只跟踪启动指针，捕获丢失、取消、失焦、视口调整、页面隐藏、设置关闭/最小化/active失效及组件卸载均取消待绘制帧、释放捕获与监听，并提交最后位置。保留独立options页不拖动，不改共享SDK/其他窗口和窗口保存机制。
- 源码与构建检查不等于实测帧率或保证所有机器顺滑；仍须用户刷新后比较拖动，未自动操作浏览器、性能录制或真实图库。

### 大屏切换与 todoist 详情简化

- 工作台的card-fullscreen只在选中时存在，不能给缓存/隐藏工作台永久保留全屏类；根display:flex不能带!important，否则会与全局全屏强制显示规则一起压过v-show的display:none。保留缓存实例和工作台内容，不用卸载清数据来掩盖露底。
- BiliFavorites.css拥有共享全屏卡片规则；大屏直接以不透明内容切换，已删除cardFullscreenFadeIn及旧html.has-card-fullscreen覆盖，不恢复透明入场露出底层卡片。不修改Dock导航/模块生命周期或擅自浏览器调试。
- todoist优先级展示/编辑已按用户要求移除：详情选择器、任务卡P1-P4徽标/颜色、日历项优先级类、旧菜单选项/动作/写入处理及专属样式均移除。普通任务元数据及原始API响应仍保留priority，不重置已有云端值；日期、标签、任务颜色和排序保持原机制。
- 云端标签左对齐单列纵向排列，每行一项，保留原142px有界滚动、已选状态和新建入口；不恢复双列，也不增加横向滚轮劫持。详情只保留单列截止日期，不留优先级的空网格。
- 构建/类型检查通过不代表切换闪屏与布局已真实验收；实际效果由用户刷新后核对，未操作浏览器或真实Todoist账号。

### todoist 简化：移除主任务池与今日刷新

- 用户已要求完整移除自定义“主任务池/今日刷新”机制。原实现是本地分组角色配置及按“固定/常驻/template/今天/daily”等分组名称猜测，并非Todoist原生功能；移除前当前版本没有每日复制任务的调度器，不能把已删除的“每天自动生成”文案当作真实能力。
- 已删除角色字段、分类函数、配置类型/读写和独立设置文件、徽章/模板种子、分组菜单动作、全局Settings桥接与板块设置命令、专属CSS及CLI角色输出。账号/日历设置入口保留，不恢复已删除的板块规则页。
- 旧角色偏好不再读取、监听或进入普通同步备份/恢复白名单；不在本轮调用真实浏览器存储清理，不更改Token或用户项目。已有同名分组和任务保留为普通数据，不能自动重命名/删除。
- 日历撤销完成后使快照失效并按当前视图重新读取真实Todoist项目/分组/日期，不再按池角色或首列猜测投放。收件箱、今天视图、普通分组、限时任务、Todoist原生重复规则及其任务操作保留；重复任务删除文案不再称“常驻主任务”。
- 类型检查/构建及背景脚本语法检查通过，源码与生成输出的退役功能标记零匹配。仅定向删除131个当前输出均未引用的181个相关旧构建块，不清空generated；未使用浏览器/真实账号/远端任务作验收，仍待用户刷新确认。

---

## 滚动立方体（历史记录，旧顶栏入口现已移除）

- 用户已明确授权移除跨大屏互通。TopInfoCube不再选择大屏Teleport目标；fullscreen-cards.store不再持有HTMLElement宿主表或注册函数；todoist、B站、GitHub、ai hot、youtube、模型插件不再创建宿主、登记/注销或保留占位样式。不要按历史生命周期文档恢复。
- AppTopBar只传入主界面可见性active。大屏打开时隐藏但不销毁立方体实例，保留当前面/旋转；关闭菜单和管理面板，暂停倒计时刷新及滚轮锁，回到主界面再恢复。音乐播放、共享数据源与自定义面配置不删除。
- 保留右键菜单到body的Teleport：这是菜单定位，不是跨大屏迁移。保留Dock、各大屏标题/搜索/操作/返回入口及fullscreenCardsController的enter/exit/cycle；相关网格去掉为立方体预留的列，GitHub标题不再因旧布局被隐藏。
- 已构建检查并定向移除当前132个构建输出均未引用的465个旧迁移相关JS块（含旧宿主存储块），不清空整个generated，也不启用全量自动清理。源码与生成文件迁移标记扫描零匹配；真实视觉/大屏切换仍需用户刷新验收，不能把构建当作浏览器验收。

## 笔记本模块（已彻底移除）

- 用户明确要求放弃开发并彻底删除笔记本（Obsidian）模块以保持系统清爽轻量。
- 已物理删除 `src/obsidian/` 整个目录、数据服务 `src/services/obsidian.service.ts` 及对应 Dock 图标 `assets/nav-obsidian.svg`；
- 解耦并移除了 Dock 栏、工作区导航、全局 CLI 桥接、快捷键（Alt+O、Ctrl+N）、以及外部模块（B站字幕导入、GitHub README/分析导入、AI Hot 资讯导入、标语随记、设置中心知识库目录）的全部关联与入口；
- 移除了 CSS 中的上千行 obsidian 相关样式，保持构建与质量门禁全绿（0 错误）。

## 缓存目录设置（现行要求）

- 全局设置已移除“文件夹与存储”分类、表情包目录表单及其图库设置跳转；不得依据历史说明恢复这些入口。不删除现有图片、索引或目录句柄。
- B站“缓存视频”页面点击“缓存设置”，在同一工作区进入 `BiliCacheSettingsView.vue` 专属设置页；点击“返回缓存视频”回到列表，不打开全局设置、不创建新标签、不添加模态遮罩。
- 专属设置复用 `BiliSettingsPanel.vue` 和 `cache-directory.ts`；目录选择立即保存，支持重新授权与重读，保留缓存目录关联，不移动或删除已有文件。普通开关、壁纸和同步仍在原位置。
- 自动化检查不等于真实目录授权、视频下载和浏览器布局验收。

## 9. 表情包模块：用户确认的布局与数据边界

- 最新入口要求：不再作为 Dock / 商店中的独立模块展示；保留内部注册与 `StickersDialog.vue` 辅助窗口能力，不删除源码、图片、分类、索引或目录授权（原独立 `stickers.html`、`sticker-sidepanel.html` 已于 v1.0.32 精简移除）。以下完整图库窗口布局约束仍适用于管理入口。

> 修改前阅读本节与相关源码。用户已多次纠正“右边为主”的含义：它指**右侧内容决定普通窗口的高度**，不是放大图片、缩窄左栏或仅修改默认窗口高度。当前新增分类操作及空目录修正已通过类型检查/构建，实际拖动与最新空状态的视觉效果仍需用户验收。

### 9.1 文件职责

| 文件 | 当前职责 |
| :--- | :--- |
| `src/stickers/StickersDialog.vue` | 普通窗口宽度、内容驱动高度、桌面左右列与空状态最小空间 |
| `src/stickers/StickerBoard.vue` | 固定导航卡片、当前层级目录、图片网格、分页、导入与图片交互 |
| `src/stickers/StickerFolderCards.vue` | 分类卡片、SDK 右键菜单、就地重命名/删除确认、指针拖动与让位动画 |
| `src/stickers/sticker-board-store.ts` | 展示状态、`storageKind` 与分类动作契约 |
| `src/services/stickers.service.ts` | 兼容门面：目录/内置库模式、用户确认、分页、分类与展示协调；未绑定视图 `onToast` 时转交 `sdk/notifications`；底层操作委托下方模块 |
| `src/stickers/sticker-types.ts` / `directory-reader.ts` | 独立元数据契约、只读扫描与树查询，不反向依赖service |
| `src/stickers/original-files.ts` | 原图读写、权限与真实单文件删除；不修改索引或UI |
| `src/stickers/library-repository.ts` | 句柄连接/根句柄/索引协调与CAS保存；不读写磁盘原图 |
| `src/stickers/preview-resources.ts` | 每实例预览并发队列、Blob URL缓存、失效与回收 |
| `src/stickers/folder-layout.ts` | 旧目录展示覆盖层，首次建立新索引时读取其别名/移除/顺序映射，不再写入新分类 |
| `src/stickers/sticker-db.ts` | 旧内置图片 Blob/分类事务兼容；分页读取原记录、索引统计数量，写入后通知其他视图 |
| `src/stickers/library-index.ts` | 真实根句柄绑定的虚拟分类与图片 UUID 索引，revision CAS、旧分类映射及 JSON 导出/恢复 |
| `src/stickers/image-preview.ts` | 可重建的小预览；原图复制和大图预览仍按用户动作单独读取 |
| 原 `src/stickers/StickerLibrarySettings.vue` | 已删除目录设置表单及全局跳转，现有图片与目录授权数据保留 |

### 9.2 不得回退的界面要求

1. **保持紧凑尺寸**：桌面每页最多 12 张、四列正方形图卡，图片 `object-fit: contain`，不拉伸变形。用户已认可缩小后的图片，不得再次为填满高度而放大；也不得只给图卡加很小的 `max-width`，却仍让宽网格列撑满，造成巨大列间空隙。
2. **图片 → 分页 → 底边紧接**：普通窗口高度由右侧内容收口，不能被左栏分类数量撑长，也不能由旧保存高度或弹性空白把下一页按钮推到图片很远下面。最大化及短屏溢出是单独边界，不能靠强制改默认高度假装解决布局。
3. **左栏是独立滚动导航**：当前紧凑桌面窗口基准宽度为 820px，左列为 205px；此前左列从 165px 增宽 40px 时，窗口同步加宽，意图是保留右侧图片区宽度。调整这些数值须尊重“给左栏空间，但不挤小右侧图片”的要求；不要把整窗再次做大。
4. **下钻替换，而非展开长树**：点击目录，用其子分类替换左侧列表。`返回上一级` 是一张真实导航卡片，固定在分类表单下、滚动目录列表外，不能混入拖动排序或被滚走；根级同位置显示 `全部表情`。切换分类重置目录滚动位置。
5. **空目录也能找回路**：空或加载状态要为左栏至少“导航卡片 + 两张分类卡片”留出空间，不能因右侧没图就把窗口压成一小条。当前桌面空网格最小空间为 244px（短屏受视口限制），这只是空状态下限，不是恢复非空画廊的大块留白。
6. **保持精简**：左上角多余的选择磁盘文件夹、刷新按钮与普通成功提示已移除，不得无故加回；必要错误仍需可见。右侧无需恢复大块面包屑、拖入虚线框和重复标题，仍保留小导入入口及拖入图片能力。

### 9.3 分类右键与拖动语义

- 用户选择的是**仅调整同级顺序**，不是把文件夹移入其他文件夹。参考常用网站的指针拖动：卡片跟手、原位置占位、其他卡片平滑让位、边缘自动滚动，松手保存；Esc、失焦、取消或移出有效区域应取消，不产生额外写入。不要未经讨论扩展为跨层级移动。
- 分类右键提供重命名和删除，使用 `src/sdk/interactions` 的 `useContextMenu` 处理边缘避让；输入在菜单中完成，不使用浏览器 `prompt()`。根级全部入口与内置库默认分类不能删除/重命名。
- **删除分类不删除图片**，必须先说明去向并确认；内置库图片归入“默认”，原生目录展示模式将移除分类及其子分类的图片归入可见上一级。
- 保存期间阻止重复操作；名称冲突、列表已变、存储失败和其他页面已修改不能吞成成功。取消拖动不保存；写入结果不明确时不得自动重发。

### 9.4 当前统一图库与数据边界

- **目录模式（`directory`，旧内部名 native 不代表 Native Host）**：Edge/Chrome 的 File System Access API 直接读取用户授权文件夹。原图保留在磁盘；浏览器只存句柄、虚拟分类/图片 UUID 索引和可重建的预览。此图库能力不依赖本机 AI 的 Native Host。
- 表情包目录设置入口已按最新要求移除，现有目录关联保留；不得据历史说明恢复全局表单。现存导入/删除仍按原授权与确认规则，不自动迁移、删除原图或改写目录。
- 分类的新建、重命名、同级排序、删除与图片归类均只改 IndexedDB 索引。删分类及子分类时图片改归可见上一级。**按用户最新要求，“删除图片”在逐张确认后真实删除磁盘原图**：提示相对文件名及通常不进回收站/索引备份无法恢复，按需申请写权限；使用真实根句柄 resolve 确认归属、核对实际文件句柄与大小/修改时间后，仅对其父目录 removeEntry 一个文件名，不递归删目录、不用虚拟分类拼磁盘路径。deleteStickerFile 与界面共用此确认链路。取消、拒绝授权或目标变化停止；结果未确认不自动重试。文件系统检查与删除不是原子操作，不能承诺对外部同时替换文件零竞态。磁盘删除后才清理该图片索引；清理失败明确说明原图已删除、要求刷新，不伪装回滚。设置“显示旧版隐藏图片”仅兼容历史隐藏标记，不能恢复被删除的原图。
- `library-index.ts` 按真实根句柄 `isSameEntry` 区分图库，旧根索引保留。首次建立索引将旧扫描目录及展示别名/移除/顺序映射为虚拟分类，不平铺、搬移或重命名文件。后续磁盘新增子目录不自动变成分类；图片 UUID 不随分类名/路径变化。外部改名仅在句柄身份还能匹配时保留 UUID，不保证跨盘移动/换机自动识别；失联关系保留，不猜同名就是同图。
- 分类/扫描更新使用 revision 比较保存，冲突要求刷新，不覆盖其他页的修改；其他视图收到索引变更后按活动状态重读。只有在本页已接受的文件写入可能完成，隐藏/超时不是磁盘回滚；失败时不自动重试或偷偷改存储位置。
- **旧内置库（`indexeddb`）**：原有 Blob/平级分类保留，在没有关联目录时继续使用。选择目录后不自动复制或合并旧内置图片；内置“删除”删除浏览器副本，不影响磁盘原图。表情包模块、独立工具、聊天室选择器共用图库门面和当前源，不另维护一份聊天专属库。
- **索引备份**：JSON 只含版本、分类/隐藏标记、图片 UUID 及相对路径/大小/修改时间，不含原图或访问权限。恢复须先授权目录并确认覆盖索引；优先复用当前可见 UUID，否则仅对唯一的相对路径/大小/修改时间组合匹配，不把它当内容哈希证明。未匹配记录保留并报告数量。原图必须另行备份，清浏览器数据/重装仍可能丢句柄和分类。
- **读取与限制**：只在活动视图扫描目录元数据；当前真实目录扫描最多6层、2万张，虚拟分类最多2千个/32层。图片每页12张，预览解码并发2、长边最多320px（小 GIF 可保留动画），换页/卸载回收 Blob URL；内置库按页取记录，不 getAll 全部原图后再切片。单图读取/导入最多25MB，一批导入最多50张，不默认遍历全盘或常驻监视文件夹；没有实测性能提升承诺。
- 聊天室选择器已改为从同一图库读取原图，经过 chat-images.ts 处理后加入当前房间图片待发队列；文件选图、截图粘贴共用该处理。较大静态图压缩，小动图保留原字节，超限动图拒绝；不改写磁盘原图。必须由升级后的 HTTP 服务返回 imageMessages=1 能力才发送，不支持/本地入队失败保留预览。入队不代表服务端保存或对方已读，真实双端仍待验收。
- 类型/构建通过不等于真实目录授权、旧分类映射、备份恢复、复制或浏览器视觉验收；未经授权不打开浏览器或读取用户实际图库作测试。

### 9.6 本地图库设置精简（用户已确认）

- 原本地图库及“文件夹与存储”中的图片目录设置入口均已移除，不恢复重复分类；不清空用户图库、分类索引或已授权目录。
- 未关联目录时仅主要“选择图片文件夹”入口；旧内置图片仍保留，有数据时简短说明。关联后显示实际文件夹短名、整个可见图库数量、“更换文件夹”和小刷新按钮；未读取/失败的数量不伪报0，也不把当前子分类数量当整库数量。
- 服务发布rootName/libraryImageCount/needsReadPermission等纯展示字段，不解析folderPath文案猜权限。只有明确读授权不足/句柄缺失的目录状态显示“重新授权”，普通失败仍保留错误提示和刷新路径，不重新引入常驻授权/写权限按钮。
- 分类索引导出/恢复与旧隐藏兼容入口收进默认折叠的“高级管理”，保留危险确认、8MB导入限制、索引非原图备份提示。授权失效时仍可尝试导出现有索引；恢复/显示隐藏需要已读库，不假装能恢复磁盘删除。
- 删除独立allowWrite按钮及处理函数；原图添加/逐张确认删除仍由原有写入路径按需申请readwrite并核对身份。数据库/键/索引格式、图片、分类、当前存储源、限额、会话守卫与共享表情包界面不变。
- 只做源码、类型/构建和差异检查，不打开浏览器、真实目录或申请实际读写权限；新布局、权限失效与高级管理交互仍由用户刷新验收。

### 9.5 图库分层约束

- 图库磁盘原图、浏览器索引仓储和预览资源已拆分，入口与边界见 docs/STICKER_ARCHITECTURE.md。现有公开门面与类型重导出保留，组件不要绕过门面直接写底层文件或索引。
- 预览URL只由preview-resources.ts拥有：每实例最多120个，原图读取/预览生成含尚未结束旧任务最多2个；失效队列不发布迟到结果。原生文件读取/bitmap解码不一定能物理取消，禁止承诺隐藏即撤回。
- 分类事务不能调用原图删除；磁盘删除成功后才清理索引，失败不自动重试或伪装回滚。根句柄仓储保留原库/版本/键，连接阻塞或失败不能清库重建。
- 图库目录/内置库读取现已接入 src/core/read-session.ts：current检查迟到结果，finish仅由当前owner释放loading；60秒停止等待不代表底层事务回滚。根检测移交内置库时开始新的owned读取，旧finally不能关掉新读取的转圈。跨模块首批接入与未迁移范围见 docs/READ_SESSIONS.md，不宣称全应用异步治理已完成。

---

## 10. Wallpaper Engine 核心运行时与性能降温规范 (v1.0.20)

### 10.1 核心架构与运行机制
1. **OPFS (Origin Private File System) 私有存储管道**：
   - 解决浏览器重启后 `showDirectoryPicker` 句柄断连需二次授权问题；
   - 当前正在使用的活跃壁纸整包完整镜像保存在浏览器的 OPFS 私有文件系统中，关机重启、重开浏览器 100% 零弹窗、零授权、冷启动瞬时秒读；
   - 任何持久化存储变更前，必须确保 OPFS 写入完全就绪，杜绝由于存储事件异步触发导致的空包抹杀。
2. **沙盒 iframe 与安全同源策略**：
   - 外层沙盒 `wallpaper-sandbox.html` 注册于 Manifest 的 `sandbox.pages`；
   - 内层 iframe 必须严格配置 `allow-scripts allow-pointer-lock allow-same-origin`，确保内层 Canvas、Web Audio API 能够无缝读取外层生成的媒体与贴图 Blob URL，杜绝跨 Opaque Origin 安全拦截；
   - Web 壁纸的外部脚本（如 `wp.js`）和外部样式表必须由 `sandbox.ts` 读取文本后**纯内联注入**为 `<script>` 与 `<style>` 标签，彻底绕过沙盒 iframe 对外部 `blob:` 脚本的 CSP 限制；
   - 对 `audio[data-src]` 等自定义媒体属性执行深度映射重写，保证运行时赋值绝对命中。
3. **双向就绪握手通信**：
   - 沙盒脚本加载完成后主动向宿主派发 `WE_SANDBOX_READY`；
   - 宿主持有待投递包并确认回复 `WE_SANDBOX_ACK`，并辅以短轮询补偿重试，100% 杜绝时序竞争导致的包丢失与大白屏。

### 10.2 工业级硬件降温与能耗守护铁律
针对 Mac 视网膜（Retina）高分屏与 120Hz ProMotion 屏幕，必须严格遵守以下 5 项能耗红线：
1. **DPR 强制锁 1**：在 `we-shim.ts` 中通过 `Object.defineProperty` 将沙盒内 `window.devicePixelRatio` 强制固定为 `1`，杜绝 Canvas 2D 在 Retina 视网膜屏上生成 4K/5K 物理分辨率，像素计算量降低 75%；
2. **40 FPS 帧率上限**：包装沙盒内的 `requestAnimationFrame` 实施节流，锁定在约 40 FPS（~24ms 间隔），挡住 120Hz 高刷屏的双倍空转能耗；
3. **钳制 GPU 模糊**：拦截 `CanvasRenderingContext2D.prototype.shadowBlur` 将其最大值钳制在 12，防止全屏重度高斯模糊拖垮显卡；
4. **音频分析器纯事件驱动与 suspend()**：
   - 严禁在无音乐播放时运行 rAF 发送频谱；
   - 仅在音乐播放时唤醒，推流严格节流在 30 FPS（每 33ms 一次）；
   - 音乐暂停或连续 30 帧能量为 0 时，发送一帧全 0 复位后立即 `cancelAnimationFrame` 并执行 `audioCtx.suspend()`，**无音乐时 CPU 绝对 0%**；
5. **消除强制同步回流 (Forced Reflow)**：
   - 宿主鼠标移动事件采用 33ms 节流且坐标未变不发送；
   - 沙盒内直接复用主画布/Body目标，**严禁在每一帧调用 `document.elementFromPoint(x, y)`**，彻底消灭强制回流；
6. **弹窗毛玻璃自动休眠**：
   - 当设置弹窗或壁纸库打开时，自动向沙盒派发 `WE_PAUSE: true` 暂停底层渲染，关闭时恢复，彻底消灭多层毛玻璃 `backdrop-filter` 导致的 WindowServer 合成风暴；
7. **卡片视频预览悬停解码**：
   - 壁纸卡片中的 `<video>` 移除 `autoplay`，仅在鼠标 hover 悬停时播放，移开立刻暂停复位，杜绝几十个卡片并发解码。
