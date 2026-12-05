import { q as E, d as mt, w as ht, o as gt, b as vt, e as _, f as P, g as L, u as we, i as V, F as ke, h as Se, p as ae, t as H, A as yt, m as He, v as bt, B as wt, S as kt, k as St, s as j, x as At } from "./vendor-vue-B7rxKSVJ.js";
import { o as Ct, _ as $t } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { l as xt, n as Tt, e as _t, o as Et } from "./byok.service-CHrbFSQM.js";
import { l as It, p as Pt, b as Lt, r as Nt } from "./native-bridge.service-C9gVKPWe.js";
import { A as Ae, p as Bt, w as Mt, S as Ot } from "./revision-guard-5IS-EcTI.js";
import { A as se, a as Z, D as Rt } from "./constants-Dt0gHheB.js";
import { d as qt } from "./resilient-async-component-Cv-d8LnW.js";
import Ut from "./MessageMarkdown-4G654ZN5.js";
import { b as Dt, p as Ht } from "./token-hud-B_w3n06k.js";
import { g as ee } from "./SidePanelApp-Bpt8l46a.js";
async function Kt(e) {
  if (typeof chrome > "u" || !chrome.storage?.local)
    throw new Error("chrome.storage.local 不可用");
  if (typeof navigator > "u" || !navigator.locks)
    throw new Error("浏览器不支持安全的资料库写入锁");
  const t = Date.now(), i = `art-${t}-${Math.random().toString(36).slice(2, 7)}`;
  for (let s = 0; s < 3; s++) {
    const n = await chrome.storage.local.get([se, Z, Ae]), c = Bt(n?.[Ae]), p = Array.isArray(n?.[se]) ? [...n[se]] : [], h = Array.isArray(n?.[Z]) && n[Z].length ? [...n[Z]] : [...Rt];
    let m = "default";
    const y = (e.categoryName || "").trim();
    if (y) {
      const d = h.find((x) => x.name === y && x.id !== "all" && x.id !== "starred");
      d ? m = d.id : (m = `art-cat-${t}-${Math.random().toString(36).slice(2, 6)}`, h.push({ id: m, name: y, icon: "📑", isBuiltin: !1 }));
    }
    const f = {
      id: i,
      title: e.title.trim() || "未命名文章",
      content: e.content,
      url: e.url?.trim() || "",
      sourceName: e.sourceName?.trim() || "",
      description: e.description?.trim() || "",
      category: m,
      tags: Array.isArray(e.tags) ? e.tags.filter(Boolean) : [],
      pinned: !!e.pinned,
      createdAt: t,
      updatedAt: t
    };
    p.unshift(f);
    try {
      return await Mt(chrome.storage.local, navigator.locks, Ae, c, {
        [se]: p,
        [Z]: h
      }), f;
    } catch (d) {
      if (d instanceof Ot && s < 2) continue;
      throw d;
    }
  }
  throw new Error("文章写入并发冲突，请稍后重试。");
}
const Ye = 8e3, Wt = 3e3;
function Xe(e) {
  const t = String(e || "").trim();
  if (!t) return "";
  try {
    const i = new URL(t);
    return i.hash = "", i.href;
  } catch {
    return t.split("#")[0];
  }
}
function Vt(e) {
  if (!e?.ok) return "";
  const t = e.textContent || "";
  let i = 2166136261;
  for (let s = 0; s < t.length; s += Math.max(1, Math.floor(t.length / 64)))
    i ^= t.charCodeAt(s), i = Math.imul(i, 16777619);
  return `${Xe(e.url)}::${e.charCount}::${i >>> 0}`;
}
function ze(e) {
  const t = String(e || "").trim();
  if (!/^https?:\/\//i.test(t)) return !0;
  try {
    const i = new URL(t);
    if (i.hostname === "chrome.google.com" && i.pathname.startsWith("/webstore") || i.hostname === "chromewebstore.google.com" || i.hostname === "microsoftedge.microsoft.com" && i.pathname.startsWith("/addons")) return !0;
  } catch {
    return !0;
  }
  return !1;
}
function Ke(e, t = Ye) {
  const i = String(e || "").replace(/\r\n?/g, `
`).replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, `

`).trim();
  return i.length <= t ? i : `${i.slice(0, t).trim()}…`;
}
async function jt(e) {
  const t = e ?? await ee();
  if (!t?.id || !t.url)
    return {
      ok: !1,
      restricted: !0,
      title: "",
      url: "",
      selection: "",
      textContent: "",
      charCount: 0,
      error: "未检测到可读取的网页标签页（仍可直接对话）。"
    };
  if (ze(t.url))
    return {
      ok: !1,
      restricted: !0,
      title: t.title || t.url,
      url: t.url,
      selection: "",
      textContent: "",
      charCount: 0,
      error: "当前为浏览器受保护页面或应用商店，Chrome 不允许读取 DOM，仍可直接对话。"
    };
  if (typeof chrome > "u" || !chrome.scripting?.executeScript)
    return {
      ok: !1,
      restricted: !0,
      title: t.title || "",
      url: t.url,
      selection: "",
      textContent: "",
      charCount: 0,
      error: "当前环境不支持脚本读取网页内容。"
    };
  try {
    const s = (await chrome.scripting.executeScript({
      target: { tabId: t.id },
      func: () => {
        const p = String(window.getSelection?.()?.toString() || "").trim(), h = (g) => {
          const k = g.tagName.toLowerCase();
          if (["nav", "footer", "aside", "script", "style", "noscript", "template"].includes(k)) return !0;
          const A = (g.getAttribute("role") || "").toLowerCase();
          return !!(["navigation", "banner", "contentinfo", "complementary"].includes(A) || g.getAttribute("aria-hidden") === "true" || g.getAttribute("aria-label") === "tab-project 侧栏");
        }, m = (g) => {
          const k = (g.innerText || "").trim().length;
          if (!k) return 1;
          let A = 0;
          return g.querySelectorAll("a").forEach((S) => {
            A += (S.innerText || "").trim().length;
          }), Math.min(1, A / k);
        }, y = Array.from(
          document.querySelectorAll("article, main, [role='main'], section")
        ).filter((g) => !h(g));
        let f = null, d = 0;
        for (const g of y) {
          const k = (g.innerText || "").trim().length;
          if (k < 80) continue;
          const A = m(g), S = g.tagName.toLowerCase(), N = S === "article" ? 1.35 : S === "main" || g.getAttribute("role") === "main" ? 1.2 : 1, I = k * Math.max(0.08, 1 - A) * N;
          I > d && (d = I, f = g);
        }
        const x = f || document.body, v = [], B = document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim();
        if (B && B.length > 15 && v.push(`摘要：${B}`), x) {
          const g = x.querySelectorAll("h1, h2, h3, p, li, blockquote, pre");
          let k = "";
          g.forEach((A) => {
            if (h(A) || A.closest("nav, footer, aside, [role='navigation'], [aria-hidden='true']")) return;
            const S = window.getComputedStyle(A);
            if (S.display === "none" || S.visibility === "hidden") return;
            const N = (A.innerText || "").replace(/\s+/g, " ").trim();
            if (!N || N.length < 2 || N === k) return;
            k = N;
            const I = A.tagName.toLowerCase();
            I === "h1" ? v.push(`# ${N}`) : I === "h2" ? v.push(`## ${N}`) : I === "h3" ? v.push(`### ${N}`) : I === "li" ? v.push(`- ${N}`) : I === "blockquote" ? v.push(`> ${N}`) : I === "pre" ? v.push(`\`\`\`
${(A.innerText || "").trim()}
\`\`\``) : v.push(N);
          });
        }
        const u = v.join(`
`).trim(), b = String(x?.innerText || document.body?.innerText || "").trim(), w = u.length >= 120 || u.length >= b.length * 0.35 ? u : B ? `摘要：${B}

${b}` : b;
        return {
          title: document.title || "",
          url: location.href || "",
          selection: p,
          text: w
        };
      }
    }))?.[0]?.result;
    if (!s)
      throw new Error("页面未返回可读正文");
    const n = Ke(s.selection || "", Wt), c = Ke(s.text || "", Ye);
    return {
      ok: !0,
      title: String(s.title || t.title || "").trim(),
      url: String(s.url || t.url || "").trim(),
      selection: n,
      textContent: c,
      charCount: c.length
    };
  } catch (i) {
    return {
      ok: !1,
      title: t.title || "",
      url: t.url,
      selection: "",
      textContent: "",
      charCount: 0,
      error: i?.message ? `读取当前页失败：${i.message}` : "读取当前页失败（仍可直接对话）。"
    };
  }
}
function Ft(e, t, i, s = {}) {
  const n = String(e || "").trim();
  if (!t?.ok) return n;
  const c = [
    "以下是用户当前正在浏览的网页上下文（请优先基于这些真实内容回答，不要编造页面中不存在的信息）：",
    `- 页面标题：${t.title || "未知"}`,
    `- 页面链接：${t.url || "未知"}`
  ];
  return t.selection && c.push(`- 用户当前划选内容：
${t.selection}`), t.textContent && (s.omitBody ? c.push(`- 页面正文：同当前页先前已读取内容（共 ${t.charCount} 字，此处不重复发送）`) : c.push(`- 页面正文节选（共 ${t.charCount} 字）：
${t.textContent}`)), c.push("", `用户指令：${n}`), c.join(`
`);
}
const Gt = 16;
function Yt(e, t = Gt) {
  const i = e.filter((n) => n && !n.incomplete && (n.role === "user" || n.role === "assistant"));
  return (t > 0 && i.length > t ? i.slice(-t) : i).map((n) => ({ role: n.role, content: n.content }));
}
function Xt(e, t = 700) {
  const i = e.filter((c) => c && !c.incomplete && c.content?.trim()).slice(-4);
  if (!i.length) return "";
  const s = [];
  let n = 0;
  for (const c of i) {
    const p = c.role === "user" ? "用户曾问" : "助手曾答", h = c.content.replace(/\s+/g, " ").trim().slice(0, 140), m = `- ${p}：${h}`;
    if (n + m.length > t && s.length > 0) break;
    s.push(m), n += m.length;
  }
  return s.length ? `【跨网页对话简要衔接（仅作背景，勿把旧页面当成当前页）】
${s.join(`
`)}` : "";
}
const F = /* @__PURE__ */ new Set();
let We = !1;
function zt() {
  We || typeof chrome > "u" || !chrome.debugger?.onDetach || (We = !0, chrome.debugger.onDetach.addListener((e) => {
    typeof e?.tabId == "number" && F.delete(e.tabId);
  }));
}
async function Jt() {
  if (typeof chrome > "u") return !1;
  if (chrome.debugger?.attach) {
    if (!chrome.permissions?.contains) return !0;
    try {
      if (await chrome.permissions.contains({ permissions: ["debugger"] })) return !0;
    } catch {
    }
  }
  if (chrome.permissions?.request)
    try {
      return !!(await chrome.permissions.request({ permissions: ["debugger"] }) && chrome.debugger?.attach);
    } catch {
      return !1;
    }
  return !!chrome.debugger?.attach;
}
async function Ve(e) {
  if (!e || !await Jt() || !chrome.debugger?.attach) return !1;
  if (zt(), F.has(e)) return !0;
  try {
    return await chrome.debugger.attach({ tabId: e }, "1.3"), F.add(e), !0;
  } catch (i) {
    const s = String(i?.message || i || "");
    return /already attached/i.test(s) ? (F.add(e), !0) : !1;
  }
}
async function Qt(e) {
  if (typeof chrome > "u" || !chrome.debugger?.detach) return;
  const t = Array.from(F);
  for (const i of t) {
    F.delete(i);
    try {
      await chrome.debugger.detach({ tabId: i });
    } catch {
    }
  }
}
async function Q(e, t, i) {
  if (!await Ve(e))
    throw new Error("无法附加浏览器调试器（可能当前页面已打开 DevTools 或受系统保护）");
  try {
    return await chrome.debugger.sendCommand({ tabId: e }, t, i);
  } catch (n) {
    const c = String(n?.message || n || "");
    if (/not attached|detached|target closed/i.test(c) && (F.delete(e), await Ve(e)))
      return await chrome.debugger.sendCommand({ tabId: e }, t, i);
    throw n;
  }
}
async function Zt(e, t, i) {
  if (!Number.isFinite(t) || !Number.isFinite(i)) return !1;
  try {
    return await Q(e, "Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: t,
      y: i,
      button: "none"
    }), await Q(e, "Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: t,
      y: i,
      button: "left",
      clickCount: 1
    }), await Q(e, "Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: t,
      y: i,
      button: "left",
      clickCount: 1
    }), !0;
  } catch {
    return !1;
  }
}
async function en(e, t, i = !1) {
  try {
    return t && await Q(e, "Input.insertText", { text: t }), i && (await Q(e, "Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13
    }), await Q(e, "Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13
    })), !0;
  } catch {
    return !1;
  }
}
const tn = 80;
function je(e) {
  return e.action === "click" || e.action === "type";
}
function nn(e) {
  const t = String(e || "").trim();
  if (!/^https?:\/\//i.test(t)) return null;
  try {
    return new URL(t).href;
  } catch {
    return null;
  }
}
async function on(e) {
  if (typeof chrome > "u" || !chrome.scripting?.executeScript) return [];
  const t = e ? { id: e } : await ee();
  if (!t?.id) return [];
  if ("url" in t && t.url && ze(t.url)) return [];
  try {
    const i = await chrome.scripting.executeScript({
      target: { tabId: t.id },
      func: (s) => {
        const n = [
          "a[href]",
          "button",
          "input:not([type='hidden'])",
          "textarea",
          "select",
          "[role='button']",
          "[role='link']",
          "[role='tab']",
          "[contenteditable='true']"
        ].join(",");
        document.querySelectorAll("[data-tab-ai-id]").forEach((u) => {
          u.removeAttribute("data-tab-ai-id");
        });
        const c = Array.from(document.querySelectorAll(n)), p = new Set(c), h = [], m = [], y = window.innerHeight || 900, f = window.innerWidth || 1440;
        for (const u of c) {
          const b = u, w = b.getBoundingClientRect();
          if (w.width < 4 || w.height < 4) continue;
          const g = window.getComputedStyle(b);
          if (g.display === "none" || g.visibility === "hidden" || g.opacity === "0") continue;
          w.bottom >= 0 && w.top <= y && w.right >= 0 && w.left <= f ? h.push(b) : m.push(b);
        }
        const d = document.querySelectorAll("div, span, i, svg, img");
        for (const u of d) {
          if (h.length >= 90) break;
          const b = u;
          if (p.has(b)) continue;
          const w = b.getBoundingClientRect();
          if (w.width < 14 || w.height < 14 || w.width > 280 || w.height > 120 || w.bottom < 0 || w.top > y || w.right < 0 || w.left > f) continue;
          const g = window.getComputedStyle(b);
          if (g.cursor !== "pointer" || g.display === "none" || g.visibility === "hidden" || g.opacity === "0" || b.closest(n) || b.querySelector(n)) continue;
          const k = !!(b.querySelector("svg, img, i") || b.tagName.toLowerCase() === "svg"), A = (b.innerText || "").replace(/\s+/g, " ").trim(), S = !!(b.getAttribute("aria-label") || b.getAttribute("title") || b.getAttribute("data-title") || b.getAttribute("data-tooltip") || b.querySelector("title")?.textContent?.trim());
          !k && !S || A.length > 30 || (p.add(b), h.push(b));
        }
        const x = [...h.slice(0, 65), ...m.slice(0, 15)], v = [];
        let B = 1;
        for (const u of x) {
          if (v.length >= s) break;
          const b = u.tagName.toLowerCase(), w = u.getAttribute("aria-label") || u.querySelector("[aria-label]")?.getAttribute("aria-label") || "", g = u.getAttribute("title") || u.getAttribute("data-title") || u.getAttribute("data-tooltip") || u.querySelector("[title]")?.getAttribute("title") || "", k = u.querySelector("svg title")?.textContent?.trim() || "", A = u.querySelector("img")?.getAttribute("alt") || "", S = (u.innerText || u.value || "").replace(/\s+/g, " ").trim(), N = (w || g || k || S || A).slice(0, 60), I = u.placeholder ? String(u.placeholder).slice(0, 40) : void 0, U = u.type ? String(u.type) : void 0, R = u.getAttribute("role") || void 0, M = b === "a" ? u.href?.slice(0, 100) : void 0;
          !N && !I && !M || (u.setAttribute("data-tab-ai-id", String(B)), v.push({ id: B, tag: b, ...R ? { role: R } : {}, text: N, ...U ? { type: U } : {}, ...I ? { placeholder: I } : {}, ...M ? { href: M } : {} }), B += 1);
        }
        return v;
      },
      args: [tn]
    });
    return Array.isArray(i?.[0]?.result) ? i[0].result : [];
  } catch {
    return [];
  }
}
function rn(e) {
  return e.length ? e.map((t) => {
    const i = [];
    t.type && t.tag === "input" && i.push(`type=${t.type}`), t.placeholder && i.push(`placeholder="${t.placeholder}"`), t.role && i.push(`role=${t.role}`);
    const s = i.length ? `(${i.join(", ")})` : "", n = t.text ? `"${t.text}"` : "";
    return `[${t.id}] ${t.tag}${s} ${n}`.trim();
  }).join(`
`) : "（当前页未扫描到可交互元素）";
}
function an(e) {
  return [
    "【浏览器操作能力已开启】",
    "当用户明确要求你打开网页、切换标签页、滚动页面、点击按钮或在页面输入框填字时，请在回复末尾附带一个 ```browser-action 代码块（每次最多输出一个动作 JSON）：",
    "支持动作：",
    '1. 打开新标签页：{"action":"open_tab","url":"https://github.com/"}',
    '2. 当前页跳转：{"action":"navigate","url":"https://..."}',
    '3. 切换到已打开标签页：{"action":"switch_tab","query":"关键词"}',
    '4. 滚动页面：{"action":"scroll","direction":"down"} （可选 up / down / top / bottom）',
    '5. 点击页面元素：{"action":"click","id":1,"reason":"点击搜索按钮"}',
    '6. 在输入框填字：{"action":"type","id":2,"text":"关键词","submit":true,"reason":"搜索内容"}',
    '多步任务提示：如果执行完本动作后还需要继续下一步（例如先打开网站再搜索），请在 JSON 中加上 "continue":true；如果本动作已经是最后一步，不要加 continue。',
    "注意：如果只是普通聊天或总结网页内容，请不要输出 browser-action 代码块。",
    "",
    "当前页面可交互元素编号：",
    rn(e)
  ].join(`
`);
}
function sn(e) {
  const t = String(e || ""), i = t.match(/```browser-action\s*([\s\S]*?)```/i);
  if (!i) return { action: null, cleanText: t };
  const s = t.replace(i[0], "").trim();
  try {
    const n = JSON.parse(i[1].trim());
    if (!n || typeof n != "object") return { action: null, cleanText: t };
    const c = n.action, p = !!n.continue;
    if ((c === "open_tab" || c === "navigate") && typeof n.url == "string") {
      const h = nn(n.url);
      return h ? { action: { action: c, url: h, reason: n.reason, continue: p }, cleanText: s } : { action: null, cleanText: t };
    }
    if (c === "switch_tab" && typeof n.query == "string" && n.query.trim())
      return { action: { action: "switch_tab", query: n.query.trim(), reason: n.reason, continue: p }, cleanText: s };
    if (c === "scroll" && ["up", "down", "top", "bottom"].includes(n.direction))
      return { action: { action: "scroll", direction: n.direction, reason: n.reason, continue: p }, cleanText: s };
    if (c === "click" && Number.isInteger(n.id) && n.id > 0)
      return { action: { action: "click", id: n.id, reason: n.reason, continue: p }, cleanText: s };
    if (c === "type" && Number.isInteger(n.id) && n.id > 0 && typeof n.text == "string")
      return {
        action: { action: "type", id: n.id, text: n.text, submit: !!n.submit, reason: n.reason, continue: p },
        cleanText: s
      };
  } catch {
  }
  return { action: null, cleanText: t };
}
async function ln(e, t) {
  if (typeof chrome > "u" || !chrome.scripting?.executeScript) return;
  const i = await ee();
  if (i?.id)
    try {
      await chrome.scripting.executeScript({
        target: { tabId: i.id },
        func: (s) => {
          const n = document.querySelector(`[data-tab-ai-id="${s}"]`);
          if (!n) return;
          n.scrollIntoView({ block: "nearest", behavior: "smooth" });
          const c = n.style.outline, p = n.style.outlineOffset;
          n.style.outline = "3px solid #0284c7", n.style.outlineOffset = "2px", setTimeout(() => {
            n.style.outline = c, n.style.outlineOffset = p;
          }, 3500);
        },
        args: [e]
      });
    } catch {
    }
}
async function le(e, t = 1e4) {
  if (!(typeof chrome > "u" || !chrome.tabs?.get)) {
    try {
      if ((await chrome.tabs.get(e))?.status === "complete") return;
    } catch {
      return;
    }
    await new Promise((i) => {
      let s = !1;
      const n = () => {
        if (!s) {
          s = !0, clearTimeout(p);
          try {
            chrome.tabs.onUpdated?.removeListener(c);
          } catch {
          }
          i();
        }
      }, c = (h, m) => {
        h === e && m?.status === "complete" && n();
      }, p = setTimeout(n, t);
      try {
        chrome.tabs.onUpdated?.addListener(c);
      } catch {
        n();
      }
    });
  }
}
async function ce(e, t = !1) {
  if (!(!e || typeof chrome > "u" || !chrome.runtime?.sendMessage))
    try {
      if (chrome.storage?.local?.get && (await chrome.storage.local.get("autoOpenSideDrawerOnAiNav"))?.autoOpenSideDrawerOnAiNav !== !0)
        return;
      await chrome.runtime.sendMessage({ type: "OPEN_AI_RELAY_DRAWER", tabId: e, waitForLoad: t });
    } catch {
    }
}
async function Fe(e, t) {
  if (typeof chrome > "u")
    return { ok: !1, summary: "当前环境不支持 Chrome 扩展接口" };
  if (e.action === "open_tab") {
    const s = await chrome.tabs.create({ url: e.url });
    return s?.id && (await ce(s.id, !0), await le(s.id)), { ok: !0, summary: `已打开新标签页：${e.url}`, tabId: s?.id };
  }
  if (e.action === "navigate") {
    const s = t ? { id: t } : await ee();
    if (!s?.id) {
      const n = await chrome.tabs.create({ url: e.url });
      return n?.id && (await ce(n.id, !0), await le(n.id)), { ok: !0, summary: `已在新标签页打开：${e.url}`, tabId: n?.id };
    }
    return await ce(s.id, !0), await chrome.tabs.update(s.id, { url: e.url }), await le(s.id), { ok: !0, summary: `已跳转到：${e.url}`, tabId: s.id };
  }
  if (e.action === "switch_tab") {
    const s = e.query.toLowerCase(), c = (await chrome.tabs.query({})).find(
      (p) => (p.title || "").toLowerCase().includes(s) || (p.url || "").toLowerCase().includes(s)
    );
    return c?.id ? (await chrome.tabs.update(c.id, { active: !0 }), c.windowId && await chrome.windows.update(c.windowId, { focused: !0 }).catch(() => {
    }), { ok: !0, summary: `已切换到标签页：${c.title || c.url}`, tabId: c.id }) : { ok: !1, summary: `未找到包含「${e.query}」的已打开标签页` };
  }
  const i = t ? { id: t } : await ee();
  if (!i?.id || !chrome.scripting?.executeScript)
    return { ok: !1, summary: "当前页面不支持脚本操作（可能是受保护页面）" };
  if (e.action === "scroll")
    return await chrome.scripting.executeScript({
      target: { tabId: i.id },
      func: (s) => {
        s === "top" ? window.scrollTo({ top: 0, behavior: "smooth" }) : s === "bottom" ? window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }) : s === "up" ? window.scrollBy({ top: -Math.round(window.innerHeight * 0.75), behavior: "smooth" }) : window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior: "smooth" });
      },
      args: [e.direction]
    }), { ok: !0, summary: `已向${e.direction === "up" ? "上" : e.direction === "top" ? "顶部" : e.direction === "bottom" ? "底部" : "下"}滚动页面`, tabId: i.id };
  if (e.action === "click") {
    const n = (await chrome.scripting.executeScript({
      target: { tabId: i.id },
      func: (p, h) => {
        const m = document.querySelector(`[data-tab-ai-id="${p}"]`);
        if (!m) return { ok: !1, mismatch: !1, label: "", openUrl: "", x: 0, y: 0, clickedInDom: !1 };
        const y = m.tagName.toLowerCase(), f = ["button", "input", "select", "textarea"].includes(y), d = (m.getAttribute("aria-label") || m.getAttribute("title") || m.getAttribute("data-title") || m.getAttribute("data-tooltip") || m.querySelector("svg title")?.textContent?.trim() || m.innerText || m.querySelector("img")?.getAttribute("alt") || m.tagName).replace(/\s+/g, " ").trim().slice(0, 60);
        if (h) {
          const I = h.replace(/\s+/g, " ").trim().slice(0, 24), U = d.slice(0, 24);
          if (I && U && !U.includes(I) && !I.includes(U))
            return { ok: !1, mismatch: !0, label: d, openUrl: "", x: 0, y: 0, clickedInDom: !1 };
        }
        const x = y === "a" ? m : f ? null : m.closest("a[href]") || m.querySelector("a[href]"), v = x?.href || "", B = v.includes("#") && v.split("#")[0] === window.location.href.split("#")[0], u = /^https?:\/\//i.test(v) && !B && v !== window.location.href, b = document.querySelector("base")?.getAttribute("target") === "_blank";
        if (x && u && (x.target === "_blank" || !x.target && b))
          return { ok: !0, label: d, openUrl: v, x: 0, y: 0 };
        m.scrollIntoView({ block: "center", behavior: "auto" });
        const w = document.querySelector('div[aria-label="tab-project 侧栏"]');
        w && w.style.setProperty("pointer-events", "none", "important");
        const g = m.getBoundingClientRect(), k = Math.round(g.left + g.width / 2), A = Math.round(g.top + g.height / 2), S = document.elementFromPoint(k, A);
        return !(S && (S === m || m.contains(S) || S.contains(m))) ? (w && w.style.removeProperty("pointer-events"), m.click(), { ok: !0, label: d, openUrl: "", x: 0, y: 0, clickedInDom: !0 }) : { ok: !0, label: d, openUrl: "", x: k, y: A, clickedInDom: !1 };
      },
      args: [e.id, e.expectedText || ""]
    }))?.[0]?.result;
    if (!n?.ok)
      return n?.mismatch ? {
        ok: !1,
        summary: `页面元素已变化：编号 [${e.id}] 原为「${e.expectedText}」，当前为「${n.label}」，已取消点击，请重新发送指令`
      } : { ok: !1, summary: `未找到编号为 [${e.id}] 的元素，请重新读取页面` };
    if (n.openUrl) {
      const p = await chrome.tabs.create({ url: n.openUrl });
      return p?.id && (await ce(p.id, !0), await le(p.id)), { ok: !0, summary: `已打开 [${e.id}] ${n.label}`, tabId: p?.id };
    }
    if (n.clickedInDom)
      return { ok: !0, summary: `已点击 [${e.id}] ${n.label}`, tabId: i.id };
    const c = await Zt(i.id, n.x, n.y);
    return await chrome.scripting.executeScript({
      target: { tabId: i.id },
      func: (p, h) => {
        const m = document.querySelector('div[aria-label="tab-project 侧栏"]');
        if (m && m.style.removeProperty("pointer-events"), !h) return;
        document.querySelector(`[data-tab-ai-id="${p}"]`)?.click();
      },
      args: [e.id, !c]
    }).catch(() => {
    }), { ok: !0, summary: `已${c ? "真实" : ""}点击 [${e.id}] ${n.label}`, tabId: i.id };
  }
  return e.action === "type" ? (await chrome.scripting.executeScript({
    target: { tabId: i.id },
    func: (p) => {
      const h = document.querySelector(`[data-tab-ai-id="${p}"]`);
      return h ? (h.scrollIntoView({ block: "nearest", behavior: "auto" }), h.focus(), h instanceof HTMLInputElement || h instanceof HTMLTextAreaElement ? h.select?.() : h.isContentEditable && (h.textContent = ""), { ok: !0 }) : { ok: !1 };
    },
    args: [e.id]
  }))?.[0]?.result?.ok ? await en(i.id, e.text, !!e.submit) ? { ok: !0, summary: `已向 [${e.id}] 输入「${e.text.slice(0, 20)}」`, tabId: i.id } : (await chrome.scripting.executeScript({
    target: { tabId: i.id },
    func: (p, h, m) => {
      const y = document.querySelector(`[data-tab-ai-id="${p}"]`);
      if (!y) return { ok: !1 };
      if (y.focus(), y instanceof HTMLInputElement || y instanceof HTMLTextAreaElement) {
        const f = y instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, d = Object.getOwnPropertyDescriptor(f, "value")?.set;
        return d ? d.call(y, h) : y.value = h, y.dispatchEvent(new Event("input", { bubbles: !0 })), y.dispatchEvent(new Event("change", { bubbles: !0 })), m && (y.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: !0 })), y.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, bubbles: !0 })), y.form?.requestSubmit?.()), { ok: !0 };
      }
      return y.isContentEditable ? (y.textContent = h, y.dispatchEvent(new Event("input", { bubbles: !0 })), { ok: !0 }) : { ok: !1 };
    },
    args: [e.id, e.text, !!e.submit]
  }))?.[0]?.result?.ok ? { ok: !0, summary: `已在 [${e.id}] 输入「${e.text.slice(0, 24)}」${e.submit ? "并提交" : ""}`, tabId: i.id } : { ok: !1, summary: `未能向 [${e.id}] 输入文字，请重新读取页面` } : { ok: !1, summary: `未找到编号为 [${e.id}] 的输入框，请重新读取页面` } : { ok: !1, summary: "未知操作" };
}
const K = "lw_sidepanel_ai_chat_v1";
function cn(e) {
  const t = E([]);
  let i, s = "", n = "";
  const c = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  function p(f) {
    !f || typeof f != "object" || (Array.isArray(f.messages) && (t.value = f.messages.filter(
      (d) => d && typeof d.id == "string" && (d.role === "user" || d.role === "assistant") && typeof d.content == "string"
    )), typeof f.nativeSessionId == "string" && f.nativeSessionId ? i = f.nativeSessionId : f.nativeSessionId === void 0 && (i = void 0), s = typeof f.lastSentPageKey == "string" ? f.lastSentPageKey : "", n = typeof f.lastPiPageUrl == "string" ? f.lastPiPageUrl : "");
  }
  async function h() {
    if (typeof chrome < "u" && chrome.storage?.session)
      try {
        const f = await chrome.storage.session.get(K);
        if (f?.[K]) {
          p(f[K]);
          return;
        }
      } catch {
      }
    try {
      const f = sessionStorage.getItem(K);
      if (!f) return;
      p(JSON.parse(f));
    } catch {
    }
  }
  function m() {
    const f = {
      writerId: c,
      messages: t.value.map((d) => ({
        id: d.id,
        role: d.role,
        content: d.content,
        incomplete: !!d.incomplete,
        ...d.pendingAction ? { pendingAction: d.pendingAction } : {},
        ...d.actionStatus ? { actionStatus: d.actionStatus } : {},
        ...d.usage ? { usage: d.usage } : {},
        ...typeof d.durationMs == "number" ? { durationMs: d.durationMs } : {},
        ...d.modelLabel ? { modelLabel: d.modelLabel } : {},
        ...typeof d.toolCalls == "number" ? { toolCalls: d.toolCalls } : {},
        ...Array.isArray(d.toolNames) && d.toolNames.length ? { toolNames: d.toolNames } : {}
      })),
      nativeSessionId: i,
      lastSentPageKey: s,
      lastPiPageUrl: n
    };
    typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.set({ [K]: f }).catch(() => {
    });
    try {
      sessionStorage.setItem(K, JSON.stringify(f));
    } catch {
    }
  }
  function y(f, d) {
    if (!(d !== "session" || e.value) && Object.hasOwn(f, K)) {
      const x = f[K]?.newValue;
      if (x?.writerId === c) return;
      x ? p(x) : (t.value = [], i = void 0);
    }
  }
  return {
    messages: t,
    getNativeSessionId: () => i,
    setNativeSessionId: (f) => {
      i = f;
    },
    getLastSentPageKey: () => s,
    setLastSentPageKey: (f) => {
      s = f;
    },
    getLastPiPageUrl: () => n,
    setLastPiPageUrl: (f) => {
      n = f;
    },
    restoreChatSession: h,
    persistChatSession: m,
    onChromeSessionChanged: y
  };
}
const un = { class: "sp-ai-root" }, dn = {
  key: 0,
  class: "sp-ai-empty"
}, fn = { class: "sp-ai-step-icon" }, pn = {
  key: 1,
  class: "sp-ai-msg-body sp-ai-markdown"
}, mn = {
  key: 2,
  class: "sp-ai-msg-body"
}, hn = {
  key: 3,
  class: "sp-ai-action-confirm"
}, gn = { class: "sp-ai-action-btns" }, vn = ["onClick"], yn = ["onClick"], bn = {
  key: 4,
  class: "sp-ai-msg-tools"
}, wn = ["onClick"], kn = ["onClick"], Sn = { class: "sp-ai-composer-wrap" }, An = { class: "sp-ai-composer" }, Cn = ["disabled"], $n = { class: "sp-ai-composer-footer" }, xn = ["title"], Tn = ["disabled"], _n = {
  key: 0,
  label: "本机终端（Agent 工作台）"
}, En = ["value"], In = {
  key: 1,
  label: "模型服务（API）"
}, Pn = ["value"], Ln = {
  key: 1,
  class: "sp-ai-provider-badge warn"
}, Nn = {
  class: "sp-ai-hud-ring",
  viewBox: "0 0 18 18",
  "aria-hidden": "true"
}, Bn = ["stroke", "stroke-dasharray"], Ge = "lw_sidepanel_ai_target_v1", Mn = 5, On = /* @__PURE__ */ mt({
  __name: "SidePanelAiChat",
  props: {
    active: { type: Boolean }
  },
  emits: ["notify"],
  setup(e, { emit: t }) {
    const i = qt(() => import("./TokenHudPopover-C17FUabn.js")), s = e, n = t, c = E(null), p = E([]), h = E(null), m = E(!1), y = E(!1), f = E([]), d = E([]), x = E([]), v = E(""), B = E(!1), u = E(null), b = E([]), w = E(!1), g = E(""), k = E(!1), A = E(null), S = E(!1), N = E(null), I = E(null), U = E("right");
    let R = null;
    const {
      messages: M,
      getNativeSessionId: Ce,
      setNativeSessionId: ue,
      getLastSentPageKey: Je,
      setLastSentPageKey: de,
      getLastPiPageUrl: $e,
      setLastPiPageUrl: xe,
      restoreChatSession: Qe,
      persistChatSession: te,
      onChromeSessionChanged: Te
    } = cn(k), G = j(() => {
      if (!m.value) return [];
      const r = [];
      if (y.value) {
        r.push({ value: "pi::", label: "Pi · 默认模型" });
        for (const o of f.value) {
          const a = o.provider && !o.id.includes("/") ? `${o.provider}/${o.id}` : o.id, l = o.model || (a.includes("/") ? a.split("/").slice(1).join("/") : a);
          r.push({ value: `pi::${a}`, label: `Pi · ${l}` });
        }
      }
      for (const o of d.value)
        !o.installed || o.id === "pi" || r.push({ value: `native::${o.id}`, label: o.name || o.id });
      for (const o of x.value)
        r.push({ value: `native::acp:${o.id}`, label: `ACP · ${o.name}` });
      return r;
    }), Y = j(() => {
      const r = c.value;
      if (!r?.configured) return [];
      const o = r.label || "API", a = /* @__PURE__ */ new Set();
      r.model && a.add(r.model);
      for (const l of p.value)
        l && a.add(l);
      if (r.models)
        for (const l of r.models)
          l && a.add(l);
      if (r.presetId) {
        const l = Et(r.presetId);
        l.defaultModel && a.add(l.defaultModel);
      }
      return Array.from(a).map((l) => ({
        value: `api::${l}`,
        label: `${o} · ${l}`
      }));
    }), fe = j(() => G.value.length > 0 || Y.value.length > 0), _e = j(() => {
      if (w.value) return "正在读取当前网页…";
      if (!u.value) return "点击「读取」附带网页内容";
      if (u.value.ok) {
        const r = u.value.title || u.value.url;
        return u.value.selection ? `已读取：${r}（含划选 ${u.value.selection.length} 字）` : `已读取：${r}（${u.value.charCount} 字）`;
      }
      return u.value.error || "当前页面不可读取，仍可直接聊天";
    });
    async function ne(r = !1) {
      B.value = !0;
      try {
        const [o, a, l] = await Promise.all([
          xt().catch(() => null),
          It().catch(() => null),
          Pt().catch(() => null)
        ]);
        if (c.value = o, o?.models?.length && (p.value = [...o.models]), h.value = a, m.value = !!l?.ok, y.value = !!(l?.piAvailable || l?.agents?.some(($) => $.id === "pi" && $.installed)), d.value = Array.isArray(l?.agents) ? l.agents : [], x.value = Array.isArray(a?.acpProfiles) ? a.acpProfiles : [], m.value && y.value) {
          const $ = await Lt().catch(() => []);
          f.value = $;
        } else
          f.value = [];
        if (o?.configured && (r || p.value.length <= 1))
          try {
            const $ = await Tt(o);
            $.length && (p.value = $);
          } catch {
          }
        const T = /* @__PURE__ */ new Set([
          ...G.value.map(($) => $.value),
          ...Y.value.map(($) => $.value)
        ]);
        let C = "";
        try {
          C = localStorage.getItem(Ge) || "";
        } catch {
        }
        if (v.value && T.has(v.value))
          return;
        if (C && T.has(C)) {
          v.value = C;
          return;
        }
        if (G.value.length > 0) {
          const $ = a?.selectedAgentId || "pi";
          if ($ === "pi" && y.value) {
            const q = a?.piModel ? `pi::${a.piModel}` : "pi::";
            v.value = T.has(q) ? q : "pi::";
          } else {
            const q = `native::${$}`;
            v.value = T.has(q) ? q : G.value[0].value;
          }
          return;
        }
        Y.value.length > 0 && (v.value = Y.value[0].value);
      } finally {
        B.value = !1;
      }
    }
    function Ze() {
      ue(void 0), de(""), xe(""), te();
      try {
        v.value && localStorage.setItem(Ge, v.value);
      } catch {
      }
    }
    async function X(r = !1, o) {
      w.value = !0;
      try {
        let a;
        o && typeof chrome < "u" && chrome.tabs?.get && (a = await chrome.tabs.get(o).catch(() => {
        })), u.value = await jt(a), b.value = u.value.ok ? await on(o) : [], !r && !u.value.ok && u.value.error && n("notify", u.value.error, !u.value.restricted);
      } finally {
        w.value = !1;
      }
    }
    function Ee(r, o = !1) {
      if (r.trim().startsWith("/compact")) return r.trim();
      const a = Ft(r, u.value, !0, { omitBody: o });
      return `${an(b.value)}

${a}`;
    }
    function et(r) {
      if (r.action === "click") {
        const o = b.value.find((l) => l.id === r.id), a = o?.text ? `「${o.text}」` : "";
        return `点击 [${r.id}] ${o?.tag || "元素"}${a}`;
      }
      return r.action === "type" ? `向 [${r.id}] 输入「${r.text.slice(0, 24)}」${r.submit ? "并提交" : ""}` : r.reason || r.action;
    }
    async function tt(r) {
      if (!r.content) return { shouldContinue: !1 };
      const { action: o, cleanText: a } = sn(r.content);
      if (!o) return { shouldContinue: !1 };
      if (r.content = a || (je(o) ? "请确认以下浏览器操作：" : "正在执行浏览器操作…"), je(o)) {
        if ("id" in o) {
          const T = b.value.find((C) => C.id === o.id);
          T?.text && (o.expectedText = T.text), ln(o.id);
        }
        return r.pendingAction = o, { shouldContinue: !1 };
      }
      r.toolCalls = (r.toolCalls || 0) + 1, r.toolNames = [...r.toolNames || [], `browser:${o.action}`];
      const l = await Fe(o);
      if (r.actionStatus = {
        state: l.ok ? "done" : "error",
        summary: l.summary
      }, l.ok) {
        if (n("notify", l.summary), await X(!0, l.tabId), o.continue)
          return {
            shouldContinue: !0,
            targetTabId: l.tabId,
            nextObservation: `上一步浏览器操作已成功：${l.summary}。请基于当前最新的页面内容与元素编号继续完成用户的任务。`
          };
      } else
        n("notify", l.summary, !0);
      return { shouldContinue: !1 };
    }
    async function nt(r) {
      const o = r.pendingAction;
      if (!o) return;
      r.pendingAction = void 0, r.toolCalls = (r.toolCalls || 0) + 1, r.toolNames = [...r.toolNames || [], `browser:${o.action}`];
      const a = await Fe(o);
      r.actionStatus = {
        state: a.ok ? "done" : "error",
        summary: a.summary
      }, te(), n("notify", a.summary, !a.ok), a.ok && (clearTimeout(he), he = setTimeout(() => {
        ge && (async () => (await X(!0, a.tabId), ge && o.continue && oe(`上一步操作已确认执行：${a.summary}。请继续下一步。`, !0)))();
      }, 450));
    }
    function ot(r) {
      r.pendingAction = void 0, r.actionStatus = { state: "cancelled", summary: "已取消本次操作" }, te();
    }
    function pe() {
      At(() => {
        const r = A.value;
        r && (r.scrollTop = r.scrollHeight);
      });
    }
    async function rt(r, o, a) {
      const l = v.value, T = Date.now(), C = Vt(u.value), $ = Xe(u.value?.url || ""), q = !!(C && C === Je());
      if (l.startsWith("pi::") || l.startsWith("native::")) {
        const O = !!($ && $e() && $ !== $e());
        let W = "";
        O && (ue(void 0), W = Xt(M.value.slice(0, -2)));
        const qe = Ee(r, q && !O), Ue = W ? `${W}

${qe}` : qe, De = l.startsWith("pi::"), ve = De ? l.slice(4) : void 0, ie = De ? "pi" : l.slice(8), ye = ie.startsWith("acp:") ? x.value.find((be) => be.id === ie.slice(4)) : void 0, D = await Nt({
          agentId: ie,
          ...ye ? { acpCommand: ye.command, agentName: ye.name } : {},
          ...ve ? { model: ve } : {},
          thinking: h.value?.piThinking || "medium",
          toolsEnabled: !1,
          sessionId: Ce(),
          prompt: Ue
        });
        a.aborted ? o.content || (o.content = "（已停止）") : (ue(D.sessionId || Ce()), C && de(C), $ && xe($), o.content = (D.text || "").trim() || "（本机 Agent 未返回文本）", o.durationMs = D.durationMs || Math.max(1, Date.now() - T), o.modelLabel = ve || ie, o.usage = D.usage || {
          input: Math.ceil(Ue.length / 3),
          output: Math.ceil(o.content.length / 3)
        }, Array.isArray(D.toolSteps) && D.toolSteps.length && (o.toolCalls = (o.toolCalls || 0) + D.toolSteps.length, o.toolNames = [...o.toolNames || [], ...D.toolSteps.map((be) => be.name)])), o.incomplete = !1;
        return;
      }
      const z = c.value;
      if (!z?.configured) throw new Error("模型服务未配置");
      const Be = l.startsWith("api::") ? l.slice(5) : z.model || "deepseek-chat", J = Yt(M.value.slice(0, -1)), ft = J.length > 0 && J[J.length - 1].role === "user", Me = { role: "user", content: Ee(r, q) }, Oe = ft ? J.map((O, W) => W === J.length - 1 ? Me : O) : [...J, Me];
      let Re = null;
      await _t(
        z,
        Be,
        Oe,
        a,
        (O) => {
          o.content += O, pe();
        },
        void 0,
        (O) => {
          o.reasoning = (o.reasoning || "") + O;
        },
        (O) => {
          Re = O;
        }
      ), !a.aborted && C && de(C), o.durationMs = Math.max(1, Date.now() - T), o.modelLabel = Be;
      const pt = Oe.reduce((O, W) => O + W.content.length, 0);
      o.usage = Re || {
        input: Math.ceil(pt / 3),
        output: Math.ceil(o.content.length / 3),
        ...o.reasoning ? { reasoning: Math.ceil(o.reasoning.length / 3) } : {}
      }, o.incomplete = !1;
    }
    async function oe(r, o = !1) {
      const a = (r ?? g.value).trim();
      if (!(!a || k.value)) {
        if (fe.value || await ne(!1), !fe.value || !v.value) {
          n("notify", "未检测到可用的本机 Pi / 终端或模型服务，请先在「AI 设置」配置", !0);
          return;
        }
        o || await X(!0), r || (g.value = ""), o || M.value.push({
          id: `u-${Date.now()}`,
          role: "user",
          content: a
        }), k.value = !0, R = new AbortController();
        try {
          let l = a;
          for (let T = 0; T < Mn && !R.signal.aborted; T++) {
            const C = {
              id: `a-${Date.now()}-${T}`,
              role: "assistant",
              content: "",
              incomplete: !0
            };
            M.value.push(C), pe();
            try {
              await rt(l, C, R.signal);
            } catch (q) {
              if (C.incomplete = !1, R.signal.aborted)
                C.content || (C.content = "（已停止生成）");
              else {
                const z = q?.message || "请求失败";
                C.content || (C.content = `请求失败：${z}`), n("notify", z, !0);
              }
              break;
            }
            if (R.signal.aborted) break;
            const $ = await tt(C);
            if (!$.shouldContinue || !$.nextObservation) break;
            l = $.nextObservation;
          }
        } finally {
          k.value = !1, R = null, te(), pe();
        }
      }
    }
    function it() {
      R?.abort();
    }
    function at(r) {
      navigator.clipboard?.writeText(r).then(
        () => n("notify", "已复制到剪贴板"),
        () => n("notify", "复制失败", !0)
      );
    }
    async function st(r) {
      const o = r.trim();
      if (o)
        try {
          const a = u.value?.ok && u.value.title ? `【网页摘录】${u.value.title}` : `【侧边栏 AI 笔记】${(/* @__PURE__ */ new Date()).toLocaleDateString("zh-CN")}`;
          await Kt({
            title: a,
            url: u.value?.url || void 0,
            sourceName: "侧边栏 AI 助手",
            categoryName: "网页摘录",
            tags: ["侧边栏AI", "网页伴读"],
            content: o
          }), n("notify", "已保存到「资料库 → 文章」");
        } catch (a) {
          n("notify", a?.message || "保存失败", !0);
        }
    }
    function lt(r) {
      r.shiftKey || Ct(r, () => {
        oe();
      });
    }
    const Ie = j(() => {
      const r = v.value;
      return r.startsWith("pi::") ? r.slice(4) || "Pi" : r.startsWith("api::") ? r.slice(5) || c.value?.model || "API" : r.startsWith("native::") ? r.slice(8) || "Agent" : c.value?.model || "AI";
    }), ct = j(() => {
      const r = v.value;
      if (r.startsWith("pi::")) {
        const o = r.slice(4).toLowerCase(), a = f.value.find((T) => (T.provider && !T.id.includes("/") ? `${T.provider}/${T.id}` : T.id).toLowerCase() === o || T.id.toLowerCase() === o), l = Ht(a?.context);
        if (l > 0) return l;
      }
      return 2e5;
    }), re = j(() => {
      const r = [];
      let o = "", a = 0;
      for (const l of M.value)
        l.role === "user" ? o = l.content : l.role === "assistant" && !l.incomplete && (a += 1, r.push({
          turn: a,
          model: l.modelLabel || Ie.value,
          userPreview: o.replace(/\s+/g, " ").trim().slice(0, 60),
          durationMs: l.durationMs || 0,
          toolCalls: l.toolCalls || 0,
          toolNames: l.toolNames || [],
          usage: l.usage || null
        }));
      return Dt({
        modelName: Ie.value,
        maxContext: ct.value,
        draftText: g.value,
        turns: r
      });
    });
    function ut() {
      if (S.value) {
        S.value = !1;
        return;
      }
      const r = N.value?.getBoundingClientRect();
      I.value = r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null, U.value = "right", S.value = !0;
    }
    function dt() {
      S.value = !1, v.value.startsWith("pi::") && (g.value = "/compact", oe());
    }
    ht(() => s.active, (r) => {
      r && (ne(!1), X(!0));
    });
    let me = null, he = null, ge = !0;
    function Pe() {
      !s.active || k.value || M.value.some((r) => !!r.pendingAction) || (clearTimeout(me), me = setTimeout(() => {
        X(!0);
      }, 220));
    }
    function Le(r, o, a) {
      o?.status === "complete" && a?.active && Pe();
    }
    function Ne() {
      Pe();
    }
    return gt(() => {
      Qe(), typeof chrome < "u" && (chrome.tabs?.onActivated?.addListener(Ne), chrome.tabs?.onUpdated?.addListener(Le), chrome.storage?.onChanged?.addListener(Te)), s.active && (ne(!1), X(!0));
    }), vt(() => {
      ge = !1, clearTimeout(me), clearTimeout(he), typeof chrome < "u" && (chrome.tabs?.onActivated?.removeListener(Ne), chrome.tabs?.onUpdated?.removeListener(Le), chrome.storage?.onChanged?.removeListener(Te)), R?.abort(), Qt();
    }), (r, o) => (_(), P("div", un, [
      L("div", {
        ref_key: "chatListRef",
        ref: A,
        class: "sp-ai-messages"
      }, [
        we(M).length ? V("", !0) : (_(), P("div", dn, [...o[5] || (o[5] = [
          L("div", { class: "sp-ai-empty-title" }, "✨ 侧边栏 AI 伴读助手", -1),
          L("p", null, "已支持本机 Pi / 终端与模型服务切换，并自动读取当前网页正文与划选文本（受浏览器保护的内部页面除外）。", -1)
        ])])),
        (_(!0), P(ke, null, Se(we(M), (a) => (_(), P("div", {
          key: a.id,
          class: ae(["sp-ai-msg", a.role])
        }, [
          a.actionStatus ? (_(), P("div", {
            key: 0,
            class: ae(["sp-ai-action-status", a.actionStatus.state])
          }, [
            L("span", fn, H(a.actionStatus.state === "done" ? "✓" : a.actionStatus.state === "cancelled" ? "•" : "!"), 1),
            L("span", null, H(a.actionStatus.summary), 1)
          ], 2)) : V("", !0),
          a.role === "assistant" && a.content ? (_(), P("div", pn, [
            yt(Ut, {
              content: a.content
            }, null, 8, ["content"])
          ])) : (_(), P("div", mn, H(a.content || (a.incomplete ? "思考中…" : "")), 1)),
          a.pendingAction ? (_(), P("div", hn, [
            L("span", null, "🕹 准备" + H(et(a.pendingAction)), 1),
            L("div", gn, [
              L("button", {
                type: "button",
                class: "sp-ai-act-yes",
                onClick: (l) => nt(a)
              }, "确认执行", 8, vn),
              L("button", {
                type: "button",
                class: "sp-ai-act-no",
                onClick: (l) => ot(a)
              }, "取消", 8, yn)
            ])
          ])) : V("", !0),
          a.role === "assistant" && a.content && !a.incomplete ? (_(), P("div", bn, [
            L("button", {
              type: "button",
              class: "sp-ai-msg-btn",
              onClick: (l) => at(a.content)
            }, "复制", 8, wn),
            L("button", {
              type: "button",
              class: "sp-ai-msg-btn",
              onClick: (l) => st(a.content)
            }, "存入资料库", 8, kn)
          ])) : V("", !0)
        ], 2))), 128))
      ], 512),
      L("div", Sn, [
        L("div", An, [
          He(L("textarea", {
            "onUpdate:modelValue": o[0] || (o[0] = (a) => g.value = a),
            rows: "2",
            class: "sp-ai-input",
            placeholder: "针对当前网页提问，或直接聊天… (Enter 发送，Shift+Enter 换行)",
            onKeydown: wt(lt, ["enter"])
          }, null, 544), [
            [bt, g.value]
          ]),
          k.value ? (_(), P("button", {
            key: 0,
            type: "button",
            class: "sp-ai-send-btn stop",
            onClick: it
          }, "停止")) : (_(), P("button", {
            key: 1,
            type: "button",
            class: "sp-ai-send-btn",
            disabled: !g.value.trim(),
            onClick: o[1] || (o[1] = () => oe())
          }, "发送", 8, Cn))
        ]),
        L("div", $n, [
          L("div", {
            class: ae(["sp-ai-ctx-status", { ok: u.value?.ok }]),
            title: _e.value
          }, H(_e.value), 11, xn),
          fe.value ? He((_(), P("select", {
            key: 0,
            "onUpdate:modelValue": o[2] || (o[2] = (a) => v.value = a),
            class: "sp-ai-model-select",
            disabled: k.value || B.value,
            "aria-label": "选择 AI 模型或本机终端",
            onChange: Ze
          }, [
            G.value.length ? (_(), P("optgroup", _n, [
              (_(!0), P(ke, null, Se(G.value, (a) => (_(), P("option", {
                key: a.value,
                value: a.value
              }, H(a.label), 9, En))), 128))
            ])) : V("", !0),
            Y.value.length ? (_(), P("optgroup", In, [
              (_(!0), P(ke, null, Se(Y.value, (a) => (_(), P("option", {
                key: a.value,
                value: a.value
              }, H(a.label), 9, Pn))), 128))
            ])) : V("", !0)
          ], 40, Tn)), [
            [kt, v.value]
          ]) : (_(), P("span", Ln, "未配置模型")),
          L("button", {
            ref_key: "hudBtnRef",
            ref: N,
            type: "button",
            class: ae(["sp-ai-hud-btn", { open: S.value }]),
            title: "上下文窗口与 Token 监控",
            "aria-label": "上下文窗口与 Token 监控",
            onClick: ut
          }, [
            (_(), P("svg", Nn, [
              o[6] || (o[6] = L("circle", {
                cx: "9",
                cy: "9",
                r: "7",
                fill: "none",
                stroke: "currentColor",
                "stroke-opacity": "0.2",
                "stroke-width": "2.2"
              }, null, -1)),
              L("circle", {
                cx: "9",
                cy: "9",
                r: "7",
                fill: "none",
                stroke: re.value.ringColor,
                "stroke-width": "2.2",
                "stroke-linecap": "round",
                "stroke-dasharray": `${Math.max(2, Math.min(100, re.value.usedPct) / 100 * 43.98)} 43.98`,
                transform: "rotate(-90 9 9)"
              }, null, 8, Bn)
            ])),
            L("span", null, H(Math.round(re.value.usedPct)) + "%", 1)
          ], 2)
        ])
      ]),
      S.value ? (_(), St(we(i), {
        key: 0,
        telemetry: re.value,
        "can-compact": v.value.startsWith("pi::"),
        service: v.value.startsWith("api::") ? "deepseek" : "native",
        "pi-models": f.value,
        "deepseek-models": p.value,
        "anchor-rect": I.value,
        align: U.value,
        onClose: o[3] || (o[3] = (a) => S.value = !1),
        onCompact: dt,
        onRefresh: o[4] || (o[4] = () => ne(!0))
      }, null, 8, ["telemetry", "can-compact", "service", "pi-models", "deepseek-models", "anchor-rect", "align"])) : V("", !0)
    ]));
  }
}), Yn = /* @__PURE__ */ $t(On, [["__scopeId", "data-v-f0cfa4a3"]]);
export {
  Yn as default
};
