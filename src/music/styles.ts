import { ensureViewStyles } from "../core/view-styles";

let stylesPromise: Promise<void> | null = null;

export function ensureMusicWorkspaceStyles(): Promise<void> {
  if (!stylesPromise) {
    stylesPromise = import("../styles/music-workspace.css?inline").then((mod) => {
      ensureViewStyles("logicweaver-music-styles", mod.default, "components");
    }).catch(error => {
      stylesPromise = null;
      throw error;
    });
  }
  return stylesPromise;
}
