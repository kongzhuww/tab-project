/**
 * tab-project · Theme Instant Init
 * 在 <head> 中最先同步执行，确保主题变量首帧即刻生效，消灭白屏/闪黑
 */
import { normalizeSystemTheme } from './system-theme';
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
