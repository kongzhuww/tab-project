import { mountNativeReadSetup } from "./native-setup";
import { normalizeSystemTheme } from "../theme/system-theme";
try { document.documentElement.dataset.theme = normalizeSystemTheme(localStorage.getItem("theme")); } catch { document.documentElement.dataset.theme = "light"; }
window.addEventListener("storage", event => {
  if (event.key === "theme") document.documentElement.dataset.theme = normalizeSystemTheme(event.newValue);
});
mountNativeReadSetup();
