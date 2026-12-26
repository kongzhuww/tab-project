# Pi 本机只读工具

维护源：`index.ts`。仅注册 `tab_read` / `tab_batch`，底层直接用 Node `net` 访问当前用户配置的本地 IPC；不启动 shell、ego、浏览器或 MCP Server。注册阶段无凭据读取、连接、定时器或后台进程。连接在首个工具调用时建立，`session_shutdown` 关闭。

## Windows 部署

1. 构建并重新加载当前开发扩展。打开扩展自身 `readonly-setup.html`。
2. 下载并运行只读 Host 安装器。Host 绑定单个扩展 ID；IPC 配置位于当前用户 LocalAppData 下的 `tab-project-native-host/readonly/connection.json`。安装器关闭目录继承，只给当前用户及 SYSTEM 权限，随机密钥不输出。
3. 在设置页由用户点击「授权并启用 / 重新连接」。连接成功后可关闭设置页；原生端口维持 MV3 后台，无需任务页。
4. 部署前备份当前 Pi 扩展的 index。用 `tools/pi-readonly/deployment.mjs` 的纯函数 `preparePiReadOnlyDeployment(indexSource, clientSource)` 生成部署内容：将返回的 clientSource 按 clientFilename（内容哈希 `.mjs`）写入目标子目录，将 indexSource 写为该目录的 `index.ts`。只在部署时改 import，不改维护源；保留旧哈希文件供已加载会话/回退使用。Pi `/reload` 后加载。不要只覆盖固定名称 native-client.mjs：Node 原生 ESM 依赖可能在 Pi reload 后仍复用旧缓存，导致工具 schema 已更新但执行代码仍旧。
5. CLI 后备用 `node tools/readonly-client/tab.mjs capabilities`，可自建 `tab-read` shim（不改 PATH）。

## macOS / Linux 部署

1. 构建并重新加载开发扩展，打开 `readonly-setup.html`，下载只读 Host 安装器。按页面给出的 `sh '下载路径'` 命令运行；需要 Node.js >= 20，不需要 sudo，不创建监听端口或常驻服务。
2. 安装器将 Host 和转交浏览器 origin 参数的 runner 写入 `~/.tab-project-native-host/`，注册到已有的 Chromium 浏览器目录（含 ego lite）。只读配置位于 `readonly/connection.json`，目录 `0700`、文件 `0600`，socket 为同目录的 `read.sock`；密钥不打印。Host runner 使用 `umask 077`。
3. 同一扩展更新保留现有 endpoint / 密钥；发现其他扩展绑定、符号链接、错误归属、不安全权限或过长 socket 路径会拒绝，不自动换绑或放宽权限。请在浏览器关闭或断开只读连接后更新；安装完成再点击「授权并启用 / 重新连接」。
4. Pi 部署与上面的 Windows 第 4 步相同，使用内容寻址依赖；`/reload` 或新会话后运行 `diagnostics`。CLI 后备用 `node tools/readonly-client/tab.mjs diagnostics`。

macOS 支持实际安装和端到端验收；Linux 共用 POSIX 安装器，但须在目标 Linux 浏览器单独验收，不能由 Mac 结果推定。浏览器与扩展仍须运行；工具不自动启动浏览器，不在失败后重放平台请求。

## 用法与输出

```json
{"method":"diagnostics"}
{"method":"library.listBookmarkFolders","params":{"parentId":"0"},"view":"titles"}
{"method":"library.listBookmarks","params":{"folderId":"用户选中的文件夹ID","domain":"bilibili.com"},"view":"titles"}
{"method":"bilibili.getFavoriteTranscript","params":{"folderName":"用户指定的收藏夹名称","query":"用户指定的视频关键词"},"view":"full"}
{"method":"todoist.queryTasks","params":{"projectName":"工作","sectionName":"等待"},"view":"titles"}
{"method":"github.checkStarred","params":{"repo":"owner/name"},"view":"status"}
{"method":"capabilities","params":{"namespace":"todoist"}}
{"method":"help","params":{"method":"todoist.listTasks"}}
{"method":"todoist.listTasks","params":{"filter":"today"},"view":"titles","budget":{"maxItems":5,"maxChars":6000,"timeoutMs":15000}}
{"calls":[{"method":"todoist.listTasks","params":{"filter":"today"},"view":"titles"},{"method":"github.getRepository","params":{"repo":"octocat/Hello-World"},"view":"summary"}]}
```

