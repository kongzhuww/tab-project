import { menuFontFamily, normalizeMenuFont } from "../sdk/ui/font-presets";
const key = "tabProjectContextMenuFont";
export const menuFontChanged = "tab-project:menu-font-changed";
export function readMenuFont() { try { return normalizeMenuFont(localStorage.getItem(key)); } catch { return "system"; } }
function apply(font: string) {
  document.documentElement.dataset.contextMenuFont = font;
  document.documentElement.style?.setProperty("--tp-context-font", menuFontFamily(font));
}
export function setMenuFont(value: string) {
  const font = normalizeMenuFont(value);
  try { localStorage.setItem(key, font); } catch { return false; }
  apply(font);
  window.dispatchEvent(new CustomEvent(menuFontChanged, { detail: font }));
  return true;
}
export function initMenuFont() {
  apply(readMenuFont());
  if (typeof window === "undefined") return;
  window.addEventListener?.("storage", event => { if (event.key === null || event.key === key) { const font = readMenuFont(); apply(font); window.dispatchEvent(new CustomEvent(menuFontChanged, { detail: font })); } });
}
