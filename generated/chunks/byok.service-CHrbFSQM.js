function I(t) {
  return !!(t?.starred || t?.pinned);
}
function Q(t) {
  if (!Array.isArray(t)) return;
  const e = [...new Set(
    t.map((r) => typeof r == "string" ? r.trim().slice(0, 32) : "").filter(Boolean)
  )].slice(0, 12);
  return e.length ? e : void 0;
}
function W(t) {
  return typeof t != "string" ? void 0 : t.trim().slice(0, 500) || void 0;
}
function j(t, e, r = {}) {
  const o = Math.max(1, r.activeLimit ?? 50), a = Math.max(o, r.archivedLimit ?? 200), s = JSON.parse(JSON.stringify(e)), n = [s, ...t.filter((i) => i.id !== s.id)], c = n.filter((i) => !i.archived && !I(i));
  if (c.length > o) {
    const i = c.length - o, u = c.filter((l) => l.id !== s.id).sort((l, y) => (Number(l.updatedAt) || 0) - (Number(y.updatedAt) || 0)), m = new Set(u.slice(0, i).map((l) => l.id));
    for (let l = 0; l < n.length; l++)
      m.has(n[l].id) && (n[l] = { ...n[l], archived: !0 });
  }
  const d = n.filter((i) => !!i.archived && !I(i));
  if (d.length > a) {
    const i = d.length - a, u = d.filter((l) => l.id !== s.id).sort((l, y) => (Number(l.updatedAt) || 0) - (Number(y.updatedAt) || 0)), m = new Set(u.slice(0, i).map((l) => l.id));
    return n.filter((l) => !m.has(l.id));
  }
  return n;
}
function F(t, e, r, o = {}) {
  const a = t.find((n) => n.id === e);
  if (!a) return [...t];
  const s = { ...a };
  if (typeof r.title == "string" && r.title.trim() && (s.title = r.title.trim().slice(0, 120)), typeof r.starred == "boolean" && (r.starred ? s.starred = !0 : delete s.starred), typeof r.pinned == "boolean" && (r.pinned ? s.pinned = !0 : delete s.pinned), typeof r.archived == "boolean" && (r.archived ? s.archived = !0 : delete s.archived), r.tags !== void 0) {
    const n = Q(r.tags);
    n ? s.tags = n : delete s.tags;
  }
  if (r.sourceUrl !== void 0) {
    const n = W(r.sourceUrl);
    n ? s.sourceUrl = n : delete s.sourceUrl;
  }
  return r.archived === !1 ? j(
    t.filter((n) => n.id !== e),
    s,
    o
  ) : t.map((n) => n.id === e ? s : n);
}
function J(t, e = "delete", r = "active") {
  const o = (a) => r === "active" ? !a.archived : r === "archived" ? !!a.archived : !0;
  return e === "archive" ? t.map((a) => I(a) || !o(a) || a.archived ? a : { ...a, archived: !0 }) : t.filter((a) => I(a) || !o(a));
}
function oe(t, e = 50) {
  let r = 0, o = 0, a = 0;
  for (const s of t)
    I(s) && o++, s.archived ? a++ : I(s) || r++;
  return {
    activeRegular: r,
    activeLimit: e,
    starredCount: o,
    archivedCount: a
  };
}
function se(t, e = {}) {
  const r = e.filter ?? "active", o = (e.query || "").trim().toLowerCase();
  return t.filter((s) => r === "active" && s.archived || r === "starred" && !I(s) || r === "archived" && !s.archived ? !1 : o ? [
    s.title,
    s.model,
    s.cwd,
    s.sourceUrl,
    ...s.tags || []
  ].filter(Boolean).join(" ").toLowerCase().includes(o) : !0).sort((s, n) => {
    const c = +!!n.pinned - +!!s.pinned;
    if (c !== 0) return c;
    const d = +!!n.starred - +!!s.starred;
    return d !== 0 ? d : (Number(n.updatedAt) || 0) - (Number(s.updatedAt) || 0);
  });
}
const V = [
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
  return V.find((e) => e.id === t) || V[0];
}
function Z(t) {
  return t === "deepseek-flash" || t === "deepseek-v4-pro" || t === "deepseek-reasoner";
}
const X = /^[a-zA-Z0-9._:/@-]{1,160}$/;
function U(t) {
  return typeof t == "string" && X.test(t.trim());
}
function z(t) {
  const e = t.toLowerCase();
  if (e === "localhost" || e === "127.0.0.1" || e === "[::1]" || e === "::1" || e.endsWith(".local") || /^10\.\d+\.\d+\.\d+$/.test(e) || /^192\.168\.\d+\.\d+$/.test(e)) return !0;
  const r = /^172\.(\d+)\.\d+\.\d+$/.exec(e);
  if (r) {
    const o = Number(r[1]);
    if (o >= 16 && o <= 31) return !0;
  }
  return !1;
}
function E(t) {
  try {
    const e = new URL(t);
    return z(e.hostname);
  } catch {
    return !1;
  }
}
function S(t) {
  const e = String(t || "").trim();
  if (!e) throw new Error("请填写接口地址（Base URL）。");
  let r;
  try {
    r = new URL(e);
  } catch {
    throw new Error("接口地址格式无效，请以 https:// 或 http://localhost 开头。");
  }
  if (r.username || r.password || r.search || r.hash)
    throw new Error("接口地址不能包含账号密码或查询参数。");
  if (r.protocol === "http:") {
    if (!z(r.hostname))
      throw new Error("远程接口请使用 https:// 安全连接（本机或局域网服务可使用 http://）。");
  } else if (r.protocol !== "https:")
    throw new Error("接口地址仅支持 https:// 或本机 http:// 协议。");
  let o = r.pathname.replace(/\/+$/, "");
  return o.endsWith("/chat/completions") ? o = o.slice(0, -17) : o.endsWith("/models") && (o = o.slice(0, -7)), `${r.origin}${o}`;
}
function R(t, e) {
  return t === "ollama" || t === "lmstudio" || t === "custom" ? !1 : !E(e);
}
const w = "byokConfigV1", _ = "byokProviderPrefsV1", ee = "byokConversationsV1", M = ee, h = () => chrome.storage.local;
function te(t) {
  if (!t || typeof t != "object" || Array.isArray(t)) return null;
  const e = t, r = typeof e.baseUrl == "string" ? e.baseUrl : "";
  if (!r) return null;
  const o = x(typeof e.presetId == "string" ? e.presetId : void 0), a = o.id === e.presetId ? o.id : "custom";
  let s;
  try {
    s = S(r);
  } catch {
    return null;
  }
  const n = T(e.models), c = U(e.model) ? e.model.trim() : n[0] || o.defaultModel || "deepseek-chat", d = typeof e.label == "string" && e.label.trim() ? e.label.trim().slice(0, 40) : o.name;
  return { presetId: a, label: d, baseUrl: s, model: c, models: n };
}
function T(t) {
  return Array.isArray(t) ? t.map((e) => typeof e == "string" ? e.trim() : "").filter(U).slice(0, 200) : [];
}
async function ne() {
  const t = (await h().get(w))?.[w], e = t?.openaiCompat, r = t?.deepseek, o = !e && !r ? te((await h().get(_))?.[_]) : null;
  if (e && typeof e == "object" && typeof e.baseUrl == "string" && e.baseUrl) {
    const a = x(e.presetId), s = a.id === e.presetId ? a.id : "custom";
    let n = a.baseUrl || "https://api.deepseek.com";
    try {
      n = S(e.baseUrl);
    } catch {
    }
    const c = typeof e.key == "string" ? e.key : "", d = T(e.models), i = U(e.model) ? e.model.trim() : a.defaultModel || "deepseek-flash", u = typeof e.label == "string" && e.label.trim() ? e.label.trim().slice(0, 40) : a.name, m = R(s, n);
    return { presetId: s, label: u, baseUrl: n, key: c, model: i, models: d, requiresKey: m, configured: !!(n && i && (!m || c)) };
  }
  if (r && typeof r == "object" && (r.key || r.model)) {
    const a = typeof r.key == "string" ? r.key : "", s = T(r.models), n = U(r.model) ? r.model.trim() : "deepseek-flash";
    return {
      presetId: "deepseek",
      label: "DeepSeek",
      baseUrl: "https://api.deepseek.com",
      key: a,
      model: n,
      models: s,
      requiresKey: !0,
      configured: !!a
    };
  }
  if (o) {
    const a = R(o.presetId, o.baseUrl);
    return {
      presetId: o.presetId,
      label: o.label,
      baseUrl: o.baseUrl,
      key: "",
      model: o.model,
      models: o.models,
      requiresKey: a,
      configured: !!(o.baseUrl && o.model && !a)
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
async function ae(t, e, r) {
  const o = typeof t == "string" ? { presetId: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com", key: t, model: "", models: r } : t, a = x(o.presetId), s = o.presetId && a.id === o.presetId ? a.id : o.baseUrl ? "custom" : "deepseek", n = typeof o.baseUrl == "string" ? o.baseUrl : a.baseUrl, c = S(n), d = R(s, c), i = (o.key || "").trim();
  if (d && !i)
    throw new Error(`请填写有效的 ${a.name} API Key，不能包含空格或换行。`);
  if (i && !/^[\x21-\x7e]{1,512}$/.test(i))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  const u = (o.model || "").trim();
  if (!U(u))
    throw new Error("模型名称格式无效。");
  const m = (await h().get(w))[w], l = m?.openaiCompat, y = m?.deepseek, b = typeof l?.key == "string" ? l.key : typeof y?.key == "string" ? y.key : "", L = typeof l?.baseUrl == "string" ? l.baseUrl : "https://api.deepseek.com", C = l?.models ?? y?.models, g = b === i && L === c && Array.isArray(C) ? C : [], v = T(o.models ?? g), O = typeof o.label == "string" && o.label.trim() ? o.label.trim().slice(0, 40) : a.id === s && s !== "custom" ? a.name : (() => {
    try {
      return new URL(c).host;
    } catch {
      return "自定义模型";
    }
  })(), K = {
    ...m && typeof m == "object" ? m : {},
    openaiCompat: { presetId: s, label: O, baseUrl: c, key: i, model: u, models: v }
  };
  s === "deepseek" ? K.deepseek = { key: i, model: u, models: v } : delete K.deepseek;
  const f = { presetId: s, label: O, baseUrl: c, model: u, models: v };
  await h().set({ [w]: K, [_]: f });
}
async function ie(t) {
  const e = S(t.baseUrl || "https://api.deepseek.com"), r = (t.label || "").trim() || "模型服务", o = (t.key || "").trim();
  if ((t.requiresKey ?? !E(e)) && !/^[\x21-\x7e]{1,512}$/.test(o))
    throw new Error(`请先填写有效的 ${r} API Key。`);
  if (o && !/^[\x21-\x7e]{1,512}$/.test(o))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  let s;
  try {
    s = await fetch(`${e}/models`, {
      headers: {
        ...o ? { Authorization: `Bearer ${o}` } : {},
        Accept: "application/json"
      },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(15e3)
    });
  } catch {
    throw E(e) ? new Error(`无法连接 ${r}（${e}）。请确认本地服务已启动，若用 Ollama 请配置 OLLAMA_ORIGINS="*" 后重启。`) : new Error(`无法连接 ${r} 获取模型，请检查接口地址与网络后重试。`);
  }
  if (!s.ok)
    throw s.body?.cancel().catch(() => {
    }), s.status === 401 ? new Error(`${r} API Key 无效或已过期（401）。`) : s.status === 403 && E(e) ? new Error(`${r} 拒绝了扩展请求（403）：请设置环境变量 OLLAMA_ORIGINS="*" 后重启本机服务。`) : new Error(`获取 ${r} 模型失败（HTTP ${s.status}），也可手动输入模型 ID 后直接保存。`);
  let n;
  try {
    n = await s.json();
  } catch {
    throw new Error(`${r} 返回的模型列表格式无效。`);
  }
  const c = Array.isArray(n?.data) ? n.data : Array.isArray(n?.models) ? n.models : null;
  if (!c) throw new Error(`${r} 返回的模型列表格式无效。`);
  const d = [...new Set(
    c.map((i) => i?.id ?? i?.name).filter(U).map((i) => i.trim())
  )].slice(0, 200);
  if (!d.length) throw new Error(`${r} 未返回可用模型，请手动输入模型 ID。`);
  return d;
}
async function le() {
  const t = (await h().get(w))[w], e = { ...t && typeof t == "object" ? t : {} };
  delete e.deepseek, delete e.openaiCompat, await h().set({ [w]: e, [_]: null });
}
async function $() {
  const t = (await h().get(M))[M];
  return Array.isArray(t) ? t.filter((e) => e && e.provider === "deepseek" && typeof e.id == "string" && Array.isArray(e.messages)) : [];
}
async function N(t) {
  return typeof navigator < "u" && navigator.locks ? navigator.locks.request("tab-project:byok-history", t) : t();
}
async function ce(t) {
  await N(async () => {
    const e = await $();
    await h().set({ [M]: j(e, t) });
  });
}
async function de(t, e) {
  await N(async () => {
    const r = await $();
    await h().set({ [M]: F(r, t, e) });
  });
}
async function pe(t = "delete", e = "active") {
  await N(async () => {
    const r = await $();
    await h().set({ [M]: J(r, t, e) });
  });
}
async function ue(t) {
  await N(async () => {
    await h().set({ [M]: (await $()).filter((e) => e.id !== t) });
  });
}
function re(t, e, r) {
  throw r === 401 ? new Error(`${t} API Key 无效或已过期（401）。`) : r === 402 ? new Error(`${t} 余额不足（402），请检查账户额度。`) : r === 403 && E(e) ? new Error(`${t} 拒绝了扩展请求（403）：请设置 OLLAMA_ORIGINS="*" 后重启本机服务。`) : r === 429 ? new Error(`${t} 请求过于频繁（429），请稍后再试。`) : new Error(`${t} 请求失败（HTTP ${r}），请检查模型名称、余额或网络。`);
}
async function fe(t, e, r, o, a, s, n, c) {
  const d = S(t.baseUrl || "https://api.deepseek.com"), i = (t.label || "").trim() || "模型服务", u = (t.key || "").trim();
  if ((t.requiresKey ?? !E(d)) && !/^[\x21-\x7e]{1,512}$/.test(u))
    throw new Error(`请先在设置中填写有效的 ${i} API Key。`);
  if (u && !/^[\x21-\x7e]{1,512}$/.test(u))
    throw new Error("API Key 格式无效，不能包含空格或换行。");
  const l = (e || "").trim();
  if (!U(l)) throw new Error("模型名称格式无效。");
  const y = r.filter((f) => !f.incomplete && (f.role === "user" || f.role === "assistant")).map((f) => ({ role: f.role, content: f.content })), b = await fetch(`${d}/chat/completions`, {
    method: "POST",
    headers: {
      ...u ? { Authorization: `Bearer ${u}` } : {},
      "Content-Type": "application/json",
      Accept: "text/event-stream"
    },
    body: JSON.stringify({
      model: l,
      messages: y,
      stream: !0,
      ...Z(l) && s && ["none", "low", "high", "max"].includes(s) ? { reasoning_effort: s } : {}
    }),
    signal: o,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store"
  });
  if (b.ok || (b.body?.cancel().catch(() => {
  }), re(i, d, b.status)), !b.body) throw new Error(`${i} 未返回回复流。`);
  const L = b.body.getReader(), C = new TextDecoder();
  let g = "", v = !1, O = 0;
  const K = (f) => {
    const A = f.split(`
`).filter((p) => p.startsWith("data:")).map((p) => p.slice(5).trimStart()).join(`
`);
    if (!A) return;
    if (A.trim() === "[DONE]") {
      v = !0;
      return;
    }
    let k;
    try {
      k = JSON.parse(A);
    } catch {
      throw new Error(`${i} 回复流格式异常。`);
    }
    if (k.error) throw new Error(`${i} 回复流出现错误，请检查模型或账户后重试。`);
    const q = k?.choices?.[0]?.delta, G = q?.reasoning_content ?? q?.reasoning;
    for (const [p, P] of [[q?.content, a], [G, n]])
      if (typeof p == "string" && p) {
        if (O += p.length, O > 1e6) throw new Error("回复过长，已停止接收。");
        P?.(p);
      }
    if (k?.usage && typeof k.usage == "object" && c) {
      const p = k.usage, P = Number(p.prompt_tokens ?? p.input_tokens ?? 0) || 0, B = Number(p.completion_tokens ?? p.output_tokens ?? 0) || 0, D = Number(p.prompt_tokens_details?.cached_tokens ?? p.cache_read_input_tokens ?? 0) || 0, H = Number(p.completion_tokens_details?.reasoning_tokens ?? 0) || 0, Y = Number(p.total_tokens ?? 0) || P + B;
      c({ input: Math.max(0, P - D), output: B, cacheRead: D, reasoning: H, totalTokens: Y });
    }
  };
  try {
    for (; !v; ) {
      const f = await L.read();
      g += C.decode(f.value, { stream: !f.done }).replace(/\r\n/g, `
`);
      let A;
      for (; (A = g.indexOf(`

`)) >= 0; ) {
        const k = g.slice(0, A);
        g = g.slice(A + 2), K(k);
      }
      if (g.length > 2e6) throw new Error(`${i} 回复流过大。`);
      if (f.done) break;
    }
    if (!v) throw new Error("回复连接提前中断，内容可能不完整；请求可能已计费。");
  } finally {
    L.cancel().catch(() => {
    }), L.releaseLock();
  }
}
export {
  ee as B,
  V as O,
  $ as a,
  Z as b,
  ce as c,
  ue as d,
  fe as e,
  pe as f,
  j as g,
  J as h,
  F as i,
  I as j,
  se as k,
  ne as l,
  oe as m,
  ie as n,
  x as o,
  S as p,
  R as q,
  ae as r,
  te as s,
  E as t,
  de as u,
  U as v,
  le as w
};
