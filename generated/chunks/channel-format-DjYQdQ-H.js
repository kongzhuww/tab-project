function i(e) {
  const t = Math.max(0, Math.floor(e || 0)), a = Math.floor(t / 60), o = t % 60;
  return `${a}:${String(o).padStart(2, "0")}`;
}
function u(e) {
  const t = Number(e || 0);
  return !Number.isFinite(t) || t <= 0 ? "0" : t >= 1e8 ? `${(t / 1e8).toFixed(1).replace(/\.0$/, "")}亿` : t >= 1e4 ? `${(t / 1e4).toFixed(1).replace(/\.0$/, "")}万` : String(t);
}
function c(e) {
  const t = Math.max(0, Math.floor(e || 0)), a = Math.floor(t / 60), o = t % 60, n = (r) => String(r).padStart(2, "0");
  if (a >= 60) {
    const r = Math.floor(a / 60), s = a % 60;
    return `${n(r)}:${n(s)}:${n(o)}`;
  }
  return `${n(a)}:${n(o)}`;
}
function f(e) {
  if (!e) return 0;
  const t = String(e).split(":").map(Number);
  return t.length === 2 ? (t[0] || 0) * 60 + (t[1] || 0) : t.length === 3 ? (t[0] || 0) * 3600 + (t[1] || 0) * 60 + (t[2] || 0) : Number(e) || 0;
}
function p(e) {
  const t = String(e || "").split(/\r?\r\n/).map((r) => r.replace(/\s+/g, " ").trim()).filter(Boolean), a = t.filter((r, s) => s === 0 || r !== t[s - 1]).map((r) => /[。！？!?；;：:，,、…”’）》】）]$/.test(r) ? r : /^(为什么|为何|怎么|如何|什么|是否|谁|哪[个里])/.test(r) || /(吗|么|呢|为何|为什么|怎么|如何|多少|什么|哪[个里]|是否)$/.test(r) ? `${r}？` : `${r}。`), o = [];
  let n = "";
  return a.forEach((r) => {
    n += r, n.length >= 450 && (o.push(n), n = "");
  }), n && o.push(n), o;
}
export {
  i as a,
  p as b,
  c,
  u as f,
  f as p
};
