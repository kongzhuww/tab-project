const D = ["https://*/*", "http://*/*"];
function E(g) {
  try {
    const e = new URL(String(g || "").trim());
    return e.protocol !== "https:" && e.protocol !== "http:" || !e.hostname ? null : `${e.protocol}//${e.hostname}/*`;
  } catch {
    return null;
  }
}
async function I(g) {
  const e = E(g);
  if (!e) return !1;
  if (typeof chrome > "u" || !chrome?.permissions?.contains) return !0;
  try {
    return !!await chrome.permissions.contains({ origins: [e] });
  } catch {
    return !1;
  }
}
async function j(g) {
  const e = E(g);
  if (!e) return !1;
  if (typeof chrome > "u" || !chrome?.permissions?.request) return !0;
  try {
    return !!await chrome.permissions.request({ origins: [e] });
  } catch {
    return !1;
  }
}
async function K(g, e = {}) {
  if (!E(g))
    throw new Error(`${e.label || "目标地址"}格式无效，仅支持 http:// 或 https:// 站点`);
  return await I(g) ? !0 : e.request ? j(g) : !1;
}
async function tt() {
  if (typeof chrome > "u" || !chrome?.permissions?.request) return !0;
  try {
    return chrome.permissions.contains && await chrome.permissions.contains({ origins: [...D] }) ? !0 : !!await chrome.permissions.request({ origins: [...D] });
  } catch {
    return !1;
  }
}
const O = 2500, z = 1e4, U = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…"
};
function R(g) {
  return g.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (e, r) => {
    if (r.startsWith("#x") || r.startsWith("#X")) {
      const o = Number.parseInt(r.slice(2), 16);
      return Number.isFinite(o) && o > 0 ? String.fromCodePoint(o) : e;
    }
    if (r.startsWith("#")) {
      const o = Number.parseInt(r.slice(1), 10);
      return Number.isFinite(o) && o > 0 ? String.fromCodePoint(o) : e;
    }
    return U[r.toLowerCase()] ?? e;
  });
}
function Z(g) {
  return g.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|template|svg|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<(nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
}
function _(g) {
  const e = g.replace(/<(?:br|hr)\b[^>]*\/?>/gi, `
`).replace(/<\/(?:p|div|section|article|main|li|h[1-6]|blockquote|tr|pre)>/gi, `
`).replace(/<[^>]+>/g, " ");
  return R(e).replace(/[ \t\f\v]+/g, " ").replace(/\s*\n+\s*/g, `
`).trim();
}
function V(g, e) {
  for (const r of e) {
    const o = r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), s = [
      new RegExp(`<meta\\b[^>]*\\b(?:name|property)=["']${o}["'][^>]*\\bcontent=["']([^"']*)["'][^>]*>`, "i"),
      new RegExp(`<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\b(?:name|property)=["']${o}["'][^>]*>`, "i")
    ];
    for (const a of s) {
      const t = g.match(a);
      if (t?.[1]) {
        const d = R(t[1]).replace(/\s+/g, " ").trim();
        if (d) return d;
      }
    }
  }
  return "";
}
function X(g, e = O) {
  const r = String(g || "");
  if (!r.trim()) return "";
  const o = r.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i), s = o?.[1] ? R(o[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() : "", a = V(r, ["description", "og:description", "twitter:description"]), t = Z(r), d = t.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i), m = t.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i), n = t.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i), f = [d?.[1], m?.[1]].filter((u) => !!u).map(_).filter((u) => u.length >= 120)[0] || _(n?.[1] || t), i = [];
  s && i.push(`Title: ${s}`), a && i.push(`Description: ${a}`), f && i.push(f);
  const l = i.join(`
`).trim();
  return l.length <= e ? l : l.slice(0, e);
}
function W(g) {
  try {
    const e = new URL(String(g || "").trim());
    return e.protocol !== "https:" && e.protocol !== "http:" ? "" : (e.hash = "", e.href);
  } catch {
    return "";
  }
}
function P(g) {
  try {
    const e = new URL(g);
    return !!(e.hostname === "chrome.google.com" && e.pathname.startsWith("/webstore") || e.hostname === "chromewebstore.google.com" || e.hostname === "microsoftedge.microsoft.com" && e.pathname.startsWith("/addons"));
  } catch {
    return !0;
  }
}
async function G(g, e) {
  if (typeof chrome > "u" || !chrome.tabs?.query || !chrome.scripting?.executeScript) return "";
  try {
    const r = await chrome.tabs.query({}), o = Array.isArray(r) ? r.find((t) => t?.id && t?.url && W(t.url) === g) : null;
    if (!o?.id || !o.url || P(o.url) || !await I(o.url)) return "";
    const s = await chrome.scripting.executeScript({
      target: { tabId: o.id },
      func: () => {
        const t = String(document.title || "").trim(), d = document.querySelector('meta[name="description"], meta[property="og:description"]')?.getAttribute("content")?.trim() || "", m = document.querySelector("article, main, [role='main']") || document.body, n = String(m?.innerText || document.body?.innerText || "").replace(/\s+/g, " ").trim(), c = [];
        return t && c.push(`Title: ${t}`), d && c.push(`Description: ${d}`), n && c.push(n), c.join(`
`).trim();
      }
    });
    return String(s?.[0]?.result || "").trim().slice(0, e);
  } catch {
    return "";
  }
}
async function et(g, e = {}) {
  const r = Math.max(200, e.maxChars ?? O), o = Math.max(1e3, e.timeoutMs ?? z), s = W(g);
  if (!s || P(s)) return "";
  const a = await G(s, r);
  if (a) return a;
  if (!await I(s)) return "";
  const t = new AbortController(), d = setTimeout(() => t.abort(), o);
  try {
    const m = await fetch(s, {
      credentials: "omit",
      redirect: "follow",
      headers: { Accept: "text/html,application/xhtml+xml,text/plain;q=0.9" },
      signal: t.signal
    });
    if (!m.ok) return "";
    const n = (m.headers?.get?.("content-type") || "").toLowerCase();
    if (n && !/text\/html|application\/xhtml\+xml|text\/plain/.test(n))
      return "";
    const c = await m.text();
    return c.trim() ? n.includes("text/plain") && !/<html\b|<body\b|<title\b/i.test(c) ? c.replace(/\s+/g, " ").trim().slice(0, r) : X(c, r) : "";
  } catch {
    return "";
  } finally {
    clearTimeout(d);
  }
}
class C {
  constructor() {
    this.currentSession = null, this.suppressClickUntil = 0;
  }
  static getInstance() {
    return C.instance || (C.instance = new C()), C.instance;
  }
  getCurrentSession() {
    return this.currentSession;
  }
  shouldSuppressClick() {
    return Date.now() < this.suppressClickUntil;
  }
  // ==========================================================================
  // FLIP 弹性重排动画 (First-Last-Invert-Play)
  // ==========================================================================
  animateFlip(e, r) {
    if (!e || !r) return;
    const o = [...e.children].filter(
      (t) => t.nodeType === 1 && !t.classList.contains("launcher-kinetic-ghost") && !t.classList.contains("launcher-kinetic-placeholder") && !t.classList.contains("launcher-empty")
    ), s = new Map(o.map((t) => [t, t.getBoundingClientRect()]));
    r(), !(typeof window < "u" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) && o.forEach((t) => {
      if (!t.isConnected) return;
      const d = s.get(t);
      if (!d) return;
      const m = t.getBoundingClientRect(), n = d.left - m.left, c = d.top - m.top;
      if (Math.abs(n) < 0.5 && Math.abs(c) < 0.5) return;
      t.getAnimations().filter((i) => i.id === "launcher-flip").forEach((i) => i.cancel());
      const f = t.animate(
        [{ transform: `translate3d(${n}px,${c}px,0)` }, { transform: "translate3d(0,0,0)" }],
        { duration: 115, easing: "cubic-bezier(.16,.94,.2,1)" }
      );
      f.id = "launcher-flip";
    });
  }
  // ==========================================================================
  // 占位符位置与迟滞死区判定 (Hysteresis Deadzone)
  // ==========================================================================
  placePreview(e, r, o) {
    if (!e?.started || this.currentSession !== e) return;
    const s = document.elementsFromPoint(r, o), a = document.querySelector("#launcher-folder-dialog, .launcher-folder-dialog"), t = !!(a?.hasAttribute?.("open") || window.LogicWeaverLauncherFolder?.state?.isOpen), d = !e.isFolder && t, m = d ? s.map((b) => b.closest?.("#launcher-folder-dialog-items, .launcher-folder-dialog-items")).find(Boolean) : null;
    if (d) {
      if (document.querySelectorAll(".launcher-link.merge-target").forEach((b) => b.classList.remove("merge-target")), e.mergeTarget = null, m) {
        const b = document.getElementById("launcher-folder-dialog-items") || m;
        e.folderDropElement?.classList.remove("launcher-folder-drop-active"), e.folderDropElement = b;
        const w = window.LogicWeaverLauncherFolder?.state?.activeFolder || null;
        e.folderTarget = w && e.groupName !== w ? w : null, b.classList.add("launcher-folder-drop-active"), a?.classList.add("drop-hover-valid"), window.LogicWeaverLauncherFolder?.setDropHoverValid?.(!0);
      } else
        this.clearFolderDrop(e);
      return;
    }
    const n = performance.now();
    if (e._lastSwapTime && n - e._lastSwapTime < 70) return;
    const c = s.find(
      (b) => b.classList?.contains("launcher-site-items") || b.classList?.contains("launcher-items") || b.classList?.contains("launcher-folder-grid")
    ) || e.card.parentElement;
    if (!c) return;
    this.clearFolderDrop(e);
    const f = [...c.children].filter(
      (b) => b.nodeType === 1 && b !== e.card && !b.classList.contains("launcher-kinetic-ghost") && !b.classList.contains("launcher-empty") && (b.classList.contains("launcher-link") || b.classList.contains("launcher-folder"))
    );
    if (!f.length) {
      e.card.parentElement !== c && (this.animateFlip(c, () => c.appendChild(e.card)), e.reference = null, e.targetContainer = c, e._lastSwapTime = n);
      return;
    }
    let i = null, l = 1 / 0, u = null;
    for (const b of f) {
      const w = b.getBoundingClientRect(), k = w.left + w.width / 2, v = w.top + w.height / 2, q = Math.hypot(r - k, o - v);
      q < l && (l = q, i = b, u = w);
    }
    if (!i || !u) return;
    if (!e.isFolder && i.classList.contains("launcher-folder") && r >= u.left && r <= u.right && o >= u.top && o <= u.bottom) {
      document.querySelectorAll(".launcher-link.merge-target").forEach((w) => w.classList.remove("merge-target")), e.mergeTarget = null, e.folderDropElement !== i && (e.folderDropElement?.classList.remove("launcher-folder-drop-active"), e.folderDropElement = i, e.folderTarget = i.dataset.launcherFolder || null, i.classList.add("launcher-folder-drop-active"));
      return;
    }
    if (!e.isFolder && !e.folderTarget && i.classList.contains("launcher-link") && l < Math.min(u.width, u.height) * 0.24) {
      i.classList.add("merge-target"), e.mergeTarget = i;
      return;
    }
    if (document.querySelectorAll(".launcher-link.merge-target").forEach((b) => b.classList.remove("merge-target")), e.mergeTarget = null, e.card.parentElement !== c) {
      const w = r > u.left + u.width * 0.5 ? i.nextElementSibling : i;
      e._lastSwapTime = n, this.animateFlip(c, () => {
        w ? c.insertBefore(e.card, w) : c.appendChild(e.card);
      }), e.reference = w, e.targetContainer = c;
      return;
    }
    const $ = e.card.getBoundingClientRect(), y = Math.hypot(r - ($.left + $.width / 2), o - ($.top + $.height / 2));
    if (l >= y - 16) return;
    const p = !!(e.card.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING) ? i.nextElementSibling : i;
    (p ? e.card.nextElementSibling === p : e.card === c.lastElementChild) || (e._lastSwapTime = n, this.animateFlip(c, () => {
      p ? c.insertBefore(e.card, p) : c.appendChild(e.card);
    }), e.reference = p, e.targetContainer = c);
  }
  clearFolderDrop(e) {
    e?.folderDropElement?.classList.remove("launcher-folder-drop-active"), document.querySelectorAll(".launcher-folder-dialog, #launcher-folder-dialog").forEach((r) => r.classList.remove("drop-hover-valid")), document.querySelectorAll(".launcher-folder.launcher-folder-drop-active").forEach((r) => r.classList.remove("launcher-folder-drop-active")), window.LogicWeaverLauncherFolder?.setDropHoverValid?.(!1), e && (e.folderDropElement = null, e.folderTarget = null);
  }
  beginDrag(e) {
    if (e.started || this.currentSession !== e) return;
    e.started = !0, e.reducedMotion = typeof window < "u" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const r = e.card.getBoundingClientRect();
    e.offsetX = e.startX - r.left, e.offsetY = e.startY - r.top, e.x = r.left, e.y = r.top, e.targetX = r.left, e.targetY = r.top;
    const o = e.card.cloneNode(!0);
    e.ghost = o, o.className = `${e.card.className} launcher-kinetic-ghost`, o.removeAttribute("tabindex"), o.removeAttribute("title"), o.setAttribute("aria-hidden", "true"), o.querySelectorAll("button,input,a,[tabindex]").forEach((s) => s.setAttribute("tabindex", "-1")), o.style.width = `${r.width}px`, o.style.height = `${r.height}px`, e.card.classList.add("launcher-kinetic-placeholder"), document.body.appendChild(o), document.body.classList.add("launcher-kinetic-active"), this.paintLoop(e);
  }
  paintLoop(e) {
    this.currentSession !== e || !e.started || !e.ghost || (e.x += (e.targetX - e.x) * (e.reducedMotion ? 1 : 0.92), e.y += (e.targetY - e.y) * (e.reducedMotion ? 1 : 0.92), e.ghost.style.transform = `translate3d(${e.x}px,${e.y}px,0) scale(1.02)`, e.raf = requestAnimationFrame(() => this.paintLoop(e)));
  }
  finishDrag(e, r = !0, o = !1, s) {
    if (!e || this.currentSession !== e) return;
    e.cleanup?.(), cancelAnimationFrame(e.raf), e.previewRaf && cancelAnimationFrame(e.previewRaf);
    const a = e.card;
    try {
      a.releasePointerCapture(e.pointerId);
    } catch {
    }
    if (a.draggable = !1, !e.started) {
      this.currentSession = null;
      return;
    }
    this.suppressClickUntil = Date.now() + 450, this.clearFolderDrop(e), !r && e.sourceList?.isConnected && this.animateFlip(e.sourceList, () => {
      e.sourceNext?.isConnected ? e.sourceList?.insertBefore(e.card, e.sourceNext) : e.sourceList?.appendChild(e.card);
    });
    const t = a.getBoundingClientRect(), d = async () => {
      if (e.ghost?.remove(), a.classList.remove("launcher-kinetic-placeholder"), document.body.classList.remove("launcher-kinetic-active"), this.currentSession = null, !r) return;
      if (!e.isFolder && e.folderTarget) {
        s?.onMoveToFolder && e.linkId && await s.onMoveToFolder(e.linkId, e.folderTarget);
        return;
      }
      if (e.mergeTarget) {
        const $ = e.mergeTarget.dataset.launcherId;
        $ && e.linkId && s?.onStackLinks && await s.onStackLinks(e.linkId, $);
        return;
      }
      const n = a.parentElement;
      if (!n) return;
      const c = [...n.children].filter(
        ($) => $.classList.contains("launcher-link") || $.classList.contains("launcher-folder")
      ), f = c.indexOf(a);
      if (f < 0) return;
      const i = c[f + 1], l = c[f - 1], u = e.isFolder ? { kind: "folder", group: e.groupName } : { kind: "link", id: e.linkId };
      if (i && s?.onReorder) {
        const $ = i.classList.contains("launcher-folder") ? { kind: "folder", group: i.dataset.launcherFolder } : { kind: "link", id: i.dataset.launcherId };
        await s.onReorder(u, $, "before");
      } else if (l && s?.onReorder) {
        const $ = l.classList.contains("launcher-folder") ? { kind: "folder", group: l.dataset.launcherFolder } : { kind: "link", id: l.dataset.launcherId };
        await s.onReorder(u, $, "after");
      }
    };
    if (o || !e.ghost?.isConnected || typeof window < "u" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      d();
      return;
    }
    const m = e.ghost.animate(
      [
        { transform: `translate3d(${e.x}px,${e.y}px,0) scale(1.02)` },
        { transform: `translate3d(${t.left}px,${t.top}px,0) scale(1)` }
      ],
      { duration: 105, easing: "cubic-bezier(.14,.96,.2,1)" }
    );
    m.addEventListener("finish", () => {
      d();
    }, { once: !0 }), m.addEventListener("cancel", () => {
      d();
    }, { once: !0 });
  }
}
const Y = C.getInstance();
typeof window < "u" && (window.LogicWeaverKineticDrag = Y);
const N = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  varepsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  vartheta: "ϑ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  pi: "π",
  varpi: "ϖ",
  rho: "ρ",
  varrho: "ϱ",
  sigma: "σ",
  varsigma: "ς",
  tau: "τ",
  upsilon: "υ",
  phi: "φ",
  varphi: "ϕ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Gamma: "Γ",
  Delta: "Δ",
  Theta: "Θ",
  Lambda: "Λ",
  Xi: "Ξ",
  Pi: "Π",
  Sigma: "Σ",
  Upsilon: "Υ",
  Phi: "Φ",
  Psi: "Ψ",
  Omega: "Ω"
}, H = {
  pm: "±",
  mp: "∓",
  times: "×",
  div: "÷",
  cdot: "·",
  ast: "∗",
  star: "⋆",
  circ: "∘",
  bullet: "•",
  cap: "∩",
  cup: "∪",
  uplus: "⊎",
  sqcap: "⊓",
  sqcup: "⊔",
  vee: "∨",
  wedge: "∧",
  setminus: "∖",
  wr: "≀",
  leq: "≤",
  le: "≤",
  geq: "≥",
  ge: "≥",
  neq: "≠",
  ne: "≠",
  approx: "≈",
  equiv: "≡",
  sim: "∼",
  simeq: "≃",
  propto: "∝",
  ll: "≪",
  gg: "≫",
  in: "∈",
  notin: "∉",
  ni: "∋",
  subset: "⊂",
  supset: "⊃",
  subseteq: "⊆",
  supseteq: "⊇",
  forall: "∀",
  exists: "∃",
  nexists: "∄",
  empty: "∅",
  emptyset: "∅",
  infty: "∞",
  partial: "∂",
  nabla: "∇",
  int: "∫",
  iint: "∬",
  iiint: "∭",
  oint: "∮",
  sum: "∑",
  prod: "∏",
  coprod: "∐",
  leftarrow: "←",
  gets: "←",
  rightarrow: "→",
  to: "→",
  leftrightarrow: "↔",
  Leftarrow: "⇐",
  Rightarrow: "⇒",
  implies: "⇒",
  Leftrightarrow: "⇔",
  iff: "⇔",
  uparrow: "↑",
  downarrow: "↓",
  updownarrow: "↕",
  dots: "…",
  cdots: "⋯",
  vdots: "⋮",
  ddots: "⋱",
  hbar: "ℏ",
  ell: "ℓ",
  Re: "ℜ",
  Im: "ℑ",
  wp: "℘",
  angle: "∠",
  top: "⊤",
  bot: "⊥",
  vdash: "⊢",
  models: "⊨",
  dag: "†",
  ddag: "‡",
  flat: "♭",
  natural: "♮",
  sharp: "♯"
}, Q = /* @__PURE__ */ new Set([
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "arcsin",
  "arccos",
  "arctan",
  "sinh",
  "cosh",
  "tanh",
  "coth",
  "exp",
  "log",
  "ln",
  "lg",
  "lim",
  "min",
  "max",
  "sup",
  "inf",
  "det",
  "dim",
  "ker",
  "deg",
  "gcd",
  "hom",
  "arg"
]), B = {
  vec: "→",
  bar: "¯",
  hat: "^",
  dot: "˙",
  ddot: "¨",
  tilde: "~",
  overline: "¯",
  underline: "_"
}, J = {
  R: "ℝ",
  N: "ℕ",
  Z: "ℤ",
  Q: "ℚ",
  C: "ℂ",
  P: "ℙ",
  H: "ℍ"
};
function T(g) {
  return String(g).replace(/[&<>"']/g, (e) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  })[e] || e);
}
function S(g) {
  return String(g).replace(/[&<>"']/g, (e) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[e] || e);
}
function L(g) {
  return S(g);
}
class A {
  static getInstance() {
    return A.instance || (A.instance = new A()), A.instance;
  }
  // ==========================================================================
  // LaTeX 语法递归下降 AST 编译为标准 MathML Core
  // ==========================================================================
  latexToMathML(e, r = !1) {
    if (!e || typeof e != "string") return "";
    const o = e.trim();
    if (!o) return "";
    function s(a) {
      let t = 0;
      const d = a.length, m = [];
      function n() {
        for (; t < d && /\s/.test(a[t]); ) t++;
      }
      function c() {
        if (n(), t >= d) return "";
        if (a[t] === "{") {
          t++;
          let i = 1;
          const l = t;
          for (; t < d && i > 0; )
            a[t] === "{" && a[t - 1] !== "\\" ? i++ : a[t] === "}" && a[t - 1] !== "\\" && i--, t++;
          return a.slice(l, t - 1);
        }
        if (a[t] === "\\") {
          const i = t;
          for (t++; t < d && /[a-zA-Z]/.test(a[t]); ) t++;
          return a.slice(i, t);
        }
        const f = a[t];
        return t++, f;
      }
      for (; t < d && (n(), !(t >= d)); ) {
        const f = a[t];
        let i = "";
        if (f === "\\") {
          if (t++, t < d && (a[t] === "\\" || a[t] === " ")) {
            t++, m.push("<mspace linebreak='newline'/>");
            continue;
          }
          let l = "";
          for (; t < d && /[a-zA-Z]/.test(a[t]); ) l += a[t++];
          if (l)
            if (l === "left" || l === "right") {
              if (n(), t < d) {
                const u = a[t++];
                u !== "." && m.push(`<mo>${T(u)}</mo>`);
              }
              continue;
            } else if (l === "frac") {
              const u = c(), $ = c();
              i = `<mfrac><mrow>${s(u)}</mrow><mrow>${s($)}</mrow></mfrac>`;
            } else if (l === "sqrt") {
              n();
              let u = "";
              if (t < d && a[t] === "[") {
                t++;
                const y = t;
                for (; t < d && a[t] !== "]"; ) t++;
                u = a.slice(y, t), t < d && a[t] === "]" && t++;
              }
              const $ = c();
              i = u ? `<mroot><mrow>${s($)}</mrow><mrow>${s(u)}</mrow></mroot>` : `<msqrt><mrow>${s($)}</mrow></msqrt>`;
            } else if (B[l]) {
              const u = c();
              i = `<mover><mrow>${s(u)}</mrow><mo>${T(B[l])}</mo></mover>`;
            } else if (l === "mathbf" || l === "boldsymbol") {
              const u = c();
              i = `<mstyle mathvariant='bold'>${s(u)}</mstyle>`;
            } else if (l === "mathbb") {
              const u = c().trim();
              i = `<mi mathvariant='double-struck'>${T(J[u] || u)}</mi>`;
            } else if (l === "text" || l === "mathrm" || l === "textrm" || l === "operatorname") {
              const u = c();
              i = `<mtext>${T(u)}</mtext>`;
            } else if (l === "rm" || l === "bf") {
              n();
              let u = "";
              t < d && a[t] === "{" ? u = c() : (u = a.slice(t).trim(), t = d), i = l === "bf" ? `<mstyle mathvariant='bold'>${T(u)}</mstyle>` : `<mtext>${T(u)}</mtext>`;
            } else N[l] ? i = `<mi>${T(N[l])}</mi>` : H[l] ? i = `<mo>${T(H[l])}</mo>` : Q.has(l) ? i = `<mi class='obs-math-fn'>${T(l)}</mi>` : i = `<mi>${T(l)}</mi>`;
          else if (t < d) {
            const u = a[t++];
            i = `<mo>${T(u)}</mo>`;
          }
        } else if (/[0-9]/.test(f)) {
          let l = "";
          for (; t < d && /[0-9.]/.test(a[t]); ) l += a[t++];
          i = `<mn>${l}</mn>`;
        } else if (/[a-zA-Z]/.test(f))
          i = `<mi>${f}</mi>`, t++;
        else if (f === "{") {
          t++;
          const l = t;
          let u = 1;
          for (; t < d && u > 0; )
            a[t] === "{" && a[t - 1] !== "\\" ? u++ : a[t] === "}" && a[t - 1] !== "\\" && u--, t++;
          i = `<mrow>${s(a.slice(l, t - 1))}</mrow>`;
        } else
          i = `<mo>${T(f)}</mo>`, t++;
        if (i) {
          for (; t < d && (n(), t < d && (a[t] === "^" || a[t] === "_")); ) {
            const l = a[t] === "^";
            t++;
            const u = c(), $ = `<mrow>${s(u)}</mrow>`;
            if (n(), t < d && a[t] === (l ? "_" : "^")) {
              t++;
              const y = c(), M = `<mrow>${s(y)}</mrow>`;
              i = `<msubsup>${i}${l ? M : $}${l ? $ : M}</msubsup>`;
            } else
              i = l ? `<msup>${i}${$}</msup>` : `<msub>${i}${$}</msub>`;
          }
          m.push(i);
        }
      }
      return m.join("");
    }
    try {
      const a = s(o);
      return `<math xmlns="http://www.w3.org/1998/Math/MathML"${r ? ' display="block"' : ' display="inline"'}${r ? ' class="obs-math-block"' : ' class="obs-math-inline"'} data-latex="${L(o)}">${a}</math>`;
    } catch (a) {
      return console.warn("[MarkdownAst] LaTeX parse fallback:", a), `<span class="obs-math-error" title="${L(a?.message || String(a))}">${S(o)}</span>`;
    }
  }
  isValidInlineLatex(e) {
    const r = e.trim();
    if (!r || r.length > 200 || e.startsWith(" ") || e.endsWith(" ") || /^[\d,.]+[a-zA-Z%]*$/.test(r) || /[\u4e00-\u9fa5]/.test(r) && !r.includes("\\")) return !1;
    const o = /\\[a-zA-Z]+/.test(r), s = /[\^_]\{?[a-zA-Z0-9+\-=]\}?/.test(r), a = /[=<>+\-*/]/.test(r) && /[a-zA-Z]/.test(r);
    return o || s || a;
  }
  isTableDelimiterRow(e) {
    if (!e) return !1;
    const r = e.trim().replace(/[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/g, "-").replace(/\uff5c/g, "|");
    if (!r.includes("|")) return !1;
    const o = r.replace(/^\||\|$/g, "").split("|");
    return o.length ? o.every((s) => /^\s*:?-+:?\s*$/.test(s)) : !1;
  }
  parseTableAlignments(e) {
    return e.trim().replace(/[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/g, "-").replace(/\uff5c/g, "|").replace(/^\||\|$/g, "").split("|").map((s) => {
      const a = s.trim(), t = a.startsWith(":"), d = a.endsWith(":");
      return t && d ? "center" : d ? "right" : "left";
    });
  }
  tableCells(e, r) {
    if (!e) return [];
    const o = e.trim().replace(/\uff5c/g, "|");
    let s = o.split("|").map((a) => a.trim());
    return o.startsWith("|") && o.endsWith("|") && s.length >= 3 ? s = s.slice(1, -1) : o.endsWith("|") ? s = s.slice(0, -1) : o.startsWith("|") && r && s.length > r && (s = s.slice(1)), s;
  }
  // ==========================================================================
  // Markdown AST 分块与纯文本语法编译
  // ==========================================================================
  splitFrontmatter(e) {
    const r = e.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
    return r ? { frontmatter: r[1], body: e.slice(r[0].length) } : { frontmatter: "", body: e };
  }
  normalizeMarkdownHtml(e) {
    const r = [];
    let o = String(e).replace(/```[\s\S]*?```/g, (s) => `\0FENCE${r.push(s) - 1}\0`).replace(/\$\$[\s\S]*?\$\$/g, (s) => `\0FENCE${r.push(s) - 1}\0`);
    return o = o.replace(/<!--[\s\S]*?-->/g, ""), o = o.replace(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>\s*<picture\b[^>]*>([\s\S]*?)<\/picture>\s*<\/a>/gi, (s, a, t) => `[${t.match(/<img\b[^>]*alt=["']([^"']*)["']/i)?.[1] || "查看图片"}](${a})`), o = o.replace(/<a\b[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>([^<]*)<\/a>/gi, (s, a, t) => `[${t.trim() || a}](${a})`), o = o.replace(/<img\b([^>]*)\/?>/gi, (s, a) => {
      const t = a.match(/\bsrc=["']([^"']+)["']/i) || a.match(/\bdata-src=["']([^"']+)["']/i), d = a.match(/\balt=["']([^"']*)["']/i), m = t ? t[1] : "", n = d ? d[1] : "";
      return m ? `![${n}](${m})` : "";
    }), o = o.replace(/<(https?:\/\/[^>\s]+)>/gi, (s, a) => `[${a}](${a})`), o = o.replace(/<([\w.+-]+@[\w.-]+\.[A-Za-z]{2,})>/g, (s, a) => `[${a}](mailto:${a})`), o = o.replace(/<br\s*\/?>/gi, `
`), o = o.replace(/<\/?(?:a|picture|source|sub|details|summary|b|input|button)\b[^>]*>/gi, ""), o.replace(/\u0000FENCE(\d+)\u0000/g, (s, a) => r[Number(a)] || "");
  }
  extractFootnotes(e) {
    const r = e.replace(/\r\n?/g, `
`).split(`
`), o = [], s = /* @__PURE__ */ new Map();
    for (let a = 0; a < r.length; a++) {
      const t = r[a].match(/^\[\^([^\]]+)\]:\s*(.*)$/);
      if (!t) {
        o.push(r[a]);
        continue;
      }
      const d = [t[2]];
      for (; a + 1 < r.length && /^(?: {2,}|\t)\S/.test(r[a + 1]); ) d.push(r[++a].trim());
      const m = t[1].trim();
      s.has(m) || s.set(m, { id: m, number: s.size + 1, text: d.join(" ").trim() });
    }
    return { body: o.join(`
`), definitions: s };
  }
  inlineMarkdown(e, r = {}) {
    const o = [], s = [], a = [];
    let t = String(e);
    (r.renderMode || "rendered") !== "md" && (t = t.replace(/(?<![\w\\$])\$(?!\s|\d)(.+?)(?<!\s)\$(?![\w$])/g, (n, c) => this.isValidInlineLatex(c) ? `\0MATH${a.push(this.latexToMathML(c.trim(), !1)) - 1}\0` : n), t = t.replace(/\\\(([\s\S]+?)\\\)/g, (n, c) => {
      const f = String(c || "").trim();
      return f && f.length <= 300 ? `\0MATH${a.push(this.latexToMathML(f, !1)) - 1}\0` : n;
    })), t = t.replace(/<span\s+class=["'](category|vocabulary|definition)["']\s*>|<\/span>/gi, (n, c) => {
      const f = c ? `<span class="${c.toLowerCase()}">` : "</span>";
      return `\0SEM${s.push(f) - 1}\0`;
    }).replace(/`([^`]+)`/g, (n, c) => `\0CODE${o.push(`<code class="obs-inline-code">${S(c)}</code>`) - 1}\0`);
    const m = [];
    return r.linkMode === "web" && (t = t.replace(/<\/?(?:a|img)\b[^>]*\/?>/gi, (n) => `\0HTML${m.push(n) - 1}\0`)), t = t.replace(/<\/?(?:h[1-6]|p|div|span|hr|br|sup|sub|strong|b|em|i|u|s|del|kbd|details|summary|table|thead|tbody|tr|th|td|ul|ol|li|picture|source)\b[^>]*\/?>/gi, (n) => /on\w+\s*=/i.test(n) || /javascript:/i.test(n) ? "" : `\0HTML${m.push(n) - 1}\0`), t = S(t), t = t.replace(/\u0000HTML(\d+)\u0000/g, (n, c) => m[Number(c)] || ""), t = t.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (n, c, f) => {
      const i = c.trim(), l = f.trim(), $ = /^https?:\/\//i.test(l) || l.startsWith("data:") ? `src="${L(l)}"` : `src="" data-vault-src="${L(l)}"`, y = i ? `<figcaption class="obs-media-caption">${S(i)}</figcaption>` : "";
      return `<figure class="obs-media-figure"><img class="obs-rendered-img" ${$} alt="${L(i)}" loading="lazy" referrerpolicy="no-referrer">${y}</figure>`;
    }), t = t.replace(/!\[\[([^\]]+)\]\]/g, (n, c) => {
      const [f, i] = c.trim().split("|"), l = f.trim();
      if (/\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i.test(l)) {
        const $ = parseInt(i, 10), y = $ > 0 ? `style="max-width:${$}px;"` : "";
        return `<figure class="obs-media-figure"><img class="obs-rendered-img" src="" data-vault-src="${L(l)}" alt="${L(l)}" ${y} loading="lazy" referrerpolicy="no-referrer"><figcaption class="obs-media-caption">${S(l)}</figcaption></figure>`;
      }
      return `<span class="obs-embed">◫ ${S(c)}</span>`;
    }), t = t.replace(/\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g, (n, c, f, i) => `<a class="obs-wikilink" href="#" data-target="${L(c.trim())}">${S(i || c)}${f ? ` › ${S(f)}` : ""}</a>`), t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (n, c, f) => {
      const i = f.trim();
      if (r.linkMode !== "web" && /\.md(?:#.*)?$/i.test(i)) {
        const l = i.split("#")[0].replace(/\\/g, "/").split("/").pop()?.replace(/\.md$/i, "") || i;
        return `<a class="obs-wikilink" href="#" data-target="${L(l)}">${c}</a>`;
      }
      return r.linkMode === "web" && i.startsWith("#") ? `<a href="${L(i)}">${c}</a>` : /^https?:\/\//i.test(i) || /^mailto:/i.test(i) ? `<a class="obs-external-link" href="${L(i)}" target="_blank" rel="noopener noreferrer">${c}</a>` : `<span class="obs-relative-link" title="${L(i)}">${c}</span>`;
    }), t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/~~([^~]+)~~/g, "<del>$1</del>").replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>"), t = t.replace(/(^|\s)(#[\p{L}\p{N}_/-]+)/gu, '$1<span class="obs-tag-inline" data-tag="$2">$2</span>'), t = t.replace(/\u0000CODE(\d+)\u0000/g, (n, c) => o[Number(c)] || ""), t = t.replace(/\u0000SEM(\d+)\u0000/g, (n, c) => s[Number(c)] || ""), t = t.replace(/\u0000MATH(\d+)\u0000/g, (n, c) => a[Number(c)] || ""), t;
  }
  renderMarkdown(e, r = {}) {
    if (r.renderMode !== "md" && r.useFastRenderer !== !1 && F) {
      const i = F(e);
      if (typeof i == "string")
        return i;
    }
    const { frontmatter: o, body: s } = this.splitFrontmatter(e), t = this.extractFootnotes(this.normalizeMarkdownHtml(s)).body.replace(/\u00a0/g, " ").replace(/\r\n?/g, `
`).split(`
`), d = r.renderMode || "rendered";
    let m = "", n = 0, c = 0, f = 0;
    for (; n < t.length; ) {
      const i = t[n];
      if (/^\s*\$\$/.test(i)) {
        const h = [];
        let p = i.replace(/^\s*\$\$/, "");
        if (p.endsWith("$$") && p.length >= 2)
          h.push(p.slice(0, -2)), n++;
        else {
          for (h.push(p), n++; n < t.length && !t[n].includes("$$"); )
            h.push(t[n++]);
          if (n < t.length) {
            const b = t[n].indexOf("$$");
            h.push(t[n].slice(0, b)), n++;
          }
        }
        const x = h.join(`
`).trim();
        d === "md" ? m += `<pre class="obs-code-block obs-math-raw"><span class="obs-code-lang">latex</span><code>${S(x)}</code></pre>` : m += `<div class="obs-math-block">${this.latexToMathML(x, !0)}</div>`;
        continue;
      }
      if (/^```/.test(i)) {
        const h = i.slice(3).trim(), p = [];
        for (n++; n < t.length && !/^```/.test(t[n]); ) p.push(t[n++]);
        n++, (h === "latex" || h === "math") && d !== "md" ? m += `<div class="obs-math-block">${this.latexToMathML(p.join(`
`).trim(), !0)}</div>` : m += `<pre class="obs-code-block"><span class="obs-code-lang">${S(h || "code")}</span><code>${S(p.join(`
`))}</code></pre>`;
        continue;
      }
      const l = i.match(/^(#{1,6})\s+(.+)$/);
      if (l) {
        const h = l[1].length, p = l[2];
        m += `<h${h} class="obs-h${h}">${this.inlineMarkdown(p, r)}</h${h}>`, n++;
        continue;
      }
      if (/^\s*(---+|___+|\*\*\*+|——+|───+)\s*$/.test(i)) {
        m += "<hr>", n++;
        continue;
      }
      const u = i.match(/^\s*[-*]\s+\[([ xX])\]\s+(.+)$/);
      if (u) {
        const h = u[1].toLowerCase() === "x";
        m += `<div class="obs-task-item ${h ? "checked" : ""}"><input class="obs-task-cb" data-task-idx="${c++}" type="checkbox" ${h ? "checked" : ""}><span class="obs-task-label">${this.inlineMarkdown(u[2], r)}</span></div>`, n++;
        continue;
      }
      if (/^>\s?/.test(i)) {
        const h = [];
        for (; n < t.length && /^>\s?/.test(t[n]); ) h.push(t[n++].replace(/^>\s?/, ""));
        const p = h[0]?.match(/^\[!(\w+)\][+-]?\s*(.*)$/i);
        p ? m += `<aside class="obs-callout obs-callout-${L(p[1].toLowerCase())}"><strong>${S(p[2] || p[1])}</strong>${h.slice(1).map((x) => `<p>${this.inlineMarkdown(x, r)}</p>`).join("")}</aside>` : m += `<blockquote class="obs-quote">${h.map((x) => this.inlineMarkdown(x, r)).join("<br>")}</blockquote>`;
        continue;
      }
      if (/^\s*[-*+]\s+/.test(i)) {
        const h = [];
        let p = null;
        for (; n < t.length && /^\s*[-*+]\s+/.test(t[n]); ) {
          const x = t[n].match(/^(\s*)[-*+]\s+(.*)$/), b = x ? x[1].length : 0, w = x ? x[2] : t[n].trim();
          p === null && (p = b), b > p && h.length > 0 ? h[h.length - 1].sub.push(w) : h.push({ indent: b, text: w, sub: [] }), n++;
        }
        m += `<ul>${h.map((x) => {
          const b = x.sub.length ? `<ul>${x.sub.map((w) => `<li>${this.inlineMarkdown(w, r)}</li>`).join("")}</ul>` : "";
          return `<li>${this.inlineMarkdown(x.text, r)}${b}</li>`;
        }).join("")}</ul>`;
        continue;
      }
      if (/^\s*\d+\.\s+/.test(i)) {
        const h = [];
        for (; n < t.length && /^\s*\d+\.\s+/.test(t[n]); ) {
          let p = t[n++].replace(/^\s*\d+\.\s+/, "");
          for (; n < t.length && /^(?: {2,}|\t)(?!\s*(?:\$\$|```|[-*+]\s|\d+\.\s))/.test(t[n]) && t[n].trim(); )
            p += " " + t[n++].trim();
          h.push(p);
        }
        m += `<ol>${h.map((p) => `<li>${this.inlineMarkdown(p, r)}</li>`).join("")}</ol>`;
        continue;
      }
      let $ = -1;
      if ((i.includes("|") || i.includes("｜")) && (n + 1 < t.length && this.isTableDelimiterRow(t[n + 1]) ? $ = n + 1 : n + 2 < t.length && !t[n + 1].trim() && this.isTableDelimiterRow(t[n + 2]) && ($ = n + 2)), $ !== -1) {
        const h = this.tableCells(i), p = this.parseTableAlignments(t[$]);
        n = $ + 1;
        const x = [];
        for (; n < t.length; ) {
          if (!t[n].trim()) {
            let v = n + 1;
            for (; v < t.length && !t[v].trim(); ) v++;
            if (v < t.length && (t[v].includes("|") || t[v].includes("｜")) && !this.isTableDelimiterRow(t[v]))
              n = v;
            else
              break;
          }
          const w = t[n];
          if (!w.includes("|") && !w.includes("｜")) break;
          const k = this.tableCells(w, h.length);
          for (; k.length < h.length; ) k.push("");
          x.push(k), n++;
        }
        const b = f++;
        m += `<div class="obs-table-wrap" data-table-index="${b}"><table><thead><tr>${h.map((w, k) => `<th style="text-align:${p[k] || "left"}">${this.inlineMarkdown(w, r)}</th>`).join("")}</tr></thead><tbody>${x.map((w) => `<tr>${w.map((k, v) => `<td style="text-align:${p[v] || "left"}">${this.inlineMarkdown(k, r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
        continue;
      }
      if (!i.trim()) {
        n++;
        continue;
      }
      const y = [i];
      for (n++; n < t.length && t[n].trim() && !/^(```|#{1,6}\s|>\s?|\s*[-*+]\s+|\s*\d+\.\s+|\s*\$\$)/.test(t[n]) && !(t[n].includes("|") && this.isTableDelimiterRow(t[n + 1])); )
        y.push(t[n++]);
      const M = y.join(`
`).trim();
      if (/^<([a-z0-9_-]+)[^>]*>/i.test(M) && /<\/([a-z0-9_-]+)>\s*$/i.test(M))
        m += this.inlineMarkdown(M.replace(/\r?\n/g, " "), r) + `
`;
      else {
        const h = y.map((p, x) => {
          const b = /(?: {2,}|\\)$/.test(p), w = p.replace(/(?: {2,}|\\)$/, ""), k = this.inlineMarkdown(w, r);
          return x < y.length - 1 ? b ? k + "<br>" : k + " " : k;
        }).join("");
        m += `<p>${h}</p>
`;
      }
    }
    return m;
  }
  extractWikilinks(e) {
    const r = [], o = e.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g);
    for (const s of o)
      s[1] && r.push(s[1].trim());
    return [...new Set(r)];
  }
  extractTags(e) {
    const r = [], o = e.matchAll(/(?:^|\s)(#[\p{L}\p{N}_/-]+)/gu);
    for (const s of o)
      s[1] && r.push(s[1].trim());
    return [...new Set(r)];
  }
}
const rt = A.getInstance();
let F = null;
function nt(g) {
  F = g;
}
export {
  et as a,
  tt as b,
  K as e,
  Y as k,
  rt as m,
  nt as r
};
