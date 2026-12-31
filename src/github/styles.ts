import { ensureViewStyles } from "../core/view-styles";
import { ensureFullscreenWorkspaceStyles, ensureMarkdownContentStyles } from "../styles/lazy-loaders";

let stylesPromise: Promise<void> | null = null;

export function ensureGitHubWorkspaceStyles(): Promise<void> {
  if (!stylesPromise) {
    stylesPromise = Promise.all([
      import("../styles/github-workspace.css?inline"),
      ensureFullscreenWorkspaceStyles(),
      ensureMarkdownContentStyles()
    ]).then(([mod]) => {
      ensureViewStyles("logicweaver-github-styles", mod.default, "components");
    }).catch(error => {
      stylesPromise = null;
      throw error;
    });
  }
  return stylesPromise;
}
