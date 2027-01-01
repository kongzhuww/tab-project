3. **主题、图标与色彩边界**：
   - 支持 `light`（默认白色）、`dark`、`lonetrail`（暖纸色）；开机动画 `startupAnimationStyle`（`rhinelab` / `endfield`）与页面主题相互独立。
   - 所有弹窗、菜单、卡片表面必须使用主题 CSS 变量（`var(--panel)`、`var(--surface)`、`var(--text)`、`var(--heading)`、`var(--border)`）及 `src/toolkit/` 的 `getGlassSurfaceProps` / `attachNestedWheelScroll`；严禁硬编码 `#0f172a`、`#121212` 纯黑背景或 `#6366f1` / `#7569ec` / `#4f46e5` 旧强调色。
   - `var(--window-focus-color, #0ea5e9)`（由 `src/theme/focus-color.ts` 管理）**仅用于窗口聚焦边框与拖拽落点高亮**；业务主按钮、激活态胶囊、分页与分组徽章复用现有品牌语义变量（如 `var(--brand-accent)`），不把品牌色示例当作在业务样式中新增裸色值的许可。
   - UI 小图标唯一真源为 `src/icons/svg/`（`line/` / `weather/` / `badge/`），增删后运行 `npm run icons:build` 更新精灵表，统一用 `<AppIcon />` 引用；禁止手写散落 `<svg>` 或裸动作 Emoji；`tools/icon-manager/` 严禁塞入正式扩展页面。
4. **默认无模态与克制界面（Modeless by Default）**：
   - 常规弹窗/浮层优先无模态、可拖拽、支持点击外部与 `Esc` 收起；首页组件隐藏时保留原位；主界面大卡片避免重度 `backdrop-filter`；自定义弹窗勿复用 `.settings-dialog`。
   - 首屏与常规弹窗优先依靠浏览器刷新或增量更新，不无故堆砌多余刷新按钮。
5. **UI 变更规则、归属与验收**：
   - 七条规则：
     1. 优先使用现有 UI 组件；
     2. 不得私自创建新的设计语言；
     3. 不得硬编码主题颜色；
     4. 不得通过全局 CSS 修复局部问题；
     5. 不得擅自改变设计系统变量；
     6. 缺少组件时先评估公共组件扩展；
     7. 修改共享视觉规范需经过设计确认。
   - **归属**：
     - 公共组件与基础能力：`src/components/`（如 `AppIcon.vue`、`InlineTitleInput.vue`、`InlineEditStatus.vue`、`ModuleSettingsPanel.vue`）及 `src/toolkit/`（如 `glass-surface.*`、`nested-wheel-scroll.ts`）。
     - 主题与共享样式/变量：`src/theme/`（含 `theme-init.ts`、`focus-color.ts`）与 `src/styles/base.css`、`src/styles/themes.css` 等共享样式；修改前须先评估影响面并经设计确认。
     - 图标资源：`src/icons/svg/`，增删后执行 `npm run icons:build`。
     - 业务局部样式：留在对应模块样式文件或组件 scoped 样式内，不回写全局覆盖。
     - 设置页表单原语：布尔开关统一复用 `<AppSwitch>`（建议搭配 `src/settings/SettingsRow.vue`），禁止将裸 `<input type="checkbox">` / `<input type="radio">` 直接包在 `.field > label` 中（避免误命中全局标题行规则导致两端撕裂）；子页专有样式优先放在组件 `<style scoped>` 中，不再堆入 `settings-view.css`。
   - **迁移时删旧覆盖**：将界面迁移到现有/扩展后的公共组件或主题变量时，同步删除已被替代的旧样式、硬编码颜色和局部 `!important` / 全局覆盖，避免并存两套实现。
   - **验收说明**：
     - 确认改动落在对应归属范围，未擅自修改全局 CSS、主题变量或共享视觉规范（若确需修改，注明设计确认结果与影响范围）。
     - 涉及组件或样式变动时，说明已核对的 `light` / `dark` / `lonetrail` 主题表现及未验证项；静态检查通过不代表浏览器视觉验收。
     - 涉及图标增删时，确认精灵表已更新且无散落手写 `<svg>` 或裸动作 Emoji。
