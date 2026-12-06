import { s as c } from "./chunks/runtime-protocol-C_r09aKr.js";
const t = chrome.runtime.getURL("newtab.html"), n = chrome.runtime.getURL("newtab-search.html");
let r = !1;
function a(e) {
  r || (r = !0, location.replace(e));
}
const o = setTimeout(() => a(t), 1500);
async function i() {
  try {
    if (typeof chrome < "u" && chrome?.storage?.local?.get) {
      const e = await chrome.storage.local.get(["enableQuickSearch", "singleNewTab"]);
      if ((e?.enableQuickSearch ?? e?.singleNewTab) !== !0) {
        clearTimeout(o), a(t);
        return;
      }
    }
  } catch {
  }
  try {
    const e = await c({ type: "routeNewTab" });
    clearTimeout(o), a(e?.action === "open-search" ? n : t);
  } catch {
    clearTimeout(o), a(t);
  }
}
i();
