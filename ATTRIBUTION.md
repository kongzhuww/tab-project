# 许可与第三方声明

## 当前分发范围

`tab-project-next` 是基于旧项目 2.3.0 当前代码建立的独立仓库，使用全新历史。原创代码许可见 [LICENSE](LICENSE)。MIT 仅覆盖权利人有权许可的代码，不自动覆盖第三方商标、图标、照片或在线媒体。

按用户要求，本仓库不分发 ArkPets、Web Mascot / Shimeji 引擎、Neuro / Evil 角色素材、Spine 运行时或其构建产物。旧文档中的桌宠记录仅用于说明历史，不是这些组件仍被包含的声明，也不为已删除组件重新授予许可。

## 软件依赖与设计借鉴

- 实验性表格编辑器使用 [Univer](https://github.com/dream-num/univer) 开源核心（DreamNum Co., Ltd.，Apache-2.0），未接入其商业转换服务。[依赖声明](third_party/office/NOTICES.txt)。

完整开源组件清单与许可文本见 [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md)；第三方服务和资讯来源见 [THIRD-PARTY-SERVICES.md](THIRD-PARTY-SERVICES.md)，数据处理见 [PRIVACY.md](PRIVACY.md)。

- **Vue 3 / @vue**：MIT。来源：<https://github.com/vuejs/core>。运行时版权和完整许可保留于 `third_party/vue/LICENSE`。
- **AGY Claude Style（`0DNANCY/agy-claude-style`）**：MIT（`Copyright (c) 2026 0DNANCY`）。来源：<https://github.com/0DNANCY/agy-claude-style>。本仓库 AI 工作区中的「上下文窗口与 Token 监控」浮窗结构、剩余容量圆环、遥测拆分卡片设计、首页编码矩阵波纹背景与用量热力图面板（`src/ai-workspace/ripple-core.ts`、`src/ai-workspace/CipherRippleCanvas.vue`、`src/ai-workspace/usage-analytics.ts`、`src/ai-workspace/HomeUsageCard.vue`），以及衍生自 MIT 许可 `dsh-claude-style` 的像素蟹宠状态机与精灵图（`src/ai-workspace/mascot-core.ts`、`src/ai-workspace/crab-assets.ts`、`src/ai-workspace/ClawdMascot.vue`）均致谢并遵循该 MIT 许可，未引入其 CDP 注入脚本。
- **Dawn Launcher（`fanchenio/DawnLauncher`）**：MIT。来源：<https://github.com/fanchenio/DawnLauncher>。本仓库书签启动台「Dawn Launch 书签管理」（`src/bookmarks/BookmarkLauncherDialog.vue`、`src/bookmarks/DawnLauncherSection.vue`、`src/bookmarks/DawnLauncherSidebar.vue`、`src/bookmarks/launcher-manager.ts`、`src/bookmarks/useDawnLauncherBoard.ts`）的分组网格布局与快速启动台交互灵感借鉴自该项目；具体实现基于浏览器原生 `chrome.bookmarks` API 与 Vue 原创编写，未直接包含上游源代码。
- Rust / WASM 依赖和其上游许可证见 [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md)。其余 npm 依赖与开发工具版本见 `package-lock.json`。本仓库不分发 `node_modules`；其许可证不能被本项目的 MIT 替代。

## 维护者原创素材声明

2026-10-24 验收时，维护者确认 `assets/newtab-mountains.avif`（原 PNG 经无损/高保真压缩转换而来）与 `assets/icon-16.png`、`icon-32.png`、`icon-48.png`、`icon-128.png` 为本人原创，拥有相应权利并允许随本项目开源分发。根目录的 `favicon.ico` 与 `assets/icon-32.png` 文件内容相同，属于同一图标副本（已清理冗余的 `assets/favicon.ico` 与 `assets/logo.png`）。`default-avatar.svg` 是为缺失资源绘制的简单几何占位图，按项目 MIT 许可提供；历史占位资源 `error.svg` 与 `default-favicon.svg` 已移除，不再分发。

此处记录维护者提供的来源与权利声明，不代表独立的著作权登记或法律鉴定，也不把第三方平台标识、用户导入资源或在线媒体一并认定为原创。

## 图标、壁纸与媒体

界面中的平台名称、标识和商标属于各自权利人，用于描述所接入的服务，不表示官方合作或背书。原创代码的 MIT 许可不授予这些标识或所有美术资源的商业使用权。

- **塞壬唱片**：音乐与封面归相应版权方所有；连接线上接口不等于获得复制、上传或商业使用权。
- **网易云音乐**：音源与账户使用受平台条款和版权限制，用户自行提供合法账号或服务。
- **哔哩哔哩**：视频、封面、字幕和元数据属于相应权利人；本项目不授予再次公开传播用户获取内容的权利。
- **用户本地资源**：个人截图、浏览器配置、聊天消息、图库原图、目录授权和私人服务凭据不随仓库迁移。用户自行导入的内容仍由用户负责取得所需权利。

## 检查边界

当前检查方法与未覆盖项见 [测试与回归验证](docs/TESTING.md)，发布前检查见 [商店发布说明](docs/EDGE_STORE_PUBLISH.md)。历史迁移检查记录保留于 Git 历史。敏感信息正则检查、依赖审计和编译不构成完整法律或安全保证。发行二进制、修改资源或新增依赖时，应再次核对实际包含的材料及许可。
