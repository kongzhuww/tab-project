# 当前源码导航与文档使用边界

> **调试桥接退役**：开发版与商店版均移除内建 CLI/Broker、主页/搜索/后台轮询、任意 JS 调试入口和 Jev 页面协作链路。历史 CLI、Broker、eval 验收记录不再是可用工具说明，不恢复这些入口。正常业务通信保留。

> **tab-project-next 迁移说明**：本仓库从 2.3.0 当前代码创建全新历史，不带旧 Git 历史或个人截图。ArkPets、Neuro / Evil、Spine、角色素材、桌宠快捷栏和独立设置页已按用户要求删除；下文历史描述不代表它们仍存在。正式仓库现为 `kongzhuww/tab-project`，产品名为 tab-project 新标签页；旧仓库名仅属历史说明。产品已上架 Edge 商店，Tag 发行后的自动上传及审核提交见 [EDGE_STORE_PUBLISH.md](EDGE_STORE_PUBLISH.md)。仓库版本与商店在线版本分别核对，不把提交成功当作审核通过。

> 这是开发阅读入口，不是运行验收报告。协作约束见 [AGENTS.md](../AGENTS.md)；页面/构建事实以 `manifest.json`、HTML、Vite 配置和当前源码为准。下面列的是本次静态核对结果，后续改动时需要同步更新。

## 1. 先读什么

1. `AGENTS.md`：用户约束、安全、界面要求及尚未实现的目标。
2. 本文：当前入口与容易混淆的历史方案。
3. 现行模块与组件索引参阅 [MODULE_INDEX.md](MODULE_INDEX.md)，历史演进与迁移台账已全部归档至 [docs/history/](history/README.md)。
4. 历史文档仅解释演进。缺失的脚本/模块不能靠恢复旧文件来满足过时说明。

## 2. 运行入口

当前仅维护桌面 Chromium 扩展。独立 `android/`、`mobile/`、Capacitor 配置、准备脚本、移动端 npm 命令及 5 个 Capacitor 依赖已按用户要求删除；不再复制无人引用的 `generated/logicweaver-mobile.css`。浏览器窄屏响应式布局保留，旧敏感文件忽略规则保留，手机实机与旧隔离产物未操作。历史文档中的移动端说明不代表现行能力，不恢复旧代码。


| 功能 | 源码/入口 |
| --- | --- |
| 新标签页 | manifest 的 `newtab-bootstrap.html` → `newtab.html` → `generated/vue-ui.js` → `src/intro/main.ts` / `src/App.vue`；首页首帧主题由外部 `generated/theme-init.js` 初始化；`generated/newtab-init.js` 设置开屏首帧状态，避免 MV3 CSP 拦截内联 JavaScript |
| 侧边栏 | 新标签页使用 `InPageSideDrawer.vue`；普通 HTTP(S) 网页由 `src/background/web-side-drawer.ts` 按需注入隔离容器，内嵌 `sidepanel.html` → `src/sidepanel/index.ts` / `SidePanelApp.vue`。manifest 不再声明原生 `side_panel` 或 `sidePanel` 权限；无 `default_popup`。见 [SIDE_DRAWER.md](SIDE_DRAWER.md) |
| 独立工作区 | `bilibili.html`、`github.html`、`aihot.html`；保留独立页，不为统一 SPA 而关闭或合并用户标签（`youtube.html` 已移除） |
| 独立工具 | `options.html`、`newtab-search.html`、`todoist-embedded.html`、`legal.html`、`offscreen-audio.html`；按 HTML 与 Vite 输入核对实际 bundle |
| 后台 | manifest 加载 `generated/background.js`，源文件 `src/background/index.ts`；根 `background.js` 同时作为构建输出保留，不应误当 manifest 当前目标 |
| 构建 | `package.json`、`vite.ui.config.ts`、`vite.sandbox.config.ts`；不要从历史测试文件推导允许执行的验证方式 |

`src/theme/theme-init.ts` 是首页及部分独立入口使用的首绘脚本源码，输出至 `generated/theme-init.js`，不是根目录脚本。首页开屏默认关闭；开启后先核对 chrome.storage.local 的已保存偏好，组件挂载后才开始演播，刷新恢复卡片不跳过动画。CSP 与启动时序已做源码修正及构建检查，实际扩展刷新效果仍待浏览器验收。
- **界面主题**：由 CSS 变量 `data-theme` 驱动，支持白天模式 (`light`，默认)、夜晚模式 (`dark`) 和暖纸色 (`lonetrail`)；旧版终末地界面主题回退至夜晚模式；
- **启动开机动画**：由 `startupAnimationStyle` 独立控制，支持莱茵生命科技终端动效 (`rhinelab`，冷启动默认) 与终末地工业风开机动效 (`endfield`)；启动动效与页面主题相互独立，非同一配置。

## 桌面与书签整理专员（源码已改，待人工验收）

数字员工新增手动整理提案：盘点与模型阶段不改桌面/书签，审批后逐条写入；保留需确认的「全部生效」，遇错即停。预览区分快照已生效状态、整体提案和单步模拟；尺寸仅大/紧凑两档。安全引用、撤销与冲突边界、样本上限和模型发送说明见 [WORKSPACE_ORGANIZER.md](WORKSPACE_ORGANIZER.md)。未操作真实书签或浏览器，不能将离线检查视为真实验收。