- 默认 `summary`：保留相关内容、身份、必要状态/截止日期，不返回常规元数据。GitHub 回复保留作者、类型及创建/提交时间，通知保留更新时间，以免无法区分回复来源与先后。
- `titles`：保留标题、定位 ID 与安全直达链接。同页任务的公共项目/分区 ID 提到 `context`（已有 `resolvedScope` 时复用），单项不重复。移除空值、任务标签和重复的 `*Complete:true`；`*Complete:false`、父任务关系、重名候选 ID、续读条件仍保留。
- `status`：保留定位 ID、状态和完整性标记，去掉标题/正文。
- `full`：返回既有只读 API 的完整**已归一化**结果，不是原始平台响应，也不包含 Token。
- 所有视图都保留错误、歧义候选、分页、覆盖范围、不完整及投影裁剪标记。`summary` 是确定性字段投影，不是模型生成的语义摘要；需完整字幕/正文时选 `full` 并使用分页。
- `budget.maxItems` 为 1–20，仅用于声明 `limit` 的列表方法；首次请求不超过默认条数，显式 limit 不能超预算。带 cursor 时必须显式保持原 limit，冲突直接报错，不改页长或跳过内容。`budget.timeoutMs` 为 100–30000，仅收紧方法 deadline，不承诺取消能立即中断全部 fetch。
- `budget.maxRequests` 为 1–10，仅用于 help 声明 `maxRequests` 的编排方法，且受方法自身上限约束（如 queryTasks 最多 8）；不适用于所有平台方法。
- `budget.maxChars` 为 256–200000，按序列化 JSON 的 JavaScript 字符长度计，不是 token 数或 UTF-8 字节数。默认 summary 12000、titles/status 6000、full 200000。除已有显式字段裁剪外，整项过预算返回 `OUTPUT_LIMIT` 和调整建议，不自动追加请求、不静默删任务或游标；全文用 full 和显式预算/分页。
- 单项另有硬上限 256 KiB，批次最多 10 项、两项并发、结果预算 768 KiB；超限显式报错，不悄悄丢掉后声称完整。达到限流/平台拒绝后不再启动排队项。
- 取消/断开后停止排队项并丢弃后续回复；**已启动的平台请求仍由原方法自身的 15–30 秒超时结束**，当前不承诺立即中断所有底层请求。

## 一次调用的任务查询与诊断

