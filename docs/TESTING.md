# 测试与回归验证

## 按改动选测试（先读到下一节即可）

在仓库根目录运行。先按改动选一行，找不到再搜索测试名。目录均相对 `tests/`。

- 查分组：`node tools/toolbox/run.mjs tests`，加 `--module=build` 只看一个主题。
- 查本地改动：`node tools/toolbox/run.mjs affected`，用 `--files=相对路径`、`--staged` 或 `--base=HEAD~1` 限定范围，`--why` 看理由。`--run` 跑推荐的 Node 测试，`--checks` 跑建议的本地检查。范围只影响选择，不切换工作区；审计与失败对照见 [工具箱说明](../tools/toolbox/README.md)。
- 交付摘要：`node tools/toolbox/run.mjs verify --brief`（默认 delivery 计划，会重新构建；专项浏览器验收另跑）。验证计划统一定义在 `tools/toolbox/verification-plan.mjs`；`npm run verify:all` 是其 release 超集，增加隔离发行重建与指纹交接，不另维护检查清单。

| 改动 | 优先查找 | 需要时补跑 Toolbox |
|---|---|---|
| 资料库、图库、框选、虚拟滚动 | `backpack/`、`stickers/`、`sdk/virtual-sdk.test.mjs` | `interaction`、`virtual`、`batch` |
| 书签、GitHub、B站、音乐、壁纸 | `bookmarks/`、`github/`、`bilibili/`、`music/`、`wallpaper/` | `modules` |
| WebDAV、备份、恢复、权限 | `sync/`、`storage/`、`security/`；旧表格兼容看 `architecture/office-documents.test.mjs` | 不以性能检查代替数据验证 |
| 侧栏、快捷键、并发、多标签 | `runtime/`；共用控件看 `sdk/` | `races`、`multitabs` |
| AI、AI HOT、Todoist、首页 | `architecture/` 中搜 ai、model、todoist、dock、hero、widget；Todoist 只读入口看 `todoist/`；侧栏另查 `runtime/` | `modules`、`memory` |
| 构建、发布、国际化 | `architecture/` 中搜 generated、release、i18n | `generated`、`delivery` |

```powershell
# 只列候选文件，再看测试标题；不用读完整测试目录
rg -l -i 'cleanGenerated|clean-generated' tests -g '*.test.mjs'
rg -n '^test\(' tests/architecture/clean-generated.test.mjs
node --test tests/architecture/clean-generated.test.mjs
node --test "tests/backpack/*.test.mjs"
node tools/toolbox/run.mjs generated
```

- `npm test` 默认静默成功用例和日志，无警告时只回一行 `OK`（`npm test --silent` 可省去 npm 标题）；失败才输出用例位置、断言及失败文件的日志上下文，失败/取消仍返回非零。需要完整过程用 `npm test -- --verbose`，显式 `--test-reporter=tap` / `junit` 等保持原样（Toolbox 的结构化消费不受影响）。需要跳过与 TODO 统计时设置 `TAB_TEST_COUNTS=1`；零匹配或全部跳过不报 OK。
- 定向用 `node --test`；`npm test` 会追加全量文件。开发可用 `verify --profile=dev` 只做依赖、类型、测试与 diff；交付按 AGENTS.md 跑 delivery 计划，保留 REVIEW、跳过计数和失败摘要，不在完整计划之后重复执行同一检查。
- 构建产物或浏览器检查先跑 `npm run check`。Toolbox 的前置条件、隔离方式与参数见 [工具箱说明](../tools/toolbox/README.md)；默认命令不包含所有专项。
- 新测试按主要职责归类，行为写进测试标题。仅特殊前置条件、真实服务边界或跨模块流程需要补文档，不维护逐文件清单。

## 性能与跨模块验收