## 最新默认行为与快捷键（源码已改，待人工验收）

- `open-side-panel` 命令（建议键 Alt+W）与工具栏扩展图标共用入口：本扩展新标签页通过 `runtime.sendMessage` 和目标 tab ID 切换页面内无模态侧栏，不走 content-script 专用的 `tabs.sendMessage`，失败也不回退到挤压视口的原生侧栏；普通 HTTP(S) 网页改为按需注入覆盖式侧栏，不再调用原生侧栏。页面不再额外硬编码 Alt+W，避免双重切换且尊重用户重绑。顶栏侧栏按钮为直接页面入口。抽屉 Teleport 至 body，继承 `--panel` 背景，关闭时 inert。已删除原生侧栏注册与权限，扩展图标与快捷键统一为覆盖入口；受保护页面提示不支持，不回退到原生挤压侧栏。设置区从 commands.getAll 显示真实绑定。Edge 当前加载正式目录已通过 Windows UI Automation 核对。用户授权重载后，实际操作扩展图标、Alt+W 收起/展开、侧栏 × 和顶栏按钮：主页文档区域均保持 1912×948，页面内侧栏宽 380，无原生侧窗格；PrintWindow 截图确认背景不再透出底层卡片。随后在 Edge B站网页完成扩展图标、Alt+W、×、Esc 实际操作：网页区域始终 1912×948，侧栏为 380px；侧栏展开时点击网页搜索框仍能聚焦。未做帧率基准或全站兼容性验收。

- 修复后台实际启动阻断：`TodoistService` 被后台同步模块导入时会创建 change-channel，旧代码无条件访问 window/document，导致 Service Worker registration failed (15)，从而快捷键/图标处理均不注册。`change-channel.ts` 现仅在 document 环境挂载页面监听。已重新构建并在 Edge 重载验证后台入口恢复；历史扩展错误记录未清除。

- `shortcut-catalog.ts` 统一设置列表、默认键与派发可用性；设置按导航/组件分组，停用或未注册功能不出现、不触发，旧绑定不删除。× 保存空绑定以禁用，↺ 才恢复默认；录制统一Meta与物理键，Esc取消，固定键/重键提示，录制期间不触发原窗口/导航/命令面板快捷操作。
- Alt+E 主轮盘按组件启用状态过滤；Alt+Q 从商店中已注册且已启用的独立模块生成，不再列出任务架子、预约、云盘、监控等退役/未注册项。启用状态变化重绘，点击前再检查。
- 海狸聊天室及其遗留清理存根均已彻底物理移除（`src/chat/` 客户端源码、商店/Dock 入口与同步白名单均已清除）。
- 工作台默认演示BV与视频焦点已移除：原占位BV与梯度下降标题不符，且隐藏的v-show组件仍创建iframe，导致首次进入出声。现在只有可见且本页主动点击的当前焦点视频才挂载iframe；切走或改变焦点取消播放意图。已有工作台条目和焦点记录保留，刷新不自动播放。

## YouTube 模块（已移除）

- YouTube 工作台、后台鉴权诊断及其遗留清理存根均已彻底物理移除；不得据此恢复旧页面或入口。

## B站电台系列保存与WebDAV云备份（源码已改，待人工验收）

- `BilibiliWorkspace.vue` 与 `radio-store.ts`：保存系列时彻底移除“未填名称则自动拼接当前收藏夹名”的危险默认行为（旧逻辑曾导致空名保存时自动拼接“明日方舟-音乐系列”并静默覆盖同名已有系列）。
- 空名校验与视觉交互：保存时若系列名称为空，禁止保存操作；系列输入框标红高亮（红边框 + 微红底色 + 震动动画），placeholder 动态切换为“⚠️ 请在此输入系列名称后再保存！”，同时自动聚焦输入框并弹窗提醒。用户一旦在输入框键入字符，错误态即刻自动重置。
- WebDAV 与本地 JSON 云同步接入：将 `biliRadioSeriesV1` 正式纳入 `sync.service.ts` 的 `SYNC_WHITELIST_KEYS` 与 `sync-payload.ts` 的 `arrayKeys` 白名单及格式校验。备份时从 `storage.local` 或本地备用镜像完整导出；从 WebDAV 或本地 JSON 恢复时，同时写入本地存储并派发 `logicweaver:sync-restored` 事件，电台模块无需刷新页面即可实时对齐更新后的电台系列。

## B站播放等待与备用源（源码已改，待人工验收）

