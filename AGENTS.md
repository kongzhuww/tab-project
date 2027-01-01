# tab-project · 协作入口

桌面 Chromium MV3 扩展。以当前源码和 manifest 为准；不恢复退役模块，不削弱 CSP。保留他人改动；未经授权不提交、不发布。

## 所有任务
- 先确定范围。验收优先看 `git status --short`、`git diff HEAD --stat` 和未跟踪文件，再查变更符号、调用方及测试。按行读取，避免整仓扫描输出；日志只回传失败摘要和关键数字。
- 只用合成数据、隔离无头浏览器与模拟接口。未经许可不操作现有浏览器、个人目录、凭据、真实采集设备或外部付费/写入接口。代码、日志、输出与提交不得暴露 Token、Cookie、密钥、私有 IP 或个人路径。扩展本地存储不自动加密；BYOK/MCP 凭据仅在调用时交给目标端点。
- 代码交付执行 `node tools/toolbox/run.mjs verify --brief`，已包含 `npm run check`、`npm test` 及工作区/暂存区 diff 检查，不重复跑同一套；开发中用定向测试。发行与交接用同源 `release` 计划（见测试说明）。保留 REVIEW、跳过和未验证项，区分静态检查、浏览器实测与真实服务；交接只列范围、证据和下一步。

- 仅在获准委派 Pi 时，AI 按需用 `tools/pi-profiles/route`（见同目录 README），不要求用户选预设，不递归委派。

## 测试捷径
- `node tools/toolbox/run.mjs explain github` 查 Dock 模块；`architecture` 看新增风险。WARN 不阻塞。
- `node tools/toolbox/run.mjs affected [--files=相对路径] [--why] [--run]` 定向测，推荐范围不代替交付验收。开发看效果跑 `npm run ui:build:dev`（或 `ui:watch`）。

## 按任务选读（只查相关条目，不顺序通读）
- 功能、交互与默认值 → [产品判断](docs/agent/product.md)。默认做减法，沿用已有交互；未经要求不加界面或框架。开发工具不进产品；常驻入口、跨模块自动写入须确认。
- 入口、权限、原生桥、模块增删 → [运行边界](docs/agent/runtime.md)。权限以 `manifest.json`、Host 版本与合同以源码为准，不在入口重复维护。
- 业务定位 → 在 [模块映射](docs/agent/modules.md) 和 [专题索引](docs/MODULE_INDEX.md) 中只查目标模块。实验模块默认关闭，逐项启用。
- 新功能或重构 → [共享 SDK](docs/agent/sdk.md)，优先复用；视图 → 控制器 → 无 DOM 服务 → 存储。异步提交前复核活动状态与权限。
- 界面、图标 → [交互规范](docs/agent/ui.md)（必读七条规则，迁移时删旧覆盖）。
- [命名与注释](docs/agent/naming.md)：按职责命名，注释写原因。
- 持久化、迁移、同步 → [数据政策](docs/SYNC_DATA_POLICY.md)。必须分类；同步白名单只由 `BACKUP_MODULES` 生成。验证恢复、关联、附件、删除、冲突和离线往返。
- 测试、权限审计、发布 → 分别查 `docs/TESTING.md`、`docs/MANIFEST_PERMISSION_AUDIT.md`、`docs/EDGE_STORE_PUBLISH.md` 对应小节。