- 目录与任务式读取：`node --test tests/readonly/bookmark-folders-and-guidance.test.mjs tests/bilibili/readonly-favorite-transcript.test.mjs`。合成目录覆盖原文件夹只读发现、直接子项域名/标题计数、revision 续页、细分拒绝原因与设置深链；合成收藏覆盖重名/多候选/未查完即停止、全局选择预算、取消及固定 BV/分P/语言的字幕续读，不读取真实账号。设置深链只打开既有 MCP 面板，不代开授权；真实浏览器须另验。
- 插件资料只读：`node --test tests/readonly/local-resources.test.mjs tests/readonly/resource-runtime.test.mjs tests/readonly/local-native-ipc.test.mjs`。仅合成资料/临时IPC，覆盖明确来源、共享备注清空/历史冲突、AI范围/远程发送/组件禁用/撤销、书签与RSS站点权限、revision续页拒绝、流式/XML限制和无写入。运行中不读取真实资料，不把本机IPC误当仅本机模型。
- POSIX 只读安装：`node --test tests/readonly/posix-install.test.mjs`，仅在隔离 HOME 中执行生成的安装器；覆盖配置权限、更新保留密钥、绑定冲突/符号链接/长 socket 路径拒绝、runner 参数与路径转义、真实 Host 握手和重连，不读取真实账号。Mac 临时 socket 测试使用短路径以避开系统默认临时目录的长度限制；Linux 浏览器须另行实测。
- 只读任务入口：`node --test tests/readonly/*.test.mjs`。`compact-contract.test.mjs` 验证单一方法源/实际工厂/Host 生成物一致、titles 瘦身、链接去敏、预算预检和错误引导；`version-state.test.mjs` 用合成 DOM/权限与 Native 帧验证状态页和版本诊断，不接管真实浏览器或读取个人账号。`native-ipc` / `native-stdio-handshake` 使用临时配置验证真实进程/IPC，不读取既有 IPC 密钥。DOM 测试与静态主题检查不等于浏览器视觉验收。
- `WARN` 不阻塞 CI：CSS 的 !important、裸色值及结构增量线索。语法、缺失资源、禁用依赖、既有隔离规则和测试断言仍阻塞。用 `node tools/toolbox/run.mjs architecture --json` 查结构差异；`verify --verbose` 查分项日志。
- `npm run check` 后执行 `npm run audit:startup`，或 `npm run audit:startup -- --json` 查看各入口体积统计与最大的静态依赖。发布构建会校验实际扩展目录的 HTML、同步 ES 导入、入口样式及禁用急切导入；不设固定首屏 KiB 预算告警。静态字节数不等于实测耗时或内存，动态导入、运行时请求、媒体和内联脚本不计入。
- `node --test tests/runtime/runtime-races.test.mjs` 验证书签失效、播放队列补全及按前缀读取的一致性。

## 跨端同步与历史数据兼容验收

书签跨端恢复：先运行 `npm run check`，将环境变量 `OFFICE_CHROMIUM_BIN` 指向 Chromium 或 Edge 可执行文件，再运行 `node scripts/test-bookmark-sync-browser.mjs`。脚本使用两个临时 MV3 配置、模拟 WebDAV 和合成书签，不需要在真实设备上上传。先验证直接下载 V1 会被拒绝且本机内容不变，再由另一配置上传升级，使用实际加密的 V2 数据验证分组顺序、选中分组、书本封面、备注、槽位、本机归档和刷新恢复。`tests/sync/webdav-library-sync.test.mjs` 另行覆盖资料库的内存 WebDAV 往返、无序快照拦截与重复同步。

权限、超时与分片隔离回归：`node --test tests/runtime/module-runtime-guards.test.mjs tests/architecture/architecture-prototypes.test.mjs`。

历史表格数据兼容与 WebDAV 同步边界：运行 `node --test tests/architecture/office-documents.test.mjs` 验证历史表格 Schema 校验、本地写锁冲突保护及模拟 WebDAV 同步。不会连接日用浏览器或真实 WebDAV。

## 现行规则

允许分层引入离线断言和隔离无头 E2E；不得使用日常浏览器资料、真实凭据或云端写入作默认验证。历史测试记录不代表当前版本已验收。

## 当前命令

```sh
npm test
npm run check
git diff --check
```