- `bilibili.service.ts` 的播放解析增加20秒整轮预算；详情读取6秒、每次playurl/签名读取5秒、播放地址解析18秒预算。网络失败/超时、鉴权与风控/限流停止继续遍历清晰度；保留正常接口无直链时的既有清晰度与WBI兼容路径，WBI清晰度去重。不是全站API自动重试框架。
- 新增 `fetchAudioStream`：B站电台与纯音频优先请求 `fnval=16`（DASH 格式）提取纯音频轨（M4A 格式，单曲约 3MB，彻底省去 720P 完整视频 50~80MB 的带宽与 CDN 限速）；常规 playurl 与 WBI 签名均尝试，DASH 纯音频不可用时降级为 360P/480P 最低码率 MP4（约 5~8MB），绝不强拉 720P 高码率视频。
- 电台播放器 `radio-player.ts` 移除无效且引发部分 CDN 拒绝的 `crossOrigin="anonymous"`；设置 `preload="auto"` 积极预缓冲。接入看门狗与备用源切换机制：播放中连续 8 秒无进度推进且无缓冲增加时（或发生媒体网络/解码错误），自动保留当前播放进度切换至备用 CDN 线路（每首最多尝试 3 个不同地址），无新增 playurl API 请求；暂停状态不误触发切源。
- 有BV与CID、请求第1P时并行读详情和播放地址；详情仍用于核对CID及保留分P/作者/描述信息，不声称完全跳过详情或保证秒开。非首P或详情纠正CID时按实际CID解析；整轮预算共享，退出清理并行请求。
- 小窗/剧场的开视频、切分P/画质及关闭取消旧播放读取，禁止迟到结果覆盖新目标；不修改缓存目录或自动搬动文件。剧场直链解析失败改为提示，不再自动切换iframe；已有手动播放器模式入口保留。
- `use-video-failover.ts` 对小窗和剧场原生video接入有限备用源：网络/不可播放错误或15秒无播放/缓冲进展时切换，每组最多尝试3个不同地址，无新增playurl请求。切换尽量保留进度和倍速；后台页、已就绪暂停、结束、iframe与本地blob不触发停滞切源；卸载清理监听和计时器。分段durl后续段不作为第1段备用地址，未新增多段拼接能力。
- `playback-sync.ts` 同一媒体/同一BV重复绑定幂等，避免source watcher与play事件重复拉取字幕；未引入长期全局字幕缓存，跨BV仍重新加载。
- 类型检查/构建与真实播放验收分开报告；没有现场请求计时，未证实本次卡顿的唯一根因，也未测量提速百分比。刷新后需人工核对开播、连续切换/关闭、画质/分P及本地视频。

## 主界面搜索（v1.0.30 已更新）

- 网页模式的右侧“历史记录”改为非交互提示：空框聚焦直接展示最近10条真实搜索点击历史，无历史时不拿最近添加书签冒充历史；输入后显示“全部结果”，合并最多30条已保存历史与书签Worker候选，规范化URL去重，最多展示40条匹配项，末尾追加“使用浏览器默认搜索引擎检索”直达项。
- `src/search/web-ranking.ts`统一按标题/域名精确、前缀、包含、多词匹配排序，同分参考最近访问，保留书签Worker拼音/模糊候选。多来源同网址合并来源标签；不去掉query/hash以免合并不同内容。
- `/bm` 显式指令只限定当前输入，不再修改残留全局scope；普通关键词始终全部搜索；随常用网站模块于 v1.0.30 下线，已移除 `/sites` 指令及常用网站候选路径。输入清空回到历史，输入去抖期间不保留旧历史供误点；重新聚焦已有关键词重新读取。保留已有历史数据、书签排除设置及其它搜索模式；未读取浏览器浏览历史、未增加history权限。
- 通用网页搜索（`web` 模式非网址输入）通过 `src/search/browser-search.ts` 调用官方 `chrome.search.query()`，遵循用户浏览器的默认搜索引擎设置；不再在扩展内内置或切换通用网页搜索引擎。书签候选最多100条再合并排序；先展示历史，再补书签与已有插件提供者。不是对全浏览器网页进行联网全文搜索，也不是AI语义排序。构建不等于真实搜索体验验收。

## 状态同步与请求边界（源码已改，待人工验收）

- Todoist成功写响应触发同账号范围的跨页面缓存失效；看板、任务日历侧栏、仓库关联卡合并刷新，隐藏/写入中延后，不传递原始凭据或任务正文、不重发写操作。
- 后台图片请求增加15秒/12MiB/尺寸及并发限制，不自动HTTPS降级或跟随重定向；视频下载移除整份内存Base64兜底，下载创建不等于完成。
- Todoist通用API采用结构化错误及Retry-After冷却；主要读取UI区分故障类型，旧缓存展示不掩盖读取失败。覆盖范围、解码资源限制和人工验收见 [STATE_AND_REQUEST_HARDENING.md](STATE_AND_REQUEST_HARDENING.md)。未改服务端、未自动发布或操作真实账号。

## todoist / GitHub 仓库任务关联（待人工验收）

- todoist 任务日历已合并日程/待办，日期优先本机安排日期、无则取云端截止日期，不读取侧栏 Google 连接或日程；任务详情与提醒边界见 [TODOIST_INSPECTOR.md](TODOIST_INSPECTOR.md)。
- 真实分组“更多”菜单可指定一个 GitHub 任务区；仓库详情“任务”打开右侧任务栏，上方显示关联当前仓库的未完成Todoist任务卡片，单列限高滚动，正文点击走插件内任务详情，左圆圈独立提交完成操作；下方保留原创建表单，提交至指定分组并自动保存本机关联仓库卡片。列表反查既有repository-links记录、仅GET关联ID，不扫描整个账户，不复制或移动任务；未指定创建分组也能读取已有任务。读取会话取消/超时与账号变化保护复用现有机制，关联不可读不自动删记录。Clone、px、放大和公开重读操作及专属实现已删除，正常打开读取 README 保留。失败保护及人工验收见 [GITHUB_TASKS.md](GITHUB_TASKS.md)，不据构建通过宣称云端创建或系统通知已验收。