- `todoist.queryTasks` 代替 AI 手动列项目→列分区→读任务：项目/分区可用名称或 ID；分区名称可直接从可见分区目录定位，不逐项目扇出读取任务。精确名称用 NFKC、大小写和空白规范化；同名返回候选，不猜。请求预算含目录/任务 API，至少保留一次给任务；目录不完整时不宣称唯一/不存在。整个调用固定同一 Token 快照，下一次独立调用会重新读取当前账号。目录/Token 可见性不等于全平台完整性。
- `github.checkStarred` 对完整 owner/name 发一次 GET，避免星标列表分页；404 只说明当前鉴权上下文未报告 Star，不证明可访问某个私有仓库。
- `diagnostics` 检查是否真正到达当前后台，返回代码版本、协议及方法数，不读取账号。设置页区分未启用、未授权、当前上下文 API 未就绪、Host 未安装/ID 被拒绝、配置不匹配、旧 Host 方法不兼容。API 暂时缺失不等于浏览器不支持。
- Host 连接时协商协议、方法清单与合同指纹 `contractId`；扩展新增方法后须更新 Host，再重新加载扩展。更新已有安装只需替换 Host 脚本，保留 IPC 配置/密钥及已授予权限；不要为了代码更新无谓轮换连接密钥。旧 Host 不兼容时 `HOST_UPDATE_REQUIRED`，不发送平台查询。
- 设置页 HTML 显式引用 multi-entry 构建提取的 `generated/readonly-setup.css`；仅 TS import CSS 不足以让此静态页面加载样式。页面主题仅使用既有 tokens；检查应包含真实计算样式和截图，不能以合成 DOM 冒充视觉验收。
- 设置页统一显示扩展版本、页面/后台代码与合同、已连接 Host 的版本与合同、协议、权限/启用状态，以及最近观察到的客户端自报版本和时间；“最近观察”不代表仍在线。加载、显式操作和切回页面时读取本地状态，不轮询平台。页面/后台不匹配引导重开/重载；Host 过期只引导更新 Host，不要求重新登录账号。
- 资料授权错误保留原 `error.code`，并以 `error.reason` 区分检索未启用、远程发送未允许、标题/摘要/正文范围不足、组件停用、浏览器书签/站点权限及授权版本变化。`nextAction` 给最小处理步骤和可用设置入口；AI 设置深链仅打开既有 MCP 授权面板，不自动授权。`diagnostics` 不检查或导出个人资料。
- `bilibili.getFavoriteTranscript` 将“指定收藏夹→找视频→读一份现有字幕”合为一次任务。`folderId` / `folderName` 二选一，必须给 `query`；名称需唯一，视频有多个候选时要求用户明确 `bvid`，不能取第一项。视频查询未查完、目录重名、权限/限流失败都停止，不自动读其他收藏夹、字幕或转录。`maxRequests` 仅限目录与视频选择 API 请求，`selection.requestsUsed` 明示计数；字幕是一次既有读取操作，内部可能访问元数据/轨道接口，受同一个总超时控制，不能把该预算误作字幕底层 GET 次数。字幕续读按返回 `continuation.method/params` 调用 `bilibili.getTranscript`，固定 BV、分P和语言，不重跑收藏夹选择。`selection.complete` 是定位覆盖，顶层 `complete/nextOffset` 是字幕本页完整性。
- 平台错误附 `nextAction`；重名要求选候选，目录未查完要求缩小范围，限流停止自动重试。本机错误区分配置/连接问题，不混淆平台 Token 和 IPC 认证。
- 直达链接只保留受信任站点的 HTTPS 页面地址，不返回凭据、签名下载或附件 URL。Todoist 分区回退项目页并标 `linkTarget:project`，评论回退所属任务/项目并标明目标。B站时间轴可带视频分P与秒级时间。
- IPC 配置缺失为 `NEED_SETUP`，配置损坏/不安全为 `CONFIG_INVALID`，系统访问拒绝为 `LOCAL_ACCESS_DENIED`；均不启动浏览器或另选账号。

## GitHub 回复：先定位，再读内容

不要把“通知”“普通评论”“review 总评”和“行内评论”混为一种数据：通知只是定位线索，不保证对应真人回复；空的普通评论列表也不能说明没人回复。

```json
{"method":"github.listNotifications","params":{"unreadOnly":false,"participating":true,"subjectTypes":["PullRequest","Issue"],"excludeReasons":["ci_activity"],"limit":10},"view":"titles"}
{"method":"github.getDiscussion","params":{"repo":"owner/name","number":42,"kind":"pull_request"},"view":"summary"}
{"method":"github.listReviews","params":{"repo":"owner/name","number":42,"limit":5},"view":"full"}
```

