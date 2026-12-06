import { E as h, d as f, G as r } from "./vendor-vue-DOKIb4WN.js";
const a = "#0ea5e9", n = "windowFocusColor", E = [
  { hex: "#0ea5e9", labelKey: "theme.focusColor.presetSky" },
  { hex: "#10b981", labelKey: "theme.focusColor.presetEmerald" },
  { hex: "#8b5cf6", labelKey: "theme.focusColor.presetViolet" },
  { hex: "#f43f5e", labelKey: "theme.focusColor.presetRose" },
  { hex: "#f59e0b", labelKey: "theme.focusColor.presetAmber" },
  { hex: "#ed821b", labelKey: "theme.focusColor.presetRhine" },
  { hex: "#64748b", labelKey: "theme.focusColor.presetSlate" }
];
let p = !1;
function b(e, t = a) {
  if (typeof e != "string") return t;
  const o = e.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(o)) return o;
  if (/^#[0-9a-f]{3}$/.test(o)) {
    const [, i, s, c] = o;
    return `#${i}${i}${s}${s}${c}${c}`;
  }
  return t;
}
function l(e, t = {}) {
  const o = b(e);
  if (typeof document < "u" && document.documentElement?.style && document.documentElement.style.setProperty("--window-focus-color", o), t.persistLocal && typeof localStorage < "u")
    try {
      localStorage.setItem(n, o);
    } catch {
    }
  return o;
}
function w() {
  if (!(typeof document > "u")) {
    try {
      const e = typeof localStorage < "u" ? localStorage.getItem(n) : null;
      l(e || a);
    } catch {
      l(a);
    }
    if (!p) {
      if (p = !0, typeof chrome < "u" && chrome?.storage?.local)
        try {
          chrome.storage.local.get([n]).then((e) => {
            e?.[n] && l(e[n], { persistLocal: !0 });
          }).catch(() => {
          });
        } catch {
        }
      typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((e, t) => {
        t !== "local" || !e?.[n] || l(e[n].newValue, { persistLocal: !0 });
      });
    }
  }
}
function F(e, t = {}) {
  const {
    loadingText: o = "正在加载模块…",
    errorTitle: i = "模块加载失败（扩展可能刚刚更新）",
    delay: s = 180,
    timeout: c = 15e3,
    onClose: d
  } = t, u = f({
    setup() {
      return () => r(
        "div",
        {
          style: "display:flex;align-items:center;justify-content:center;padding:24px;color:var(--muted,#64748b);font-size:12px;"
        },
        o
      );
    }
  }), m = f({
    setup() {
      return () => r(
        "div",
        {
          style: "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px;color:var(--text,#334155);font-size:13px;text-align:center;"
        },
        [
          r("p", { style: "margin:0;font-weight:600;" }, i),
          r(
            "p",
            { style: "margin:0;font-size:12px;opacity:0.75;" },
            "刷新当前标签页即可恢复正常。"
          ),
          r("div", { style: "display:flex;gap:8px;margin-top:4px;" }, [
            r(
              "button",
              {
                type: "button",
                style: "padding:6px 14px;border-radius:6px;border:1px solid #0284c7;background:#0284c7;color:#fff;font-size:12px;font-weight:600;cursor:pointer;",
                onClick: () => window.location.reload()
              },
              "刷新页面"
            ),
            ...d ? [
              r(
                "button",
                {
                  type: "button",
                  style: "padding:6px 14px;border-radius:6px;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#334155);font-size:12px;cursor:pointer;",
                  onClick: d
                },
                "关闭"
              )
            ] : []
          ])
        ]
      );
    }
  });
  return h({
    loader: e,
    loadingComponent: u,
    errorComponent: m,
    delay: s,
    timeout: c,
    onError(C, y, x, g) {
      g <= 1 ? y() : x();
    }
  });
}
export {
  a as D,
  E as W,
  l as a,
  n as b,
  F as d,
  w as i,
  b as n
};
