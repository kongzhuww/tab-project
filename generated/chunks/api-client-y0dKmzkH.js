async function k() {
  const e = typeof chrome < "u" && chrome.storage?.local ? await chrome.storage.local.get(["ghUser", "ghToken"]) : { ghUser: localStorage.getItem("ghUser"), ghToken: localStorage.getItem("ghToken") };
  return { ghUser: typeof e.ghUser == "string" ? e.ghUser : "", ghToken: typeof e.ghToken == "string" ? e.ghToken : "" };
}
class o extends Error {
  constructor(t, r, n) {
    super(r), this.kind = t, this.status = n, this.name = "GitHubReadError";
  }
  get retryable() {
    return this.kind === "network" || this.kind === "timeout" || this.kind === "http" && (this.status || 0) >= 500;
  }
}
function b(e = "") {
  const t = e.trim();
  if (t && !/^[!-~]{1,4096}$/.test(t)) throw new o("auth", "GitHub Token 格式异常，请在 github插件设置中检查。");
  const r = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  return t && (r.Authorization = `Bearer ${t}`), r;
}
async function v(e) {
  e.throwIfAborted();
  const t = AbortSignal.any([e, AbortSignal.timeout(1e4)]);
  try {
    const r = await new Promise((n, i) => {
      const s = () => i(t.reason);
      t.addEventListener("abort", s, { once: !0 }), k().then(
        (c) => {
          t.removeEventListener("abort", s), n(c);
        },
        (c) => {
          t.removeEventListener("abort", s), i(c);
        }
      );
    });
    return t.throwIfAborted(), b(r.ghToken);
  } catch (r) {
    throw e.throwIfAborted(), r instanceof o ? r : new o("account", "GitHub 账号设置读取失败或超过10秒，未改用匿名请求；请检查浏览器存储后重读。");
  }
}
function A(e) {
  let t;
  try {
    t = new URL(e, "https://api.github.com");
  } catch {
    throw new o("endpoint", "GitHub 请求地址无效，没有发送凭据。");
  }
  if (t.origin !== "https://api.github.com" || t.username || t.password || t.hash || [...t.searchParams.keys()].some((r) => /^(?:access_token|token|client_secret|authorization)$/i.test(r)))
    throw new o("endpoint", "只允许向固定 GitHub API 发起不含 URL 凭据的读取请求。");
  return t.href;
}
function T(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new o("auth", "GitHub 读取必须明确选择鉴权或匿名请求头。");
  const t = new Headers(e), r = t.get("authorization") || "";
  if (r && !r.startsWith("Bearer ")) throw new o("auth", "GitHub 鉴权格式异常，没有发送请求。");
  const n = b(r.slice(7)), i = t.get("accept");
  return i && (n.Accept = i), n;
}
function y(e) {
  const t = (n) => {
    const i = e.headers.get(n), s = Number(i);
    return i !== null && Number.isSafeInteger(s) && s >= 0 ? s : void 0;
  }, r = t("x-ratelimit-reset");
  return {
    status: e.status,
    link: e.headers.get("link") || "",
    rateLimit: { limit: t("x-ratelimit-limit"), remaining: t("x-ratelimit-remaining"), resetAt: r === void 0 ? void 0 : r * 1e3 }
  };
}
function p(e, t) {
  const r = e.status;
  if (r === 401) return new o("auth", t ? "GitHub Token 无效或已过期，请在 github插件设置中检查。" : "GitHub 要求身份验证，请检查账号设置。", r);
  if (r === 429 || r === 403 && e.headers.get("x-ratelimit-remaining") === "0") {
    const n = y(e).rateLimit.resetAt, i = n && n > Date.now() && n < Date.now() + 864e5 ? `，预计 ${new Date(n).toLocaleTimeString()} 后可重读` : "，请稍后重读";
    return new o("rate", (t ? "已使用配置的 Token，但 GitHub API 额度或请求频率受限" : "未使用 Token，当前网络出口的 GitHub 匿名 API 额度或请求频率受限") + i + "。", r);
  }
  return r === 403 ? new o("forbidden", "GitHub 拒绝访问（403），请检查 Token 的仓库权限、组织 SSO 或访问限制。", r) : r === 404 ? new o("not-found", "GitHub 未找到该资源（404），也可能是当前 Token 没有访问权限。", r) : new o("http", `GitHub 返回 HTTP ${r}，请稍后重读或到 GitHub 查看。`, r);
}
async function f(e, t, r) {
  t.signal?.throwIfAborted();
  const n = A(e);
  let i;
  try {
    i = T(t.headers);
  } catch (a) {
    throw a instanceof o ? a : new o("auth", "GitHub 请求头格式异常，没有发送请求。");
  }
  const s = t.timeoutMs ?? 15e3, c = t.maxBytes ?? 4 * 1024 * 1024;
  if (!Number.isInteger(s) || s < 1 || s > 6e4 || !Number.isInteger(c) || c < 1 || c > 8 * 1024 * 1024)
    throw new o("format", "GitHub 读取预算无效，没有发送请求。");
  const u = new AbortController(), d = () => u.abort();
  t.signal?.addEventListener("abort", d, { once: !0 });
  const G = setTimeout(d, s);
  try {
    const a = await fetch(n, { method: "GET", headers: i, signal: u.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store" });
    if (!a.ok && !t.acceptedStatuses?.includes(a.status))
      throw a.body?.cancel().catch(() => {
      }), p(a, !!i.Authorization);
    const w = y(a);
    if (!r || a.status === 204)
      return a.body?.cancel().catch(() => {
      }), u.signal.throwIfAborted(), { ...w, data: void 0 };
    if (Number(a.headers.get("content-length")) > c)
      throw a.body?.cancel().catch(() => {
      }), new o("size", `GitHub 响应超过 ${c} 字节上限，已停止读取。`);
    if (!a.body) throw new o("format", "GitHub 返回空响应，请重读。");
    const l = a.body.getReader(), g = new TextDecoder("utf-8", { fatal: !0 });
    let m = 0, H = "";
    try {
      for (; ; ) {
        u.signal.throwIfAborted();
        const h = await l.read();
        if (h.done) break;
        if (m += h.value.byteLength, m > c) throw new o("size", `GitHub 响应超过 ${c} 字节上限，已停止读取。`);
        try {
          H += g.decode(h.value, { stream: !0 });
        } catch {
          throw new o("format", "GitHub 响应不是有效的 UTF-8 文本。");
        }
      }
      u.signal.throwIfAborted();
      try {
        const h = H + g.decode();
        return { ...w, data: r === "text" ? h : JSON.parse(h) };
      } catch {
        throw new o("format", "GitHub 响应不是有效的 UTF-8 JSON。");
      }
    } finally {
      l.cancel().catch(() => {
      }), l.releaseLock();
    }
  } catch (a) {
    throw t.signal?.throwIfAborted(), a instanceof o ? a : u.signal.aborted ? new o("timeout", `GitHub 请求超过 ${s / 1e3} 秒，已停止读取。`) : new o("network", "无法连接 GitHub API，或请求遇到被禁止的重定向；请检查网络后重读。");
  } finally {
    clearTimeout(G), t.signal?.removeEventListener("abort", d);
  }
}
function I(e, t) {
  return f(e, t, !0);
}
function S(e, t) {
  return f(e, t, "text");
}
async function x(e, t) {
  const { data: r, ...n } = await f(e, t, !1);
  return n;
}
const L = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  GitHubReadError: o,
  createGitHubReadHeaders: b,
  loadGitHubReadHeaders: v,
  readGitHubJson: I,
  readGitHubStatus: x,
  readGitHubText: S
}, Symbol.toStringTag, { value: "Module" }));
export {
  o as G,
  k as a,
  x as b,
  b as c,
  S as d,
  L as e,
  v as l,
  I as r
};
