# tab-project

<p align="center">
  <img src="assets/icon-128.png" alt="tab-project" width="80" height="80" />
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="从 Chrome 网上应用店安装" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><img src="https://img.shields.io/badge/Microsoft_Edge-Install-0078D4?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="从 Microsoft Edge 商店安装" /></a>
</p>

<p align="center">
  <a href="README.en.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><strong>Chrome 商店安装</strong></a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><strong>Edge 商店安装</strong></a> ·
  <a href="https://github.com/kongzhuww/tab-project/releases/latest">Release 下载</a> ·
  <a href="CHANGELOG.md">更新日志</a> ·
  <a href="#安装">安装指南</a> ·
  <a href="#开发">开发说明</a>
</p>

`tab-project` 是面向 Chrome 和 Edge 的新标签页扩展，提供书签看板、搜索和可调整布局的首页小组件。它采用 Vue 3、TypeScript 和 Chromium Manifest V3。

仓库版本见 [manifest.json](manifest.json)，发布记录见 [更新日志](CHANGELOG.md)。

## 反馈与更新

[报告问题](https://github.com/kongzhuww/tab-project/issues/new?template=bug_report.yml) · [功能建议](https://github.com/kongzhuww/tab-project/issues/new?template=feature_request.yml) · [使用交流](https://github.com/kongzhuww/tab-project/discussions) · [版本更新](https://github.com/kongzhuww/tab-project/releases)

反馈问题时请附上实际版本号、浏览器版本与复现步骤；截图前请先遮挡个人隐私，切勿公开 Token、Cookie 或密钥。

---

## 核心功能概览

| 模块 | 核心能力 | 使用条件与说明 |
| :--- | :--- | :--- |
| **动态壁纸与沙箱工坊** | 纯浏览器壁纸运行时（OPFS 本地缓存、Steam 创意工坊目录扫描、视频 / Web / 静态图一键应用、音频频谱）、视网膜屏 DPR 限幅与帧率节流保护、**各工作区独立壁纸配置** | 默认可用；支持关联本地 Steam 工坊目录或自定义目录 |
| **书签看板（Dawn Launch）** | 基于浏览器原生书签树展示与管理（书签栏/其他书签切换、多分区标签页、`2×2` 大文件夹、拖拽排序、内联重命名、整理专员提案预览与撤销），并由 Web Worker 提供离线拼音/模糊搜索 | 默认可用；需授予 `bookmarks` 权限 |
| **搜索与首页小组件** | 合并检索历史与浏览器书签（支持 `/bm` 过滤，GitHub / B 站 / 网易云 / 企查查直达，网页搜索调用浏览器默认搜索引擎）；3D 时钟、可编辑标语（滚轮切换历史）、Open-Meteo 天气与首屏快捷播放器 | 默认可用；天气发送只读坐标/气象请求 |
| **GitHub 工作区** | Star 仓库与我的仓库免滚轮按屏自适应 4 列分页、文件夹树与多级子分类（`/` 三级树形移动）、拖拽归类、趋势榜单、Awesome 精选、Markdown README 阅读与关联 Todoist 任务 | 公开浏览免鉴权；个人仓库管理与高频请求可在设置中配置 GitHub Token |
| **B 站工作台与电台** | 收藏夹整理与全局搜索、个性推荐、关注 UP 主与分组管理；**电台封面主舞台**（收藏夹连播、Offscreen 后台续播、刷新恢复）；多标签并行悬浮视频小窗、评论区表情包与 `@` 提及本地 UP 预览、AI 字幕提取 | 公开浏览免登录；个人收藏、关注与评论交互需在同一浏览器登录 B 站 |
| **Todoist 任务看板** | 本地优先缓存、今日/项目看板有序排布、日历联动、附件看图与 GitHub 仓库双向关联任务 | 需在设置中填写 Todoist API Token |
| **音乐工作区** | 网易云音乐（浏览器官网会话只读连接）与塞壬唱片（开箱即用）双队列分离、首屏 3D 唱片机、歌词联动与多标签页防重复播放 | 塞壬唱片默认可用；网易云需在同一浏览器登录官网后连接 |
| **AIHOT 精选资讯 & RSS** | AIHOT 实时精选资讯流（支持 `24h` / `7d` 切换、游标分页续拉、非模态可拖拽正文阅读器），以及集中于设置页管理的自选 RSS / Atom 订阅频道 | 默认可用；自定义 RSS 域名按需申请站点权限 |
| **AI 工作区与数字员工（实验性）** | 多提供商模型中心（DeepSeek / Kimi / 硅基流动 / 智谱 / 百炼 / OpenAI / OpenRouter / Ollama / LM Studio，支持模型拉取、能力识别与 JSON 导入）；双传输 MCP 工具中心（远程 StreamableHTTP/SSE 与本机 Stdio、`mcpServers` JSON 导入与 `allow/ask/deny` 内联审批）；Native Messaging 本机 CLI/ACP 代理桥接；数字员工（含 GitHub 仓库分类专员）与定时任务；覆盖式侧栏 (`Alt+W`) 与快速回主页 (`Alt+H`) | 新用户默认关闭，需单独启用；按需配置 API Key 或本机宿主，核对权限与调用费用 |
| **AI 资料库 & 表情包** | 本地管理提示词、模板与沉淀文章，正文图片支持悬浮看图器滚轮缩放；辅助表情包窗口支持本地目录挂载与紧凑分页管理 | 默认可用；支持本地存储与备份导出 |

在「插件市场 → 小组件」中，已添加的组件可通过「调整位置」打开首页网格。点击组件后选择空格放置，支持缩放的看板可在同一界面选择尺寸。标语占用两列一行。

### 可选云同步与隐私安全

- **WebDAV 同步**：支持坚果云、Nextcloud 与私有 HTTPS WebDAV 服务。内置**分域三方合并（Three-Way Merge）**、冲突检测与强行覆盖弹窗（无浏览器 `prompt()`）。
- **可选加密与凭据隔离**：支持一键开启/关闭端到端备份加密（`AES-256-GCM` + `PBKDF2-SHA-256`）；**API 凭据与账号默认仅保存在本机「账号与连接」中**，仅在显式开启加密并勾选时才随备份同步，防止明文泄露。

> **主题与交互**：支持 **白天 (`light`) / 夜晚 (`dark`) / 暖纸色 (`lonetrail`)** 三套主题、独立窗口聚焦色（`--window-focus-color`）与独立启动动效（`endfield` / `rhinelab`）；全站弹窗与阅读器默认采用**无模态可拖拽**设计。

---

## 近期更新

- **表格编辑器（实验性）**：在组件商店单独开启，默认关闭。独立页面按需加载 Univer，支持多工作表、基础公式、本机自动保存和 WebDAV 同步。可导入 UTF-8 CSV/TSV 或本模块 JSON；导出 CSV 仅含当前工作表的值，保留公式与样式请下载 JSON。导入创建新文档，不覆盖原文件。XLSX 仅交换所有表的值（包括隐藏数据），不执行导入公式，缓存可能过期；不保留格式、图表或合并。暂不支持 Word 或 PPT。

- **v1.0.34-rc.1**
  - **AIHOT 资讯精简与分页阅读**：移除模型榜与官方日报，将自定义 RSS/Atom 管理迁入「设置 → 模块与布局」；精选资讯接入 `nextCursor` 游标分页（复用统一分页栏）并将文章阅读器改为**非模态可拖拽浮窗**。
  - **GitHub 与书签菜单优化**：仓库右键「移动到」重构为 **`分区 → 文件夹 → 子文件夹`** 三级树形联动菜单；隐藏顶层书签弹窗多余的返回箭头，移除仓库详情冗余 `#topic` 标签。
- **v1.0.33**
  - **WebDAV 同步与设置重设计**：重构整个设置面板（新增独立「账号与连接」页）；上线分域三方合并、强行覆盖选项与备份加密开关（默认脱离同步的 API 凭据保护）。
  - **GitHub 左侧未分组直拖分类**：用「未分组」替换左下角分组入口并支持直接拖入右侧分类列，修复跨组件拖拽边缘滚边锁定及触控板滚轮问题，提示消息统一收口至右下角 Toast。
- **v1.0.30 ~ v1.0.32**
  - 全面转向原生书签看板并退役 Wasm 搜索；接入 `chrome.search.query()` 与运行时最小权限申请；B 站电台封面主舞台与多标签小窗；Chrome / Edge 双商店自动化提交流水线。

> 完整历史变更请参阅 [CHANGELOG.md](CHANGELOG.md)。

---

## 安装

### 推荐：通过官方应用商店安装（自动更新）

- **Google Chrome**：打开 [Chrome 网上应用店页面](https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj)，点击「添加至 Chrome」。
- **Microsoft Edge**：打开 [Microsoft Edge 加载项商店页面](https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco)，点击「获取」。

> **从手动解压版迁移提示**：商店版与手动开发者加载版的扩展 ID 不同，不会自动继承原存储。切换前请在设置中导出备份并保留旧版，确认数据恢复无误后再停用旧版本。

### 手动安装：使用 Release 打包产物

1. 前往 [GitHub Releases](https://github.com/kongzhuww/tab-project/releases) 下载 `tab-project-v版本号-extension.zip` 并解压至固定目录（请勿直接加载 GitHub 自动生成的 `Source code` 源码压缩包）。
2. 打开 `chrome://extensions` 或 `edge://extensions`，开启「开发者模式」。
3. 点击「加载解压缩的扩展」，选择包含 `manifest.json` 的目录即可；升级时直接覆盖解压该目录并刷新扩展。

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
| `nativeMessaging`（可选） | 仅当用户在 AI 工作区主动启用本机终端代理桥接（Pi / Claude Code / Codex / OpenCode / ACP）或本机 `stdio` MCP 工具宿主时按需申请。 |
| `debugger`（可选） | 仅在用户主动授权网页交互调试时按需申请。 |
| `optional_host_permissions` | 仅声明 Built-in 常用服务精确域名作为默认 `host_permissions`；自定义 AI 节点、WebDAV、RSS 订阅或网页预览等第三方域名按需向用户动态申请。 |
| `search` | 在新标签页执行通用网页搜索时调用 Chrome Search API，严格遵循浏览器默认搜索引擎。 |
| `offscreen` | 通过 MV3 Offscreen Document 在后台稳定宿主电台等连续音频播放。 |
| `contextMenus` / `clipboardWrite` | 提供快捷右键操作与一键复制链接/文章/字幕内容到剪贴板。 |

> 详情请参阅 [隐私说明 (PRIVACY.md)](PRIVACY.md)、[第三方服务与内容来源](THIRD-PARTY-SERVICES.md) 与 [权限审计文档](docs/MANIFEST_PERMISSION_AUDIT.md)。

---

## 开发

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

### 延伸阅读

- **架构与模块索引**：[核心规则与架构入口 (AGENTS.md)](AGENTS.md) · [模块索引 (docs/MODULE_INDEX.md)](docs/MODULE_INDEX.md) · [Edge / Chrome 商店发布](docs/EDGE_STORE_PUBLISH.md)
- **许可与合规**：[LICENSE](LICENSE) · [第三方开源许可](THIRD-PARTY-LICENSES.md) · [素材与致谢](ATTRIBUTION.md) · [隐私说明](PRIVACY.md)