## 3. 当前注册模块不等于所有现存目录

`src/modules/builtins.ts` 登记卡片和浮窗定义，不能直接把注册数量当作 Dock 入口数量：

- 全屏卡片：AI 工作区（`multica`）、AI HOT（`daily-aihot`）、GitHub（`card-github`）、B站（`daily-bilibili`）。
- 独立窗口 / 辅助入口：todoist（`todoist`）、网易云（`music`），以及 `showInDock: false` 的表情包辅助管理窗口（`stickers`）。
- Multica 远端会话轮询、笔记本、YouTube、海狸聊天室（`src/chat/`）、汉化浮层（`src/localizer/`）均已移除，不得据此恢复。

实际显示还受商店、偏好与导航状态影响；登记不等于面向用户默认启用。

QQ 与独立频道模块已经移除，不恢复 `src/qq/` 或 `src/channels/`。监控/工作流旧目录已不存在。同步、壁纸、日历仍保留源码或独立设置入口，但**当前没有在 builtins 登记**；不能沿用旧文档的“17 个注册模块”“11 个 Dock 图标”等数字，也不要擅自重新注册。

## 4. 海狸聊天室（已移除）

- 客户端（`src/chat/`）、`lw_private_chat_v1` 同步及 `server/` 服务端历史目录均已彻底物理移除，扩展内不再包含或连接聊天室功能。历史设计文档已归档至 `docs/history/CHAT_*.md`。

## 5. 表情包、账号与交互

- 设置窗口拖动已局部优化：几何只在开始读取，移动按帧合并translate3d、结束一次提交left/top，清理帧/指针捕获/监听，保持拖后fixed与双击回中。隐藏/失焦/关闭/卸载等均收尾；不修改共享SDK或其它窗口。拖动那轮未动图库；用户后续已确认精简图库设置而非删除图库能力，当前布局见下条。是否改善实际手感仍待用户刷新验收，不宣称已测帧率。

- 顶栏工作区整条及课表/热点/VPS/Phone Link专属代码链路已按用户确认删除：不再显示占位、不启动探针/短信轮询、不读取ClassIsland私有JSON、不导入或向Google批量同步课表。保留通用天气、Google/Todoist日历和已有云端事件、独立手机文件通知/复制（mobile-files.service.ts）；顶栏由92px收紧为64px。后台固定phone-link路由与原生手机/联系人/通知库读取同时删除。用户另批准临时编译、核对并停止仓库默认宿主进程、替换EXE并校验hash；未改manifest/注册表、未运行安装器或主动重启浏览器/宿主。个人.local课表未读/未删，保持Git/干净打包排除。广泛<all_urls>等其它权限仍需另行全项目审查，不能把本次收尾称为绝对安全；真实视觉与手机文件能力待人工验收。

- 工作区移除验证：最终类型/普通构建/原生宿主编译/干净发布构建/差异及背景脚本语法均通过。隔离打包补上公开protocol.json构建输入，不复制服务器配置；定向清理未被128个当前输出引用的96个旧块。新干净目录dist-extension/v2.2.2-xmhelK/extension的退役链路标记与私有配置/密钥容器文件名检查均为0；新宿主读取短信的标记为0。Git全局忽略.env/.env.*、保留.env.example，个人课表仍忽略；这些检查不等于内容秘密/Git历史或全部权限审计。未上传新包、未覆盖旧发布目录，失败的首次隔离副本不是发布包。
- obsdian模块已按用户要求移除机械设备专用功能：菜单/插入动作、示例实验室、专用Markdown渲染、iframe主题监听、样式、模型页面/脚本及manifest资源公开项一并移除。保留笔记读写、草稿保护、图片、公式和双链；不迁移或删除用户已有笔记，旧专用围栏回归普通代码块。仅定向清理当前构建未引用的相关历史块；构建通过不等于真实Vault验收。
- obsdian文件夹标题现只显示末级名称，完整路径用于分组、悬停和文件操作；子库根目录与同名root文件夹不再靠同一分组哨兵区分。知识库右键菜单已按用户选择接入真实目录删除：通过SDK可拖动非模态窗口输入“永久删除<实际目录名>”（前缀后不加空格）确认，不再使用全局模态prompt；只阻止目标内未保存文件/指向目标的保存栏及实际待写，不再强制关闭所有文件标签或无关草稿；成功后只关闭目标内已保存标签，删除接受后的迟到编辑转成便签保留。挂载根需用户选择并核对直接父目录；失败可能部分删除，不自动重试。磁盘删除后才清理列表/收藏和根关联，本页门禁不等于跨标签/外部进程锁。本轮未执行真实删除或真实授权，仍须用可丢弃目录人工验收。
- 滚动立方体仅主界面保留：已删除跨大屏Teleport、真实DOM宿主注册表、各大屏占位及相关样式；AppTopBar通过active控制主界面可见性，保留实例/当前面，离开时关闭菜单/设置并暂停倒计时刷新。右键菜单到body的Teleport保留，Dock与大屏导航不变；已去掉为立方体保留的网格列。源码/生成文件引用核对和构建通过，真实界面待用户刷新确认。

