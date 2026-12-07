import { ensureViewStyles } from "../core/view-styles";
import { ensureFullscreenWorkspaceStyles, ensureIntegrationPanelsStyles } from "../styles/lazy-loaders";

let stylesPromise: Promise<void> | null = null;

export function ensureBilibiliWorkspaceStyles(): Promise<void> {
  if (!stylesPromise) {
    stylesPromise = Promise.all([
      import("./BiliFavorites.css?inline"),
      import("./bili-subscription.css?inline"),
      import("./bili-modals.css?inline"),
      ensureFullscreenWorkspaceStyles(),
      ensureIntegrationPanelsStyles(),
    ]).then(([fav, sub, modals]) => {
      ensureViewStyles("logicweaver-bili-favorites-styles", fav.default, "components");
      ensureViewStyles("logicweaver-bili-subscription-styles", sub.default, "components");
      ensureViewStyles("logicweaver-bili-modals-styles", modals.default, "components");
    });
  }
  return stylesPromise;
}
