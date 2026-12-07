import { ensureViewStyles } from "../core/view-styles";

const cached = new Map<string, Promise<void>>();

function loadStyleOnce(
  id: string,
  loader: () => Promise<{ default: string }>,
  layer = "components"
): Promise<void> {
  let pending = cached.get(id);
  if (!pending) {
    pending = loader().then((mod) => {
      ensureViewStyles(id, mod.default, layer);
    });
    cached.set(id, pending);
  }
  return pending;
}

export function ensureFullscreenWorkspaceStyles(): Promise<void> {
  return loadStyleOnce(
    "logicweaver-fullscreen-workspace-styles",
    () => import("./music-and-fullscreen.css?inline")
  );
}

export function ensureAihotFeedStyles(): Promise<void> {
  return Promise.all([
    loadStyleOnce("logicweaver-aihot-styles", () => import("./aihot-feed.css?inline")),
    ensureFullscreenWorkspaceStyles()
  ]).then(() => undefined);
}

export function ensureMarkdownContentStyles(): Promise<void> {
  return loadStyleOnce(
    "logicweaver-markdown-content-styles",
    () => import("./newtab-workspaces.css?inline")
  );
}

export function ensureAihotViewerStyles(): Promise<void> {
  return Promise.all([
    loadStyleOnce("logicweaver-aihot-viewer-styles", () => import("./aihot-viewer.css?inline")),
    ensureMarkdownContentStyles()
  ]).then(() => undefined);
}

export function ensureNavWheelStyles(): Promise<void> {
  return loadStyleOnce("logicweaver-nav-wheel-styles", () => import("./nav-wheel.css?inline"));
}

export function ensureIntegrationPanelsStyles(): Promise<void> {
  return loadStyleOnce(
    "logicweaver-integration-panels-styles",
    () => import("./newtab-integrations.css?inline")
  );
}
