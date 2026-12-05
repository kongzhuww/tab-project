import { k as b, G as E } from "./api-client-DteWo2O4.js";
async function A(s, o, a, n, r) {
  const e = new AbortController(), i = () => e.abort();
  r?.addEventListener("abort", i, { once: !0 }), r?.aborted && e.abort();
  const u = setTimeout(i, n);
  try {
    e.signal.throwIfAborted();
    const t = await fetch(s, { ...o, signal: e.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store" });
    if (!t.ok)
      throw t.body?.cancel().catch(() => {
      }), new Error(`HTTP ${t.status}`);
    if (!t.body) throw new Error("Empty response");
    const h = t.body.getReader();
    try {
      const m = [];
      let p = 0;
      for (; ; ) {
        e.signal.throwIfAborted();
        const c = await h.read();
        if (c.done) break;
        if (p += c.value.byteLength, p > a) throw new Error("Response exceeds limit");
        m.push(c.value);
      }
      e.signal.throwIfAborted();
      const d = new Uint8Array(p);
      let l = 0;
      for (const c of m)
        d.set(c, l), l += c.byteLength;
      return JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(d));
    } finally {
      h.cancel().catch(() => {
      }), h.releaseLock();
    }
  } finally {
    clearTimeout(u), r?.removeEventListener("abort", i);
  }
}
async function k(s, o, a) {
  if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(s)) throw new Error("仓库名称无效，没有读取 README。");
  try {
    const { data: n } = await b(`/repos/${s}/readme`, { headers: o, maxBytes: 1572864, timeoutMs: 15e3, signal: a });
    if (n?.encoding !== "base64" || typeof n.content != "string" || n.content.length > 145e4) throw new Error("Invalid README");
    const r = atob(n.content.replace(/\s/g, ""));
    if (r.length > 1048576) throw new Error("README exceeds limit");
    const e = new TextDecoder("utf-8", { fatal: !0 }).decode(Uint8Array.from(r, (i) => i.charCodeAt(0)));
    if (!e.trim()) throw new Error("Empty README");
    return e;
  } catch (n) {
    throw a?.throwIfAborted(), new Error((n instanceof E ? n.message : "README 格式无效、为空或超过1MiB。") + " 没有转发给第三方，也没有提交 AI 请求。");
  }
}
async function I(s, o, a = !1, n, r) {
  const e = { ...s };
  if ([e.apiKey, e.baseUrl, e.model, e.provider].some((w) => typeof w != "string")) throw new Error("AI 配置字段格式异常，没有提交请求。");
  const i = e.apiKey.trim();
  if (!i) throw new Error("请在 GitHub 右上角设置中配置 AI 服务；没有提交请求。");
  if (!["gemini", "openrouter", "deepseek", "openai"].includes(e.provider)) throw new Error("不支持的 AI 服务类型，没有提交请求。");
  if (o.length > 6e4) throw new Error("提示词超过60000字符，没有提交请求。");
  if (e.provider === "openai" && !e.baseUrl.trim()) throw new Error("OpenAI 兼容服务须明确填写节点地址，没有自动选择供应商。");
  const u = e.provider === "gemini" ? "https://generativelanguage.googleapis.com/v1beta" : e.provider === "deepseek" ? "https://api.deepseek.com" : "https://openrouter.ai/api/v1";
  let t;
  try {
    t = new URL(e.baseUrl.trim() || u);
  } catch {
    throw new Error("AI 节点地址无效，没有提交请求。");
  }
  const h = ["localhost", "127.0.0.1", "[::1]"].includes(t.hostname);
  if (t.protocol !== "https:" && !(t.protocol === "http:" && h) || t.username || t.password || t.search || t.hash)
    throw new Error("AI 节点须使用 HTTPS（本机回环可用 HTTP），且不能含账号、查询参数或片段；没有提交请求。");
  const m = { "generativelanguage.googleapis.com": "gemini", "api.deepseek.com": "deepseek", "openrouter.ai": "openrouter", "api.openai.com": "openai" };
  if (m[t.hostname] && m[t.hostname] !== e.provider && !(e.provider === "openai" && m[t.hostname] !== "gemini")) throw new Error("节点与所选供应商不匹配，请先检查设置；没有提交请求。");
  const p = e.model.trim();
  if (!p) throw new Error("请填写模型名称，没有提交请求。");
  const d = t.href.replace(/\/$/, ""), l = e.provider === "gemini", c = l ? `${d}/models/${encodeURIComponent(p)}:generateContent` : d.endsWith("/chat/completions") ? d : `${d}/chat/completions`, g = { "Content-Type": "application/json" };
  l ? g["x-goog-api-key"] = i : g.Authorization = `Bearer ${i}`, n?.throwIfAborted();
  try {
    r?.();
    const w = await A(c, { method: "POST", headers: g, body: JSON.stringify(l ? {
      contents: [{ parts: [{ text: o }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: a ? 32 : 2048, ...a ? {} : { responseMimeType: "application/json" } }
    } : {
      model: p,
      messages: [{ role: "user", content: o }],
      temperature: 0.3,
      max_tokens: a ? 32 : 2048,
      ...a ? {} : { response_format: { type: "json_object" } }
    }) }, 262144, a ? 15e3 : 45e3, n), f = l ? w?.candidates?.[0]?.content?.parts?.map((y) => typeof y?.text == "string" ? y.text : "").join("") : w?.choices?.[0]?.message?.content;
    if (typeof f != "string" || !f.trim() || f.length > 16e3) throw new Error("Invalid output");
    return f;
  } catch {
    throw new Error("AI 请求或响应未确认（网络、取消、超时、HTTP异常或响应格式/大小限制）；可能已执行或计费。未自动重试，请先核对服务端记录。");
  }
}
function T(s) {
  try {
    const o = JSON.parse(s.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "")), a = (r) => Array.isArray(r) && r.length <= 20 && r.every((e) => typeof e == "string" && e.length <= 100), n = ["web", "cli", "windows", "mac", "linux", "docker", "ios", "android"];
    if (typeof o?.summary != "string" || !o.summary.trim() || o.summary.length > 2e3 || !a(o.tags) || !a(o.platforms) || o.platforms.some((r) => !n.includes(r.toLowerCase()))) throw new Error("Invalid schema");
    return { summary: o.summary.trim(), tags: [...new Set(o.tags.map((r) => r.trim()).filter(Boolean))].slice(0, 5), platforms: [...new Set(o.platforms.map((r) => r.toLowerCase()))] };
  } catch {
    throw new Error("AI 已返回内容，但结果不是有效简介 JSON；没有保存伪造摘要。请求可能已计费，不会自动重试。");
  }
}
export {
  T as parseGitHubAiOutput,
  k as readAiReadme,
  I as requestGitHubAi
};
