# Manifest 权限审计

> 本文根据现行 [manifest.json](../manifest.json) 与 [scripts/manifest-permission-policy.mjs](../scripts/manifest-permission-policy.mjs) 静态核对当前权限清单；README 只做用户可读摘要。静态审计不等于浏览器实测、商店审核结论或安全保证。

## 本轮已收口

| 变更 | 原因 |
| --- | --- |
| 移除 `identity` API 权限 | Google 日历模块当前未在 Dock 注册且不再默认启用 OAuth；在 [calendar.service.ts](../src/services/calendar.service.ts) 保留纯本地日程与空能力防御，消除敏感身份授权项。 |
| `host_permissions` 收敛为显式内置服务域名 | 将 `https://*/*`、`http://*/*` 迁入 `optional_host_permissions`，默认仅声明 B 站、网易云、塞壬唱片、GitHub、Todoist、AIHOT、Open-Meteo、主流预设 AI、Jina Reader、坚果云及本地 `localhost`/`127.0.0.1`。 |
| 自定义域名迁入运行时按需申请 | 用户自定义 AI Base URL、WebDAV 服务器、RSS 订阅源、站点预览/元信息抓取、站点图标提取及“AI 跳转自动展开侧栏”统一通过 [origin-permissions.ts](../src/core/origin-permissions.ts) 在用户手势下按需申请或由后台校验。 |
| `web_accessible_resources` 的图标资源匹配仅限 HTTP(S) | 侧栏只注入普通网页，拒绝 `<all_urls>`。 |
| 删除 13 个遗留域名声明 | Multica（模块已移除）、微信读书、翻译/MyMemory、jsDelivr、favicon.im、Artificial Analysis、ModelGrep、LMSpeed、Hugging Face。 |

**重要边界**：自定义第三方域名不再在安装阶段静态授予全网 HTTP(S) 权限，必须通过 `chrome.permissions.request()` 由用户明确授予；后台服务在发请求前通过 `chrome.permissions.contains()` 检查授权并给出明确提示。

## API 权限用途

| 权限 | 现行源码证据 | 结论 |
| --- | --- | --- |
| `storage` | 设置、缓存、会话授权等大量 `chrome.storage` 调用 | 保留 |
| `unlimitedStorage` | IndexedDB 表情库、本地资料库与离线缓存 | 保留；空间增长需依赖各模块自身上限 |
| `bookmarks` | 书签看板读写、搜索与整理 | 保留 |
| `favicon` | `_favicon/?pageUrl=` 图标 | 保留 |
| `alarms` | Todoist 同步、本地提醒、AI 定时调度 | 保留 |
| `activeTab` / `tabs` | 标签页管理、覆盖式侧栏按需注入、新标签页路由 | 保留；`tabs` 可读取标签 URL/标题，属高敏感权限 |
| `cookies` | B站 `bili_jct` CSRF（旧 YouTube 数据由独立清理脚本清除） | 为 B站等模块保留 |
| `declarativeNetRequest` | B站 Referer/Origin、AI HOT 图片代理及预览 iframe 响应头动态规则 | 保留 |
| `scripting` | 覆盖式侧栏按需注入；表情包独立页的页面图片收集 | 保留；仅用户动作触发 |
| `notifications` | 待办提醒与后台通知 | 保留 |
| `downloads` | 配置导出、媒体/壁纸下载、本机 AI 桥接安装脚本导出 | 保留 |
| `contextMenus` | 后台右键菜单 | 保留 |
| `clipboardWrite` | 复制链接、字幕、图片、内容等 | 保留 |
| `offscreen` | 离线音频播放宿主（`offscreen-audio.html`） | 保留 |
| `search` | 新标签页通用网页搜索统一调用 `chrome.search.query()`，遵循用户默认搜索引擎 | 保留 |
| `nativeMessaging`（可选权限） | 官方 ZIP 独立更新助手（仅手动升级，单独绑定目录和宿主）、本机 AI CLI 桥接，以及显式开启的 `src/background/readonly-native.ts` → Host 只读 IPC。只读协议独立白名单，不调用 Host 的 exec/MCP/agent_run；平台凭据留在扩展 | 保留按需授权；此权限仍覆盖既有原生桥能力，不是只读沙箱 |
| `debugger`（可选权限） | `optional_permissions`；侧栏 AI 助手按需 CDP 网页操控 | 保留按需授权 |

## 主机访问说明

- 现行 `manifest.json` 的 `host_permissions` 仅显式声明各内置模块所需站点及本机回环调试地址（B 站、网易云、塞壬唱片、GitHub、Todoist、AIHOT、Open-Meteo、内置 AI 预设、Jina Reader、坚果云、Bing/百度图片搜索及 `http://localhost/*`、`http://127.0.0.1/*`）。
- `optional_host_permissions` 声明 `https://*/*` 与 `http://*/*`：用于用户自定义 AI 节点、自定义 WebDAV 服务器、自定义 RSS 订阅、站点实时预览元信息抓取、站点图标提取以及可选开启“AI 跳转网页时自动展开侧栏”时在运行时按需申请。
- Todoist 私有附件在普通图片加载失败后，只有用户点击“授权加载图片”才申请 `https://files.todoist.com/*`、`https://todoist.b-cdn.net/*`、`https://d1ysz50cxb9zwl.cloudfront.net/*`。认证只发给文件站，使用浏览器原生 fetch 的跨源重定向去认证行为；不新增默认授权。
- WebDAV 当前使用扩展内的请求与加密实现；只需配置服务器和 WebDAV 登录信息，密钥与同步文件同目录保存。

## 自动检查

`tests/security/manifest-permissions.test.mjs` 使用 `scripts/manifest-permission-policy.mjs`：

- API 权限只能是已审计清单中的项目；新增需同步更新策略与本文。
- 拒绝重复项、`<all_urls>` 与非 HTTP(S) 主机模式、在 `host_permissions` 中声明 `https://*/*` / `http://*/*` 全网通配、以及 Multica/微信读书遗留域名。
- 拒绝重新声明原生 `side_panel`、自动 `content_scripts`、`externally_connectable` 及范围不受限的可访问资源。
- 每个 API 权限保留粗粒度源码证据检查；该检查只能发现明显陈旧项，不能证明权限必要或最小。

## 后续计划

1. 持续收敛内置 `host_permissions` 与旧动态规则（如长期未使用的预设 AI 域名可逐步转入可选按需申请）。
2. 评估 `tabs` 在标签页管理器之外的调用范围，进一步缩小读取面。
3. 权限变化会影响已安装用户的授权提示，变更需随新版本发布并在商店说明中同步。
