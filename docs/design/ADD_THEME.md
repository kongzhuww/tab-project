# 新增主题接入手册

本文面向后续参与配色/主题设计的合作者。当前仓库已完成语义变量收口，**新增一套纯配色主题不需要在业务 CSS 中逐条写 `html[data-theme="..."]` 补丁**。

## 1. 只需改动 3 个 Token 文件

所有主题变量位于 `src/design/tokens/`（由 `src/styles/base.css` 通过 `index.css` 统一引入）：

| 文件 | 负责范围 | 关键变量 |
| :--- | :--- | :--- |
| `src/design/tokens/core.css` | 全局背景、文字、边框、表面、品牌强调色、Hero 卡片 | `--background`、`--panel`、`--surface`、`--surface-hover`、`--glass`、`--heading`、`--text`、`--muted`、`--dim`、`--border`、`--border-strong`、`--brand-accent`、`--brand-accent-hover`、`--brand-accent-soft`、`--brand-success`、`--brand-success-soft`、`--hero-card-*`、`--hero-search-*` |
| `src/design/tokens/controls.css` | 共享控件强调色、选中态、辅助强调色、警告/危险/状态色 | `--tp-control-accent`、`--tp-control-accent-hover`、`--tp-control-selected-bg` / `-fg` / `-shadow`、`--tp-accent-secondary` / `-soft`、`--tp-control-warning-*`、`--tp-control-danger-*`、`--tp-status-success-fg`、`--tp-status-rose`、`--tp-status-warning`、`--tp-status-warning-fg` |
| `src/design/tokens/surfaces.css` | 浮层/菜单/弹窗阴影与毛玻璃材质预设 | `--tp-surface-window-shadow`、`--tp-surface-modal-shadow`、`--tp-surface-menu-shadow`、`--tp-glass-fg`、`--tp-glass-tint`、`--tp-glass-alpha`、`--tp-glass-dense-bg`、`--tp-glass-border`、`--tp-glass-shadow`、`--tp-glass-drawer-*` |

在以上 3 个文件中新增对应的 `html[data-theme="<id>"] { ... }` 块即可。

> **设计边界**
> - `--window-focus-color` 由 `src/theme/focus-color.ts` 管理，**仅用于窗口聚焦边框与拖放落点**，不要挪作主按钮或徽章强调色。
> - 如果新主题包含**非颜色装饰**（例如背景网格、书脊条、特殊字体、启动页等），请放到 `src/styles/themes.css`（`layer(themes)`）并做好浮层/弹窗豁免，不要混进 `src/design/tokens/` 或业务 CSS。
> - 现有的 `lonetrail` ID 已去装饰化为纯“米色 / Beige”主题（保留 ID 仅兼容已有用户存储）；重新加入孤星主题时请使用独立的新 ID。

## 2. 主题注册入口

1. `src/theme/system-theme.ts`：在 `normalizeSystemTheme` 中加入新 ID。
2. `src/settings/SettingsAppearanceSection.vue`：在 `SYSTEM_THEMES` 中加入新卡片条目。
3. `src/settings/settings-view.css`：为新卡片补充 `.preview-<id>` 预览缩略图样式。
4. `src/i18n/locales/zh.ts` 与 `src/i18n/locales/en.ts`：补充 `theme.<id>` 与 `theme.<id>Desc`（保持中英文 key 一致）。
5. 视需要同步 `newtab-bootstrap.html` / `newtab-search.html` / `src/clock/settings-store.ts` / `src/services/core-sync-change.ts` 中的主题枚举。

## 3. 自动化门禁与验收命令

仓库已启用两个 CSS 棘轮门禁（只降不升）：
- `tests/architecture/css-important-baseline.json`（禁止新增多余 `!important`）
- `tests/architecture/css-bare-hex-baseline.json`（禁止在业务 CSS/Vue `<style>` 中新增裸 `#hex`，排除 `src/design/tokens/`、`*-theme.css` 与 `var(--x, #fallback)`）

提交前统一执行：

```bash
npm run build
node tools/toolbox/run.mjs verify --brief
node scripts/test-hero-contrast.mjs
node scripts/test-workspace-contrast.mjs
```

如需覆盖新主题，可在 `scripts/test-hero-contrast.mjs` 与 `scripts/test-workspace-contrast.mjs` 的主题列表中加入新 ID。
