/**
 * tab-project · Theme Instant Init
 * 在 <head> 中最先同步执行，确保主题变量首帧即刻生效，消灭白屏/闪黑
 */
import { watchLocalStorageKeys, readExtensionStorage, hasExtensionLocalStorage } from "../core/storage-repo";
import { applyFrame, cachedFrame } from "./frame";
import { applyGlass, cachedGlass, installLens } from "./liquid-glass";
import { switchTheme, normalizeSystemTheme } from './system-theme';
import { normalizeFocusColor, WINDOW_FOCUS_STORAGE_KEY } from './focus-color';

import { initMenuFont } from "./menu-font";

(() => {
  initMenuFont();
  try {
    const saved = localStorage.getItem("theme");
    const t = normalizeSystemTheme(saved);
    document.documentElement.dataset.theme = t;
    if (saved && saved !== t) localStorage.setItem("theme", t);

    const savedFocus = localStorage.getItem(WINDOW_FOCUS_STORAGE_KEY);
    if (savedFocus) {
      document.documentElement.style.setProperty("--window-focus-color", normalizeFocusColor(savedFocus));
    }

    const animSetting = localStorage.getItem("showStartupAnimation");
    const loaderSetting = localStorage.getItem("logicweaverEndfieldLoader");
    // 默认不启用：只有显式为 "1" 或 "true" 时才启用开屏动画
    const savedAnimation = animSetting ?? loaderSetting;
    const isAnimEnabled = savedAnimation === "1" || savedAnimation === "true";
    if (!isAnimEnabled) {
      document.documentElement.classList.add("skip-endfield-loader");
    } else {
      const startupStyle =
        localStorage.getItem("startupAnimationStyle") ||
        localStorage.getItem("logicweaverStartupStyle") ||
        "endfield";
      document.documentElement.dataset.startupStyle = startupStyle;
    }
    const displaySize = localStorage.getItem("logicweaverDisplaySize") || "auto";
    if (["classic", "compact", "large"].includes(displaySize)) {
      document.documentElement.dataset.displaySize = displaySize;
    } else {
      delete document.documentElement.dataset.displaySize;
    }
  } catch {}
})();

applyFrame(cachedFrame());
// The local mirror is available before CSS and Vue, including in embedded pages.
applyGlass(cachedGlass(), false);
document.addEventListener("DOMContentLoaded", installLens, { once: true });
window.addEventListener("storage", ({ key }) => {
  if (!key || key === "sceneFrame") applyFrame(cachedFrame());
  if (!key || key === "theme") switchTheme(localStorage.getItem("theme"));
  if (!key || key === "liquidGlass") applyGlass(cachedGlass(), false);
});
window.addEventListener("message", e => {
  if (e.origin === location.origin && e.source === parent && e.data?.type === "theme-change")
    switchTheme(e.data.theme);
});
if (hasExtensionLocalStorage()) {
  function update(values: Record<string, unknown>) {
    if ("sceneFrame" in values) applyFrame(values.sceneFrame, true);
    if ("theme" in values) {
      const theme = normalizeSystemTheme(values.theme);
      localStorage.setItem("theme", theme);
      switchTheme(theme);
    }
    if ("liquidGlass" in values) applyGlass(values.liquidGlass);
  }
  const keys = ["theme", "liquidGlass", "sceneFrame"];
  void readExtensionStorage(keys).then(update).catch(() => {});
  watchLocalStorageKeys(keys, changes => {
    if (changes.sceneFrame) update({ sceneFrame: changes.sceneFrame.newValue });
    if (changes.theme) update({ theme: changes.theme.newValue });
    if (changes.liquidGlass) update({ liquidGlass: changes.liquidGlass.newValue });
  });
}
