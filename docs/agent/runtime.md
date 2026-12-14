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
