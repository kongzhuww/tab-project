import { o as h, b as L, q as m, s as g } from "./vendor-vue-B7rxKSVJ.js";
const R = "tab-project-workspace-wallpapers", u = "wallpapers", f = "workspace-wallpaper-changed", k = "workspaceWallpaperRevision:", W = 20 * 1024 * 1024;
let i = null;
function E() {
  if (i && i.idb === indexedDB) return i.promise;
  const t = indexedDB, n = new Promise((s, a) => {
    const e = t.open(R, 1);
    e.onupgradeneeded = () => e.result.createObjectStore(u), e.onsuccess = () => {
      const o = e.result, l = () => {
        i?.promise === n && (i = null);
      };
      o.onversionchange = () => {
        l(), o.close();
      }, o.onclose = l, s(o);
    }, e.onerror = () => {
      i?.promise === n && (i = null), a(e.error || new Error("无法打开壁纸存储"));
    };
  });
  return i = { idb: t, promise: n }, n;
}
async function y(t) {
  const n = await E();
  return new Promise((s, a) => {
    const e = n.transaction(u, "readonly").objectStore(u).get(t);
    e.onsuccess = () => s(e.result || { enabled: !1, image: null, name: "" }), e.onerror = () => a(e.error || new Error("读取背景失败"));
  });
}
async function O(t, n) {
  if (n.image && (!n.image.type.startsWith("image/") || n.image.size > W))
    throw new Error("请选择不超过 20 MB 的图片。");
  const s = await E();
  await new Promise((a, e) => {
    const o = s.transaction(u, "readwrite"), l = o.objectStore(u), d = l.get(t);
    d.onsuccess = () => {
      const p = d.result || { enabled: !1, image: null, name: "" };
      l.put({ ...p, ...n }, t);
    }, o.oncomplete = () => a(), o.onerror = () => e(o.error || new Error("保存背景失败")), o.onabort = () => e(o.error || new Error("保存背景失败"));
  }), window.dispatchEvent(new CustomEvent(f, { detail: t })), typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.set({ [k + t]: `${Date.now()}-${Math.random()}` }).catch(() => {
  });
}
function S(t) {
  const n = m({ enabled: !1, image: null, name: "" }), s = m(""), a = m("");
  let e = 0;
  async function o() {
    const r = ++e;
    try {
      const c = await y(t);
      if (r !== e) return;
      const w = a.value;
      n.value = c;
      const b = c.selection?.blob || c.image;
      a.value = c.enabled && b ? URL.createObjectURL(b) : "", w && URL.revokeObjectURL(w), s.value = "";
    } catch {
      r === e && (s.value = "背景读取失败");
    }
  }
  const l = g(() => {
    if (!n.value.enabled) return null;
    const r = n.value.selection;
    if (!r) return a.value ? { kind: "image", src: a.value } : null;
    if (r.kind === "web") return r.pack ? { kind: "web", pack: r.pack } : null;
    if (r.kind === "css") return r.background ? { kind: "css", background: r.background } : null;
    const c = a.value || r.src;
    return c ? { kind: r.kind, src: c } : null;
  }), d = g(() => l.value ? { "--workspace-wallpaper-enabled": "1" } : void 0);
  function p(r) {
    r.detail === t && o();
  }
  function v(r, c) {
    c === "local" && r[k + t] && o();
  }
  return h(() => {
    o(), window.addEventListener(f, p), typeof chrome < "u" && chrome.storage?.onChanged?.addListener(v);
  }), L(() => {
    e++, window.removeEventListener(f, p), typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(v), a.value && URL.revokeObjectURL(a.value);
  }), { value: n, style: d, media: l, error: s, reload: o };
}
export {
  O as s,
  S as u
};
