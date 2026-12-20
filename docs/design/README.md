# 设计系统合作者指南

## 1. 入口地图

- **`src/design/tokens/`**：设计系统变量真源目录
  - `core.css`：核心主题与响应式布局变量（`:root` 默认基准、`:root[data-display-size]`、`html[data-theme="light"]`、`html[data-theme="lonetrail"]`）。
  - `controls.css`：共享控件语义变量（`--tp-control-*` 圆角、尺寸、动效、强调色、选中态 `--tp-control-selected-*`、辅助强调色 `--tp-accent-secondary*`、警告/危险柔化语义 `--tp-control-warning-*` / `--tp-control-danger-*`）。
  - `surfaces.css`：共享表面、浮层、阴影、危险色与毛玻璃预设变量（`--tp-surface-*`、`--tp-glass-*`）。
  - `constants.css`：通用模态遮罩与细边框常量（`--lw-modal-overlay`、`--lw-border-subtle`）。
  - `index.css`：核心变量聚合入口，由 `src/styles/base.css` 引入。
- **`src/assets/tokens.css`**：兼容转发入口（`@import "../design/tokens/constants.css"`），供 `intro/main.ts`、`settings/options-main.ts`、`github/standalone-main.ts`、`bilibili/standalone-main.ts` 等独立入口优先加载。
- **`src/assets/styles.css`**：全局核心样式总入口，严格维持级联层顺序：
  `@layer base, themes, components, layout, utilities;`
- **`src/styles/base.css`**：位于 `layer(base)`，按顺序引入 `../sdk/ui/typography.css`、`./viewport-base.css` 与 `../design/tokens/index.css`，并保留其余基础非变量规则（防误选规则、启动画面、`.workspace-tab`、`.workspace-frozen` 等）。
- **`src/styles/viewport-base.css`**：由 `src/styles/base.css` 在 `../design/tokens/index.css` 之前引入，承载 `html` 与 `html::-webkit-scrollbar, body::-webkit-scrollbar` 基础视口与滚动条隐藏规则。
- **`src/styles/themes.css`**：位于 `layer(themes)`，全局仅保留 `lonetrail` 等主题的通用装饰、主题参数（如 `--fo-vtab-*`）、全局材质与公共卡片材质；`src/styles/hero-theme.css`、`src/styles/search-theme.css`、`src/styles/bookmarks-theme.css` 分别承载对应业务模块的 `lonetrail` 主题规则，在 `src/assets/styles.css`、`src/styles/module-shell.css`、`src/styles/options-shell.css` 中按同序以 `layer(themes)` 引入（`src/styles/search-shell.css` 不引入 `search-theme.css`）。
- **`src/todoist/todoist-theme.css`**：Todoist 工作区 `lonetrail` 主题样式，由 `src/todoist/styles.ts` 按需懒加载并通过 `ensureViewStyles` 注入 `layer(themes)`，避免进入首屏。

## 2. 复用 `src/sdk/ui.ts`

- 所有应用视图统一从 `src/sdk/ui.ts` 复用公共 UI 组件与布局能力（如 `AppWindowFrame`、`AppModalShell`、`AppButton`、`AppSwitch`、`AppIcon`、`SearchInput`、`EmptyState`、`SegmentedTabs`、`PaginationBar`、`ContextMenuSurface`、`ModuleSettingsPanel` 等）。
- 禁止在业务模块中另起第二套按钮、弹窗壳层、分页条或主题变量；轻量模块元数据文件禁止引入 `src/sdk/ui.ts`。

## 3. 三主题与语义变量

- 页面支持三种主题：`dark`（`:root` 默认基准）、`light`（`html[data-theme="light"]`）、`lonetrail`（`html[data-theme="lonetrail"]` 暖纸色），由 `src/theme/theme-init.ts` 在 `<head>` 同步初始化；开机动画 `startupAnimationStyle`（`rhinelab` / `endfield`）与页面主题相互独立。
- 表面、文字、边框与高亮必须使用语义变量（`--background`、`--panel`、`--surface`、`--surface-hover`、`--glass`、`--text`、`--heading`、`--muted`、`--dim`、`--border`、`--border-strong`、`--brand-accent`、`--tp-control-*`、`--tp-surface-*`、`--tp-glass-*` 等），严禁硬编码主题色。
- 新增主题优先在 `src/design/tokens/`（`core.css`、`controls.css`、`surfaces.css`）定义变量，避免在业务 CSS 中新增逐条 `html[data-theme="..."]` 补丁或 `!important`。
- 自动化棘轮门禁：`tests/architecture/css-important-baseline.json`（`!important` 只降不升）与 `tests/architecture/css-bare-hex-baseline.json`（裸 `#hex` 只降不升，排除 token 真源与 `var(--x, #fallback)`）。
- `--window-focus-color`（由 `src/theme/focus-color.ts` 管理）仅用于窗口聚焦边框与拖放落点高亮，不可挪作业务主按钮或徽章强调色。

## 4. 业务样式边界

- 业务模块样式（含各自模块在特定主题下的具体 DOM 样式，如 `src/styles/hero-theme.css`、`src/styles/search-theme.css`、`src/styles/bookmarks-theme.css`、`src/bilibili/bili-favorites.css`、`src/todoist/todoist-theme.css`）留在各自模块或业务主题 CSS / 组件 scoped 样式中，不得回写 `src/design/tokens/`、`src/styles/base.css` 或 `src/styles/themes.css`。
- 不得通过全局 CSS 修复局部问题，不得擅自新增、改动设计变量值或改变 `styles.css` / `tokens.css` 的入口覆盖关系；修改共享视觉规范前须先评估影响面并经设计确认。
