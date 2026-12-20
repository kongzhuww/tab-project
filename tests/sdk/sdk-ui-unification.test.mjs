import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readModuleBundle } from "../helpers/scan-source.mjs";

async function read(relPath) {
  return readFile(new URL(`../../${relPath}`, import.meta.url), "utf8");
}

test("SDK ui entrypoint exports unified primitives (AppModalShell, EmptyState, SegmentedTabs, AppButton, CustomSelect, AppIcon, AppPromptModal, AccountSetupGuide, PaginationBar, ContextMenuSurface, SearchInput)", async () => {
  const sdkUi = await read("src/sdk/ui.ts");
  for (const symbol of [
    "AppWindowFrame",
    "AppModalShell",
    "WindowControls",
    "CustomSelect",
    "CustomSelectOption",
    "AppIcon",
    "AppPromptModal",
    "AccountSetupGuide",
    "ModuleSettingsPanel",
    "PaginationBar",
    "BatchActionBar",
    "ContextMenuSurface",
    "SearchInput",
    "EmptyState",
    "EmptyStateVariant",
    "SegmentedTabs",
    "SegmentedTabOption",
    "AppButton",
    "AppButtonVariant",
    "AppSwitch",
    "AppSwitchSize",
    "AppSwitchTone",
    "useWindowDraggable",
  ]) {
    assert.ok(sdkUi.includes(symbol), `src/sdk/ui.ts should export ${symbol}`);
  }
});

