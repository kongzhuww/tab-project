# 图标资产管理工具（`tools/icon-manager`）

本目录为**纯开发期资产管理工具**，不会被打包进扩展发行包（`dist-extension/`）。

## 目录约定
- 图标源文件目录：`src/icons/svg/`
  - `line/`：单色线性小图标（`stroke="currentColor"`）
  - `weather/`：天气双色/语义色图标（使用 `--lw-wx-*` CSS 变量，带默认色值）
  - `badge/`：侧栏/徽章强调图标
- 生成产物（自动生成，勿手改）：
  - `src/icons/sprite-generated.ts`（扩展运行时 SVG `<symbol>` 字典与类型定义）
  - `tools/icon-manager/preview.html`（本地浏览器直接打开的同源预览页）

## 常用流程
1. 在 `src/icons/svg/<category>/` 下新增或修改 `.svg` 文件。
2. 在仓库根目录执行：
   ```bash
   npm run icons:build
   ```
3. 打开 `tools/icon-manager/preview.html` 检查渲染效果并点击卡片复制 `<AppIcon name="..." />`。
