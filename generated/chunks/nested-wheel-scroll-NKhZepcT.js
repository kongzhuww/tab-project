function h(e, l = 0.45) {
  const t = Number.isFinite(l) && l > 0 ? l : 0.45;
  return e * t;
}
function p(e, l, t = 1) {
  if (!e || l === 0) return !1;
  const r = e.scrollHeight - e.clientHeight;
  return r <= t ? !1 : l < 0 ? e.scrollTop > t : e.scrollTop < r - t;
}
function S(e, l, t = 1) {
  if (!e || l === 0) return !1;
  const r = e.scrollWidth - e.clientWidth;
  return r <= t ? !1 : l < 0 ? e.scrollLeft > t : e.scrollLeft < r - t;
}
function v(e, l, t, r = "vertical", n = 1) {
  const c = p(e, t, n), i = S(l, t, n);
  return r === "horizontal" ? i ? "horizontal" : c ? "vertical" : "none" : c ? "vertical" : i ? "horizontal" : "none";
}
function d(e, l) {
  let t = e instanceof HTMLElement ? e : null;
  for (; t && t !== l; ) {
    const n = window.getComputedStyle(t).overflowY;
    if ((n === "auto" || n === "scroll" || n === "overlay") && t.scrollHeight - t.clientHeight > 1)
      return t;
    t = t.parentElement;
  }
  return null;
}
function y(e, l = {}) {
  const t = l.priority ?? "vertical", r = l.edgeTolerance ?? 1, n = l.speed ?? 0.45, c = l.resolveVerticalContainer ?? d, i = (o) => {
    const a = Math.abs(o.deltaY) >= Math.abs(o.deltaX) ? o.deltaY : o.deltaX;
    if (a === 0) return;
    const s = c(o.target, e), f = v(s, e, a, t, r), u = h(a, n);
    f === "horizontal" ? (o.preventDefault(), e.scrollLeft += u) : f === "vertical" && s && (o.preventDefault(), s.scrollTop += u);
  };
  return e.addEventListener("wheel", i, { passive: !1 }), () => {
    e.removeEventListener("wheel", i);
  };
}
export {
  y as a
};
