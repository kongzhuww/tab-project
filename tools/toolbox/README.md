# TabProject 开发工具箱

在仓库根目录使用项目现有 Node.js 环境和依赖。工具不进入扩展，不改源码，不需要登录。
仅在信任的本地仓库运行：测试会在 Node 中编译并执行当前工作区的 TS 和 Vue 函数。

## 测试导航与简报

在仓库根目录运行，命令名放在参数前。三条命令都支持 `--json`。

```powershell
node tools/toolbox/run.mjs tests
node tools/toolbox/run.mjs tests --module=github
node tools/toolbox/run.mjs affected
node tools/toolbox/run.mjs affected --run
node tools/toolbox/run.mjs verify --brief
```

- **tests** 只读取文件，不执行测试。统计的是文件数，不是用例数。按目录及文件名前缀分组，ai、aihot、todoist、home、build、virtual 等主题可与目录重叠。指定模块时展示文件路径和首个可识别的用例标题样例，非覆盖承诺。
- **affected** 默认取暂存、未暂存及未忽略的新文件。用 `--files=src/github/workspace-actions.ts`（可重复或逗号分隔）、`--staged`、`--base=HEAD~1` 三选一；base 比较指定提交到当前工作区，含未跟踪文件。只改变选择范围，解析和运行始终针对磁盘上的当前版本，暂存区有同文件的未暂存改动时尤其注意。
- **解释**：`--why` 显示每个测试的一条依据，`--json` 提供 paths、reasons、fallback、checks、manual 和 extended。direct 表示测试自身或直接源码引用（可能是静态断言），impacted 表示运行时反向依赖，contract 是保底分组或跨模块约束。仅对已核实的窄化场景把宽分组移到 extended；`--extended` 同时加入类型依赖和字面量懒加载链。共享协议、敏感存储、未知路径等回退全量并分别报告原因。
- **执行**：`--run` 仅跑选中的 Node 文件；`--checks` 运行列出的本地检查，两者可组合。构建、依赖生成物或浏览器的专项需手动执行。静态分析不能保证覆盖动态拼接、事件总线、模拟替换与运行时注册；定向验证不替代交付。
- **审计**：`affected --audit` 对当前 src 下 TS/Vue/CSS 逐文件模拟，`--json` 或 `--verbose` 看路径。noDirect 是 core、sdk、utils 中没有测试直接引用的文件，notSelectedBySource 是没有被单个源码的默认非全量方案选中的测试（可能只测工具或文档），均非覆盖率。delivery 同步汇报计数。
- **校准**：完整 verify 的 Node 测试失败时按测试入口文件与当时工作区推荐对照，见 JSON 的 test 步骤 calibration.outside。只列已识别的失败文件，不自动推断因果或更新规则；无可归属入口时给出 WARN。
- **explain <目录名或 Dock ID>**：静态读取 builtins 注册、loadView、模块内部同步导入和测试索引。按路径归类服务与状态，按组推荐测试，不执行模块。用 `--verbose` / `--json` 展开。
- **architecture**：扫描 src 的 TS、Vue、CSS。新增静态环边、SDK 指向 Dock 业务目录、同名组件、文件内 interval 创建多于清理、疑似未使用的命名导出、CSS 固定动效时长和超千行文件增长只报 WARN。按文件计数可能抵消；不追踪动态导入或跨文件清理，不据此自动删代码。基线 `tests/architecture/structure-baseline.json` 仅人工审查后修改，`--json` 含 metrics、details、warnings。已有核心隔离断言仍为硬约束，并使用解析后的静态/字面量动态导入目标检查目录边界；类型导入和已声明兼容桥另行区分。
- **verify --only=名称**：`check`、`build`、`typecheck`、`test`、`css`、`architecture`（含架构断言）、`dependencies`（npm ls --all --offline，非联网漏洞审计）、`chunks`（产物引用）、`bundle`（同步体积）。后两者需要已构建产物。
- **显式隔离浏览器**：先按下文设置 OFFICE_CHROMIUM_BIN，再运行 `verify --only=browser`（背包快捷键及 runtime 回归）、`verify --only=modules [--module=backpack] [--runs=5]` 或 `verify --only=startup [--runs=5]`。原始工具 JSON 在日志中；直接运行 `modules`、`startup` 等加 `--verbose` 看表格或 `--json` 取指标。
- **verify**（`--brief` 为默认精简输出的兼容别名）默认执行 `delivery` 计划：离线依赖、npm run check（重建 generated）、npm test、默认 Toolbox、races、generated、bundle、delivery、chunks 和两种 git diff --check。构建失败显式跳过依赖它的步骤，独立检查继续。不会自动安装、暂存、提交或启动浏览器。
- **验证计划**：`tools/toolbox/verification-plan.mjs` 是唯一完整步骤清单。`verify --profile=dev` 只跑依赖、类型、测试和 diff，不作为构建交付；`--profile=delivery` 是默认；`--profile=release` 在 delivery 上增加隔离发行重建，不复用开发产物冒充发行验收。`--profile` 与 `--only` 互斥。
- **精简回执**：verify 和 verify:all 保留 `PASS / WARN / REVIEW / FAIL`、步骤计数、待复核与跳过数量；待复核项和失败项列摘要及日志。affected --run 也保留测试计数、跳过/TODO 与 REVIEW。WARN 不阻塞；REVIEW 不等于全部验收，不能报告成无条件成功。`--verbose` 展开，`--json` 保留结构化状态。
- **交接验证**：`npm run --silent verify:all` 通过同一执行器运行 `release` 计划，并额外保存指纹与 `.ai/` 交接文件；传 `-- --json` 或 `-- --verbose` 详查。不上传；设置 OFFICE_CHROMIUM_BIN 或传 --with-browser 才请求隔离浏览器验证。
- **日志**：verify、verify:all 与 affected --run 的运行输出保存在已忽略的 tools/toolbox/reports/ 下，按时间和进程分目录。仅保留在本地，按需清理。REVIEW 需人工复核但不改变退出码；检查失败返回 1，参数错误返回 2。未跟踪文件不在 git diff --check 范围内。

