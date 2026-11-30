function J(t) {
  if (typeof t != "string") return 0;
  const n = t.trim().match(/^(\d+(?:\.\d+)?)\s*([km])?$/i);
  if (!n) return 0;
  const s = Number(n[1]);
  if (!Number.isFinite(s) || s <= 0) return 0;
  const m = (n[2] || "").toLowerCase();
  return Math.round(m === "m" ? s * 1e6 : m === "k" ? s * 1e3 : s);
}
function p(t) {
  const n = Number(t) || 0;
  return n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(Math.round(n));
}
function q(t) {
  return t <= 10 ? "#dc3c3d" : t <= 30 ? "#f59e0b" : "#257de0";
}
function Q(t) {
  const n = t.maxContext && t.maxContext > 0 ? t.maxContext : 2e5, s = (t.draftText || "").length, m = s > 0 ? Math.ceil(s / 3) : 0;
  let C = 0, x = 0, i = 0, a = 0, e = 0, u = 0, f = 0, h = 0;
  const r = /* @__PURE__ */ new Map(), c = [];
  for (const l of t.turns) {
    const d = l.usage || null, b = Math.max(0, Number(d?.input || 0)), T = Math.max(0, Number(d?.cacheRead || 0)), W = Math.max(0, Number(d?.cacheWrite || 0)), M = Math.max(0, Number(d?.output || 0)), N = Math.max(0, Number(d?.reasoning || 0)), I = Math.max(0, Number(d?.totalTokens || 0)) || b + T + W + M + N, k = b + T + W + M + N, z = c.length ? k - C : k;
    k > 0 && (C = k);
    const $ = Math.max(0, Number(l.durationMs || 0)), v = $ > 0 && M > 0 ? Math.round(M / $ * 1e3) : 0, H = b + T, B = H > 0 ? Math.round(T / H * 1e3) / 10 : 0;
    x += I, i += M, a += Math.max(0, l.toolCalls || 0), v > 0 && (e += v, u++), $ > 0 && (f += $, h++);
    for (const R of l.toolNames || [])
      R && r.set(R, (r.get(R) || 0) + 1);
    c.push({
      turn: l.turn,
      model: l.model || t.modelName,
      userPreview: l.userPreview.replace(/\s+/g, " ").trim().slice(0, 90),
      ctxUsed: k,
      ctxDelta: z,
      freshInput: b,
      cacheRead: T,
      output: M,
      thinking: N,
      totalTokens: I,
      durationMs: $,
      speed: v,
      cacheHitPct: B,
      toolCalls: l.toolCalls || 0
    });
  }
  const o = c[c.length - 1], L = t.turns[t.turns.length - 1]?.usage || null, w = o ? o.freshInput : 0, y = o ? o.cacheRead : 0, O = Math.max(0, Number(L?.cacheWrite || 0)), U = o ? o.output : 0, E = o ? o.thinking : 0, S = o ? o.ctxUsed : 0, A = Math.min(n, S + m), P = Math.max(0, n - A), _ = n > 0 ? Math.max(0, Math.min(100, P / n * 100)) : 100, j = Math.max(0, Math.min(100, 100 - _)), F = w + y, D = F > 0 ? Math.round(y / F * 1e3) / 10 : 0, K = Array.from(r.entries()).map(([l, d]) => ({ name: l, count: d })).sort((l, d) => d.count - l.count);
  return {
    modelName: t.modelName,
    maxContext: n,
    usedTokens: A,
    remainingTokens: P,
    remainingPct: _,
    usedPct: j,
    ringColor: q(_),
    freshInput: w,
    cacheRead: y,
    cacheWrite: O,
    lastOutput: U,
    lastThinking: E,
    draftChars: s,
    draftTokens: m,
    cacheHitPct: D,
    lastSpeed: o?.speed || 0,
    avgSpeed: u ? Math.round(e / u) : 0,
    avgDurationMs: h ? Math.round(f / h) : 0,
    totalTokens: x,
    totalOutput: i,
    totalToolCalls: a,
    turnCount: c.length,
    hasTelemetry: x > 0 || S > 0,
    turns: c,
    toolLeaderboard: K
  };
}
function V(t) {
  return [
    "# 上下文窗口与 Token 监控报告",
    `- 模型：${t.modelName}`,
    `- 剩余可用：${p(t.remainingTokens)} / ${p(t.maxContext)} (${t.remainingPct.toFixed(1)}%)`,
    `- 已用上下文：${p(t.usedTokens)} (${t.usedPct.toFixed(1)}%)`,
    `- 缓存命中率：${t.cacheHitPct.toFixed(1)}%（读 ${p(t.cacheRead)} · 新 ${p(t.freshInput)}）`,
    `- 输出速度：${t.lastSpeed ? `${t.lastSpeed} tok/s` : "—"}（均值 ${t.avgSpeed ? `${t.avgSpeed} tok/s` : "—"}）`,
    `- 会话累计：${p(t.totalTokens)}（${t.turnCount} 轮 · ${t.totalToolCalls} 次调用 · 输出 ${p(t.totalOutput)}）`
  ].join(`
`);
}
function g(t) {
  return typeof t != "string" || !t.length ? 0 : t.split(/\r?\n/).length;
}
function G(t) {
  const n = t.split(/[\\/]/).filter(Boolean);
  return n.length ? n[n.length - 1] : t;
}
function X(t) {
  const n = /* @__PURE__ */ new Map(), s = (i, a, e) => {
    if (typeof i != "string" || !i.trim()) return;
    const u = i.trim(), f = n.get(u);
    f ? (f.added += Math.max(0, a), f.removed += Math.max(0, e)) : n.set(u, {
      path: u,
      name: G(u),
      added: Math.max(0, a),
      removed: Math.max(0, e)
    });
  };
  for (const i of t || []) {
    const a = (i?.name || "").toLowerCase(), e = i?.args;
    if (!e || typeof e != "object") continue;
    if (a === "file_change" && Array.isArray(e.changes)) {
      for (const r of e.changes)
        s(r?.path || r?.file, 0, 0);
      continue;
    }
    const u = a === "write" || a === "write_file" || a === "write_to_file" || a === "create_file";
    if (!u && !(a === "edit" || a === "edit_file" || a === "multiedit" || a === "multi_edit" || a === "replace_file_content" || a === "multi_replace_file_content")) continue;
    const h = e.path ?? e.file_path ?? e.filePath ?? e.TargetFile;
    if (u) {
      const r = e.content ?? e.CodeContent;
      s(h, g(r), 0);
      continue;
    }
    if (Array.isArray(e.edits)) {
      let r = 0, c = 0;
      for (const o of e.edits)
        r += g(o?.newText ?? o?.new_string), c += g(o?.oldText ?? o?.old_string);
      s(h, r, c);
    } else if (Array.isArray(e.ReplacementChunks)) {
      let r = 0, c = 0;
      for (const o of e.ReplacementChunks)
        r += g(o?.ReplacementContent), c += g(o?.TargetContent);
      s(h, r, c);
    } else {
      const r = g(e.newText ?? e.new_string ?? e.ReplacementContent), c = g(e.oldText ?? e.old_string ?? e.TargetContent);
      s(h, r, c);
    }
  }
  const m = Array.from(n.values());
  let C = 0, x = 0;
  for (const i of m)
    C += i.added, x += i.removed;
  return { files: m, totalAdded: C, totalRemoved: x };
}
export {
  V as a,
  Q as b,
  X as e,
  p as f,
  J as p
};
