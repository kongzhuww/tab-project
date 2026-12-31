import { ensureViewStyles } from "../core/view-styles";
import {
  ensureFullscreenWorkspaceStyles,
  ensureIntegrationPanelsStyles,
  ensureMarkdownContentStyles,
} from "../styles/lazy-loaders";

let stylesPromise: Promise<void> | null = null;
let theaterStylesPromise: Promise<void> | null = null;

export function ensureBilibiliTheaterStyles(): Promise<void> {
  if (!theaterStylesPromise) {
    theaterStylesPromise = import("./bili-theater.css?inline").then((theater) => {
      ensureViewStyles("logicweaver-bili-theater-styles", theater.default, "components");
    }).catch(error => {
      theaterStylesPromise = null;
      throw error;
    });
  }
  return theaterStylesPromise;
}

export function ensureBilibiliWorkspaceStyles(): Promise<void> {
  if (!stylesPromise) {
    stylesPromise = Promise.all([
      import("./bili-favorites.css?inline"),
      import("./bili-subscription.css?inline"),
      import("./bili-modals.css?inline"),
      ensureBilibiliTheaterStyles(),
      ensureFullscreenWorkspaceStyles(),
      ensureIntegrationPanelsStyles(),
      ensureMarkdownContentStyles(),
    ]).then(([fav, sub, modals]) => {
      ensureViewStyles("logicweaver-bili-favorites-styles", fav.default, "components");
      ensureViewStyles("logicweaver-bili-subscription-styles", sub.default, "components");
      ensureViewStyles("logicweaver-bili-modals-styles", modals.default, "components");
    }).catch(error => {
      stylesPromise = null;
      throw error;
    });
  }
  return stylesPromise;
}
