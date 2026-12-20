import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "../helpers/load-ts.mjs";
import { readModuleBundle } from "../helpers/scan-source.mjs";

async function read(relPath) {
  return readFile(new URL(`../../${relPath}`, import.meta.url), "utf8");
}

test("unified AppIcon and glass surface roles cover core frames, menus, drawers, and modals", async () => {
  const glassCss = await read("src/toolkit/glass-surface.css");
  for (const selector of [".lw-glass-menu", ".lw-glass-drawer", ".lw-glass-modal"]) {
    assert.ok(glassCss.includes(selector), `Missing ${selector} preset in glass-surface.css`);
    assert.ok(glassCss.includes(`html[data-theme="light"] .lw-glass-surface${selector}`), `Missing light theme override for ${selector}`);
    assert.ok(glassCss.includes(`html[data-theme="lonetrail"] .lw-glass-surface${selector}`), `Missing lonetrail theme override for ${selector}`);
  }
  for (const role of ["menu", "modal"]) {
    assert.match(
      glassCss,
      new RegExp(`\\.lw-glass-surface\\.lw-glass-${role}\\.is-glass-active,[\\s\\S]*?html\\[data-theme="light"\\] \\.lw-glass-surface\\.lw-glass-${role}\\.is-glass-active,[\\s\\S]*?html\\[data-theme="lonetrail"\\] \\.lw-glass-surface\\.lw-glass-${role}\\.is-glass-active\\s*\\{[\\s\\S]*?background:\\s*var\\(--tp-surface-overlay-bg\\)[\\s\\S]*?backdrop-filter:\\s*none`),
      `glass-surface.css ${role} preset should share solid --tp-surface-overlay-bg with backdrop-filter: none across all themes`
    );
  }

  const appWindowFrame = await read("src/core/AppWindowFrame.vue");
  const windowControls = await read("src/sdk/ui/WindowControls.vue");
  assert.match(appWindowFrame, /<WindowControls\b/);
  assert.match(appWindowFrame, /<AppIcon name="alert-triangle"/);
  assert.match(windowControls, /<AppIcon name="minus"/);
  assert.match(windowControls, /:name="isMaximized \? 'restore' : 'maximize'"/);
  assert.match(windowControls, /<AppIcon name="close"/);

  for (const menuPath of [
    "src/dock/DockContextMenu.vue",
    "src/launcher/BoardContextMenuShell.vue",
    "src/bookmarks/BookmarkNoteMenu.vue",
    "src/core/CustomSelect.vue",
    "src/ai-workspace/HomeUsageCard.vue",
    "src/ai-workspace/TokenHudPopover.vue",
    "src/commands/CommandPalette.vue",
  ]) {
    const src = await read(menuPath);
    assert.match(src, /getGlassSurfaceProps\(/, `${menuPath} should consume toolkit getGlassSurfaceProps`);
  }

  const appModalShell = await read("src/sdk/ui/AppModalShell.vue");
  assert.match(appModalShell, /getGlassSurfaceProps\(/, "AppModalShell.vue should consume toolkit getGlassSurfaceProps");
  assert.match(appModalShell, /<WindowControls\b/, "AppModalShell.vue should render SDK WindowControls");

  for (const drawerOrModalPath of [
    "src/viewers/FloatingDocumentViewer.vue",
    "src/github/GitHubNotificationDetailDrawer.vue",
    "src/todoist/TodoistInspectorDrawer.vue",
    "src/sidepanel/InPageSideDrawer.vue",
    "src/modules/PluginMarketDialog.vue",
    "src/settings/SettingsDialog.vue",
    "src/launcher/WebSiteTaskModal.vue",
    "src/github/GitHubTaskModal.vue",
    "src/bilibili/BiliVideoTaskModal.vue",
  ]) {
    const src = await read(drawerOrModalPath);
    assert.match(
      src,
      /(?:getGlassSurfaceProps\(|<AppModalShell\b)/,
      `${drawerOrModalPath} should consume toolkit getGlassSurfaceProps or SDK AppModalShell`
    );
  }

  for (const wheelConsumer of [
    "src/viewers/FloatingDocumentViewer.vue",
    "src/github/GitHubNotificationDetailDrawer.vue",
    "src/sidepanel/SidePanelAiChat.vue",
    "src/ai-workspace/TokenHudPopover.vue",
    "src/core/CustomSelect.vue",
  ]) {
    const src = await read(wheelConsumer);
    assert.match(src, /attachNestedWheelScroll\(/, `${wheelConsumer} should bind attachNestedWheelScroll`);
  }
});

test("legacy-home skin is retired and shared MusicPlayerFooter / PaginationBar primitives are wired", async () => {
  assert.equal(existsSync(new URL("../../src/legacy-home", import.meta.url)), false);
  const [stylesCssBundle, neteaseVue, rhineVue, biliBundle] = await Promise.all([
    readModuleBundle("src/styles", [".css"]),
    read("src/music/MusicWorkspaceDialog.vue"),
    read("src/music/RhineMusicDialog.vue"),
    readModuleBundle("src/bilibili", [".vue"]),
  ]);
  assert.doesNotMatch(stylesCssBundle, /body\.legacy-home/);
  assert.match(neteaseVue, /<MusicPlayerFooter\b/);
  assert.match(rhineVue, /<MusicPlayerFooter\b/);
  assert.equal((biliBundle.match(/<PaginationBar\b/g) || []).length, 8);
});

test("Bilibili comments drawer and Todoist workspace calendar/board use semantic theme tokens without per-theme overrides", async () => {
  const [biliModalsCss, biliSubCss, calCss, todoistCss, controlsTokens] = await Promise.all([
    read("src/bilibili/bili-modals.css"),
    read("src/bilibili/bili-subscription.css"),
    read("src/styles/todoist-calendar.css"),
    read("src/styles/todoist-workspace.css"),
    read("src/design/tokens/controls.css"),
  ]);

  assert.doesNotMatch(biliModalsCss, /html\[data-theme="dark"\]/);
  assert.doesNotMatch(biliSubCss, /html\[data-theme="dark"\]/);
  assert.match(biliSubCss, /\.bili-mini-comments-drawer\s*\{[^}]*background:var\(--panel\)/);

  assert.doesNotMatch(calCss, /data-theme=/);
  assert.match(calCss, /\.todoist-calendar-sidebar\s*\{[^}]*background:\s*var\(--panel/);
  assert.match(calCss, /\.todoist-cal-cell\.selected\s*\{[^}]*background:\s*var\(--tp-control-selected-bg\)/);
  assert.match(calCss, /\.todoist-cal-logo\s*\{[^}]*color:\s*var\(--tp-accent-secondary\)/);

  assert.doesNotMatch(todoistCss, /data-theme=/);
  assert.match(todoistCss, /\.todoist-workspace-body\s*\{[^}]*background:\s*var\(--panel\)/);
  assert.match(todoistCss, /\.todoist-board-task\s*\{[^}]*background:\s*var\(--panel\)/);
  assert.match(todoistCss, /\.todoist-project-tab\.active\s*\{[^}]*background:\s*var\(--brand-accent-soft\)/);

  for (const token of [
    "--tp-accent-secondary",
    "--tp-accent-secondary-soft",
    "--tp-control-selected-bg",
    "--tp-control-selected-fg",
    "--tp-control-warning-bg",
    "--tp-control-danger-soft",
  ]) {
    assert.ok(controlsTokens.includes(`${token}:`), `Missing ${token} in controls.css`);
  }
});

test("dark theme adapts main search suggestions, Bilibili search dropdown, GitHub Star board, and removes Dock market button", async () => {
  const [stylesBundle, ghBundle, ghCardVue, dockVue, coreTokens] = await Promise.all([
    readModuleBundle("src/styles", [".css"]),
    readModuleBundle("src/github", [".vue", ".css"]),
    read("src/github/GitHubWorkspaceCard.vue"),
    read("src/dock/AppDock.vue"),
    read("src/design/tokens/core.css"),
  ]);

  assert.ok(stylesBundle.includes('html[data-theme="dark"] .search-suggestions'));
  assert.ok(stylesBundle.includes('background: var(--panel, rgba(255,255,255,.98))'));
  assert.ok(stylesBundle.includes('html[data-theme="dark"] .card-fullscreen-bili-suggestions'));
  assert.ok(stylesBundle.includes('background:var(--panel, rgba(255,255,255,.98))'));
  assert.ok(ghBundle.includes('background: var(--panel, #ffffff);'));
  assert.ok(!ghBundle.includes('var(--bg,'));
  assert.match(ghCardVue, /\.gh-header-msg-btn:hover\s*\{[^}]*\bbackground:\s*var\(--surface-hover\)\s*;/);
  assert.match(coreTokens, /:root\s*\{[^}]*--surface-hover:\s*[^;\s][^;]*;/);
  assert.ok(!dockVue.includes('mac-dock-market-btn'));
});

test("window and plugin focus colors unify onto --window-focus-color with Settings customization", async () => {
  const { normalizeFocusColor, DEFAULT_WINDOW_FOCUS_COLOR } = await loadTsModule("src/theme/focus-color.ts");
  assert.equal(DEFAULT_WINDOW_FOCUS_COLOR, "#0ea5e9");
  assert.equal(normalizeFocusColor("#AbC"), "#aabbcc");
  assert.equal(normalizeFocusColor("#8B5CF6"), "#8b5cf6");
  assert.equal(normalizeFocusColor("not-a-color"), "#0ea5e9");

  const [appFrame, rhineVue, launcherBundle, stylesBundle, designTokensBundle, settingsBundle, themeInit] = await Promise.all([
    read("src/core/AppWindowFrame.vue"),
    read("src/music/RhineMusicDialog.vue"),
    readModuleBundle("src/bookmarks", [".vue"]),
    readModuleBundle("src/styles", [".css"]),
    readModuleBundle("src/design/tokens", [".css"]),
    readModuleBundle("src/settings", [".vue"]),
    read("src/theme/theme-init.ts"),
  ]);

  assert.ok(designTokensBundle.includes("--window-focus-color: #0ea5e9;"));
  assert.ok(appFrame.includes("var(--window-focus-color"));
  assert.ok(!appFrame.includes("rgba(244, 63, 94, 0.4)"));
  assert.ok(!rhineVue.includes(".lw-window-frame.workspace-focused"));
  assert.ok(!launcherBundle.includes(".lw-window-frame.workspace-focused"));
  assert.ok(stylesBundle.includes(".settings-dialog.workspace-focused"));
  assert.ok(stylesBundle.includes(".todoist-workspace.workspace-focused"));
  assert.ok(stylesBundle.includes("var(--window-focus-color"));
  assert.ok(settingsBundle.includes("focus-color-panel"));
  assert.ok(settingsBundle.includes("windowFocusColor"));
  assert.ok(themeInit.includes("WINDOW_FOCUS_STORAGE_KEY"));
});

test("AI workspace, agents, and core modals adopt unified glass, CustomSelect, and --window-focus-color", async () => {
  const [
    customSelect,
    providerPicker,
    composerTools,
    aiSchedule,
    aiScheduleCss,
    schedulePeek,
    employees,
    employeesCss,
    livePeek,
    siteFinder,
    organizerPeek,
    organizerPeekCss,
    appPrompt,
  ] = await Promise.all([
    read("src/core/CustomSelect.vue"),
    read("src/ai-workspace/ProviderPicker.vue"),
    read("src/ai-workspace/ComposerTools.vue"),
    read("src/ai-workspace/AiSchedulePanel.vue"),
    read("src/ai-workspace/ai-schedule-panel.css"),
    read("src/ai-workspace/SchedulePeekModal.vue"),
    read("src/agents/EmployeesPanel.vue"),
    read("src/agents/employees-panel.css"),
    read("src/agents/LivePeekModal.vue"),
    read("src/agents/SiteFinderModal.vue"),
    read("src/agents/OrganizerPeekModal.vue"),
    read("src/agents/organizer-peek-modal.css"),
    read("src/sdk/ui/AppPromptModal.vue"),
  ]);

  const appModalShell = await read("src/sdk/ui/AppModalShell.vue");
  assert.match(appModalShell, /getGlassSurfaceProps\(/, "AppModalShell.vue should use getGlassSurfaceProps");
  assert.ok(appModalShell.includes("var(--window-focus-color"), "AppModalShell.vue should use --window-focus-color");

  assert.ok(customSelect.includes("var(--window-focus-color"));
  for (const [name, src] of [
    ["ProviderPicker.vue", providerPicker],
    ["ComposerTools.vue", composerTools],
    ["AiSchedulePanel", `${aiSchedule}\n${aiScheduleCss}`],
    ["EmployeesPanel", `${employees}\n${employeesCss}`],
    ["OrganizerPeekModal", `${organizerPeek}\n${organizerPeekCss}`],
  ]) {
    assert.match(src, /getGlassSurfaceProps\(/, `${name} should use getGlassSurfaceProps`);
    assert.ok(src.includes("var(--window-focus-color"), `${name} should use --window-focus-color`);
  }
  assert.match(appPrompt, /getGlassSurfaceProps\(/, "AppPromptModal.vue should use getGlassSurfaceProps");
  assert.doesNotMatch(appPrompt, /var\(--window-focus-color/, "AppPromptModal.vue input focus should use shared control focus tokens instead of --window-focus-color");
  assert.match(appPrompt, /var\(--tp-control-accent\)/, "AppPromptModal.vue should use --tp-control-accent");
  assert.match(appPrompt, /var\(--tp-control-focus-ring\)/, "AppPromptModal.vue should use --tp-control-focus-ring");
  assert.match(appPrompt, /\.app-dialog-status\.is-error\s*\{\s*color:\s*var\(--danger/, "AppPromptModal.vue error status should preserve --danger");
  for (const [name, src] of [
    ["SchedulePeekModal.vue", schedulePeek],
    ["LivePeekModal.vue", livePeek],
    ["SiteFinderModal.vue", siteFinder],
  ]) {
    assert.match(src, /<AppModalShell\b/, `${name} should use SDK AppModalShell (which provides glass + --window-focus-color)`);
  }

  for (const [name, src] of [
    ["AiSchedulePanel.vue", aiSchedule],
    ["EmployeesPanel.vue", employees],
  ]) {
    assert.match(src, /<CustomSelect\b/, `${name} should use CustomSelect`);
    assert.doesNotMatch(src, /<select\b/, `${name} should not keep native <select>`);
  }
});
