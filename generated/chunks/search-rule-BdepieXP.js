import { r as u } from "./core-utils-KTt-RZby.js";
let n = null, i = null, a = !1;
async function f() {
  return a ? !0 : i || (i = (async () => {
    try {
      const e = await import("./fast_search-B8d547W3.js");
      let r = "";
      if (typeof chrome < "u" && chrome.runtime?.getURL)
        r = chrome.runtime.getURL("generated/fast_search_bg.wasm");
      else {
        const t = ["..", "wasm", "fast-search", "fast_search_bg.wasm"].join("/");
        r = new URL(t, import.meta.url).href;
      }
      return await e.default(r), n = e, a = !0, u((t) => {
        if (!a || !n || !t || !t.trim() || t.includes("$$") || t.includes("[["))
          return null;
        try {
          return n.render_markdown_fast(t);
        } catch (o) {
          return console.warn("[FastSearch Wasm] render_markdown_fast 异常，降级至原生:", o), null;
        }
      }), !0;
    } catch (e) {
      return console.warn("[FastSearch Wasm] 暂未加载 Wasm 模块，平滑降级至内置 TypeScript 引擎:", e), a = !1, !1;
    }
  })(), i);
}
function h(e, r, t) {
  if (!a || !n) return null;
  try {
    return n.web_match_score(e, r, t);
  } catch {
    return null;
  }
}
const w = {
  ai: ["llm", "gpt", "agent", "model", "intelligence", "artificial", "大模型", "智能"],
  大模型: ["llm", "ai", "gpt", "model", "agent"],
  前端: ["frontend", "web", "vue", "react", "html", "css", "ui"],
  web: ["frontend", "vue", "react", "html", "css", "网页"],
  后端: ["backend", "server", "api", "node", "go", "python", "java"],
  cli: ["command", "terminal", "tool", "命令行"],
  工具: ["tool", "utility", "cli", "helper", "toolkit"],
  视频: ["video", "bilibili", "bili", "youtube", "media", "player"],
  音乐: ["music", "audio", "player", "sound", "song"],
  知识库: ["obsidian", "note", "wiki", "knowledge", "markdown", "笔记"],
  笔记: ["note", "obsidian", "memo", "wiki", "markdown"],
  数据库: ["db", "database", "sql", "sqlite", "mysql", "redis", "postgres"],
  爬虫: ["scraper", "crawler", "spider", "scrape"]
}, l = ["exact", "fuzzy", "topic", "smart"];
let s = "exact";
const c = /* @__PURE__ */ new Set();
function b() {
  return s;
}
function m(e) {
  s = e;
  for (const r of c)
    try {
      r(e);
    } catch {
    }
}
function g() {
  const e = (l.indexOf(s) + 1) % l.length;
  return m(l[e]), s;
}
function p(e) {
  return c.add(e), () => {
    c.delete(e);
  };
}
export {
  w as G,
  g as c,
  h as f,
  b as g,
  f as i,
  p as o,
  m as s
};
