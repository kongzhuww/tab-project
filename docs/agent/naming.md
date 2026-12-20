# TabProject 命名与注释规范

## 两条评审原则

**内部名称表达职责，不必给每个变量都冠以产品名。** 去掉品牌后，如果读者仍能判断它管理什么，就省掉前缀。例如在音乐模块中用 `playbackQueue`，不用 `tabProjectPlaybackQueue`。若同时管理本地和远端队列，用 `localQueue` 和 `remoteQueue` 区分。产品展示、需要隔离的公共接口与已发布的兼容标识另论。

**注释解释当前代码为什么存在，不记录开发者当时做了什么。** 试着回答：“如果删掉这段逻辑，哪种情况会出错？” 如果代码本身已经说清楚，就不必再加注释。

| 避免记录过程 | 写出仍然成立的约束 |
| --- | --- |
| 本轮修复了天气请求竞态 | 只合并同一地点的请求，否则切换城市后可能显示上一座城市的天气。 |
| 这里还没把旧项目名改完 | 旧备份按此键恢复文章；改名会让已有文章无法读回。 |

开发过程留给 Git。定位业务见[模块映射](modules.md)与[专题索引](../MODULE_INDEX.md)。

## 文件命名

| 类型 | 规则 | 示例 |
| :--- | :--- | :--- |
| Vue 组件 | PascalCase `.vue` | `AiHotFeed.vue`、`AiHotArticleContextMenu.vue` |
| Composable | `useCamelCase.ts`，导出函数与文件名一致 | `useSidePanelSession.ts` |
| 普通 TypeScript | kebab-case `.ts` | `bili-favorites-store.ts` |
| CSS | kebab-case `.css` | `bili-favorites.css`、`todoist-calendar.css` |
| 目录 | kebab-case | `ai-workspace/`、`ai-retrieval/` |
| 测试 | kebab-case `.test.mjs` | `repository-instructions.test.mjs` |

命名按职责而非历史来源。重命名前核对目标路径与文件实际职责，避免与现有文件冲突；同步更新静态导入、动态导入、CSS `@import`、Vue `style src`、Vite 配置、测试和文档。只改文件名或符号名，不删除、不改写仍有效的 CSS 规则或样式加载顺序。

Windows 上仅大小写变化的重命名必须经临时文件名两阶段执行，并用 `git status` 确认 Git 识别为 rename。

## 词汇大小写

- 项目名写 `TabProject`；仓库、包名与 manifest 标识保持 `tab-project`。
- 用户可见业务名写「AI 工作区」，不再使用旧品牌名；涉及加密备份中的旧凭证时统一描述为「历史 AI 凭据」。
- 组件名中的缩写按词边界大写，例如 AI Hot 写 `AiHot`，对应 `AiHotFeed.vue`、`AiHotArticleContextMenu.vue`。
- 内部兼容标识保留既有写法（如 `logicweaver`、`lw-`、`lw_`、`multica`），不得按品牌文案顺手改写。

### 样式文件职责示例

| 文件 | 当前职责 |
| :--- | :--- |
| `src/styles/themes.css` | 主题变量与孤星/暖纸等主题外观 |
| `src/styles/home-layout.css` | 首页与日报布局及选择范围控制 |
| `src/styles/workspaces.css` | Markdown、公式、待办项与文档内容样式 |
| `src/styles/workspace-integrations.css` | Todoist 等集成面板局部样式 |
| `src/styles/todoist-calendar.css` | Todoist 日历侧栏样式 |
| `src/bilibili/bili-favorites.css` | B站收藏夹工作区样式 |

## 注释原则

- 注释使用简明中文，说明当前职责、原因或约束；不要求每个文件添加头部注释。
- 移除历史脚本来源、AI 开发过程、物理迁移记录、已失效文件路径和过时品牌描述。
- 必须保留安全、权限、数据兼容、性能、许可证及第三方署名说明。
- 禁止全仓库正则机械替换；按文件职责逐处确认，避免误改标识符、键值或协议字符串。

## 历史兼容字段保护

以下内容属于运行或数据契约，命名整理时不得修改：

- 持久化键值：如 `logicweaver_*`、`lw-*`、`lw_*`、`tab_project_*`、`multicaCredentialV1`、`multicaSessionV1`。
- IndexedDB 数据库名称（如 `logicweaver-bili-cache-v1`）及 OPFS/缓存目录约定。
- WebDAV 历史字段与备份结构（如 `multicaCredential`、`multicaCredentialV1`）。
- 模块持久化 ID（如 `multica`）与外部网页插件标识。
- 跨页面通信协议：`logicweaver:*` 自定义事件、运行时消息类型与字段、拖放 MIME 类型等。
- 全局运行时接口：`window.LogicWeaver*`、`LogicWeaver*` 命名；HTML 页面入口保持不动。
- `lw-` 全局 CSS 命名空间；当前书签看板使用 BookmarkBoard / Launcher 语义，不再沿用历史参考产品名。
- manifest 标准字段与浏览器内置 URL（`chrome://newtab`、`edge://newtab` 等）。

迁移上述标识时，单独设计兼容、迁移与回滚验证，不与普通改名混在一起。