test("zero native <select> elements remain across src/ Vue components", async () => {
  const allVue = await readModuleBundle("src", [".vue"]);
  assert.doesNotMatch(allVue, /<select\b/, "All native <select> elements should be replaced with SDK CustomSelect");

  for (const relPath of [
    "src/launcher/LauncherAiHotCard.vue",
    "src/sidepanel/SidePanelAiChat.vue",
    "src/viewers/FloatingDocumentViewer.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<CustomSelect\b/, `${relPath} should render CustomSelect`);
  }

  for (const relPath of [
    "src/stickers/StickerBoard.vue",
    "src/backpack/BackpackDialog.vue",
    "src/github/GitHubStarsContextMenus.vue",
    "src/github/GitHubMyRepos.vue",
    "src/todoist/TodoistTaskContextMenu.vue",
    "src/bilibili/BiliCommentImageContextMenu.vue",
    "src/bilibili/BiliUpGroupManager.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<ContextMoveSubmenu\b/, `${relPath} should unify folder/group move on ContextMoveSubmenu`);
  }

  for (const relPath of [
    "src/stickers/StickerBoard.vue",
    "src/backpack/components/ExplorerToolbar.vue",
    "src/launcher/LauncherMoveMenu.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<MoveMenuTree\b/, `${relPath} should unify folder move on MoveMenuTree`);
  }

  for (const relPath of [
    "src/bookmarks/BookmarkBoardSection.vue",
    "src/bookmarks/BookmarkBoardSidebar.vue",
    "src/backpack/components/ExplorerList.vue",
    "src/backpack/components/ExplorerGrid.vue",
    "src/stickers/StickerBoard.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<InlineTitleInput\b/, `${relPath} should use SDK InlineTitleInput for inline renames`);
  }
});

test("SDK PaginationBar supports compact mode and replaces hand-rolled pagers in music, wallpaper, and AI resource panels", async () => {
  const pagerSrc = await read("src/sdk/ui/PaginationBar.vue");
  assert.match(pagerSrc, /compact\?: boolean/);
  assert.match(pagerSrc, /is-compact/);
  assert.doesNotMatch(pagerSrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/music/MusicWorkspaceDialog.vue",
    "src/music/RhineMusicDialog.vue",
    "src/ai-workspace/ResourcePanel.vue",
    "src/bilibili/BiliCachePane.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/github/GitHubGlobalSearch.vue",
    "src/github/GitHubLocalSearch.vue",
    "src/stickers/StickerBoard.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<PaginationBar\b/, `${relPath} should use SDK PaginationBar`);
  }
});

test("SDK ContextMenuSurface wraps glass menu role and unifies high-frequency right-click menus", async () => {
  const surfaceSrc = await read("src/sdk/ui/ContextMenuSurface.vue");
  assert.match(surfaceSrc, /getGlassSurfaceProps\(/);
  assert.match(surfaceSrc, /useContextMenu\(/);
  assert.match(surfaceSrc, /var\(--tp-surface-overlay-bg\)/);
  assert.match(surfaceSrc, /var\(--tp-surface-overlay-border\)/);
  assert.doesNotMatch(surfaceSrc, /\bradius:\s*undefined\b/);
  assert.match(surfaceSrc, /--lw-glass-radius/);
  assert.doesNotMatch(surfaceSrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/backpack/BackpackDialog.vue",
    "src/stickers/StickerBoard.vue",
    "src/bookmarks/BookmarkContextMenu.vue",
    "src/github/GitHubStarsContextMenus.vue",
    "src/github/GitHubSidebarFolders.vue",
    "src/github/GitHubMyRepos.vue",
    "src/bilibili/BilibiliWorkspace.vue",
    "src/bilibili/BiliCommentImageContextMenu.vue",
    "src/todoist/TodoistTaskContextMenu.vue",
    "src/todoist/TodoistSectionMenu.vue",
    "src/launcher/HeroWidgetSizeButton.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<ContextMenuSurface\b/, `${relPath} should use SDK ContextMenuSurface`);
  }
});

test("SDK SearchInput provides IME-safe search with clear button and replaces scattered module search bars", async () => {
  const searchSrc = await read("src/sdk/ui/SearchInput.vue");
  assert.match(searchSrc, /<AppIcon name="search"/);
  assert.match(searchSrc, /<AppIcon name="close"/);
  assert.match(searchSrc, /onImeEnter\(/);
  assert.match(searchSrc, /var\(--surface/);
  assert.match(searchSrc, /var\(--border/);
  assert.match(searchSrc, /:where\(\.lw-search-input\)\s*\{\s*width:\s*100%;/);
  assert.doesNotMatch(searchSrc, /var\(--window-focus-color/);

  const biliFavCss = await read("src/bilibili/bili-favorites.css");
  assert.match(biliFavCss, /\.fo-bili-sort\s*\{[^}]*flex-shrink:\s*0/);
  assert.match(biliFavCss, /\.fo-bili-sort button\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(biliFavCss, /\.fo-bili-toolbar \.fo-bili-search-bar\s*\{[^}]*width:\s*212px/);

  for (const relPath of [
    "src/music/MusicWorkspaceDialog.vue",
    "src/music/RhineMusicDialog.vue",
    "src/backpack/components/ExplorerToolbar.vue",
    "src/stickers/StickerBoard.vue",
    "src/modules/PluginMarketPanel.vue",
    "src/ai-workspace/ResourcePanel.vue",
    "src/ai-workspace/AiHotPanel.vue",
    "src/ai-workspace/ModelProvidersPanel.vue",
    "src/ai-workspace/ProviderPicker.vue",
    "src/bilibili/BiliOrganizerDialogs.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/bilibili/BiliFavoritesPane.vue",
    "src/github/GitHubGlobalSearch.vue",
    "src/github/GitHubMyRepos.vue",
    "src/settings/SettingsWallpaperLibrary.vue",
    "src/todoist/TodoistInspectorBody.vue",
    "src/todoist/TaskRepositoryLinks.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<SearchInput\b/, `${relPath} should use SDK SearchInput`);
  }
});

test("SDK AppModalShell provides modeless draggable glass modal shell and replaces boilerplate across secondary modals", async () => {
  const shellSrc = await read("src/sdk/ui/AppModalShell.vue");
  assert.match(shellSrc, /aria-modal="false"/);
  assert.match(shellSrc, /useWindowDraggable\(/);
  assert.match(shellSrc, /attachNestedWheelScroll\(/);
  assert.match(shellSrc, /getGlassSurfaceProps\(/);
  assert.match(shellSrc, /<WindowControls\b/);
  assert.match(shellSrc, /var\(--window-focus-color/);
  assert.match(shellSrc, /var\(--tp-surface-overlay-bg\)/);
  assert.match(shellSrc, /var\(--tp-surface-overlay-border\)/);
  assert.doesNotMatch(shellSrc, /\bradius:\s*undefined\b/);
  assert.match(shellSrc, /--lw-glass-radius/);
  assert.doesNotMatch(shellSrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/modules/PluginMarketDialog.vue",
    "src/todoist/TodoistTaskModalShell.vue",
    "src/bilibili/BiliSubtitleModal.vue",
    "src/agents/SiteFinderModal.vue",
    "src/launcher/WebSitePreviewModal.vue",
    "src/agents/LivePeekModal.vue",
    "src/ai-workspace/SchedulePeekModal.vue",
    "src/ai-workspace/AiSettings.vue",
    "src/bilibili/BiliOrganizerDialogs.vue",
    "src/bilibili/BiliUpGroupManager.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<AppModalShell\b/, `${relPath} should use SDK AppModalShell`);
  }
});

test("SDK EmptyState standardizes empty, loading, and retry states across modules", async () => {
  await assertControlAccentTokensGuaranteed();
  const emptySrc = await read("src/sdk/ui/EmptyState.vue");
  assert.match(emptySrc, /"empty" \| "loading" \| "error"/);
  assert.match(emptySrc, /<AppButton\b/);
  assert.match(emptySrc, /border-top-color:\s*var\(--tp-control-accent\)/);
  assert.match(emptySrc, /color:\s*var\(--tp-control-accent\)/);
  assert.doesNotMatch(emptySrc, /#0284c7/);
  assert.match(emptySrc, /var\(--heading\b/);
  assert.match(emptySrc, /var\(--border\b/);
  assert.doesNotMatch(emptySrc, /--tp-surface-modal-radius/);
  assert.doesNotMatch(emptySrc, /--tp-surface-close-hover/);
  assert.doesNotMatch(emptySrc, /var\(--window-focus-color/);
  assert.doesNotMatch(emptySrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/modules/PluginMarketPanel.vue",
    "src/launcher/WebSitePreviewModal.vue",
    "src/agents/LivePeekModal.vue",
    "src/ai-workspace/SchedulePeekModal.vue",
    "src/agents/SiteFinderModal.vue",
    "src/music/MusicWorkspaceDialog.vue",
    "src/music/RhineMusicDialog.vue",
    "src/ai-workspace/ResourcePanel.vue",
    "src/ai-workspace/AiHotPanel.vue",
    "src/stickers/StickerBoard.vue",
    "src/backpack/components/ExplorerList.vue",
    "src/backpack/components/ExplorerGrid.vue",
    "src/github/GitHubStarsBoard.vue",
    "src/github/GitHubMyRepos.vue",
    "src/github/GitHubLocalSearch.vue",
    "src/github/HomeGitHubStarsBoard.vue",
    "src/bilibili/BiliFavoritesPane.vue",
    "src/bilibili/BiliFollowingPane.vue",
    "src/bilibili/BiliRecommendationsPane.vue",
    "src/bilibili/BiliSearchResultsView.vue",
    "src/bilibili/BiliCachePane.vue",
    "src/bilibili/BiliOrganizerDialogs.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/bilibili/BiliSubscriptionPlayer.vue",
    "src/bilibili/BilibiliWorkspace.vue",
    "src/sidepanel/SidePanelApp.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<EmptyState\b/, `${relPath} should use SDK EmptyState`);
  }
});

async function assertControlAccentTokensGuaranteed() {
  const [controlsCss, coreCss] = await Promise.all([
    read("src/design/tokens/controls.css"),
    read("src/design/tokens/core.css"),
  ]);
  assert.match(controlsCss, /:root\s*\{[^}]*--tp-control-accent:\s*#0284c7\b/s);
  assert.match(
    controlsCss,
    /html\[data-theme="light"\],\s*html\[data-theme="lonetrail"\]\s*\{[^}]*--tp-control-accent:\s*var\(--brand-accent\)/s
  );
  assert.match(coreCss, /html\[data-theme="light"\]\s*\{[^}]*--brand-accent:\s*#0284c7\b/s);
  assert.match(coreCss, /html\[data-theme="lonetrail"\]\s*\{[^}]*--brand-accent:\s*#0284c7\b/s);
}

test("SDK SegmentedTabs and AppButton unify pill switchers and action buttons with crisp brand colors", async () => {
  await assertControlAccentTokensGuaranteed();
  const tabsSrc = await read("src/sdk/ui/SegmentedTabs.vue");
  const btnSrc = await read("src/sdk/ui/AppButton.vue");

  assert.match(tabsSrc, /role="tablist"/);
  assert.match(tabsSrc, /role="tab"/);
  assert.match(tabsSrc, /background:\s*var\(--tp-control-accent\)/);
  assert.doesNotMatch(tabsSrc, /#0284c7/);
  assert.match(tabsSrc, /var\(--brand-success\)|#10b981/);
  assert.doesNotMatch(tabsSrc, /var\(--window-focus-color/);
  assert.doesNotMatch(tabsSrc, /background:\s*(?:#0f172a|#121212)/i);

  assert.match(btnSrc, /"primary" \| "secondary" \| "ghost" \| "danger"/);
  assert.match(btnSrc, /background:\s*var\(--tp-control-accent\)/);
  assert.doesNotMatch(btnSrc, /#0284c7/);
  assert.match(btnSrc, /var\(--tp-control-danger\)|#ef4444/);
  assert.doesNotMatch(btnSrc, /var\(--window-focus-color/);
  assert.doesNotMatch(btnSrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/ai-workspace/AiSettings.vue",
    "src/modules/PluginMarketDialog.vue",
    "src/modules/PluginMarketPanel.vue",
    "src/launcher/WebSitePreviewModal.vue",
    "src/launcher/LauncherAiHotCard.vue",
    "src/ai-workspace/TokenHudPopover.vue",
    "src/ai-workspace/HomeUsageCard.vue",
    "src/bilibili/BiliUpGroupManager.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<SegmentedTabs\b/, `${relPath} should use SDK SegmentedTabs`);
  }

  for (const relPath of [
    "src/sdk/ui/EmptyState.vue",
    "src/todoist/TodoistTaskModalShell.vue",
    "src/agents/SiteFinderModal.vue",
    "src/bilibili/BiliSubtitleModal.vue",
    "src/launcher/WebSitePreviewModal.vue",
    "src/agents/LivePeekModal.vue",
    "src/ai-workspace/SchedulePeekModal.vue",
    "src/music/MusicWorkspaceDialog.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<AppButton\b/, `${relPath} should use SDK AppButton`);
  }
});

test("SDK AppSwitch unifies toggle switches across settings, plugins, AI, sync, and Bilibili with crisp brand colors", async () => {
  await assertControlAccentTokensGuaranteed();
  const switchSrc = await read("src/sdk/ui/AppSwitch.vue");
  assert.match(switchSrc, /role="switch"/);
  assert.match(switchSrc, /background:\s*var\(--tp-control-accent\)/);
  assert.doesNotMatch(switchSrc, /#0284c7/);
  assert.match(switchSrc, /var\(--brand-success\)|#10b981/);
  assert.doesNotMatch(switchSrc, /var\(--window-focus-color/);
  assert.doesNotMatch(switchSrc, /background:\s*(?:#0f172a|#121212)/i);

  for (const relPath of [
    "src/settings/SettingsModulesSection.vue",
    "src/modules/PluginMarketPanel.vue",
    "src/modules/ExternalWebPluginsSection.vue",
    "src/agents/EmployeesPanel.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/sync/SyncOptions.vue",
    "src/ai-workspace/ModelProvidersPanel.vue",
    "src/ai-workspace/McpSettingsPanel.vue",
    "src/sync/WebDavSyncCard.vue",
    "src/settings/WorkspaceWallpaperSettings.vue",
    "src/ai-workspace/AiSchedulePanel.vue",
    "src/ai-workspace/NativeSettings.vue",
    "src/ai-workspace/McpMountPopover.vue",
    "src/ai-workspace/ResourceAttachment.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<AppSwitch\b/, `${relPath} should use SDK AppSwitch`);
  }
});

test("zero native window.confirm() calls remain across src/ and duplicate confirm modals delegate to appDialog", async () => {
  const allCode = await readModuleBundle("src", [".ts", ".vue"]);
  assert.doesNotMatch(allCode, /window\.confirm\(/, "Replace native window.confirm() with appDialog.confirm()");

  for (const relPath of [
    "src/agents/EmployeesPanel.vue",
    "src/ai-workspace/AiSchedulePanel.vue",
    "src/ai-workspace/ResourceAttachment.vue",
    "src/todoist/TodoistBoardModals.vue",
    "src/bilibili/organizer-dialog-store.ts",
  ]) {
    const src = await read(relPath);
    assert.match(src, /appDialog\.confirm\(/, `${relPath} should delegate confirmation to appDialog.confirm`);
  }

  const biliDialogs = await read("src/bilibili/BiliOrganizerDialogs.vue");
  assert.doesNotMatch(biliDialogs, /fo-custom-confirm-overlay/);
});

test("secondary dialogs respect dark/light theme tokens, MyRepos omits #topic chips, and zero undefined legacy CSS variables remain", async () => {
  for (const relPath of [
    "src/bilibili/BiliSubtitleModal.vue",
    "src/bilibili/BiliUpPreview.vue",
    "src/launcher/LauncherBookGuideDialog.vue",
  ]) {
    const src = await read(relPath);
    assert.doesNotMatch(
      src,
      /background(?:-color)?:\s*#(?:ffffff|f8fafc)\s*!important|color:\s*#(?:0f172a|1e293b)\s*!important/i,
      `${relPath} should not hardcode light-only !important surface/text colors`
    );
  }

  const myRepos = await read("src/github/GitHubMyRepos.vue");
  assert.doesNotMatch(myRepos, /myrepo-topic-chip/);
  assert.match(myRepos, /myrepo-group-label/);

  const allStyles = await readModuleBundle("src", [".vue", ".css"]);
  assert.doesNotMatch(
    allStyles,
    /var\(--(?:accent|hover|panel-hover|text-muted|font-family|border-hover|surface-active|surface-translucent|accent-contrast|lw-surface-muted)\b/,
    "All legacy undefined CSS custom properties should map to defined theme tokens"
  );
});

test("AppIcon sprite includes more-vertical and migrated menus, cards, modals, and toolbars avoid raw action glyphs", async () => {
  const spriteSrc = await read("src/icons/sprite-generated.ts");
  assert.match(spriteSrc, /"more-vertical":\s*"<symbol\b/, "sprite-generated.ts should include more-vertical icon");

  for (const relPath of [
    "src/bilibili/BiliFavoritesPane.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/github/GitHubStarsBoard.vue",
  ]) {
    const src = await read(relPath);
    assert.match(src, /<BatchActionBar\b/, `${relPath} should render SDK BatchActionBar`);
  }
  await assertControlAccentTokensGuaranteed();
  const batchBarSrc = await read("src/sdk/ui/BatchActionBar.vue");
  assert.match(batchBarSrc, /var\(--surface\b/);
  assert.match(batchBarSrc, /var\(--border\b/);
  assert.match(batchBarSrc, /var\(--heading\b/);
  assert.match(batchBarSrc, /var\(--tp-control-accent\)/);
  assert.doesNotMatch(batchBarSrc, /#0284c7/);
  assert.doesNotMatch(batchBarSrc, /background:\s*(?:#0f172a|#121212)/i);
  assert.doesNotMatch(batchBarSrc, /var\(--window-focus-color/);
  assert.doesNotMatch(batchBarSrc, /--tp-surface-close-hover/);

  const migratedFiles = [
    "src/github/GitHubStarsContextMenus.vue",
    "src/github/GitHubSidebarFolders.vue",
    "src/github/GitHubStarsBoard.vue",
    "src/github/GitHubStarsRepoCard.vue",
    "src/github/GitHubMyRepos.vue",
    "src/github/GitHubDashboard.vue",
    "src/todoist/TodoistSectionMenu.vue",
    "src/todoist/TodoistTaskContextMenu.vue",
    "src/todoist/TodoistProjectsToolbar.vue",
    "src/todoist/TodoistInspectorBody.vue",
    "src/todoist/TaskRepositoryLinks.vue",
    "src/todoist/TodoistDatePickerPopover.vue",
    "src/stickers/StickerBoard.vue",
    "src/bilibili/BilibiliWorkspace.vue",
    "src/bilibili/BiliCommentImageContextMenu.vue",
    "src/bilibili/BiliFavoritesPane.vue",
    "src/bilibili/BiliFollowingPane.vue",
    "src/bilibili/BiliRecommendationsPane.vue",
    "src/bilibili/BiliMiniPlayer.vue",
    "src/bilibili/BiliSubtitleModal.vue",
    "src/bilibili/BiliRadioPane.vue",
    "src/bilibili/BiliTheaterDialog.vue",
    "src/bilibili/BiliUpGroupManager.vue",
    "src/sdk/ui/AppPromptModal.vue",
    "src/bilibili/BiliHeroSearchBar.vue",
    "src/github/GitHubWorkspaceCard.vue",
    "src/bookmarks/BookmarkBoardSection.vue",
    "src/clock/WidgetTypographySettings.vue",
    "src/clock/MottoWidgetSettings.vue",
    "src/ai-workspace/TodoistPanel.vue",
    "src/ai-workspace/AiHotPanel.vue",
    "src/ai-workspace/ResourcePanel.vue",
    "src/ai-workspace/ResourceAttachment.vue",
    "src/ai-workspace/AiSchedulePanel.vue",
    "src/ai-workspace/AiScheduleOverlays.vue",
    "src/ai-workspace/SchedulePeekModal.vue",
    "src/agents/OrganizerPeekModal.vue",
    "src/agents/LivePeekModal.vue",
    "src/agents/SiteFinderModal.vue",
    "src/launcher/BoardFolderDialog.vue",
    "src/launcher/WebSitePreviewModal.vue",
    "src/music/MusicWorkspaceDialog.vue",
    "src/notifications/NotificationHost.vue",
    "src/sidepanel/SidePanelApp.vue",
    "src/weather/WeatherWidget.vue",
    "src/bookmarks/BookmarkDeleteFolderDialog.vue",
    "src/bookmarks/BookmarkBoardShell.vue",
    "src/bookmarks/BookmarkBookDialog.vue",
    "src/viewers/FloatingDocumentViewer.vue",
    "src/viewers/FloatingImageViewer.vue",
    "src/modules/SearchBookmarkFilter.vue",
    "src/settings/SettingsWallpaperLibrary.vue",
    "src/settings/SettingsShortcutsSection.vue",
  ];

  for (const relPath of migratedFiles) {
    const src = await read(relPath);
    assert.match(src, /<AppIcon\b/, `${relPath} should render AppIcon`);
    assert.doesNotMatch(
      src,
      /(?:✏️|🗑️|🗑|✕|✖|📋|📌|📍|⋮|🔄|↻)/,
      `${relPath} should not contain legacy raw action emoji/glyphs`
    );
  }
});

test("unified SDK controls, surfaces, and GitHub/bookmarks consumers share token entrypoints and all referenced --tp-* tokens are defined", async () => {
  const [tokensIndex, baseCss, assetsStyles, moduleShell, optionsShell, controlsCss, surfacesCss, typographyCss] =
    await Promise.all([
      read("src/design/tokens/index.css"),
      read("src/styles/base.css"),
      read("src/assets/styles.css"),
      read("src/styles/module-shell.css"),
      read("src/styles/options-shell.css"),
      read("src/design/tokens/controls.css"),
      read("src/design/tokens/surfaces.css"),
      read("src/sdk/ui/typography.css"),
    ]);

  assert.match(tokensIndex, /@import\s+["']\.\/core\.css["']/);
  assert.match(tokensIndex, /@import\s+["']\.\/controls\.css["']/);
  assert.match(tokensIndex, /@import\s+["']\.\/surfaces\.css["']/);
  assert.match(surfacesCss, /--tp-surface-overlay-bg:\s*var\(--panel\)/);
  assert.match(surfacesCss, /--tp-surface-overlay-border:\s*var\(--border\)/);
  assert.match(surfacesCss, /--tp-surface-window-header-pad-x:/);
  assert.match(surfacesCss, /html\[data-theme="light"\]/);
  assert.match(surfacesCss, /html\[data-theme="lonetrail"\]/);
  assert.match(baseCss, /@import\s+["']\.\.\/sdk\/ui\/typography\.css["']/);
  assert.match(baseCss, /@import\s+["']\.\.\/design\/tokens\/index\.css["']/);
  assert.match(assetsStyles, /@import\s+["']\.\.\/styles\/base\.css["']/);
  assert.match(moduleShell, /@import\s+["']\.\/base\.css["']/);
  assert.match(optionsShell, /@import\s+["']\.\/base\.css["']/);

  for (const entryPath of [
    "src/intro/main.ts",
    "src/sidepanel/index.ts",
    "src/todoist/embedded-main.ts",
    "src/settings/options-main.ts",
    "src/github/standalone-main.ts",
    "src/bilibili/standalone-main.ts",
  ]) {
    const entrySrc = await read(entryPath);
    assert.match(
      entrySrc,
      /import\s+["']\.\.\/(?:assets\/styles|styles\/(?:module|options)-shell)\.css["']/,
      `${entryPath} should load shared token-bearing base stylesheet`
    );
  }

  const definedTokens = new Set([
    ...(controlsCss.match(/--tp-[a-z0-9-]+(?=\s*:)/g) || []),
    ...(surfacesCss.match(/--tp-[a-z0-9-]+(?=\s*:)/g) || []),
    ...(typographyCss.match(/--tp-[a-z0-9-]+(?=\s*:)/g) || []),
  ]);

  const tokenConsumers = [
    "src/sdk/ui/AppButton.vue",
    "src/sdk/ui/AppSwitch.vue",
    "src/sdk/ui/SegmentedTabs.vue",
    "src/sdk/ui/PaginationBar.vue",
    "src/sdk/ui/SearchInput.vue",
    "src/core/AppWindowFrame.vue",
    "src/sdk/ui/AppModalShell.vue",
    "src/sdk/ui/AppPromptModal.vue",
    "src/sdk/ui/ContextMenuSurface.vue",
    "src/sdk/ui/WindowControls.vue",
    "src/sdk/ui/EmptyState.vue",
    "src/sdk/ui/BatchActionBar.vue",
    "src/sdk/ui/WorkspaceChannels.vue",
    "src/toolkit/glass-surface.css",
    "src/bookmarks/BookmarkBoardShell.vue",
    "src/bookmarks/BookmarkBoardSidebar.vue",
    "src/bookmarks/BookmarkContextMenu.vue",
    "src/bookmarks/BookmarkDeleteFolderDialog.vue",
    "src/github/GitHubSidebarFolders.vue",
    "src/github/GitHubStarsContextMenus.vue",
    "src/github/GitHubWorkspaceCard.vue",
    "src/github/github-stars-board.css",
    "src/styles/bookmarks.css",
    "src/styles/github-workspace.css",
  ];

  const channelsSrc = await read("src/sdk/ui/WorkspaceChannels.vue");
  assert.match(channelsSrc, /outline:\s*2px solid var\(--tp-control-focus-ring\)/);
  assert.doesNotMatch(channelsSrc, /var\(--window-focus-color/);

  let referencedCount = 0;
  for (const relPath of tokenConsumers) {
    const src = await read(relPath);
    for (const match of src.matchAll(/var\(\s*(--tp-[a-z0-9-]+)/g)) {
      const token = match[1];
      referencedCount += 1;
      assert.ok(
        definedTokens.has(token),
        `Token ${token} referenced in ${relPath} must be defined in controls.css, surfaces.css, or typography.css`
      );
    }
  }

  assert.ok(referencedCount > 0, "SDK controls, surfaces, and GitHub/bookmarks consumers should reference --tp-* tokens");
});