## 提交与构建验收

```powershell
node tools/toolbox/run.mjs delivery
node tools/toolbox/run.mjs generated --json
```

- `delivery`：只读统计 Git 暂存、未暂存和未跟踪路径（可重叠）；未纳入索引的改动标记 review，不自动暂存。检查 Office 编辑器和 Awesome 的已知退役入口，以及中英文 README、AGENTS.md、模块索引、测试说明、docs/agent/ 与 SDK 当前契约中的 Markdown 相对链接、显式仓库文件路径和根目录 HTML/JSON/Markdown 文件名。跳过代码块示例、外部链接、目录和通配符；生成产物由 chunks 检查，不验证任意缩写文件名或链接锚点，不是完整依赖分析。
- `generated`：先执行项目构建。对照 build-info.json 核对 chunks/ 和 assets/，额外文件可能是上一代保留资源，只提示复核。再在独立临时目录执行真实清理脚本，验证相对路径引用及 CSS 缺失资源保护，不清理当前构建。失败返回 1；合成用例失败不代表线上已出现故障。
- 两项均为显式命令，不改变默认套件。review 不影响退出码，自动化可读取 JSON 的 results[].metrics.review。

## 快速使用

```powershell
node tools/toolbox/run.mjs
node tools/toolbox/run.mjs interaction
node tools/toolbox/run.mjs virtual
node tools/toolbox/run.mjs batch --json
```

默认 `all` 只跑以上三个源码套件，无需构建、浏览器或网络。每项独立报告，失败不阻断其他检查。

- **interaction**：通过 Vue 编译器和 TypeScript AST 提取背包、表情图库的真实键盘函数，注入合成结果集和选择 SDK。覆盖 Ctrl/Cmd+A、空结果、输入框、修饰键、跨区域让行和框选。手动推进动画帧，检查松手、失焦和取消后的状态。函数级测试不覆盖 DOM 事件路由。
- **virtual**：用固定 900×600 视口和一万项数据，比较拖拽前后的虚拟网格索引数，检查拖拽载荷和边缘滚动清理。这里不是实测 DOM 数量或 FPS。
- **batch**：用实际表情控制器、批量处理函数和组件动作，模拟成功、部分失败、异常、忙碌、非活动和没有处理器。没有明确执行结果时不得清空选择或声称成功。不会接触图库或文件系统中的用户数据。

