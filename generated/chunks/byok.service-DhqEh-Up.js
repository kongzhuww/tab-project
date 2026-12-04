const D = [
  {
    id: "deepseek",
    name: "DeepSeek",
    shortTag: "国内推荐",
    group: "cn",
    baseUrl: "https://api.deepseek.com",
    defaultModel: "deepseek-chat",
    suggestedModels: ["deepseek-chat", "deepseek-reasoner", "deepseek-flash", "deepseek-v4-pro"],
    requiresKey: !0,
    keyPlaceholder: "sk-...",
    docsUrl: "https://platform.deepseek.com/api_keys",
    docsLabel: "获取 DeepSeek Key / 查看价格 ↗",
    note: "直连 DeepSeek 官方接口，高性价比中文推理。"
  },
  {
    id: "siliconflow",
    name: "硅基流动 SiliconFlow",
    shortTag: "国内聚合",
    group: "cn",
    baseUrl: "https://api.siliconflow.cn/v1",
    defaultModel: "deepseek-ai/DeepSeek-V3",
    suggestedModels: ["deepseek-ai/DeepSeek-V3", "deepseek-ai/DeepSeek-R1", "Qwen/Qwen2.5-72B-Instruct"],
    requiresKey: !0,
    keyPlaceholder: "sk-...",
    docsUrl: "https://cloud.siliconflow.cn/account/ak",
    docsLabel: "前往硅基流动控制台 ↗",
    note: "国内直连聚合平台，注册即有体验额度，支持 DeepSeek / Qwen / GLM 等。"
  },
  {
    id: "moonshot",
    name: "Kimi（月之暗面）",
    shortTag: "长文本",
    group: "cn",
    baseUrl: "https://api.moonshot.cn/v1",
    defaultModel: "moonshot-v1-8k",
    suggestedModels: ["moonshot-v1-8k", "moonshot-v1-32k", "kimi-latest"],
    requiresKey: !0,
    keyPlaceholder: "sk-...",
    docsUrl: "https://platform.moonshot.cn/console/api-keys",
    docsLabel: "前往 Moonshot 开放平台 ↗",
    note: "擅长中文长文阅读与总结。"
  },
  {
    id: "zhipu",
    name: "智谱 GLM",
    shortTag: "国内",
    group: "cn",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    defaultModel: "glm-4-flash",
    suggestedModels: ["glm-4-flash", "glm-4-plus", "glm-z1-flash"],
    requiresKey: !0,
    keyPlaceholder: "输入智谱 API Key",
    docsUrl: "https://open.bigmodel.cn/usercenter/apikeys",
    docsLabel: "前往智谱开放平台 ↗",
    note: "提供免费 glm-4-flash 与高阶 GLM 模型。"
  },
  {
    id: "dashscope",
    name: "阿里百炼（通义千问）",
    shortTag: "国内",
    group: "cn",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    defaultModel: "qwen-plus",
    suggestedModels: ["qwen-turbo", "qwen-plus", "qwen-max", "qwq-plus"],
    requiresKey: !0,
    keyPlaceholder: "sk-...",
    docsUrl: "https://bailian.console.aliyun.com/",
    docsLabel: "前往阿里云百炼控制台 ↗",
    note: "使用阿里云百炼 OpenAI 兼容接口调用 Qwen 系列。"
  },
  {
    id: "openai",
    name: "OpenAI",
    shortTag: "海外",
    group: "global",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    suggestedModels: ["gpt-4o-mini", "gpt-4o", "o4-mini"],
    requiresKey: !0,
    keyPlaceholder: "sk-...",
    docsUrl: "https://platform.openai.com/api-keys",
    docsLabel: "OpenAI API Keys ↗",
    note: "OpenAI 官方接口（可配合自定义中转 Base URL 使用）。"
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    shortTag: "全球聚合",
    group: "global",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    suggestedModels: ["openai/gpt-4o-mini", "anthropic/claude-3.7-sonnet", "google/gemini-2.5-flash"],
    requiresKey: !0,
    keyPlaceholder: "sk-or-...",
    docsUrl: "https://openrouter.ai/keys",
    docsLabel: "前往 OpenRouter ↗",
    note: "一个 Key 统一调用 Claude / GPT / Gemini / DeepSeek 等数百款模型。"
  },
  {
    id: "ollama",
    name: "Ollama（本机免费）",
    shortTag: "本机免 Key",
    group: "local",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "qwen2.5:7b",
    suggestedModels: ["qwen2.5:7b", "deepseek-r1:7b", "llama3.2:latest"],
    requiresKey: !1,
    keyPlaceholder: "可留空（本机免 Key）",
    docsUrl: "https://ollama.com/",
    docsLabel: "了解 Ollama 本地部署 ↗",
    note: '直接连接本机 Ollama 端口，无需命令行桥接也不用 API Key。若遇 403，请配置 OLLAMA_ORIGINS="*" 后重启 Ollama。'
  },
  {
    id: "lmstudio",
    name: "LM Studio（本机免费）",
    shortTag: "本机免 Key",
    group: "local",
    baseUrl: "http://localhost:1234/v1",
    defaultModel: "local-model",
    suggestedModels: ["local-model"],
    requiresKey: !1,
    keyPlaceholder: "可留空（或按需填写）",
    docsUrl: "https://lmstudio.ai/",
    docsLabel: "了解 LM Studio ↗",
    note: "开启 LM Studio Local Server（默认 1234 端口）即可离线免费调用本地模型。"
  },
  {
    id: "custom",
    name: "自定义 OpenAI 兼容",
    shortTag: "自定义",
    group: "custom",
    baseUrl: "",
    defaultModel: "",
    suggestedModels: [],
    requiresKey: !1,
    keyPlaceholder: "按服务端要求填写（可留空）",
    docsUrl: "",
    docsLabel: "",
    note: "支持 vLLM、OneAPI / NewAPI、企业内网网关或任意 OpenAI /v1/chat/completions 兼容地址。"
  }
];
function x(t) {
  return D.find((e) => e.id === t) || D[0];
}
function H(t) {
  return t === "deepseek-flash" || t === "deepseek-v4-pro" || t === "deepseek-reasoner";
}
const Y = /^[a-zA-Z0-9._:/@-]{1,160}$/;
function A(t) {
  return typeof t == "string" && Y.test(t.trim());
}
function B(t) {
  const e = t.toLowerCase();
  if (e === "localhost" || e === "127.0.0.1" || e === "[::1]" || e === "::1" || e.endsWith(".local") || /^10\.\d+\.\d+\.\d+$/.test(e) || /^192\.168\.\d+\.\d+$/.test(e)) return !0;
  const o = /^172\.(\d+)\.\d+\.\d+$/.exec(e);
  if (o) {
    const r = Number(o[1]);
    if (r >= 16 && r <= 31) return !0;
  }
  return !1;
}
function I(t) {
  try {
    const e = new URL(t);
    return B(e.hostname);
  } catch {
    return !1;
  }
}
function L(t) {
  const e = String(t || "").trim();
  if (!e) throw new Error("请填写接口地址（Base URL）。");
  let o;
  try {
    o = new URL(e);
  } catch {
    throw new Error("接口地址格式无效，请以 https:// 或 http://localhost 开头。");
  }
  if (o.username || o.password || o.search || o.hash)
    throw new Error("接口地址不能包含账号密码或查询参数。");
  if (o.protocol === "http:") {
    if (!B(o.hostname))
      throw new Error("远程接口请使用 https:// 安全连接（本机或局域网服务可使用 http://）。");
  } else if (o.protocol !== "https:")
    throw new Error("接口地址仅支持 https:// 或本机 http:// 协议。");
  let r = o.pathname.replace(/\/+$/, "");
  return r.endsWith("/chat/completions") ? r = r.slice(0, -17) : r.endsWith("/models") && (r = r.slice(0, -7)), `${o.origin}${r}`;
}
function R(t, e) {
  return t === "ollama" || t === "lmstudio" || t === "custom" ? !1 : !I(e);
}
const k = "byokConfigV1", $ = "byokProviderPrefsV1", J = "byokConversationsV1", S = J, f = () => chrome.storage.local;
function Q(t) {
  if (!t || typeof t != "object" || Array.isArray(t)) return null;
  const e = t, o = typeof e.baseUrl == "string" ? e.baseUrl : "";
  if (!o) return null;
  const r = x(typeof e.presetId == "string" ? e.presetId : void 0), n = r.id === e.presetId ? r.id : "custom";
  let s;
  try {
    s = L(o);
  } catch {
    return null;
  }
  const l = q(e.models), i = A(e.model) ? e.model.trim() : l[0] || r.defaultModel || "deepseek-chat", p = typeof e.label == "string" && e.label.trim() ? e.label.trim().slice(0, 40) : r.name;
  return { presetId: n, label: p, baseUrl: s, model: i, models: l };
}
function q(t) {
  return Array.isArray(t) ? t.map((e) => typeof e == "string" ? e.trim() : "").filter(A).slice(0, 200) : [];
}
async function F() {
  const t = (await f().get(k))?.[k], e = t?.openaiCompat, o = t?.deepseek, r = !e && !o ? Q((await f().get($))?.[$]) : null;
  if (e && typeof e == "object" && typeof e.baseUrl == "string" && e.baseUrl) {
    const n = x(e.presetId), s = n.id === e.presetId ? n.id : "custom";
    let l = n.baseUrl || "https://api.deepseek.com";
    try {
      l = L(e.baseUrl);
    } catch {
    }
    const i = typeof e.key == "string" ? e.key : "", p = q(e.models), a = A(e.model) ? e.model.trim() : n.defaultModel || "deepseek-flash", u = typeof e.label == "string" && e.label.trim() ? e.label.trim().slice(0, 40) : n.name, h = R(s, l);
    return { presetId: s, label: u, baseUrl: l, key: i, model: a, models: p, requiresKey: h, configured: !!(l && a && (!h || i)) };
  }
  if (o && typeof o == "object" && (o.key || o.model)) {
    const n = typeof o.key == "string" ? o.key : "", s = q(o.models), l = A(o.model) ? o.model.trim() : "deepseek-flash";
    return {
      presetId: "deepseek",
      label: "DeepSeek",
      baseUrl: "https://api.deepseek.com",
      key: n,
      model: l,
      models: s,
      requiresKey: !0,
      configured: !!n
    };
  }
  if (r) {
    const n = R(r.presetId, r.baseUrl);
    return {
      presetId: r.presetId,
      label: r.label,
      baseUrl: r.baseUrl,
      key: "",
      model: r.model,
      models: r.models,
      requiresKey: n,
      configured: !!(r.baseUrl && r.model && !n)
    };
  }
  return {
    presetId: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com",
    key: "",
    model: "deepseek-flash",
    models: [],
    requiresKey: !0,
    configured: !1
  };
}
async function Z(t, e, o) {
  const r = typeof t == "string" ? { presetId: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com", key: t, model: "", models: o } : t, n = x(r.presetId), s = r.presetId && n.id === r.presetId ? n.id : r.baseUrl ? "custom" : "deepseek", l = typeof r.baseUrl == "string" ? r.baseUrl : n.baseUrl, i = L(l), p = R(s, i), a = (r.key || "").trim();
  if (p && !a)
    throw new Error(`请填写有效的 ${n.name} API Key，不能包含空格或换行。`);
  if (a && !/^[\x21-\x7e]{1,512}$/.test(a))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  const u = (r.model || "").trim();
  if (!A(u))
    throw new Error("模型名称格式无效。");
  const h = (await f().get(k))[k], m = h?.openaiCompat, K = h?.deepseek, w = typeof m?.key == "string" ? m.key : typeof K?.key == "string" ? K.key : "", M = typeof m?.baseUrl == "string" ? m.baseUrl : "https://api.deepseek.com", O = m?.models ?? K?.models, y = w === a && M === i && Array.isArray(O) ? O : [], b = q(r.models ?? y), E = typeof r.label == "string" && r.label.trim() ? r.label.trim().slice(0, 40) : n.id === s && s !== "custom" ? n.name : (() => {
    try {
      return new URL(i).host;
    } catch {
      return "自定义模型";
    }
  })(), P = {
    ...h && typeof h == "object" ? h : {},
    openaiCompat: { presetId: s, label: E, baseUrl: i, key: a, model: u, models: b }
  };
  s === "deepseek" ? P.deepseek = { key: a, model: u, models: b } : delete P.deepseek;
  const d = { presetId: s, label: E, baseUrl: i, model: u, models: b };
  await f().set({ [k]: P, [$]: d });
}
async function X(t) {
  const e = L(t.baseUrl || "https://api.deepseek.com"), o = (t.label || "").trim() || "模型服务", r = (t.key || "").trim();
  if ((t.requiresKey ?? !I(e)) && !/^[\x21-\x7e]{1,512}$/.test(r))
    throw new Error(`请先填写有效的 ${o} API Key。`);
  if (r && !/^[\x21-\x7e]{1,512}$/.test(r))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  let s;
  try {
    s = await fetch(`${e}/models`, {
      headers: {
        ...r ? { Authorization: `Bearer ${r}` } : {},
        Accept: "application/json"
      },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(15e3)
    });
  } catch {
    throw I(e) ? new Error(`无法连接 ${o}（${e}）。请确认本地服务已启动，若用 Ollama 请配置 OLLAMA_ORIGINS="*" 后重启。`) : new Error(`无法连接 ${o} 获取模型，请检查接口地址与网络后重试。`);
  }
  if (!s.ok)
    throw s.body?.cancel().catch(() => {
    }), s.status === 401 ? new Error(`${o} API Key 无效或已过期（401）。`) : s.status === 403 && I(e) ? new Error(`${o} 拒绝了扩展请求（403）：请设置环境变量 OLLAMA_ORIGINS="*" 后重启本机服务。`) : new Error(`获取 ${o} 模型失败（HTTP ${s.status}），也可手动输入模型 ID 后直接保存。`);
  let l;
  try {
    l = await s.json();
  } catch {
    throw new Error(`${o} 返回的模型列表格式无效。`);
  }
  const i = Array.isArray(l?.data) ? l.data : Array.isArray(l?.models) ? l.models : null;
  if (!i) throw new Error(`${o} 返回的模型列表格式无效。`);
  const p = [...new Set(
    i.map((a) => a?.id ?? a?.name).filter(A).map((a) => a.trim())
  )].slice(0, 200);
  if (!p.length) throw new Error(`${o} 未返回可用模型，请手动输入模型 ID。`);
  return p;
}
async function ee() {
  const t = (await f().get(k))[k], e = { ...t && typeof t == "object" ? t : {} };
  delete e.deepseek, delete e.openaiCompat, await f().set({ [k]: e, [$]: null });
}
async function N() {
  const t = (await f().get(S))[S];
  return Array.isArray(t) ? t.filter((e) => e && e.provider === "deepseek" && typeof e.id == "string" && Array.isArray(e.messages)) : [];
}
async function j(t) {
  return typeof navigator < "u" && navigator.locks ? navigator.locks.request("tab-project:byok-history", t) : t();
}
async function te(t) {
  await j(async () => {
    const e = await N(), o = JSON.parse(JSON.stringify(t));
    if (e.length >= 50 && !e.some((r) => r.id === o.id)) throw new Error("本机会话已达 50 条，请先删除不需要的会话。");
    await f().set({ [S]: [o, ...e.filter((r) => r.id !== o.id)] });
  });
}
async function oe(t) {
  await j(async () => {
    await f().set({ [S]: (await N()).filter((e) => e.id !== t) });
  });
}
function W(t, e, o) {
  throw o === 401 ? new Error(`${t} API Key 无效或已过期（401）。`) : o === 402 ? new Error(`${t} 余额不足（402），请检查账户额度。`) : o === 403 && I(e) ? new Error(`${t} 拒绝了扩展请求（403）：请设置 OLLAMA_ORIGINS="*" 后重启本机服务。`) : o === 429 ? new Error(`${t} 请求过于频繁（429），请稍后再试。`) : new Error(`${t} 请求失败（HTTP ${o}），请检查模型名称、余额或网络。`);
}
async function re(t, e, o, r, n, s, l, i) {
  const p = L(t.baseUrl || "https://api.deepseek.com"), a = (t.label || "").trim() || "模型服务", u = (t.key || "").trim();
  if ((t.requiresKey ?? !I(p)) && !/^[\x21-\x7e]{1,512}$/.test(u))
    throw new Error(`请先在设置中填写有效的 ${a} API Key。`);
  if (u && !/^[\x21-\x7e]{1,512}$/.test(u))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  const m = (e || "").trim();
  if (!A(m)) throw new Error("模型名称格式无效。");
  const K = o.filter((d) => !d.incomplete && (d.role === "user" || d.role === "assistant")).map((d) => ({ role: d.role, content: d.content })), w = await fetch(`${p}/chat/completions`, {
    method: "POST",
    headers: {
      ...u ? { Authorization: `Bearer ${u}` } : {},
      "Content-Type": "application/json",
      Accept: "text/event-stream"
    },
    body: JSON.stringify({
      model: m,
      messages: K,
      stream: !0,
      ...H(m) && s && ["none", "low", "high", "max"].includes(s) ? { reasoning_effort: s } : {}
    }),
    signal: r,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store"
  });
  if (w.ok || (w.body?.cancel().catch(() => {
  }), W(a, p, w.status)), !w.body) throw new Error(`${a} 未返回回复流。`);
  const M = w.body.getReader(), O = new TextDecoder();
  let y = "", b = !1, E = 0;
  const P = (d) => {
    const U = d.split(`
`).filter((c) => c.startsWith("data:")).map((c) => c.slice(5).trimStart()).join(`
`);
    if (!U) return;
    if (U.trim() === "[DONE]") {
      b = !0;
      return;
    }
    let g;
    try {
      g = JSON.parse(U);
    } catch {
      throw new Error(`${a} 回复流格式异常。`);
    }
    if (g.error) throw new Error(`${a} 回复流出现错误，请检查模型或账户后重试。`);
    const _ = g?.choices?.[0]?.delta, G = _?.reasoning_content ?? _?.reasoning;
    for (const [c, v] of [[_?.content, n], [G, l]])
      if (typeof c == "string" && c) {
        if (E += c.length, E > 1e6) throw new Error("回复过长，已停止接收。");
        v?.(c);
      }
    if (g?.usage && typeof g.usage == "object" && i) {
      const c = g.usage, v = Number(c.prompt_tokens ?? c.input_tokens ?? 0) || 0, T = Number(c.completion_tokens ?? c.output_tokens ?? 0) || 0, C = Number(c.prompt_tokens_details?.cached_tokens ?? c.cache_read_input_tokens ?? 0) || 0, z = Number(c.completion_tokens_details?.reasoning_tokens ?? 0) || 0, V = Number(c.total_tokens ?? 0) || v + T;
      i({ input: Math.max(0, v - C), output: T, cacheRead: C, reasoning: z, totalTokens: V });
    }
  };
  try {
    for (; !b; ) {
      const d = await M.read();
      y += O.decode(d.value, { stream: !d.done }).replace(/\r\n/g, `
`);
      let U;
      for (; (U = y.indexOf(`

`)) >= 0; ) {
        const g = y.slice(0, U);
        y = y.slice(U + 2), P(g);
      }
      if (y.length > 2e6) throw new Error(`${a} 回复流过大。`);
      if (d.done) break;
    }
    if (!b) throw new Error("回复连接提前中断，内容可能不完整；请求可能已计费。");
  } finally {
    M.cancel().catch(() => {
    }), M.releaseLock();
  }
}
export {
  J as B,
  D as O,
  N as a,
  H as b,
  te as c,
  oe as d,
  re as e,
  X as f,
  x as g,
  R as h,
  Z as i,
  I as j,
  A as k,
  F as l,
  ee as m,
  L as n,
  Q as s
};
