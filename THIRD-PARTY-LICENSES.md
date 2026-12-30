# 第三方开源许可

项目原创代码的许可见 [LICENSE](LICENSE)。本文件记录随扩展分发或用于构建扩展的主要第三方代码；服务 API、内容和商标不因此获得开源授权，另见 [第三方服务与内容来源](THIRD-PARTY-SERVICES.md)。

## 随扩展分发的代码与素材

- **[Ad Astra](https://github.com/Apollyonin/astra-theme-antigravity/tree/f20024beb739c19f77b6446abb9cecf53a574db6/packages/host-overlay)**：MIT，Copyright (c) 2026 Apollyonin。孤星启动动画参考其三幕开屏实现，适配为本地 Vue 组件。[完整许可证](third_party/astra-theme-antigravity/LICENSE)。

- XLSX 本地转换器：[fflate](third_party/office/fflate-LICENSE)、[saxes](third_party/office/saxes-LICENSE)、[xmlchars](third_party/office/xmlchars-LICENSE)。

- **[Univer](https://github.com/dream-num/univer) 1.6.3**（Apache-2.0）、React / React DOM（MIT）、RxJS（Apache-2.0）及其依赖：[许可和版权声明](third_party/office/NOTICES.txt)。清单覆盖生产依赖，可能包括构建时已移除的包。

- **Vue 3 和 @vue 运行时**：MIT。[项目](https://github.com/vuejs/core) · [完整许可证](third_party/vue/LICENSE)。版本见 `package-lock.json`。
- **AGY Claude Style**：MIT，Copyright (c) 2026 0DNANCY。AI 工作区的部分状态、用量与视觉效果代码改写自该项目；具体文件见 [ATTRIBUTION.md](ATTRIBUTION.md)。[项目](https://github.com/0DNANCY/agy-claude-style) · [完整许可证](third_party/agy-claude-style/LICENSE)。
- **dsh-claude-style**：MIT，Copyright (c) 2026 Nwflower。像素蟹宠状态机和精灵图包含来源于该项目及 AGY Claude Style 的衍生成分。[项目](https://github.com/Nwflower/dsh-claude-style) · [完整许可证及附带声明](third_party/dsh-claude-style/LICENSE)。

## 设计灵感与致谢

- **Dawn Launcher（`fanchenio/DawnLauncher`）**：MIT。本扩展的「书签管理」模块在分类网格与抽屉式启动台交互风格上参考并致谢该项目；相关源码基于 `chrome.bookmarks` 与 Vue 独立实现，未直接捆绑上游代码。[项目](https://github.com/fanchenio/DawnLauncher) · 详情见 [ATTRIBUTION.md](ATTRIBUTION.md)。

构建工具和 npm 依赖见 `package.json` 和 `package-lock.json`；`node_modules` 不随扩展分发。