## 构建和浏览器检查（显式运行）

```powershell
npm run check
node tools/toolbox/run.mjs bundle
$env:OFFICE_CHROMIUM_BIN = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
node tools/toolbox/run.mjs browser
node tools/toolbox/run.mjs startup --runs=5 --verbose
```

按实际安装位置指定支持加载未打包扩展的 Chromium。仅使用仓库的隔离无头浏览器工具和临时配置，不附加到日常浏览器。构建过期会导致这些检查反映旧代码。

- **bundle**：复用 `scripts/audit-startup.mjs`，统计同步 JS/CSS/gzip 字节数并校验入口与隔离规则，不设固定首屏体积预算告警；`--verbose` 输出字节数，不代表加载耗时。
- **browser**：独立临时 MV3 扩展中放入 3 条合成提示词，启动首页并打开背包。搜索命中 2 条后用 CDP 发送鼠标和按键，检查输入框文字全选和结果条目全选。另用临时 GitHub 页验证旧 repos 会话回到 Star、保留新建收藏夹入口和首页选仓库入口；不代表真实账号或表情图库验收。
- **startup**：计时和瀑布图共用 `scripts/lib/startup-pages.mjs` 的 6 个实际页面；GitHub 和 AI HOT 改由 modules 检查。`npm run --silent benchmark:startup -- --json` 或 `npm run --silent profile:startup -- --verbose` 查看原始指标。复用 `scripts/benchmark-startup.mjs`；默认 5 轮，允许 1–20 轮。DCL、FCP 等为页面指标，不是模块可交互时间。单轮仅用于验证工具可运行，正式比较建议同机同版本串行运行 20 轮。

## 模块交互测速与内存复验

先按上节构建并设置 `OFFICE_CHROMIUM_BIN`，再串行执行：

```powershell
node tools/toolbox/run.mjs modules
node tools/toolbox/run.mjs modules --module=backpack --runs=20 --json
node tools/toolbox/run.mjs memory
node tools/toolbox/run.mjs memory --module=backpack --runs=50 --json
```

模块 ID：`backpack`、`todoist`、`music`、`siren`、`multica`、`home-aihot`、`daily-bilibili`、`card-github`、`settings`、`stickers`。图库通过资料库侧栏进入；AI HOT 在首页卡片切换 24h → 7d → 24h（兼容旧参数 daily-aihot，切换耗时不可与原全屏打开耗时比较）；其他入口在 Dock。覆盖这些工作区，不覆盖所有首页小组件。每个模块使用同一临时浏览器内的新标签页，共享临时存储和资源缓存。模块失败会单独报告并继续下一项。未连接第三方账号、真实图库、外部 API 或音频设备。

- **modules**：页面初始化后触发入口 click，按动画帧等待目标控件有布局、可见、未禁用、中心可命中且能够获得焦点。检测窗口渲染错误。窗口用关闭按钮，卡片返回主页，图库切回提示词。首开 `firstMs` 是本页首次打开，并非进程冷启动；其后重开 1–20 次（默认 5），输出中位数，至少 5 次时输出 P95。不是远程内容完成时间，不代表所有控件均可用。页面预热、关闭和冷却不计入打开时间。小于一帧的差异不宜解读为改进。
- **memory**：每页先预热 3 次，然后再开关 2–100 次（默认 10）。在预热结束、进行一半和结束时，等待后台清理并通过 CDP 请求 GC，采集整页 JS 堆、节点、事件监听器、文档、当前 DOM 元素，以及存活的 IndexedDB 数据库与打开请求 JS 对象数。对象计数不等于未关闭连接数；检查后释放调试句柄。不读取记录。表格显示增量，JSON 含原始三点。
- **REVIEW**：若两段均上升且总增量达到下列任一阈值，输出 `metrics.review` 并提示复核：堆 1024 KiB、节点 120、监听器 25、文档 2、元素 30、数据库或打开请求 2。仅为调查线索，可能包含框架缓存或页面异步任务，不直接判泄漏、不单独导致非零退出。用同一模块增加轮数复验，不要将整页内存称作单个组件的占用。
- **FAIL**：控制不可用、渲染错误、未能关闭或采样失败等。不要用 0 毫秒代替失败测量。要增加模块，在 `workspaces.mjs` 中登记入口、窗口、业务控件和关闭路径；优先选择不触发外部副作用的控件。