- 现行目录设置：全局“文件夹与存储”和表情包目录设置已移除；B站缓存页“缓存设置”进入同一工作区的 `src/bilibili/BiliCacheSettingsView.vue`，复用 `BiliSettingsPanel.vue` 与原 IndexedDB 句柄仓储，支持立即保存、重授权和重读。返回按钮回到缓存列表，不打开全局设置或新标签。保留图片、缓存文件、索引及目录关联；真实授权、下载和布局仍待人工验收。
- B站消息中心与私信图片/已读修复：私信中的图片附件（含 `url` 的 JSON）由 `message-panel-store.ts` 解析为 `[图片]` 摘要与独立缩略图卡片，点击调用 SDK `images.open` 放大预览，避免展示裸露 JSON 字符串；样式限定头像圆形规则，保障缩略图不变形。单条点击与“一键已读”通过 `ackPrivateSession` 调用 B站接口 `session_svr/v1/session_svr/update_ack`（携带 `bili_jct` CSRF）真实确认服务端会话已读，同时持久化 `BILI_LOCAL_KNOWN_KEY` 并在 `profileService` 同步未读数，彻底解决刷新后已读消息重新弹出的问题。构建检查通过，真实网络交互待人工验收。

- 开源合规与搜索/配置脱敏（最新）：
  - 主搜索框按用户要求移除“网页提炼”（`/extract` 与右键切换）、“AI 语义搜索”（`/ai`）与 `/sites`（常用网站已于 v1.0.30 下线），保留 `/bm`（书签限定）及常规历史+书签搜索；
  - `manifest.json` 移除旧个人专属域名（含 CSP）、移除 n8n 5678 端口自动注入的内容脚本、移除 `externally_connectable` 中写死的私有扩展 ID；
  - **彻底清理私有后端与废弃服务端资产**：物理删除 `n8n-workflows/`、`backend/`（原私有 VPS 后端）、`server/cloudflare-signaling/`、`server/chat/`、`server/private-chat/` 及 `server/cloudflare-worker/`（整个 `server/` 目录已清零），清理根目录下课表与 Gmail 遗留 `.local.json` 文件与无用 QQ 域名。



- 表情包入口、12 张分页、紧凑布局、固定返回卡片、空目录最小空间、右键及同级排序见 `AGENTS.md` 第 9 节。删除分类保留图片；目录模式的分类操作只改索引；明确导入写新文件。“删除图片”按用户最新要求，在逐张确认并取得写权限后真实删除磁盘原图，通常不进回收站；索引备份不能恢复原图。
- 图库分层已完成第二阶段：`directory-reader.ts`/`original-files.ts` 管磁盘读取与显式原图操作，`library-repository.ts` 管原有句柄与索引存取，`preview-resources.ts` 管每实例预览并发和URL回收；`StickersService` 保留兼容与界面/任务协调。未改UI、存储键或实际图库，真实验收边界见 [STICKER_ARCHITECTURE.md](STICKER_ARCHITECTURE.md)。
- 本地图库原图、虚拟分类索引和已授权目录保留；本轮仅移除目录设置表单及其跳转，不迁移或删除任何图片和分类数据。
- 表情包模块与聊天室选择器共用 `StickersService` 当前源；旧内置库保留但不自动复制进磁盘图库。聊天室选择器已接入同图库图片发送，与文件选图/粘贴共用 chat-images.ts 的大小/格式/压缩规则；服务端不支持或本地入队失败保留待发预览，不假报发送成功。实际部署和双端发送须另行验收。边界、容量与备份匹配规则见 AGENTS.md 第9.4节。
- GitHub只读传输已统一为 `src/github/api-client.ts`：列表/详情/分析/AI前置README/设置连接检查/显式搜索/开源发现主源/Star状态读取共用；写入与第三方源隔离。原read-request为兼容适配，具体预算与未迁移边界见 [GITHUB_API_CLIENT.md](GITHUB_API_CLIENT.md)；图库分层见上方第二阶段。
- 第三阶段新增 `src/core/read-session.ts`：首批接入GitHub详情/只读分析/开源发现与图库目录/内置库，统一取消、整体等待预算、current检查和owner专属loading释放。图库跨模式移交不让旧finally清新loading；付费/文件/Star等写操作不套读取取消逻辑。实际范围与未迁移路径见 [READ_SESSIONS.md](READ_SESSIONS.md)，不代表全应用异步已统一或真实浏览器验收。
- github插件详情已改为用无服务依赖的 `src/github/account-settings.ts` 读取一次账号快照，README 等请求复用已配置鉴权，仅发固定 GitHub API；限额/权限/404/超时分开提示，账号改变会停止旧请求并等待重读。真实插件效果仍须用户刷新确认。
- todoist已按用户要求移除自定义主任务池/今日刷新：角色字段、名称猜测、标记配置与存储读写、专用设置文件/命令/桥接、徽章和CSS均已删除，旧规则不再进入普通同步备份/恢复。移除前没有每日任务复制调度器，旧自动生成文案并非现有能力。保留用户项目/分组/任务、账号和日历配置、今天视图及Todoist原生重复任务；日历撤销完成按真实当前视图重新读取，不再按池标记猜目标。已构建并定向清理当前输出未引用的旧块，未操作真实账号/远端任务，视觉仍待刷新验收。
- 大屏切换已修正工作台永久全屏类与display!important压过v-show的问题，并去掉共享全屏透明入场动画，避免切换时露出缓存工作台；缓存数据与Dock导航保留。todoist去掉优先级编辑、P1-P4徽标/颜色及旧处理代码，不重置云端priority；详情截止日期单独排列，云端标签改为左对齐单列纵向滚动。构建检查不代替视觉验收，仍待用户刷新确认。
- GitHub / todoist 使用 `src/core/AccountSetupGuide.vue`；GitHub Token 可选，todoist 需要 Token。读取配置失败和网络/认证错误不是未配置。
- 原「常用网站」板块（`FavoriteSites.vue`、`launcher.service.ts` 等）已于 `v1.0.30` 全面下线移除；当前主页仅保留 `HomeBookmarksSection.vue` + `BookmarkBoard.vue`（支持 `2×2` 大文件夹创建、居中实时扫描进度条、`headerTargetEl` 延时挂载 `Teleport` 以及 `AppWorkspaces.vue` 移除残留 `<DockCardModuleHost id="todoist" />` 后的无报错首屏挂载）。

