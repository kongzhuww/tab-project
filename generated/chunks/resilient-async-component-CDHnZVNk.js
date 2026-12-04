import { G as u, d as t, H as e } from "./vendor-vue-CDQTI_pw.js";
function b(n, r = {}) {
  const {
    loadingText: i = "正在加载模块…",
    errorTitle: p = "模块加载失败（扩展可能刚刚更新）",
    delay: a = 180,
    timeout: s = 15e3,
    onClose: o
  } = r, d = t({
    setup() {
      return () => e(
        "div",
        {
          style: "display:flex;align-items:center;justify-content:center;padding:24px;color:var(--muted,#64748b);font-size:12px;"
        },
        i
      );
    }
  }), l = t({
    setup() {
      return () => e(
        "div",
        {
          style: "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px;color:var(--text,#334155);font-size:13px;text-align:center;"
        },
        [
          e("p", { style: "margin:0;font-weight:600;" }, p),
          e(
            "p",
            { style: "margin:0;font-size:12px;opacity:0.75;" },
            "刷新当前标签页即可恢复正常。"
          ),
          e("div", { style: "display:flex;gap:8px;margin-top:4px;" }, [
            e(
              "button",
              {
                type: "button",
                style: "padding:6px 14px;border-radius:6px;border:1px solid #0284c7;background:#0284c7;color:#fff;font-size:12px;font-weight:600;cursor:pointer;",
                onClick: () => window.location.reload()
              },
              "刷新页面"
            ),
            ...o ? [
              e(
                "button",
                {
                  type: "button",
                  style: "padding:6px 14px;border-radius:6px;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#334155);font-size:12px;cursor:pointer;",
                  onClick: o
                },
                "关闭"
              )
            ] : []
          ])
        ]
      );
    }
  });
  return u({
    loader: n,
    loadingComponent: d,
    errorComponent: l,
    delay: a,
    timeout: s,
    onError(g, c, x, f) {
      f <= 1 ? c() : x();
    }
  });
}
export {
  b as d
};
