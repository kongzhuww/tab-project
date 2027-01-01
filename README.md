<p align="center">
  <img src="assets/icon-128.png" alt="tab-project" width="80" height="80" />
</p>

<h1 align="center">TabProject</h1>

<p align="center"><strong>一个新标签页，一张自己的工作桌面。</strong><br>
在 Chrome 和 Edge 里，用已有的书签和搜索开始，按需添上任务、资料和音乐。</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="从 Chrome 网上应用店安装" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><img src="https://img.shields.io/badge/Microsoft_Edge-Install-0078D4?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="从 Microsoft Edge 商店安装" /></a>
</p>

<p align="center">
  <a href="README.en.md">English</a> · <strong>简体中文</strong> ·
  <a href="https://github.com/kongzhuww/tab-project/releases/latest">Release 下载</a> ·
  <a href="CHANGELOG.md">更新日志</a> ·
  <a href="#安装">安装指南</a> ·
  <a href="#开发">开发说明</a>
</p>

**从手动加载版切换到商店版？** 扩展 ID 可能不同，数据不会自动迁移。先导出备份，确认恢复成功后再停用旧版。

## 核心功能概览

**找回一个网页**：在搜索框里输入关键词，同时查找历史记录与书签。只想看书签时，用 `/bm` 缩小范围。

**整理常用网站**：授予书签权限后，直接在看板上拖放浏览器书签。这里的改动会反映在浏览器里，不用再维护一份收藏。

**布置首页**：在「插件市场 → 小组件」中选择「调整位置」，点选组件和空格即可移动。部分看板还能就地调整大小。

<details>
<summary><strong>把文章、提示词和图片放在手边</strong></summary>

在资料库保存文章和提示词模板，放大查看正文图片，或挂载本地表情包目录。资料支持本地存储与备份导出。

</details>

<details>
<summary><strong>整理 GitHub 仓库和 Todoist 任务</strong></summary>

- **GitHub**：按文件夹整理 Star，查看趋势和 README。公开浏览无需登录；管理个人仓库时可在设置中配置 GitHub Token。
- **Todoist**：配置 API Token 后，在今日或项目看板里排列任务、查看日历，也可以将任务与仓库关联。

</details>

<details>
<summary><strong>读订阅、看 B 站、听音乐</strong></summary>

- **AIHOT 与 RSS**：浏览近 24 小时或 7 天的精选资讯。添加自定义订阅时按需申请站点权限。
- **B 站**：搜索和浏览公开内容，或在同一浏览器登录后整理收藏、查看关注和连续播放收藏夹。
- **音乐**：塞壬唱片可直接播放；网易云需先在同一浏览器登录官网。两者使用独立队列。

</details>

<details>
<summary><strong>更换主题与工作区壁纸</strong></summary>

选择白天、夜晚或暖纸色主题，给不同工作区设置独立壁纸。支持静态图片、视频和网页壁纸，也可以关联本地 Steam 创意工坊目录或自定义目录。天气组件需要联网查询位置和气象数据。

</details>

<details>
<summary><strong>可选：AI 工作区与数字员工（实验性）</strong></summary>

新用户默认关闭。可连接云端或本地模型、配置 MCP 工具，或通过本机桥接调用 CLI。启用前请检查提供商、发送的数据、工具权限和计费方式。侧栏快捷键为 `Alt+W`，返回首页为 `Alt+H`。

</details>

### 可选云同步与隐私安全

使用私有 HTTPS WebDAV 目录（如坚果云或 Nextcloud）同步设置和资料。先在原设备上传，再在新设备下载。可预览差异并处理冲突。浏览器书签和 API 凭据需分别开启，默认不同步。

**同步密钥与文件保存在同一目录，不提供端到端保密。** 请限制目录访问权限。详见[隐私说明](PRIVACY.md)。

## 安装

### 推荐：通过官方应用商店安装（自动更新）

- **Google Chrome**：打开 [Chrome 网上应用店页面](https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj)，点击「添加至 Chrome」。
- **Microsoft Edge**：打开 [Microsoft Edge 加载项商店页面](https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco)，点击「获取」。

### 手动安装：使用 Release 打包产物