- 先用 `titles` 读少量通知，确认具体 Issue/PR 后再读内容；候选不明确先询问，不把每个仓库讨论都展开。不只看未读：用户可能已经在网页看过回复。
- 通知的 `subjectTypes` / `excludeReasons` 只过滤**当前上游页**，不会为凑满条数自动翻页。`scannedCount` / `filteredCount` 说明过滤量；即便 `notifications:[]`，也要检查 `hasMore/nextPage`。续页保持过滤条件与 limit；可选 `since` 使用 UTC ISO 时间，交给 GitHub 按更新时间筛选。不能据通知识别作者或过滤机器人，不跟随 subject API URL、不标记已读。
- `getDiscussion` 必须明确 `kind:issue|pull_request`。PR 默认读取 `conversation`（普通评论）、`review-summary`（总评）、`inline-review`（行内评论）各一页；Issue 只读普通评论。共享一次账号快照和总超时，不额外查账号或读取 PR 正文；每来源按时间正序取页，结果只在**已取页面内**按时间倒序排列，不冒充整个 PR 的最新回复。
- 默认每来源 `limit:5`，最多可能返回 15 条事件；`budget.maxItems` 约束的是**每来源页长**，不是合并后的全局上限。`maxRequests` 默认/最多 3，逐来源顺序读取；缩紧预算会保留 `status:not-read`，不会把未读来源当作空。仅需总评时用 `include:["review-summary"]` 或 `listReviews`，只发一次请求。
- `coverage` 分来源保留页码、下一页、状态、过滤量及错误；用 `include` 只选未完成来源，再以 `pages:{"review-summary":2}` 指定续页，保持 limit 和过滤条件。不自动扫描所有历史；第 2 页起不声称包含之前的页。
- `complete` 只说明本次所选类型都从第 1 页读到末页，**在机器人/作者过滤之前**的分页覆盖；不证明正文未裁剪，也不覆盖 `excludedTypes`。正文看 `bodyComplete/bodyCharacters` 和 `viewTruncated`，需要全文选 `full`；`getDiscussion.bodyMaxChars` 默认 1200、最多 4000，summary 还会投影到每条最多 500 字符。超过已有归一化上限的正文暂不支持完整续读，不声称 full 一定是全文。
- 默认按 API `user.type=Bot` 或 login 的 `[bot]` 后缀过滤机器人，保留未知作者；不靠措辞猜测是否 AI。`excludeBots:false` 可保留机器人；`excludeAuthor` 必须明确 login，不自动查询“我是谁”。
- review 总评独立保留 `state/submittedAt`，空正文的批准仍是有效事件；行内评论保留文件、行号、所属 review 和回复关系。紧凑视图去正文，但不丢作者、类型、时间、覆盖范围或错误。普通评论与行内评论接口也明确标注未覆盖总评。
- 部分来源失败保留已取得内容及逐来源错误；限流、鉴权、权限或超时后不启动后续来源，不自动重试。整项总超时可能只返回 TIMEOUT，不保证部分内容交付。GitHub Discussions 暂不在聚合读取范围，不能对其套用 Issue/PR 接口。

## 插件自有资料（第二批）

方法仅在用户明确要求本地资料时调用；不在普通聊天或代码任务中顺便读取。接口初始化、capabilities、help、diagnostics 不读来源。默认不重建统一索引、不读取 IndexedDB/文件句柄、不联网、不写用户数据，也不加载 Vue 工作区服务。

```json
{"method":"library.search","params":{"query":"项目关键词","sources":["bookmarks","notes","articles"]},"view":"titles","budget":{"maxItems":5}}
{"method":"library.getItem","params":{"source":"articles","id":"从结果取得的ID"},"view":"full"}
{"method":"rss.listChannels","params":{"limit":5},"view":"titles"}
{"method":"rss.getArticles","params":{"channelId":"从目录取得的ID","limit":5},"view":"summary"}
```

