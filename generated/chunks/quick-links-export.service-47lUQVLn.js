import { s as a } from "./runtime-protocol-C_r09aKr.js";
import { s as u, l as c } from "./save-bookmark-DZJZHqIS.js";
function f(t) {
  return !!t?.id && /^https?:\/\//i.test(t.url || "");
}
function d(t) {
  try {
    const r = t?.url || "";
    if (!r) return "";
    const e = new URL(r);
    return e.protocol.includes("extension") ? "tab-project" : e.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
async function p() {
  for (const t of [{ active: !0, lastFocusedWindow: !0 }, { active: !0, currentWindow: !0 }])
    try {
      const r = await chrome.tabs.query(t);
      if (r?.[0]?.url) return r[0];
    } catch {
    }
  return null;
}
async function h() {
  try {
    const { rootId: t, rootTitle: r, sections: e } = await c(), s = [], o = {};
    for (const n of e)
      s.push(n.id), o[n.id] = n.title;
    return s.push(t), o[t] = r, { pages: s, labels: o };
  } catch {
  }
  return { pages: ["1"], labels: { 1: "书签栏" } };
}
async function k(t, r = "") {
  try {
    const e = await a({ type: "bookmarkCurrentPage", tab: t, targetPage: r });
    if (e?.ok) return { ok: !0, existed: e.existed, error: e.error };
  } catch {
  }
  return u({ url: t.url || "", title: t.title, targetSection: r });
}
export {
  p as g,
  f as i,
  h as l,
  k as s,
  d as t
};