## 跨标签、参数竞态与稳定性

```powershell
node tools/toolbox/run.mjs races
node tools/toolbox/run.mjs multitabs
node tools/toolbox/run.mjs multitabs --tabs=15 --seconds=30 --json
node tools/toolbox/run.mjs soak --module=backpack --seconds=600 --json
```

- **races**：独立的 Node 行为测试，不需构建或浏览器。使用当前源码和模拟 fetch，先挂起第一份结果，再发出第二次调用。检查换城市后使用的天气数据、AI HOT 同条数合并及不同条数响应完整性。隔离本地存储、锁与广播，专测单页面同时在途的调用。不同于跨标签同参数测试，须单独运行，失败时检查协调器的请求参数和取消语义。
- **multitabs**：先按上节构建和设置浏览器。默认分 1、5、15 页三组，或 `--tabs=1|5|15` 单组。每组使用新的临时配置。
  1. 并发请求：用 esbuild 将实际 AI HOT 快讯和天气后台刷新函数放进测试扩展页，模拟 fetch 响应；跨页共享真实 Chrome 存储、Web Locks 和 BroadcastChannel。每页都必须拿到预期内容，冷缓存的快讯、地理编码、预报各应调用一次，热缓存不应多调用。并非真实网络流量、闹钟调度或 Service Worker 生命周期测试。
  2. 后台活动：清掉测试响应，关闭测试页，打开同等数量的实际新标签页。最后一个页面就绪后等待 1.2 秒，再观察 `--seconds` 秒（1 到 3600，默认 5）。统计 Long Tasks API 的长任务和 CDP 所见的外网请求尝试；测试浏览器拦截外网，不能当作成功请求数。hidden 仅统计全程隐藏且未切换的页面，数量异常提示 REVIEW。没有长任务不代表 CPU 零占用。两阶段数据不能相互替代。
- **soak**：使用构建产物和隔离浏览器，默认仅测 backpack，可用 `--module` 选择一个模块。预热 3 轮后，按实际时间反复开关，轮间至少 5 秒，默认 60 秒，可用 `--seconds` 指定 10 秒至 6 小时。每轮确认可交互且能关闭，监测未捕获异常。分 2–60 段记录 GC 后资源，JSON 的 `metrics.timeline` 保留完整采样序列；REVIEW 使用初始、中间、末尾三点。耗时还包括浏览器启动、预热和最后一次 GC，不是持续保持窗口打开的测试。长测请保持机器唤醒、独占执行。失败或中断不会覆盖已有基准。

## 自动化和比较

```powershell
node tools/toolbox/run.mjs bundle --save
node tools/toolbox/run.mjs bundle --compare --json
```

`--save` 仅在全部通过时覆盖本套件的 `reports/<suite>[.<module或tabs>].baseline.json`（Git 已忽略）。
`--compare` 对照同套件基准，列出共有数值指标变化；正数表示增加，不自动判定退化。
对比要求套件、测试项、浏览器版本、轮数和采样秒数一致（如适用）。单模块、单标签规模和全套件分开保存。只比较共有顶层数值，不对时间序列做逐点比较。两种参数不能同时使用。
`--json` 将单个 JSON 对象写入标准输出。退出码 0 = 全通过，1 = 有检查失败（含缺少构建或浏览器），2 = 参数、基准或运行器错误。
若需新增检查，在相应套件中调用 `check(name, fn)`；函数抛错表示失败，返回值为可选的指标对象。不要用源码字符串存在代替行为断言。
