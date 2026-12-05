import { a as C, r as T } from "./vendor-vue-F3c1IavX.js";
let n = 0, t = null;
const I = () => ({
  open: !1,
  item: null,
  title: "",
  sourceName: "AI HOT",
  published: "",
  score: "",
  summary: "",
  reason: "",
  url: "#",
  content: "",
  loading: !1,
  copied: !1,
  importing: !1,
  imported: !1,
  isAiHot: !0,
  platformBadge: "AI HOT"
}), o = T(I());
let i = {};
const d = {
  getSnapshot() {
    return C(o);
  },
  update(e) {
    Object.assign(o, e);
  },
  openArticle(e, s = "") {
    const p = e.title || e.headline || e.name || "无标题", u = e.summary || e.description || e.excerpt || e.digest || e.abstract || "", g = e.source?.name || e.sourceName || "AI HOT", m = e.published || e.publishedAt || e.time || e.date || "", A = e.score ? String(e.score) : "", f = e.sourceUrl || e.source_url || e.originalUrl || e.url || e.link || "#", r = !!(s && s.trim()), h = e.isAiHot !== !1 && !r, b = e.platformBadge || (h ? "AI HOT" : "资讯");
    Object.assign(o, {
      open: !0,
      item: e,
      title: p,
      sourceName: g,
      published: m,
      score: A,
      summary: u,
      reason: e.reason || "",
      url: f,
      content: s || "",
      loading: !r,
      copied: !1,
      importing: !1,
      imported: !1,
      isAiHot: h,
      platformBadge: b
    });
    const c = ++n;
    if (!r) {
      const l = e.id;
      import("./aihot.service-D49TXU7q.js").then((a) => a.d).then(({ aiHotService: a }) => a.fetchArticleContent({ id: l, url: f, summary: u, title: p })).then((a) => {
        c === n && o.open && o.item?.id === l && d.setContent(a);
      }).catch(() => {
        c === n && o.open && o.item?.id === l && d.setContent(
          '<div class="aihot-article-fallback"><p class="muted">正文加载超时，请查阅上方 AI 导读或点击右上角「原文 ↗」访问源网页。</p></div>'
        );
      }), t && clearTimeout(t), t = setTimeout(() => {
        c === n && o.loading && o.item?.id === l && d.setContent(
          '<div class="aihot-article-fallback"><p class="muted">正文加载超时，您可以点击右上角「原文 ↗」直接访问原文站点。</p></div>'
        );
      }, 4500);
    }
  },
  close() {
    n++, t && (clearTimeout(t), t = null), o.open = !1, i.onClose && i.onClose();
  },
  setContent(e) {
    o.content = e, o.loading = !1;
  },
  setImportState(e, s) {
    o.importing = e, o.imported = s;
  },
  setActions(e) {
    i = { ...i, ...e };
  }
};
export {
  d as a,
  o as b
};