1. 下载 [GitHub Releases](https://github.com/kongzhuww/tab-project/releases) 中的 `tab-project-v版本号-extension.zip`，解压到独立目录。不要加载 GitHub 自动生成的源码包。
2. 打开 `chrome://extensions` 或 `edge://extensions`，开启「开发者模式」。
3. 点击「加载解压缩的扩展」，选择包含 `manifest.json` 的目录。在「设置 → 关于 → 检查更新」手动下载，或安装[可选更新助手](tools/zip-updater/README.md)后原地升级。未发布的本地构建可用 `npm run release:build` 生成。

**旧 ZIP 迁移**：新版 ZIP 使用固定 ID，与旧版可能不同。先备份数据、保留旧目录并停用旧扩展，再从新目录加载、恢复并重新授权。确认前不要卸载旧版。旧版与新版文件名格式相同，首次迁移不要覆盖旧目录。

### 从源码构建

```bash
git clone https://github.com/kongzhuww/tab-project.git
cd tab-project
npm ci
npm run check
```

构建完成后可直接在浏览器开发者模式加载仓库根目录，或运行 `npm run release:build` 生成隔离的发行包目录。测试与商店发布细节见 [测试说明](docs/TESTING.md) 与 [商店发布说明](docs/EDGE_STORE_PUBLISH.md)。

---

## 权限声明与数据隐私

本扩展严格遵循 **Chromium Manifest V3** 规范：**无任何统计埋点或第三方遥测上报服务器**，个人数据默认保留在浏览器本地（`chrome.storage.local` / IndexedDB / OPFS）。

| Manifest 权限 | 用途与必要性说明 |
| :--- | :--- |
| `storage` / `unlimitedStorage` | 在本地保存设置偏好、资料库、本地分组与缓存数据。 |
| `bookmarks` / `favicon` | 展示与整理浏览器原生书签及站点图标，并在 Web Worker 中执行本地检索。 |
| `tabs` / `activeTab` | 顶栏标签页管理器切换与定位已有工作区标签页。 |
| `cookies` | 在用户使用 B 站工作台交互时读取 `bili_jct` CSRF 校验字段；不使用隐藏账号凭证。 |
| `declarativeNetRequest` | 为扩展内部发起的 B 站音视频与图片请求补充合规的来源/Referer 头。 |
| `scripting` | 仅在用户主动触发（如 `Alt+W`、右键菜单或网页采图）时向普通网页注入覆盖式侧栏或采集脚本。 |
| `alarms` / `notifications` | 支持定时任务调度、后台同步节流与本地桌面通知。 |
| `downloads` | 用于导出配置文件备份、本地保存壁纸与用户主动触发的离线媒体下载。 |
| `nativeMessaging`（可选） | ZIP 版用户主动使用本机更新助手，或在 AI 工作区主动启用本机终端代理桥接（Pi / Claude Code / Codex / OpenCode / ACP）或本机 `stdio` MCP 工具宿主时按需申请。 |
| `debugger`（可选） | 仅在用户主动授权网页交互调试时按需申请。 |
| `optional_host_permissions` | 仅声明 Built-in 常用服务精确域名作为默认 `host_permissions`；自定义 AI 节点、WebDAV、RSS 订阅或网页预览等第三方域名按需向用户动态申请。 |
| `search` | 在新标签页执行通用网页搜索时调用 Chrome Search API，严格遵循浏览器默认搜索引擎。 |
| `offscreen` | 通过 MV3 Offscreen Document 在后台稳定宿主电台等连续音频播放。 |
| `contextMenus` / `clipboardWrite` | 提供快捷右键操作与一键复制链接/文章/字幕内容到剪贴板。 |

> 详情请参阅 [隐私说明 (PRIVACY.md)](PRIVACY.md)、[第三方服务与内容来源](THIRD-PARTY-SERVICES.md) 与 [权限审计文档](docs/MANIFEST_PERMISSION_AUDIT.md)。

---

## 反馈与更新

[报告问题](https://github.com/kongzhuww/tab-project/issues/new?template=bug_report.yml) · [功能建议](https://github.com/kongzhuww/tab-project/issues/new?template=feature_request.yml) · [使用交流](https://github.com/kongzhuww/tab-project/discussions) · [版本更新](https://github.com/kongzhuww/tab-project/releases)

反馈问题时请附上实际版本号、浏览器版本与复现步骤；截图前请先遮挡个人隐私，切勿公开 Token、Cookie 或密钥。

## 开发

TabProject 使用 Vue 3、TypeScript 和 Chromium Manifest V3。仓库版本见 [manifest.json](manifest.json)。评估一项交互是否值得增加时，先看[产品判断](docs/agent/product.md)。

[定位模块](docs/MODULE_INDEX.md) · [选择测试](docs/TESTING.md) · [浏览器与性能专项](tools/toolbox/README.md)

```bash
node tools/toolbox/run.mjs tests --module=github  # 查看模块测试示例
node tools/toolbox/run.mjs affected               # 按本地改动推荐测试，不执行
node tools/toolbox/run.mjs verify --brief         # 重新构建、全量测试及离线检查
```

只需执行某一步时，可单独运行：

```bash
npm test              # 运行离线回归与策略测试
npm run ui:watch      # 监听前端源码增量重编
npm run check         # 校验多语言、vue-tsc 类型检查并构建前端与后台脚本
npm run release:build # 生成纯净的隔离发布产物目录
```

主要目录结构：

```text
src/                 前端组件、统一 SDK (src/sdk/)、工作区与后台服务源码
native-host/         可选本机 AI CLI Native Messaging 宿主脚本
tests/               自动化单元测试与策略回归集
docs/                精简核心文档（模块索引、测试、权限审计与商店发布）
generated/           构建输出的静态产物（不跟踪进 Git）
manifest.json        Chromium MV3 扩展清单
```

### 浏览器自动化只读入口

在扩展自身的 `readonly.html` 页面调用 `window.TabProjectReadOnly`，无需依赖带哈希的内部构建文件。入口不挂载工作区、不自动请求数据，也不增加权限、本地服务或外部消息监听。

```js
TabProjectReadOnly.capabilities();
await TabProjectReadOnly.bilibili.searchVideos({ query: "视频关键词", limit: 5 });
await TabProjectReadOnly.bilibili.getVideo({ target: "BV号或完整视频链接" });
await TabProjectReadOnly.bilibili.getTranscript({ query: "视频关键词", author: "准确的 UP 主名称" });
await TabProjectReadOnly.bilibili.getTranscript({ target: "BV号或完整视频链接", language: "zh", format: "text" });
await TabProjectReadOnly.bilibili.getComments({ target: "BV号", page: 1, limit: 10, sort: "hot" });
await TabProjectReadOnly.bilibili.getReplies({ target: "BV号", rootId: "根评论ID", page: 1 });

// 仅在用户明确要求查询收藏夹时调用；不会扫描全部收藏夹。
await TabProjectReadOnly.bilibili.listFavoriteFolders({ page: 1, limit: 10 });
await TabProjectReadOnly.bilibili.listFavoriteVideos({ folderId: "123456", limit: 10 });
await TabProjectReadOnly.bilibili.searchFavoriteVideos({ folderId: "123456", query: "关键词" });
await TabProjectReadOnly.bilibili.resolveFavoriteFolder({ name: "学习", maxRequests: 3 });
// 仅在用户指定了这两个夹的搜索范围后调用：
await TabProjectReadOnly.bilibili.searchFavoriteFolders({ folderIds: ["123456", "234567"], query: "关键词", maxRequests: 5 });
// 从返回结果选定 bvid 后，可作为 getTranscript 的 target；多个结果不自动猜选。
await TabProjectReadOnly.github.searchRepositories({ query: "readonly api", limit: 5 });
await TabProjectReadOnly.github.getRepository({ repo: "owner/name" });
await TabProjectReadOnly.github.getReadme({ repo: "owner/name", ref: "main" });
await TabProjectReadOnly.github.listIssues({ repo: "owner/name", state: "open", kind: "all" });
await TabProjectReadOnly.github.getIssueOrPull({ repo: "owner/name", number: 42 });
await TabProjectReadOnly.github.listComments({ repo: "owner/name", number: 42, page: 1 });
await TabProjectReadOnly.github.searchIssues({ query: "repo:owner/name is:open is:issue" });
await TabProjectReadOnly.github.listReleases({ repo: "owner/name", page: 1 });
await TabProjectReadOnly.github.getLatestRelease({ repo: "owner/name" });
await TabProjectReadOnly.github.listCommits({ repo: "owner/name", ref: "main", page: 1 });
await TabProjectReadOnly.github.getFile({ repo: "owner/name", path: "README.md", ref: "main" });
await TabProjectReadOnly.github.getTrending({ period: "daily", limit: 10 });
await TabProjectReadOnly.github.listReviewComments({ repo: "owner/name", number: 42, limit: 10 });
await TabProjectReadOnly.github.listReviews({ repo: "owner/name", number: 42, limit: 5 });
await TabProjectReadOnly.github.getDiscussion({ repo: "owner/name", number: 42, kind: "pull_request" });
// 仅在用户明确要求对应账号数据时调用；需要扩展中配置的 Token：
await TabProjectReadOnly.github.listMyRepositories({ affiliation: "owner", visibility: "all" });
await TabProjectReadOnly.github.listMyStars({ limit: 10 });
await TabProjectReadOnly.github.checkStarred({ repo: "owner/name" });
await TabProjectReadOnly.github.listNotifications({ unreadOnly: true, participating: false });

// Todoist：同样仅在用户明确要求时读取账号数据。
await TabProjectReadOnly.todoist.listProjects({ limit: 10 });
await TabProjectReadOnly.todoist.listSections({ projectId: "项目ID" });
await TabProjectReadOnly.todoist.listTasks({ filter: "today | overdue", limit: 10 });
await TabProjectReadOnly.todoist.queryTasks({ projectName: "工作", sectionName: "等待", maxRequests: 5 });
await TabProjectReadOnly.todoist.getTask({ taskId: "任务ID" });
await TabProjectReadOnly.todoist.listLabels({ limit: 10 });
await TabProjectReadOnly.todoist.listComments({ taskId: "任务ID" });
```

API 版本为 `1`。搜索限定首批结果，多个候选返回 `AMBIGUOUS_MATCH` 及候选列表，不默认选第一条。字幕只读取平台现有轨道，不下载音频、不调用转录或付费服务。默认返回正文而非重复的正文与时间轴；`format: "cues"` 按需返回时间轴。`offset` 在正文模式按字符、时间轴模式按条数计；结果用 `complete`、`nextOffset`、`totalCharacters`、`lineCount` 明示范围。`language` 未指定时保留中文优先策略，显式指定的语言不可用时不会静默替换；`part` 或链接的 `p` 指定分P。

收藏字幕任务可用 `bilibili.getFavoriteTranscript`：指定 `folderId` 或准确 `folderName`，在该夹内用 `query` 找视频后仅读一份现有字幕。目录或视频不唯一时返回候选，未查完则停止；`maxRequests` 仅约束目录/视频选择请求，字幕底层读取另由同一总超时限制。续读使用返回的 `bilibili.getTranscript` 参数，不再次扫描收藏夹。

视频详情返回归一化信息和分P列表；评论与回复每次只读一页，`limit` 最大 20，`hasMore` / `nextPage` 明示后续范围，单条正文超过 2000 字符时显式标记截断。GitHub 只读方法复用 `github/api-client.ts` 的 GET 传输与已保存 Token；不会返回 Token，不提供 Star、评论发布或通知已读等写操作。`listComments` 读取 Issue/PR 普通讨论评论，不包含 PR 行内 review 评论；仓库、README、Issue/PR、Release 和 Commit 均受响应大小、分页和正文截断标记约束。`getFile` 只读取仓库内普通 UTF-8 文本文件，拒绝目录、API 明示的符号链接/子模块、二进制或超过 1 MiB 的文件（GitHub 可能在服务端把仓库内符号链接解析为文件）；`getTrending` 复用现有公开 Trending 读取，`sourceLabel` 标明官方榜单或 Search 兜底。

收藏夹查询属于显式个人数据读取：`listFavoriteFolders` 默认重新验证当前 B站会话，仅列出一页自己创建的收藏夹；指定正整数字符串 `ownerId` 时只读该用户对当前会话可见的创建列表，不读取订阅收藏夹、历史、稍后再看或插件本地分组。`listFavoriteVideos` / `searchFavoriteVideos` 必须指定正整数字符串 `folderId`；关键词由站内接口在该收藏夹内检索，不隐式跨夹扫描。不带关键词时 `folder.videoCount` 是平台报告的收藏夹数量；带关键词的响应可能复用该字段为过滤后的数量，因此搜索结果将它置为 `null`，不冒充整个收藏夹总数。`totalMatches: null` 表示未提供可信的搜索命中总数；以 `hasMore` / `nextPage` 为准，`pageLimitReached` 显示客户端页数上限。仅返回普通 BV 视频，番剧、缺失 BV 号和重复资源计入 `omittedResourceCount`；不自动读取匹配视频字幕，不修改收藏或账号缓存。

`resolveFavoriteFolder` 从目录第一页开始，支持规范化精确匹配或显式包含匹配；重名返回 `AMBIGUOUS_MATCH` 和候选，预算不足时即使只有一个候选也返回 `INCOMPLETE_SEARCH`，不擅自认定唯一或不存在。请求预算包括必要的当前账号查询。`searchFavoriteFolders` 必须显式列出 1–10 个不同 `folderIds`，总请求默认最多 5 次（硬上限 10），每夹默认 1 页（最多 3 页），结果默认最多 30 条（最多 100）。返回每夹的已查页、状态、`nextPage`，以及已查/未查/失败 ID、请求次数、`complete` 与停止原因；失败或超时保留已有结果并停止后续请求。某页结果被截断时，续读需重读该页。`complete` 只描述指定范围内的站内搜索，不代表所有收藏夹、不可见资源或全部类型均已搜索。

GitHub 账号接口不会在初始化、能力发现或普通仓库查询时自动读取个人数据，也不依赖 GitHub 网页 Cookie；缺少已保存 Token 返回 `NEED_SETUP`，不匿名兜底、不自动切换账号。`listMyRepositories` 默认只列自己拥有的仓库，可显式切换协作/组织范围，结果受 Token 可见性限制；`listMyStars` 只读不修改 Star。`listNotifications` 仅 GET，不标记已读、不跟随通知里的 API 链接；GitHub 此端点需要具备 `notifications` 或 `repo` scope 的 **classic PAT**，不支持 fine-grained PAT，不自动扩大权限。`listReviewComments` 读取 PR 行内评论，区别于 `listComments` 的普通讨论；正文截断显式标记，仅返回必要文件/行号/回复关系，不返回 diff hunk 或邮箱。

Todoist 只读入口仅在显式调用时读取已保存 Token，不导入现有工作区服务，不启动计时器、监听任务日期、清理旧缓存或写入存储。仅允许固定域名 `api.todoist.com/api/v1` 的白名单 GET，不重定向、不自动重试、不回退旧版或在筛选失败后读取全量任务。列表每次只读一页，默认 10、最多 20 条；`nextCursor` 必须保持同一账号、条件和 `limit` 原样续读，不能解码、持久化或当链接访问。`complete` 只表示没有后续页，不代表之前的页均已读。任务筛选如 `today` / `overdue` 使用 Todoist 服务端账号时间语义；可用项目/分区/父任务进一步收窄，`label` 与 `filter` 不能混用。分区必须指定 `projectId`，评论必须且只能指定 `taskId` 或 `projectId`。列表不返回完整任务描述，详情及评论有明确截断标记；附件仅返回 `hasAttachment`，不返回下载链接。不创建、完成、重开、修改或删除任务，不发布评论或更改标签。

常用任务优先用 `github.checkStarred({repo:"owner/name"})` 定点判断，而不是翻 Star 列表；204/404 分别表示当前 Token 可见范围内已星标/未报告星标，鉴权或网络错误不算未星标。`todoist.queryTasks` 在一次工具调用中完成精确名称定位与一页任务读取，支持项目/分区名称或对应 ID；总请求默认 5 次、最多 8 次，整个调用固定同一 Token 快照。分区重名返回候选 ID 与项目上下文，预算不足返回 `INCOMPLETE_SEARCH`，均不会读取候选任务或退回全库。分页用返回的 ID 化 `continuation` 原样续读，不能携带名称重做定位。

**本机直连工具（实验性）**：[`tools/pi-readonly/`](tools/pi-readonly/README.md) 提供极简 Pi `tab_read` / `tab_batch`，通过 Native Messaging Host 的认证本地 IPC 直达扩展后台，不起 shell、不操作 ego 页面。默认 `summary`，可选 `titles` / `status` / `full`，完整性、歧义、分页与错误不裁掉。用户在 `readonly-setup.html` 安装并显式启用，提供 Windows 与 macOS / Linux 的安装器（Linux 浏览器须另行验收）；浏览器与扩展仍须运行。未连接不自动启动浏览器，已启动平台请求由原方法超时收尾。安全边界及回退详见工具说明。

GitHub 回复优先分两步：用 `listNotifications({unreadOnly:false,participating:true,subjectTypes:["PullRequest","Issue"],excludeReasons:["ci_activity"]})` 的 `titles` 结果定位，再用 `getDiscussion` 读取选定 PR 的普通评论、review 总评和行内评论。通知过滤只覆盖当前页，不自动补页；空评论页不代表没人回复。聚合结果保留逐来源分页、未读取/失败状态和过滤计数，不声称是整个 PR 最新回复；只需总评时用 `listReviews`。参数与省输出建议见 [GitHub 回复读取](tools/pi-readonly/README.md#github-回复先定位再读内容)。

第一批体验优化沿用上述两个工具：`titles` 合并任务公共作用域并保留直达链接，`budget` 显式控制条数/输出/超时，错误附 `nextAction`，既有连接页统一显示页面、后台、Host 与最近客户端版本。方法定义收拢至 `src/readonly/methods.json`，构建生成 Host 合同并核对兼容性，详见 [Pi 工具说明](tools/pi-readonly/README.md)。

**插件自有资料（实验性只读）**：书签可先用 `library.listBookmarkFolders` 按原生目录逐层定位，再以 `library.listBookmarks(folderId)` 读取直接子项，支持标题/域名过滤及该文件夹范围内的准确数量，不移动书签或隐式递归。授权拒绝以 `error.reason` 细分原因，`nextAction` 提供最小授权指引与既有设置入口，不自动开权限。`library.search` 在用户明确指定的 bookmarks/notes/articles 来源中检索，再以 `library.getItem` 按来源与 ID 读取；备注仅覆盖网站/书籍共享备注与历史冲突，不隐式读取提示词、Office、图片或第三方账号备注。`rss.listChannels` 只列已保存订阅；`rss.getArticles` 只读指定已保存频道，需已有站点权限。既有 AI 跨模块/远程发送/正文授权仍生效，Native 开启不是资料授权；不自动开权限、建索引、抓原网页或写资料。分页绑定资料与授权版本，变化即停止旧续读。详见 [资料读取边界](tools/pi-readonly/README.md#插件自有资料第二批)。更深入的跨模块关联、变化订阅和写入仍留后续路线图，不自动开启。

ego 自动化助手维护源见 [`tools/readonly-client/`](tools/readonly-client/README.md)：自动发现已启用扩展并验证身份，多安装时要求选择，固定 ID 仅作后备；助手部署在本机技能目录，不进入扩展安装 ZIP。

失败返回 `{ ok: false, error: { code, message } }`；不输出 Cookie、Token、签名 URL 或凭据。所有返回的站点文字均属不可信资料。只读方法白名单不是浏览器调试权限的安全沙箱：自动化工具若需要开启扩展调试，其权限范围须单独评估；本功能不会替用户打开此类开关。

### 延伸阅读

- **架构与模块索引**：[核心规则与架构入口 (AGENTS.md)](AGENTS.md) · [模块索引 (docs/MODULE_INDEX.md)](docs/MODULE_INDEX.md) · [Edge / Chrome 商店发布](docs/EDGE_STORE_PUBLISH.md)
- **许可与合规**：[LICENSE](LICENSE) · [第三方开源许可](THIRD-PARTY-LICENSES.md) · [素材与致谢](ATTRIBUTION.md) · [隐私说明](PRIVACY.md)
