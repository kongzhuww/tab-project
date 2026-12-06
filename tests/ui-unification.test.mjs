import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { loadTsModule } from "./helpers/load-ts.mjs";

async function read(relPath) {
  return readFile(new URL(`../${relPath}`, import.meta.url), "utf8");
}

test("unified AppIcon and glass surface roles cover core frames, menus, drawers, and modals", async () => {
  const glassCss = await read("src/toolkit/glass-surface.css");
  for (const selector of [".lw-glass-menu", ".lw-glass-drawer", ".lw-glass-modal"]) {
    assert.ok(glassCss.includes(selector), `Missing ${selector} preset in glass-surface.css`);
    assert.ok(glassCss.includes(`html[data-theme="light"] .lw-glass-surface${selector}`), `Missing light theme override for ${selector}`);
    assert.ok(glassCss.includes(`html[data-theme="lonetrail"] .lw-glass-surface${selector}`), `Missing lonetrail theme override for ${selector}`);
  }

  const appWindowFrame = await read("src/core/AppWindowFrame.vue");
  assert.match(appWindowFrame, /<AppIcon name="minus"/);
  assert.match(appWindowFrame, /:name="isMaximized \? 'restore' : 'maximize'"/);
  assert.match(appWindowFrame, /<AppIcon name="close"/);
  assert.match(appWindowFrame, /<AppIcon name="alert-triangle"/);

  for (const menuPath of [
    "src/dock/DockContextMenu.vue",
    "src/bookmarks/BookmarkBoardMenu.vue",
    "src/bookmarks/BookmarkNoteMenu.vue",
    "src/core/CustomSelect.vue",
    "src/ai-workspace/HomeUsageCard.vue",
    "src/ai-workspace/TokenHudPopover.vue",
    "src/commands/CommandPalette.vue",
  ]) {
    const src = await read(menuPath);
    assert.match(src, /getGlassSurfaceProps\(/, `${menuPath} should consume toolkit getGlassSurfaceProps`);
  }

  for (const drawerOrModalPath of [
    "src/backpack/BackpackArticleReaderDrawer.vue",
    "src/github/GitHubRepoDetailDrawer.vue",
    "src/github/GitHubNotificationDetailDrawer.vue",
    "src/todoist/TodoistInspectorDrawer.vue",
    "src/sidepanel/InPageSideDrawer.vue",
    "src/modules/PluginMarketDialog.vue",
    "src/viewers/AihotViewer.vue",
    "src/settings/SettingsDialog.vue",
    "src/launcher/WebSiteTaskModal.vue",
    "src/github/GitHubTaskModal.vue",
    "src/bilibili/BiliVideoTaskModal.vue",
  ]) {
    const src = await read(drawerOrModalPath);
    assert.match(src, /getGlassSurfaceProps\(/, `${drawerOrModalPath} should consume toolkit getGlassSurfaceProps`);
  }

  for (const wheelConsumer of [
    "src/backpack/BackpackArticleReaderDrawer.vue",
    "src/github/GitHubRepoDetailDrawer.vue",
    "src/github/GitHubNotificationDetailDrawer.vue",
    "src/sidepanel/SidePanelAiChat.vue",
    "src/ai-workspace/TokenHudPopover.vue",
    "src/core/CustomSelect.vue",
    "src/viewers/AihotViewer.vue",
  ]) {
    const src = await read(wheelConsumer);
    assert.match(src, /attachNestedWheelScroll\(/, `${wheelConsumer} should bind attachNestedWheelScroll`);
  }
});

test("legacy classic homepage files remain decoupled from glass toolkit styling", async () => {
  const entries = await readdir(new URL("../src/legacy-home", import.meta.url));
  assert.ok(entries.includes("AppLauncherLegacy.vue"));
  for (const name of entries) {
    if (!name.endsWith(".vue")) continue;
    const src = await read(`src/legacy-home/${name}`);
    assert.doesNotMatch(src, /getGlassSurfaceProps|lw-glass-surface/, `${name} must remain decoupled from glass toolkit`);
  }
});

test("dark theme covers Bilibili comments drawer and Todoist workspace calendar/board", async () => {
  const [biliCss, calCss, winCss] = await Promise.all([
    read("src/bilibili/BiliFavorites.css"),
    read("src/styles/newtab-calendar.css"),
    read("src/styles/newtab-windows.css"),
  ]);

  for (const selector of [
    'html[data-theme="dark"] .bili-mini-comments-body .bili-comment-uname',
    'html[data-theme="dark"] .bili-mini-comments-body .bili-comment-text',
    'html[data-theme="dark"] .bili-mini-comments-body .bili-comment-sub-list',
    'html[data-theme="dark"] .bili-mini-comments-foot',
    'html[data-theme="dark"] .bili-mini-comments-more-btn',
  ]) {
    assert.ok(biliCss.includes(selector), `Missing ${selector} in BiliFavorites.css`);
  }

  for (const selector of [
    'html[data-theme="dark"] .cal-nav-label',
    'html[data-theme="dark"] .cal-nav-btn',
  ]) {
    assert.ok(calCss.includes(selector), `Missing ${selector} in newtab-calendar.css`);
  }

  for (const selector of [
    '[data-theme="dark"] .todoist-workspace-body',
    '[data-theme="dark"] .todoist-board-column-head h3',
    '[data-theme="dark"] .todoist-board-task',
    '[data-theme="dark"] .todoist-board-task-title',
    '[data-theme="dark"] .todoist-column-add',
    '[data-theme="dark"] .todoist-inline-add',
    '[data-theme="dark"] .todoist-detail-panel',
  ]) {
    assert.ok(winCss.includes(selector), `Missing ${selector} in newtab-windows.css`);
  }
});

test("dark theme adapts main search suggestions, Bilibili search dropdown, GitHub Star board, and removes Dock market button", async () => {
  const [newtabCss, compCss, starsVue, ghCardVue, dockVue] = await Promise.all([
    read("src/styles/newtab.css"),
    read("src/styles/newtab-components.css"),
    read("src/github/GitHubStarsBoard.vue"),
    read("src/github/GitHubWorkspaceCard.vue"),
    read("src/dock/MacDock.vue"),
  ]);

  assert.ok(newtabCss.includes('html[data-theme="dark"] .search-suggestions'));
  assert.ok(newtabCss.includes('background: var(--panel, rgba(255,255,255,.98))'));
  assert.ok(compCss.includes('html[data-theme="dark"] .card-fullscreen-bili-suggestions'));
  assert.ok(compCss.includes('background:var(--panel, rgba(255,255,255,.98))'));
  assert.ok(starsVue.includes('background: var(--background, #f1f5f9);'));
  assert.ok(!starsVue.includes('var(--bg,'));
  assert.ok(ghCardVue.includes('var(--surface-hover, #e2e8f0)'));
  assert.ok(!dockVue.includes('mac-dock-market-btn'));
});

test("window and plugin focus colors unify onto --window-focus-color with Settings customization", async () => {
  const { normalizeFocusColor, DEFAULT_WINDOW_FOCUS_COLOR } = await loadTsModule("src/theme/focus-color.ts");
  assert.equal(DEFAULT_WINDOW_FOCUS_COLOR, "#0ea5e9");
  assert.equal(normalizeFocusColor("#AbC"), "#aabbcc");
  assert.equal(normalizeFocusColor("#8B5CF6"), "#8b5cf6");
  assert.equal(normalizeFocusColor("not-a-color"), "#0ea5e9");

  const [appFrame, rhineVue, dawnItemVue, launcherVue, newtabCss, compCss, winCss, settingsVue, themeInit] = await Promise.all([
    read("src/core/AppWindowFrame.vue"),
    read("src/music/RhineMusicDialog.vue"),
    read("src/bookmarks/DawnItemDialog.vue"),
    read("src/bookmarks/BookmarkLauncherDialog.vue"),
    read("src/styles/newtab.css"),
    read("src/styles/newtab-components.css"),
    read("src/styles/newtab-windows.css"),
    read("src/settings/SettingsView.vue"),
    read("src/theme/theme-init.ts"),
  ]);

  assert.ok(newtabCss.includes("--window-focus-color: #0ea5e9;"));
  assert.ok(appFrame.includes("var(--window-focus-color"));
  assert.ok(!appFrame.includes("rgba(244, 63, 94, 0.4)"));
  assert.ok(!rhineVue.includes(".lw-window-frame.workspace-focused"));
  assert.ok(!dawnItemVue.includes(".lw-window-frame.workspace-focused"));
  assert.ok(!launcherVue.includes(".lw-window-frame.workspace-focused"));
  assert.ok(compCss.includes(".settings-dialog.workspace-focused"));
  assert.ok(winCss.includes(".todoist-workspace.workspace-focused"));
  assert.ok(winCss.includes("var(--window-focus-color"));
  assert.ok(newtabCss.includes("var(--window-focus-color"));
  assert.ok(settingsVue.includes("focus-color-panel"));
  assert.ok(settingsVue.includes("windowFocusColor"));
  assert.ok(themeInit.includes("WINDOW_FOCUS_STORAGE_KEY"));
});

test("AI workspace, agents, and core modals adopt unified glass, CustomSelect, and --window-focus-color", async () => {
  const [
    customSelect,
    providerPicker,
    composerTools,
    aiSchedule,
    schedulePeek,
    employees,
    livePeek,
    siteFinder,
    organizerPeek,
    appPrompt,
  ] = await Promise.all([
    read("src/core/CustomSelect.vue"),
    read("src/ai-workspace/ProviderPicker.vue"),
    read("src/ai-workspace/ComposerTools.vue"),
    read("src/ai-workspace/AiSchedulePanel.vue"),
    read("src/ai-workspace/SchedulePeekModal.vue"),
    read("src/agents/EmployeesPanel.vue"),
    read("src/agents/LivePeekModal.vue"),
    read("src/agents/SiteFinderModal.vue"),
    read("src/agents/OrganizerPeekModal.vue"),
    read("src/core/AppPromptModal.vue"),
  ]);

  assert.ok(customSelect.includes("var(--window-focus-color"));
  for (const [name, src] of [
    ["ProviderPicker.vue", providerPicker],
    ["ComposerTools.vue", composerTools],
    ["AiSchedulePanel.vue", aiSchedule],
    ["SchedulePeekModal.vue", schedulePeek],
    ["EmployeesPanel.vue", employees],
    ["LivePeekModal.vue", livePeek],
    ["SiteFinderModal.vue", siteFinder],
    ["OrganizerPeekModal.vue", organizerPeek],
    ["AppPromptModal.vue", appPrompt],
  ]) {
    assert.match(src, /getGlassSurfaceProps\(/, `${name} should use getGlassSurfaceProps`);
    assert.ok(src.includes("var(--window-focus-color"), `${name} should use --window-focus-color`);
  }

  for (const [name, src] of [
    ["AiSchedulePanel.vue", aiSchedule],
    ["EmployeesPanel.vue", employees],
  ]) {
    assert.match(src, /<CustomSelect\b/, `${name} should use CustomSelect`);
    assert.doesNotMatch(src, /<select\b/, `${name} should not keep native <select>`);
  }
});
