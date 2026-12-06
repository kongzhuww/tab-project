# tab-project 开发与设计规范

> 适用范围：现行 `main` 分支及后续迭代。任何新模块开发或旧模块改造均须遵守以下规范；旧版经典主页（`src/legacy-home/`）保持与实验性毛玻璃工具库解耦。

---

## 1. 交互与界面通用规范

1. **禁止模块内放置「刷新」按钮**：
   - 不论任何情况，页面与数据刷新均以**浏览器自带刷新功能**为基准，**不要在任何模块或弹窗内部放置刷新按钮**。
2. **默认透明 + 交互态毛玻璃**：
   - 首屏合并类轻量组件在未悬停/未展开时保持**纯透明无边框**，仅在鼠标悬停或展开面板时激活毛玻璃背景（`backdrop-filter: blur(22px) saturate(165%)`），并确保同时兼容 `light` / `dark` / `lonetrail` 三套系统主题。
3. **居中锚点稳定性**：
   - 首屏时钟等核心锚点保持居中稳定，附属模块向侧向展开时应使用绝对定位或脱离文档流的方式，避免挤压或偏移时钟。

---

## 2. 图标资产库与引用规范

### 2.1 唯一真源与分级目录
所有 UI 小图标以 `src/icons/svg/` 下的独立 `.svg` 源文件为唯一真源，禁止在业务组件中手写散落的内联 `<svg>` 或裸 Emoji：

| 目录 | 风格定位 | 颜色机制 | 典型用途 |
| :--- | :--- | :--- | :--- |
| `src/icons/svg/line/` | 24×24 单色线性 | `stroke="currentColor"`，`stroke-width="1.75"` | 工具栏、按钮、表单、通用操作 |
| `src/icons/svg/weather/` | 24×24 语义双色 | `--lw-wx-*` CSS 变量（带默认色） | 气象状态、降水提示、温度节点 |
| `src/icons/svg/badge/` | 24×24 强调徽章 | `currentColor` + 半透明填充 | 侧栏频道、卡片标签 |

> 注：`assets/*.svg`（64×64 彩色圆角图标）仅用于 Dock、Launcher 与页面 Favicon，与 UI 小图标分离管理。

### 2.2 引用模式（`<use>` Symbol Sprite）
- **生成注册表**：增删或修改 `src/icons/svg/` 中的任意 `.svg` 后，必须运行：
  ```bash
  npm run icons:build
  ```
  自动更新 `src/icons/sprite-generated.ts` 与 `tools/icon-manager/preview.html`。
- **Vue 组件引用**：统一使用 `src/components/AppIcon.vue`：
  ```vue
  <AppIcon name="sun" :size="20" />
  ```
- **SVG 画布内引用**（如折线图节点）：先调用 `ensureIconSprite()`，再直接引用符号 ID：
  ```html
  <use href="#lw-icon-sun" x="..." y="..." width="14" height="14" />
  ```
- **历史 Emoji 兼容**：持久化存储中的旧 Emoji 可通过 `resolveIconName(value, fallback)` 自动映射为统一 `IconName`。

### 2.3 开发者工具隔离
- 图标管理与本地预览工具统一放在 `tools/icon-manager/`（独立于扩展源码，不会被 `scripts/build-release.mjs` 打包进扩展发行包），**严禁将开发预览面板塞入扩展正式页面**。

---

## 3. UI 统一化与主题变量规范

1. **毛玻璃表面套件（`src/toolkit/`）**：
   - 新增或改造菜单、抽屉、模态窗及悬停透明卡片时，统一使用 `getGlassSurfaceProps({ role, active, hover, dense, radius })`（`role`: `'surface' | 'menu' | 'drawer' | 'modal'`），自动获得 `light` / `dark` / `lonetrail` 三主题适配。
   - 横向滚动与纵向列表嵌套容器统一绑定 `attachNestedWheelScroll` 防止滚轮冲突。
   - `src/legacy-home/` 必须保持与 `getGlassSurfaceProps` / `.lw-glass-surface` 解耦。
2. **统一焦点色 Token（`--window-focus-color`）**：
   - 所有主按钮、激活高亮、焦点边框、选中徽标与状态开关统一读取 `var(--window-focus-color, #0ea5e9)`（由 `src/theme/focus-color.ts` 初始化并同步，可在设置中自定义），**禁止在业务组件中新增硬编码的 `#6366f1`、`#7569ec`、`#4f46e5` 等强调色**。
3. **统一表单与窗口控件**：
   - 通用下拉选择器优先使用 `src/core/CustomSelect.vue`（支持毛玻璃下拉、三主题与滚动位置记忆），避免直接裸写原生 `<select>`（紧贴视口底部的极窄侧栏等特殊场景除外）。
   - 独立无遮罩可拖拽浮窗优先使用 `AppWindowFrame`（`src/sdk/ui`）；自定义弹窗切勿复用通用类名 `.settings-dialog`（避免与 `src/styles/newtab-components.css` 中的 `.settings-dialog > header button` 全局规则冲突）。

---

## 4. 本地开发、构建与验收流程

1. **本地调试**：在浏览器扩展管理页开启开发者模式，加载仓库根目录（包含 `manifest.json` 与 `generated/`）。
2. **改动后构建与类型检查**：
   ```bash
   npm run check
   ```
   （自动运行多语言校验、`vue-tsc --noEmit`、Vite UI/Sandbox 构建、esbuild 后台产物构建及旧 chunk 清理），完成后在扩展管理页点击刷新即可。
3. **测试验证**：改动相关模块后执行 `npm test` 或对应的 `node --test tests/<相关测试>.test.mjs`（如 `tests/ui-unification.test.mjs`、`tests/icon-asset-library.test.mjs`、`tests/home-module-visibility.test.mjs`）。
