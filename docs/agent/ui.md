3. **主题、图标与色彩边界**：
   - 支持 `light`（默认白色）、`dark`、`lonetrail`（暖纸色）；开机动画 `startupAnimationStyle`（`rhinelab` / `endfield`）与页面主题相互独立。
   - 所有弹窗、菜单、卡片表面必须使用主题 CSS 变量（`var(--panel)`、`var(--surface)`、`var(--text)`、`var(--heading)`、`var(--border)`）及 `src/toolkit/` 的 `getGlassSurfaceProps` / `attachNestedWheelScroll`；严禁硬编码 `#0f172a`、`#121212` 纯黑背景或 `#6366f1` / `#7569ec` / `#4f46e5` 旧强调色。
   - `var(--window-focus-color, #0ea5e9)`（由 `src/theme/focus-color.ts` 管理）**仅用于窗口聚焦边框与拖拽落点高亮**；业务主按钮、激活态胶囊、分页与分组徽章应使用清晰的品牌高亮色（如亮蓝 `#0284c7` / `#00aeec`、翠绿 `#10b981`）。
   - UI 小图标唯一真源为 `src/icons/svg/`（`line/` / `weather/` / `badge/`），增删后运行 `npm run icons:build` 更新精灵表，统一用 `<AppIcon />` 引用；禁止手写散落 `<svg>` 或裸动作 Emoji；`tools/icon-manager/` 严禁塞入正式扩展页面。
4. **默认无模态与克制界面（Modeless by Default）**：
   - 常规弹窗/浮层优先无模态、可拖拽、支持点击外部与 `Esc` 收起；首页组件隐藏时保留原位；主界面大卡片避免重度 `backdrop-filter`；自定义弹窗勿复用 `.settings-dialog`。
   - 首屏与常规弹窗优先依靠浏览器刷新或增量更新，不无故堆砌多余刷新按钮。
