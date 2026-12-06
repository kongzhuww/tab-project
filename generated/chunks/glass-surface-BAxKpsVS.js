function c(e) {
  if (e !== void 0)
    return typeof e == "number" ? `${e}px` : e;
}
function g(e = {}) {
  const s = ["lw-glass-surface"];
  e.role && e.role !== "surface" && s.push(`lw-glass-${e.role}`), e.hover && s.push("lw-glass-hover"), e.active && s.push("is-glass-active"), e.dense && s.push("lw-glass-dense");
  const r = {};
  e.blur !== void 0 && (r["--lw-glass-blur"] = `${e.blur}px`), e.saturate !== void 0 && (r["--lw-glass-saturate"] = `${e.saturate}%`);
  const u = c(e.radius);
  return u !== void 0 && (r["--lw-glass-radius"] = u), { class: s, style: r };
}
function d(e, s = 140) {
  let r = !1, u = null;
  function l(t) {
    r !== t && (r = t, e?.(t));
  }
  function a() {
    u !== null && (clearTimeout(u), u = null);
  }
  function i() {
    a(), l(!0);
  }
  function f() {
    if (a(), s <= 0) {
      l(!1);
      return;
    }
    u = setTimeout(() => {
      u = null, l(!1);
    }, s);
  }
  function n() {
    a();
  }
  return {
    get active() {
      return r;
    },
    onEnter: i,
    onLeave: f,
    dispose: n
  };
}
export {
  g,
  d as u
};
