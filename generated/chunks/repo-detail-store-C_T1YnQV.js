import { R as z } from "./read-session-Cw0S4rkX.js";
import { m as E } from "./core-utils-KTt-RZby.js";
import { l as M, G as w, d as x, r as O } from "./api-client-y0dKmzkH.js";
import { r as k, a as N } from "./vendor-vue-CDQTI_pw.js";
async function U(h, s, a) {
  return (await O("/repos/" + h, { headers: a, signal: s, timeoutMs: 12e3, maxBytes: 2 * 1024 * 1024 })).data;
}
function $(h) {
  if (h?.encoding !== "base64" || typeof h.content != "string" || typeof h.path != "string" || h.content.length > 15e5) throw new w("format", "README 格式不支持或正文超过读取上限，请到 GitHub 查看。");
  try {
    const s = Uint8Array.from(atob(h.content.replace(/\s/g, "")), (a) => a.charCodeAt(0));
    if (s.length > 1048576) throw new w("size", "README 超过 1 MiB，请到 GitHub 查看。");
    return { markdown: new TextDecoder("utf-8", { fatal: !0 }).decode(s), path: h.path };
  } catch (s) {
    throw s instanceof w ? s : new w("format", "README 编码不是有效的 Base64 / UTF-8，请到 GitHub 查看。");
  }
}
function S(h, s) {
  const a = h.match(/\[[^\]\n]*(?:中文|简体|Chinese)[^\]\n]*\]\(([^\s)]+\.md)(?:[?#][^\s)]*)?\)/i);
  if (!a) return;
  const n = a[1];
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(n)) return;
  const r = new URL(s, "https://readme.invalid/"), o = new URL(n, r);
  if (o.origin === r.origin)
    return decodeURIComponent(o.pathname.slice(1));
}
async function L(h, s, a, n, r, o) {
  const e = `${encodeURIComponent(h)}/${encodeURIComponent(s)}`, i = a.split("/").map(encodeURIComponent).join("/");
  try {
    return (await x(`/repos/${e}/contents/${i}?ref=${encodeURIComponent(n)}`, {
      headers: { ...r, Accept: "application/vnd.github.html+json" },
      signal: o,
      timeoutMs: 4e3,
      maxBytes: 2 * 1024 * 1024
    })).data;
  } catch {
    return o.throwIfAborted(), "";
  }
}
async function T(h, s, a) {
  const n = await M(a), r = (u) => U(u, a, n), o = `${encodeURIComponent(h)}/${encodeURIComponent(s)}`;
  let e = null, i = "";
  const [d, c] = await Promise.allSettled([r(o), r(`${o}/readme`)]);
  if (a.throwIfAborted(), d.status === "fulfilled") e = d.value;
  else {
    const u = d.reason;
    if (u instanceof w && ["auth", "rate", "forbidden"].includes(u.kind)) throw u;
    i = "仓库元数据未刷新，概览可能来自列表快照。";
  }
  if (c.status === "rejected") throw c.reason;
  const f = c.value;
  a.throwIfAborted();
  let l = $(f), m = typeof e?.default_branch == "string" ? e.default_branch : "";
  if (!m && typeof f.html_url == "string") {
    const u = `https://github.com/${h}/${s}/blob/`, g = decodeURI(f.html_url), b = `/${l.path}`;
    g.startsWith(u) && g.endsWith(b) && (m = g.slice(u.length, -b.length));
  }
  if (!m) throw new w("format", "无法确认 README 分支，请到 GitHub 查看。");
  let p = /(?:^|[/_.-])(?:zh(?:[-_]cn|[-_]hans)?|chinese|cn)(?:[/_.-]|$)/i.test(l.path);
  if (!p)
    try {
      let u = S(l.markdown, l.path);
      if (!u) {
        const g = await r(`${o}/contents?ref=${encodeURIComponent(m)}`);
        if (a.throwIfAborted(), !Array.isArray(g)) throw new Error("Invalid directory response");
        const y = ["README.zh-CN.md", "README.zh_CN.md", "README_zh.md", "README_zh-CN.md", "README_zh_CN.md", "README-zh-CN.md", "README-zh.md", "README.zh.md", "README_CN.md", "README-CN.md", "README.cn.md", "README_zh-Hans.md"].map((H) => g.find((C) => C?.type === "file" && C.name === H)).find(Boolean);
        typeof y?.path == "string" && (u = y.path);
      }
      if (u && u !== l.path) {
        if (u.split("/").some((b) => !b || b === "." || b === "..")) throw new Error("Invalid README path");
        const g = await r(`${o}/contents/${u.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(m)}`);
        a.throwIfAborted(), l = $(g), p = !0;
      }
    } catch (u) {
      a.throwIfAborted(), i += u instanceof w ? ` 中文版本未能读取：${u.message} 已保留默认 README。` : " 中文版本未能确认，显示已读取的默认 README。";
    }
  let A = "";
  try {
    A = await L(h, s, l.path, m, n, a);
  } catch {
    a.throwIfAborted();
  }
  return { ...l, html: A, metadata: e, branch: m, isZh: p, notice: i };
}
async function j(h, s, a, n, r) {
  const o = await M(r), e = `${encodeURIComponent(h)}/${encodeURIComponent(s)}`, i = n ? `?ref=${encodeURIComponent(n)}` : "", d = (A) => U(A, r, o), c = a.replace(/^\.?\//, "");
  let f;
  !c || c.toLowerCase() === "readme.md" ? f = await d(`${e}/readme${i}`) : f = await d(`${e}/contents/${c.split("/").map(encodeURIComponent).join("/")}${i}`), r.throwIfAborted();
  const l = $(f), m = /(?:^|[/_.-])(?:zh(?:[-_]cn|[-_]hans)?|chinese|cn)(?:[/_.-]|$)/i.test(l.path);
  let p = "";
  try {
    p = await L(h, s, l.path, n, o, r);
  } catch {
    r.throwIfAborted();
  }
  return { ...l, html: p, branch: n, isZh: m };
}
const v = k({ saving: !1 });
function R(h, s, a, n, r, o = !1) {
  const e = h.trim();
  if (!e) return "";
  if (!o && e.startsWith("#")) return e;
  const i = `${encodeURIComponent(s)}/${encodeURIComponent(a)}`, d = r.includes("/") ? r.slice(0, r.lastIndexOf("/") + 1) : "", c = o ? `https://raw.githubusercontent.com/${i}/${encodeURIComponent(n)}/${d}` : `https://github.com/${i}/blob/${encodeURIComponent(n)}/${d}`;
  try {
    const f = new URL(o && e.startsWith("/") && !e.startsWith("//") ? `https://raw.githubusercontent.com/${i}/${encodeURIComponent(n)}${e}` : e, c);
    if (f.protocol !== "https:" && f.protocol !== "http:" && !(f.protocol === "mailto:" && !o) || f.username || f.password) return "";
    if (o && f.hostname === "github.com") {
      const l = /^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/.exec(f.pathname);
      if (l) return `https://raw.githubusercontent.com/${l[1]}/${l[2]}/${l[3]}${f.search}${f.hash}`;
    }
    return f.href;
  } catch {
    return "";
  }
}
function I(h, s, a, n, r) {
  const o = new DOMParser().parseFromString(h, "text/html");
  o.querySelectorAll("script,style,iframe,object,embed,form,input,button,link,meta,base,svg,foreignObject").forEach((e) => e.remove()), o.querySelectorAll("a.anchor, a[data-anchorjs-icon]").forEach((e) => e.remove());
  for (const e of Array.from(o.body.querySelectorAll("*"))) {
    for (const i of Array.from(e.attributes))
      (/^on/i.test(i.name) || ["style", "srcset", "srcdoc", "formaction", "action", "poster", "xlink:href", "data-readme-fallback"].includes(i.name)) && e.removeAttribute(i.name);
    if (e instanceof HTMLAnchorElement || e.removeAttribute("href"), e instanceof HTMLImageElement || e.removeAttribute("src"), e instanceof HTMLAnchorElement) {
      const i = R(e.getAttribute("href") || "", s, a, n, r);
      i ? e.setAttribute("href", i) : e.removeAttribute("href"), e.setAttribute("rel", "noopener noreferrer"), i.startsWith("#") || e.setAttribute("target", "_blank");
    }
    if (e instanceof HTMLImageElement) {
      const i = R(e.getAttribute("src") || e.getAttribute("data-src") || "", s, a, n, r, !0), d = R(e.getAttribute("data-canonical-src") || "", s, a, n, r, !0);
      i ? e.setAttribute("src", i) : e.removeAttribute("src"), d && d !== i && e.setAttribute("data-readme-fallback", d), e.setAttribute("loading", "lazy"), e.setAttribute("decoding", "async"), e.setAttribute("referrerpolicy", "no-referrer");
    }
    e.tagName.toLowerCase() === "source" && e.remove();
  }
  return o.body.innerHTML;
}
const t = k({
  isOpen: !1,
  revision: 0,
  hasReadme: !1,
  notice: "",
  owner: "",
  repo: "",
  fullName: "",
  description: "",
  htmlUrl: "",
  stars: 0,
  forks: 0,
  openIssues: 0,
  language: "",
  license: "",
  pushedAt: "",
  defaultBranch: "main",
  topics: [],
  readmeMarkdown: "",
  readmeHtml: "",
  headings: [],
  isZh: !1,
  isLoading: !1,
  error: null
});
function G(h, s, a, n, r) {
  const o = `${encodeURIComponent(s)}/${encodeURIComponent(a)}`, e = r.includes("/") ? r.slice(0, r.lastIndexOf("/") + 1) : "", i = `https://raw.githubusercontent.com/${o}/${encodeURIComponent(n)}/`, d = `https://github.com/${o}/blob/${encodeURIComponent(n)}/`, c = (l, m) => /^[a-z][a-z0-9+.-]*:|^\/\//i.test(l) ? l : new URL(l.startsWith("/") ? l.slice(1) : `${e}${l}`, m).href;
  let f = h.replace(/!\[([^\]]*)\]\((?!https?:\/\/|data:)([^)]+)\)/g, (l, m, p) => `![${m}](${c(p, i)})`);
  return f = f.replace(/<img([^>]+)src=["'](?!https?:\/\/|data:)([^"']+)["']([^>]*)>/gi, (l, m, p, A) => `<img${m}src="${c(p, i)}"${A}>`), f = f.replace(/\[([^\]]+)\]\((?!https?:\/\/|#|mailto:)([^)]+)\)/g, (l, m, p) => `[${m}](${c(p, d)})`), f;
}
function _(h, s, a, n, r) {
  let o = G(h, s, a, n, r), e = "", i = "";
  const d = /<(?:p|div)\s+align=["']center["']>\s*(?:<a\b[^>]*>\s*)?<img\b[^>]*src=["']([^"']+)["'][^>]*alt=["']?([^"'>]*)["']?[^>]*>(?:\s*<\/a>)?\s*<\/(?:p|div)>/i, c = o.slice(0, 1500).match(d);
  if (c) {
    const f = c[1];
    (/logo|icon|avatar|brand|lumaring/i.test(f) || f.includes("assets/") || /width=["']\d+["']/i.test(c[0])) && (e = f, i = c[2] || "logo", o = o.replace(c[0], ""));
  }
  return e && (o = o.replace(/^(#\s+[^\n]+)/m, `$1 <img class="gh-inline-header-logo" src="${e}" alt="${i}">`)), o;
}
function D(h) {
  const s = [], a = h.split(/\r?\n/);
  let n = 1;
  for (const r of a) {
    const o = r.match(/^(#{1,3})\s+(.+)$/);
    if (o) {
      const e = o[1].length, i = o[2].trim().replace(/[*_`[\]]/g, ""), d = `gh-heading-${n++}-${encodeURIComponent(i.slice(0, 30).replace(/\s+/g, "-"))}`;
      s.push({
        id: d,
        level: e,
        text: i
      });
    }
  }
  return s;
}
function Z(h) {
  if (!h) return "";
  try {
    const s = Date.now(), a = new Date(h).getTime();
    if (isNaN(a)) return "";
    const n = Math.floor((s - a) / 1e3);
    if (n < 60) return "刚刚更新";
    const r = Math.floor(n / 60);
    if (r < 60) return `${r} 分钟前更新`;
    const o = Math.floor(r / 60);
    if (o < 24) return `${o} 小时前更新`;
    const e = Math.floor(o / 24);
    if (e < 30) return `${e} 天前更新`;
    const i = Math.floor(e / 30);
    return i < 12 ? `${i} 个月前更新` : `${Math.floor(e / 365)} 年前更新`;
  } catch {
    return "";
  }
}
class W {
  constructor() {
    this.reads = new z(), this.documentCache = /* @__PURE__ */ new Map(), this.pageActive = typeof document < "u" && !document.hidden, this.watchingAccount = !1, this.invalidateAccount = () => {
      this.documentCache.clear(), t.isOpen && (this.stopReading(), ++t.revision, t.readmeMarkdown = "", t.readmeHtml = "", t.headings = [], t.hasReadme = !1, t.isZh = !1, t.notice = "", t.error = "GitHub 账号设置已变化，已停止旧请求；请关闭并重新打开仓库详情以使用最新配置。");
    }, this.accountStorageChanged = (s, a) => {
      a === "local" && ("ghUser" in s || "ghToken" in s) && this.invalidateAccount();
    }, this.accountWindowChanged = (s) => {
      (s.key === null || s.key === "ghUser" || s.key === "ghToken") && this.invalidateAccount();
    };
  }
  watchAccount() {
    this.watchingAccount || (this.watchingAccount = !0, typeof chrome < "u" && chrome.storage?.onChanged?.addListener(this.accountStorageChanged), typeof window < "u" && window.addEventListener("storage", this.accountWindowChanged));
  }
  unwatchAccount() {
    this.watchingAccount && (this.watchingAccount = !1, typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(this.accountStorageChanged), typeof window < "u" && window.removeEventListener("storage", this.accountWindowChanged));
  }
  open(s, a, n) {
    if (v.saving) return;
    const r = a ? `${s.trim()}/${a.trim()}` : s.trim();
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r) || r.split("/").some((d) => d === "." || d === "..") || t.isOpen && t.fullName.toLowerCase() === r.toLowerCase() && t.isLoading) return;
    this.stopReading(), this.watchAccount(), ++t.revision;
    const [o, e] = r.split("/");
    Object.assign(t, {
      isOpen: !0,
      owner: o,
      repo: e,
      fullName: r,
      htmlUrl: `https://github.com/${o}/${e}`,
      description: typeof n?.description == "string" ? n.description : "",
      stars: Number(n?.stargazers_count ?? n?.stars) || 0,
      forks: Number(n?.forks_count ?? n?.forks) || 0,
      openIssues: Number(n?.open_issues_count ?? n?.openIssues) || 0,
      language: typeof n?.language == "string" ? n.language : "",
      license: typeof n?.license == "string" ? n.license : n?.license?.spdx_id || "",
      pushedAt: n?.pushed_at || n?.updated_at || "",
      defaultBranch: "",
      topics: Array.isArray(n?.topics) ? n.topics.filter((d) => typeof d == "string") : [],
      readmeMarkdown: "",
      readmeHtml: "",
      headings: [],
      isZh: !1,
      hasReadme: !1,
      notice: "",
      error: null
    });
    const i = this.documentCache.get(r.toLowerCase());
    i && Date.now() - i.savedAt < 300 * 1e3 ? Object.assign(t, i.snapshot, { isOpen: !0, revision: t.revision, isLoading: !1, error: null }) : this.readOnOpen();
  }
  cacheDocument() {
    if (!t.hasReadme) return;
    const s = t.fullName.toLowerCase();
    this.documentCache.delete(s), this.documentCache.set(s, { savedAt: Date.now(), snapshot: { ...t, topics: [...t.topics], headings: [...t.headings] } }), this.documentCache.size > 8 && this.documentCache.delete(this.documentCache.keys().next().value);
  }
  stopReading() {
    this.reads.cancel(), t.isLoading = !1;
  }
  close() {
    v.saving || (this.stopReading(), ++t.revision, t.isOpen = !1);
  }
  setPageActive(s) {
    this.pageActive = s;
  }
  async readOnOpen() {
    if (!t.isOpen || t.isLoading) return;
    const s = ++t.revision, { owner: a, repo: n } = t, r = this.reads.begin({
      timeoutMs: 45e3,
      isCurrent: () => t.isOpen && t.revision === s,
      onStop: (e) => {
        t.isLoading = !1, e === "timeout" && (t.error = "README 读取超过整体 45 秒上限，请重新打开仓库详情。");
      }
    }), o = r.current;
    if (o()) {
      t.isLoading = !0, t.error = null, t.notice = "";
      try {
        const e = await r.wait(() => T(a, n, r.signal));
        if (r.signal.throwIfAborted(), !o()) return;
        const i = _(e.markdown, a, n, e.branch, e.path), d = e.html && e.html.trim().length > 30 ? e.html : E.renderMarkdown(i, { renderMode: "rendered", linkMode: "web" });
        if (!o()) return;
        const c = e.metadata;
        c && (t.description = typeof c.description == "string" ? c.description : "", t.stars = Number(c.stargazers_count) || 0, t.forks = Number(c.forks_count) || 0, t.openIssues = Number(c.open_issues_count) || 0, t.language = typeof c.language == "string" ? c.language : "", t.license = c.license?.spdx_id || c.license?.name || "", t.pushedAt = c.pushed_at || "", t.topics = Array.isArray(c.topics) ? c.topics.filter((f) => typeof f == "string") : []), t.defaultBranch = e.branch, t.isZh = e.isZh, t.notice = e.notice, t.readmeMarkdown = i, t.readmeHtml = I(d, a, n, e.branch, e.path), t.headings = D(i), t.hasReadme = !0, this.cacheDocument();
      } catch (e) {
        o() && (t.error = e instanceof w ? e.message : r.signal.aborted ? "README 读取已取消或超过整体 45 秒上限，请重新打开仓库详情。" : "README 内容解析失败，请重新打开仓库详情或到 GitHub 查看。");
      } finally {
        r.finish() && (t.isLoading = !1);
      }
    }
  }
  /**
   * 原地无缝切换当前 README 语言版本 (如从英文切换到 README_zh.md，或从中文切换回 README.md)
   */
  async switchReadme(s) {
    if (!t.isOpen || !this.pageActive || t.isLoading) return;
    const { owner: a, repo: n, defaultBranch: r } = t;
    if (!a || !n) return;
    let o = s?.trim();
    o || (o = t.isZh ? "README.md" : "README.zh-CN.md"), t.isLoading = !0, t.error = null;
    const e = ++t.revision, i = this.reads.begin({
      timeoutMs: 3e4,
      isCurrent: () => t.isOpen && t.revision === e,
      onStop: () => {
        t.isLoading = !1;
      }
    });
    try {
      const d = await i.wait(() => j(a, n, o, r, i.signal));
      if (i.signal.throwIfAborted(), !i.current()) return;
      const c = _(d.markdown, a, n, r, d.path), f = d.html && d.html.trim().length > 30 ? d.html : E.renderMarkdown(c, { renderMode: "rendered", linkMode: "web" });
      t.isZh = d.isZh, t.readmeMarkdown = c, t.readmeHtml = I(f, a, n, r, d.path), t.headings = D(c), t.hasReadme = !0, this.cacheDocument();
    } catch (d) {
      i.current() && (t.notice = `切换文档版本失败: ${d?.message || "未找到目标文档"}`);
    } finally {
      i.finish() && (t.isLoading = !1);
    }
  }
}
const B = N(t), P = new W(), Q = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  formatTimeAgo: Z,
  githubRepoDetailController: P,
  githubRepoDetailState: B
}, Symbol.toStringTag, { value: "Module" }));
export {
  P as a,
  v as b,
  Z as f,
  B as g,
  Q as r
};