- 书签保留浏览器现有文件夹，不移动或重新分类。`library.listBookmarkFolders` 列 `parentId` 的直接子文件夹（默认根 `0`），用户选定目录后用 `library.listBookmarks(folderId)` 列直接书签。可选 `query` 匹配标题、`domain` 匹配该域名及子域名，二者为 AND。`totalMatches` 是这个文件夹直接子项的准确匹配数，不冒充全树统计；不递归，也不读取子文件夹内容。分页同样绑定范围、资料与授权 revision。
- `library.search` 必须明确 `sources`（1–3 个不同来源），默认只匹配规范化标题；`searchIn:content` 或 `includeExcerpt:true` 才会按正文搜索/返回摘要，且需要正文授权，摘要另需 snippet 授权。书签走原生 search/get/getChildren，不读历史或网页正文。`bookmarkFolderId` 只指该文件夹的直接子项，不隐式递归；`categoryId` 只约束文章来源。多个结果保留来源和 ID，不猜唯一，跨来源关联由 AI 在用户指定范围内完成。
- `notes` 仅指网站/书籍共享备注（含只读历史冲突备注），不是全平台所有备注。复用 site-assets 的完整网址身份、显式空值删除标记与旧备注冲突规则；不复活已清空备注。`articles` 只读已保存的剪藏文章，不读取提示词、Office、图片库或附件，不自动抓取原网页。
- 既有 AI 跨模块授权、标题/摘要/正文范围、远程发送限制与会话授权继续生效。Native IPC 不等于本地模型，目的地按 unknown 处理；缺授权返回 `AI_AUTH_REQUIRED/AI_SCOPE_REQUIRED`，用户在原 AI 设置处理，不由工具开启。文章组件被禁用也会阻止读取。读取前后重复核对，撤销会取消在途读取并拒绝发送旧结果。
- 元数据搜索默认每页10、最多20；`getItem` 正文按字符分页，默认4000、最多12000。想保留完整当页正文用 full；summary 的字段裁剪另有 viewTruncated 标记。续读把 `continuation` 原样用于同一方法。revision 绑定查询、范围、limit、授权及资料快照；变化返回 `STALE_READ`，不能悄悄拼接成旧快照。ID仅本安装稳定，不是跨设备身份。
- 每次只读指定来源的精确存储键，不扫描整个 storage。由于现有 Chrome storage 以整键读取，文章/共享备注搜索会在内存读取该来源的有界集合，不是存储层逐条读取；单键预检16 MiB、最多5000记录，备注与图片共键时也会被此上限阻止，**不会导出或下载图片**。不声称能在不读取整键的情况下检索大库。原生书签返回超过2 MiB也停止，建议指定文件夹。格式错误、重复ID或超限返回错误，不伪装成空库或查完。
- RSS目录只读取保存的订阅，无网络；无任意 URL 参数。`getArticles` 仅按目录 ID 读取一个已保存频道，已有站点权限才发一次 GET，credentials omit、redirect error、no-store、无自动重试/代理/跨频道扇出。不自动申请权限，拒绝本机/IP/非标准端口地址；这不是对 DNS 重绑定的完整防护声明。响应流式最多1 MiB、XML深度/条目数有上限，SAX拒绝DTD/外部实体。只取RSS/Atom条目摘要，不打开文章页面或下载附件。每次续页重新读取并核验revision，频道或feed变化时拒绝旧续读。
- 原网址含查询/片段、凭据、本机地址或不安全协议时省略链接并标 `linkOmitted`，不把去掉查询后的另一个网址伪称直达。RSS频道 ID为地址摘要，避免将私密feed参数发给AI；用户正文仍属于可能含敏感信息的不可信资料，不能承诺自动检测其中全部秘密。

## 方法定义维护

`src/readonly/methods.json` 是方法/schema、命名空间绑定、输出策略及公共 view/budget 约束的定义源。`node scripts/generate-readonly-contract.mjs` 生成 Host 白名单/合同和 `contract.generated.ts`，check/build 自动执行；`--check` 只检查是否过期。浏览器后备页的 `public-catalog.generated.ts` 同源生成参数发现信息，省略长 notes/returns；详细说明仍由 Native help 返回。后备页只在首次实际方法调用时 import 实现，不以立即动态加载绕过启动预算。平台实现留在业务模块，测试比对真实工厂的方法集合，不允许定义与门面一起漏方法却测试通过。新增方法不再手抄 Host 名单；不要直接改生成段。

## 安全边界与运维

Native Host IPC 有独立方法白名单，扩展 dispatcher 再验证一次；两者一致性有测试。IPC 不调用现有 Host 的 exec/MCP/agent_run。Host 原有浏览器→本机能力没有开放给 `tab_read`，但 Native Messaging 权限本身仍是宽权限，需用户评估。

随机 IPC 密钥只保存在当前用户受保护配置，不传给平台；平台 Token 留在扩展，按方法显式读取。同一 OS 用户下的恶意进程若能读取配置，仍可使用只读通道；这不是隔离同用户恶意程序的沙箱。Windows 命名管道本身使用 Node 默认权限，访问控制由不公开的随机端点/配置 ACL 与密钥双重约束，不声称有未实现的管道专用 DACL。

浏览器关闭、权限缺失、ID 不匹配、Host 退出均返回错误；不自动启动浏览器、不改账号、不退回 ego、不轮询重试。扩展/Host 更新后重新加载扩展并手动连接。关闭连接用设置页按钮；卸载本机 Host 可用 Windows 安装器 `-Uninstall` 或 POSIX 安装器 `--uninstall`（会同时移除该 Host 的其他原生桥功能，先确认是否仍使用）。Pi 回退可删除本机部署的该扩展目录后 `/reload`；旧 ego 只读入口仍保留。