## 性能热点优化（历史说明；常用网站部分已随模块下线）

- 第二轮优化记录：知识库扫描共享四读预算，文件树接入可变高度虚拟列表，收藏改为 Set 投影，Markdown 转换移到本地 Worker；GitHub 筛选单次投影复用，书签区分零结果/失败并检查取消。不删历史/笔记、不部署、不自动操作浏览器。

- Todoist 时间编辑局部投影、按批读取开始时间表、单一 Chrome 看板快照及字段级拷贝；虚拟列表只挂载可见行/预留行与拖动源/编辑行，描述派生缓存，拖动用逻辑高度与按帧合并。
- 工作台延时合并持久化并在页面隐藏/退出时补存；dock 点击改为无强制布局的 Web Animations。
- 具体十项对应、旧缓存兼容、仅本机开始时间和虚拟列表边界见 [PERFORMANCE_HOTSPOTS.md](PERFORMANCE_HOTSPOTS.md)。没有浏览器性能录制、真实 Todoist 写入或 FPS 改善的实测结论；长列表滚动/拖动与保存需人工验收。

## 首页书签看板（v1.0.30 取代原常用网站模块）

- 原「常用网站（`quickLinks` / `FavoriteSites.vue` / `launcherService`）」及相关迁移按钮已从源码中彻底移除，相关历史键也在 `sync-merger.ts` 合并阶段自动清理。
- `HomeBookmarksSection.vue` 承载 `BookmarkBoard.vue`：支持顶部分区、右侧大文件夹（`创建大文件夹` 并继承历史 `quickLinkGroupSizes` 大文件夹尺寸）、居中实时进度条（显示百分比、当前扫描目录及文件夹/书签计数），并在 `onMounted` / `nextTick` 获取到 `#bookmark-board-header` 后再启用 `Teleport`。
- `bookmarks.service.ts` 缓存模块级 `Intl.Collator("zh")`，`src/intro/main.ts` 在首屏 Boot Ready 后再预加载索引服务，避免与看板首帧读取竞争。

## B站磁带与小窗评论图片（源码已修，待人工验收）

- `BiliRadioTapePlayer.vue` 不再监听播放开始自动展开，也不再整块点击折叠胶囊即展开；只有明确的展开按钮改变为展开态。播放/暂停、切歌与拖入播放不替用户改变折叠选择，初始布局与现有收起按钮保留。
- 小窗评论此前在服务层已有主评论图片，但 `mini-player-store.ts` 映射未保留、`BiliMiniPlayer.vue` 也未渲染。现已贯通主评论、预览子回复及分页子回复的图片字段，显示等比缩略图，点击使用SDK `images.open`，不新开图片标签页。
- 服务层共用图片解析，兼容图片对象/字符串，规范为HTTPS，忽略空值、非法地址及非HTTPS协议。独立B站页的 `StandaloneHost.vue` 补挂已有单例图片查看器，主页仍由 `AppOverlays` 挂载，不重复创建查看器或修改SDK。
- `npm run check`（类型检查及多入口构建）、`git diff --check`、`node --check generated/background.js`通过；构建仍有Todoist与搜索模块静态/动态导入并存的分包提示。未运行断言/无头E2E，未操作浏览器、真实评论API或账号，未提交Git或发布商店包。
- 用户刷新后验收：收起磁带后播放/暂停、切歌仍保持收起，只有展开按钮展开；有图主评论及展开楼中楼显示缩略图并能打开/关闭预览，纯文字评论保持原样。主页与独立B站页分别核对；接口未返回的图片或失效的CDN资源不能凭空恢复。

## ai hot文章按钮与正文提取（源码已修，待人工验收）