- `npm test`：Node 内置 test runner（Node 22.13+），通过 `scripts/run-tests.mjs` 递归发现 `tests/**/*.test.mjs` 下的离线自动化测试（数量以实际运行输出为准，避免新增测试后文档数字失真），使用已安装的项目依赖，部分用例需要 Vue、TypeScript 或 esbuild；测试运行器本身无需独立框架。覆盖发行策略、国际化、UI 统一契约（`tests/sdk/ui-unification.test.mjs`、`tests/architecture/unified-ai-workspace.test.mjs`）、多提供商模型中心与双传输 MCP 中心（`tests/architecture/model-registry-and-mcp.test.mjs`）、SVG 图标库（`tests/sdk/icon-asset-library.test.mjs`）、Manifest 权限与主机边界（`tests/security/manifest-permissions.test.mjs`）、存储/WebDAV 同步、核心状态机（FSM）、AI 工作区/定时调度/数字员工、书签与桌面整理专员及 GitHub 仓库分类专员（`tests/github/github-organizer.test.mjs`）等。部分测试使用 Node 内置 `stripTypeScriptTypes`（可能输出实验性 API 警告）。CI 与 Release 工作流在安装项目依赖后执行；离线执行不代表可以缺少这些依赖。
- `npm run check`：类型检查使用 `tsconfig.ui.json` 的增量缓存；疑似缓存问题用 `npm run ui:typecheck:full` 关闭增量复核，不放宽 strict 或跳过类型检查。先校验所有 `_locales` 中解析后的扩展名称（最多 75 字符）和简介（最多 132 字符），再执行 TypeScript 检查及 Vite/后台构建，不冒充功能测试。隔离发行构建也包含该校验脚本。
- `npm run release:build`：按需验证隔离发行构建，生成本地副本，不上传或发布。

## 已覆盖：发行策略

`tests/architecture/release-policy.test.mjs` 从 `.github/workflows/release.yml` 的标记区提取并执行实际内联校验，使用受控文件系统、ZIP manifest 读取结果及 GitHub API 响应；没有真实 Token、外网请求或发行操作。真实 SHA256 运算保留。

覆盖新发行、普通/注解 Tag、手动触发版本推导、已有发行/草稿/预发布拒绝、鉴权/限流/服务异常、网络失败、异常响应、版本与 Tag 不一致、缺少或多余附件、非普通文件、ZIP 哈希损坏、校验和路径越界、多校验项、构建来源不匹配、manifest 格式/版本不匹配、缺少或移动 Tag、注解链有界处理。另检查工作流不含覆盖/编辑/删除旧发行、写权限任务不检出源码或安装依赖、Latest 参数及 CI/Release 测试入口。

工作流结构检查是针对关键契约的文本检查，并非完整 YAML 语义校验。可在后续维护中补充 YAML/Actions 专用静态检查，不以当前断言声称覆盖任意等价写法或所有工作流错误。

## 已覆盖：国际化局部回归

`tests/architecture/i18n.test.mjs` 在隔离 VM 中执行去除类型和导入后的真实 i18n 实现，Vue ref、浏览器存储和 document 使用虚构对象，不访问真实浏览器或个人数据。覆盖中英文键及占位符一致性、Manifest 简介长度边界、字面插值、初始语言与 HTML lang、本机缓存、扩展存储恢复、跨页面通知无回写、迟到恢复保护、连续切换、非法值和存储失败。另有针对已修 UI 调用点的静态契约检查，不等同于组件渲染或浏览器交互测试。

当前仅接入部分界面；设置提示明确说明仍有中文区域。已打开页面的响应式翻译和轮盘管理操作随语言更新；已经生成的通知、用户网站名称及未接入翻译的模块不自动重译。跨页模拟测试通过不等于 Edge/Chrome 实机验收。

## 设备状态隔离

`node --test tests/sync/sync-device-state.test.mjs tests/sync/webdav-coverage-p0.test.mjs tests/sync/webdav-recent-settings.test.mjs tests/sync/webdav-github-change.test.mjs` 覆盖平台缓存与设备状态排除、恢复旧备份、分组折叠不触发同步、旧清单摘要核对、RSS 和音乐收藏，以及 Todoist 提醒本机去重。

## 书签树 V2

`node --test tests/bookmarks/bookmark-tree.test.mjs tests/bookmarks/bookmark-books.test.mjs tests/sync/webdav-library-sync.test.mjs` 使用独立浏览器树、内存 WebDAV 与合成书籍，验证 V1 升级、并发修改、重名路径、重复 URL、跨根移动、改名、混排、反向提交、重复合并、冲突、图片和格子绑定。真机需另外确认两端浏览器的书签根、移动索引语义、配额及浏览器自带同步的影响。

## 已覆盖：资料库 WebDAV 同步

`tests/sync/webdav-library-sync.test.mjs` 使用合成图片、内存 WebDAV 和 IndexedDB 事务 fixture，验证书籍备注/配图/格子位置与可移植 ID、图片索引/嵌套目录和原图往返、内容去重、损坏检测、加密格式迁移、附件失败不发布索引、同步关闭保留云端、恢复期间并发修改拒绝、事务回滚和壁纸不完整警告。fixture 不访问真实目录、凭据或云端；不等于 Chromium 真机的配额、授权或事务验收。同步策略、附件限制和后续开发检查表见 [SYNC_DATA_POLICY.md](SYNC_DATA_POLICY.md)。

## 已覆盖：网站与书籍共用素材

`tests/wallpaper/site-assets.test.mjs` 用合成数据验证网站预览/书籍/悬浮预览共用备注和截图、完整网址区分、旧备注冲突保留、删除标记不复活、单份截图与无书籍网站素材的可移植备份、跨页写锁/旧草稿保护、写入失败无假成功及截图类型/大小校验和压缩。剪贴板、文件选择器和看图界面的真实浏览器交互仍需独立验收。

## GitHub 同步差异预览与 Windows 回归

- `node --test tests/github/github-sync-preview.test.mjs`：仅使用合成快照，覆盖稳定分组 ID、账号隔离、层级/归属/排序、只读投影、Webhook 和备注值不泄露，以及 Vue 服务端渲染的双栏展示、HTML 转义和首屏条数限制。预览只描述本次检查的两端快照，不把独有记录推断为新增或删除。备注、卡片大小和其他偏好不展开原始值。每行使用简洁「提交」按钮；云端独有记录不通过该按钮删除，显示偏好暂不支持单条提交。
- `node --test tests/sync/webdav-github-change.test.mjs`：合成快照与内存 WebDAV 覆盖单条上传保留其他云端条目/本地草稿/大附件引用、加密、强 ETag、清单并发竞争、上传期间本地变动、响应丢失、未知字段及路径拦截、依赖分组校验、选中墓碑清理和不推进整份同步基准。先创建独立候选 GitHub 分域，再用清单 `If-Match` 发布，不覆盖旧清单正在引用的分域文件。WebDAV 仍传输整个 GitHub 配置文件，不是字节级差分；失败可能留下未引用候选文件，不自动删除。
- Windows 原生桥回归使用临时模拟 CLI 的 `.cmd` shim，不调用真实 AI 服务；覆盖命令引号和 Windows 反斜杠路径解析。MCP 临时目录异步清理允许子进程退出后释放目录句柄。源码契约测试归一化 CRLF，构建入口使用 `fileURLToPath` 解码路径。
- 上述服务端渲染和离线测试不等于真实浏览器交互、真实 WebDAV 或多设备验收。

## 未覆盖与下一步

- 未使用真实 GitHub 发布凭据或真实仓库创建/竞争/删除发行；未验证服务端不可变发行或 Tag 保护。
- ZIP 提取返回值由 fixture 提供，非真实 ZIP 解包集成测试；发布 shell 与 GitHub API 服务行为仍需独立受控集成验证。
- 当前测试套件以离线单测、静态契约与隔离状态机回归为主：第三方真实接口交互、跨平台真实文件系统授权及完整浏览器的视觉/交互验收仍须人工在浏览器中完成。
- 后续按优先级补齐独立隔离配置的无头 E2E 回归；不要先固化未经审计的宽权限或旧文档为“正确基线”。

- 新增测试优先验证纯 TS 模块、状态机或跨模块目录边界（借助 `tests/helpers/load-ts.mjs` 与 `tests/helpers/scan-source.mjs`），减少针对单文件 `.vue` 模板字面量或 CSS 切片的脆弱正则断言；小核心模块架构边界由 `tests/architecture/core-architecture-boundary.test.mjs` 守卫。

新增测试应记录目的、fixture 来源与边界，失败先定位，不为绿灯删除有效检查或硬编码用户私有数据。真实接口、浏览器、部署与商店审核仍分项报告。