- `AihotViewer.vue` 的复制/原文入口不再依赖已无基础样式的 `ai-chat-new`，改用文章专属按钮样式：主题变量、线框SVG、键盘焦点和已复制反馈；不影响其他模块按钮。
- 对用户指定X链接，公开AI HOT feed对应条目为 `o1r046h1yurwlvv536eergn57`。读取其公开详情HTML确认：源站同时有桌面/手机两套“另外1家也报道了”按钮，真正正文位于 `.prose`；旧代码用逗号选择器查找正文，实际按文档顺序命中了外层article，导致重复控件、元信息、导读和推荐理由混入正文。
- `aihot.service.ts` 改为逐个候选选择正文，article仅作最后兜底；模板/DOM/RSC路径共用结构化控件清理，不做按文本全局去重。正文持久缓存改用 `aihot_art_v2_` 前缀以避开旧错误提取，不清除其他缓存或用户数据。
- 已执行 `npm run check`（类型/多入口构建）通过，仍有既有Todoist/搜索分包提示；未启动浏览器、运行断言/无头E2E或使用登录态。直接X读取未成功，本轮根因证据来自实际使用的AI HOT公开详情HTML，不把它当X原站验收。未提交/发布。
- 用户刷新后重新打开该文章，核对按钮、复制文本、正文完整性，以及重复报道按钮/重复导读是否消失；再选一篇图片文章检查正文图片和外链。构建通过不等于视觉/剪贴板/完整正文已验收。

## GitHub状态提示位置补齐（源码已修，待人工验收）

- 之前只有普通进度在“全部/当前文件夹”标题旁，actionError仍在仓库列表上方单独显示。现已将普通读取错误也合并到GitHubHero同一行，错误颜色/alert语义保留，长文省略但可悬停查看完整内容并关闭；下方不再重复显示普通错误。
- GitHubStatus继续保留AI任务的停止、供应商结果/费用核对和明确解锁，不把风险操作藏进状态徽标。
- 本轮 `npm run check`（类型/多入口构建）通过，仍有既有Todoist/搜索分包提示；关联任务列表、滚轮、详情跳转及新提示位置待用户刷新验收。未启动浏览器、运行断言/无头E2E或调用真实Todoist/GitHub账户接口，未提交/发布。

## 仓库任务完成与B站通知目标修正（源码已修，待人工验收）

- 前一版关联卡片圆圈只是span，整卡均打开详情；现改为独立完成按钮与详情按钮。完成使用既有POST，防连续提交，确认后隐藏，失效工作区缓存并记录本机日历完成信息；失败/结果未确认保留反馈，不自动重发。完成不删除仓库关联，循环任务推进后的下一次实例可能重新出现。
- 核对Doist官方SDK `src/types/tasks/types.ts`：新版任务完成字段是checked。任务列表、日历与仓库关联卡片共用checked优先、is_completed兼容的判定，避免刷新后仍显示已完成项；日历撤销同时清除checked。未使用真实账号作接口验收。
- B站通知旧逻辑把所有appType=bili的存档目标兜底成消息中心。现新增受限bili-video目标，播放器/剧场显式携带BV/AV，通知路由打开指定视频小窗；消息汇总通知显式保留bili-messages。已通过 `src/bilibili/bili-notify.ts`（接入 `src/sdk/notifications`）透传目标及来源视频链接（原 `globals.ts` 中的 `window.showBiliToast` 等全局垫片已退役）；普通操作无具体目标时不再伪造消息中心入口。
- 旧通知如果自身含唯一合法视频完整链接可恢复目标；未保存编号/链接的旧记录无法可靠恢复，不猜当前播放内容、不清空历史。直接AV播放的同视频判断同时修正，空BV不再误判为同一视频。
- 已完成类型检查与多入口构建，仍有分包提示；未启动浏览器、运行断言/无头E2E或操作真实账号、通知与任务。用户需刷新后验收圆圈完成、在Todoist完成后关联列表刷新、视频通知与真正消息通知分别跳转；未提交/发布。

- **焦点色边界与 UI 统一化（v1.0.33 ~ v1.0.34）**：
  - 引入 `src/toolkit/`（`getGlassSurfaceProps` 毛玻璃预设与 `attachNestedWheelScroll` 嵌套滚轮联动）、`src/components/AppIcon.vue`（SVG 图标精灵）、`src/theme/focus-color.ts`（管理 `--window-focus-color`，默认 `#0ea5e9`）以及 `src/core/CustomSelect.vue`（毛玻璃下拉控件）。
  - 色彩与焦点边界：`--window-focus-color` **仅用于窗口聚焦边框与拖拽落点高亮**；业务主按钮、激活态胶囊、分页、分组徽章与顶部动作使用清晰品牌高亮色（如 `#0284c7` / `#00aeec` / `#10b981`），避免柔和/灰色焦点色拖暗主界面观感。
  - 已下线并移除 `src/legacy-home/` 经典款皮肤及其 `body.legacy-home` 样式，全站统一使用现代玻璃首页架构；外部网页插件（`tab-project-plugin.json`）已接入插件市场与独立 `WebPluginFrame` 沙箱窗口。
- **AI 工作区模型中心、双传输 MCP 与极简数字员工升级（v1.0.34）**：
  - **多提供商模型中心**：`src/services/byok.service.ts` 升级为多提供商注册表并拆分为 `byok-presets.ts`（预设/URL 校验/导入）与 `byok-streaming.ts`（模型拉取/SSE 流/Tool Turn），`byok.service.ts` 保持兼容 re-export（`byokConfigV1.providers` + `activeProviderId`/`activeModel`）；新增 `src/services/model-capabilities.ts`（模型能力与上下文窗口推断）与 `src/ai-workspace/ModelProvidersPanel.vue`；`ProviderPicker.vue` 与侧栏 `SidePanelAiChat.vue` 均支持跨提供商统一检索切换（`pool::<providerId>::<modelId>`）。
  - **双传输 MCP 工具中心**：新增 `src/services/mcp-hub.service.ts`（拆分为 `mcp-schema.ts` 配置/权限/Schema 编译、`mcp-transport.ts` 远程 HTTP/SSE 传输与 `mcp-hub.service.ts` 存储/调用门面，`mcpServersConfigV1` 仅存本机）与 `McpSettingsPanel.vue`、`McpMountPopover.vue`；扩展侧原生支持远程 `StreamableHTTP` / `SSE` JSON-RPC 2.0，本机 `stdio` 委托至 `native-host/tab-project-native-host.mjs`（`HOST_VERSION 1.3.1`，新增 `mcp_probe` / `mcp_call` 及 ACP `mcpServers` 透传）；对话循环内支持按工具粒度 `allow / ask / deny` 权限策略与内联审批。`AiSettings.vue` 重构为三标签中心（`模型中心` / `MCP 工具` / `本机终端`）。
  - **GitHub 仓库分类专员 & 极简数字员工**：新增 `src/agents/github-organizer.ts` 与 `GitHubOrganizerModal.vue`（不经 Jev，直连大模型读取本地 Star 缓存生成归类/建夹/迁移提案并支持逐条审批与撤销），同步精简 `EmployeesPanel.vue` 卡片与配置抽屉。
- **前端统一化、基础设施收敛与单体 Service 瘦身（v1.0.34）**：
  - **收藏夹与 Star 一致体验**：新增 `src/sdk/collections.ts`（`PrefetchBuffer`、`CancellableWriteQueue`、`ShortTtlTombstoneMap`、`runOptimisticUndoableRemoval`），B 站收藏夹与 GitHub Star 统一接入下一页预取缓冲池 + 0ms 乐观删除/补位 + 排队期零请求撤销还原 + `BatchActionBar`。
  - **共享 UI 与工具收敛**：`useViewportGridPageSize` 迁入 `src/sdk/ui/`；移除 `BiliPaginationBar.vue` 包装层，全站 B 站 / GitHub 分页统一直接引用 `PaginationBar` 并规范样式类为 `.sdk-pagination` / `.sdk-page-*`；退役 `globals.ts` 全局 Toast 垫片，`stickers.service.ts` 改用 `sdk/notifications`；新增 `src/core/url-utils.ts`（`toHttpsUrl`）收敛跨模块 HTTPS URL 规范化；各模块进一步收敛至 `storage-repo.ts`（含 `watchLocalStorageKeys`）、`http-timeout.ts`（`deadlineSignal` / `fetchWithTimeout`）、`runtime-protocol.ts` 与 `ReadSessionSlot`。
  - **核心 Service 拆分**：`webdav.service.ts` 拆出 `webdav-shard-sync.ts`；`github.service.ts` 拆出 `github-star-ops.ts`；`bilibili.service.ts` 拆出 `bilibili-playback.ts`；`todoist-core.ts` 拆出 `todoist-timers.ts` 与 `todoist-workspace-loader.ts`（各主文件保持对外导出兼容）。
- **GitHub 免滚轮分页 & B 站 `@提及` 本地预览（v1.0.34）**：
  - `src/github/GitHubStarsBoard.vue`、`GitHubMyRepos.vue`、`GitHubSidebarFolders.vue` 与 `src/sdk/ui/useViewportGridPageSize.ts` 落地按视口高度自适应的 4 列免滚轮分页与 B 站同款金黄文件夹树。
  - `src/bilibili/rich-text.ts` 与 `BiliRichText.vue` 支持评论区 `@用户名` 点击直接呼出本地 `BiliUpPreview` 预览卡（无 `mid` 时降级链接）。

## 6. 验证、安全与待办

- 代码改动基线：运行 `npm test`（当前拥有 **629 项**离线自动化断言测试套件）、`npm run check`（`validate-locales.mjs`、`vue-tsc --noEmit` 与多入口生产编译）、`git diff --check`；按需 `node --check generated/background.js`。允许编写并运行隔离环境下的单元测试与契约断言。
- 浏览器、Broker、页面桥接、扩展刷新、部署和真实账号/数据操作必须另获授权。构建成功不等于界面、联网或部署验收。
- `chrome.storage.local`、localStorage、IndexedDB 不自动提供应用级加密；BYOK API Key 与 MCP 服务器凭据/头信息默认仅留在本机 `chrome.storage.local`（不纳入普通同步白名单），调用对应 API 或 MCP 服务时会发送到目标服务端点。不得承诺“所有秘密已加密、从不离开本机”。
- 不读取私密配置排查文案，不自动执行文档里的部署/初始化/上传命令。旧 QQ 原生宿主或 CLI 兼容接口残留不代表旧 UI 模块仍可用或允许调用。
- 历史台账中的构建失败、已部署、人工验收和“下一步”仅属于原时点；是否仍成立需要重查，不能恢复旧功能来消除文档矛盾。
