const p = (e) => `ghLocalStarGroupsV1:${e}`;
function a(e, n) {
  if (!e || e.version !== 1 || e.owner !== n || !Array.isArray(e.groups) || !e.memberships || typeof e.memberships != "object" || Array.isArray(e.memberships)) throw new Error("本地分组数据异常，未覆盖原数据。");
  const s = e.groups.map((f) => {
    if (typeof f?.id != "string" || !f.id || typeof f.name != "string" || !f.name.trim()) throw new Error("本地分组格式异常。");
    return {
      id: f.id,
      name: f.name,
      pinned: !!f.pinned,
      ...typeof f.section == "string" && f.section.trim() ? { section: f.section.trim() } : {}
    };
  });
  if (new Set(s.map((f) => f.id)).size !== s.length || new Set(s.map((f) => f.name)).size !== s.length) throw new Error("本地分组存在重复记录。");
  const t = new Set(s.map((f) => f.id)), o = /* @__PURE__ */ Object.create(null), i = Object.keys(e.memberships).sort();
  for (const f of i) {
    const m = e.memberships[f];
    if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(f) || !Array.isArray(m) || m.some((u) => typeof u != "string" || !t.has(u))) throw new Error("本地仓库归属格式异常。");
    o[f.toLowerCase()] = [...new Set(m)].sort();
  }
  const r = Array.isArray(e.sections) ? e.sections.filter((f) => typeof f == "string" && f.trim()) : ["默认"], c = [...new Set(r.length ? r : ["默认"])], l = typeof e.activeSection == "string" && c.includes(e.activeSection) ? e.activeSection : c[0];
  return { version: 1, owner: n, groups: s, memberships: o, sections: c, activeSection: l };
}
function y(e, n) {
  const s = (n?.lists || []).map((i) => ({ id: i.id, name: i.name })), t = new Map(s.map((i) => [i.name, i.id])), o = Object.fromEntries([...n?.names || /* @__PURE__ */ new Map()].map(([i, r]) => [i.toLowerCase(), r.map((c) => t.get(c)).filter((c) => !!c)]));
  return a({ version: 1, owner: e, groups: s, memberships: o }, e);
}
async function h(e, n) {
  if (!e || typeof chrome > "u" || !chrome.storage?.local || typeof navigator > "u" || !navigator.locks) throw new Error("本地分组存储不可用，请在扩展页面配置账号后重试。");
  return navigator.locks.request(`github-local-groups:${e}`, { mode: "exclusive" }, n);
}
async function g(e, n) {
  const s = p(e), t = `ghListsCache_${e}`, o = await chrome.storage.local.get([s, t]);
  if (o[s] !== void 0) return a(o[s], e);
  const i = o[t], r = n?.lists.length ? n : i && Array.isArray(i.lists) ? { lists: i.lists, names: new Map(Object.entries(i.repoListNames || {})) } : n, c = y(e, r);
  return await w(e, c), c;
}
function d(e, n) {
  if (e.version !== n.version || e.owner !== n.owner || e.activeSection !== n.activeSection || e.groups.length !== n.groups.length) return !1;
  for (let r = 0; r < e.groups.length; r++) {
    const c = e.groups[r], l = n.groups[r];
    if (c.id !== l.id || c.name !== l.name || !!c.pinned != !!l.pinned || (c.section || "") !== (l.section || ""))
      return !1;
  }
  const s = Object.keys(e.memberships).sort(), t = Object.keys(n.memberships).sort();
  if (s.length !== t.length) return !1;
  for (let r = 0; r < s.length; r++) {
    if (s[r] !== t[r]) return !1;
    const c = e.memberships[s[r]], l = n.memberships[t[r]];
    if (c.length !== l.length) return !1;
    const f = new Set(l);
    if (!c.every((m) => f.has(m))) return !1;
  }
  const o = e.sections || ["默认"], i = n.sections || ["默认"];
  return !(o.length !== i.length || o.some((r, c) => r !== i[c]));
}
async function w(e, n) {
  const s = p(e), t = a(n, e);
  try {
    await chrome.storage.local.set({ [s]: t });
    const o = (await chrome.storage.local.get(s))[s];
    if (!o) throw new Error("readback empty");
    const i = a(o, e);
    if (JSON.stringify(i) !== JSON.stringify(t) && !d(i, t))
      throw new Error("readback mismatch");
  } catch (o) {
    throw console.error("[local-star-groups] 保存或核对异常:", o), new Error("本地分组保存或核对未完成，可能已保存；请刷新核对后再操作。");
  }
}
async function S(e) {
  if (!e || typeof chrome > "u" || !chrome.storage?.local) return null;
  const n = p(e), s = await chrome.storage.local.get(n);
  return s[n] === void 0 ? null : a(s[n], e);
}
async function b(e, n) {
  return h(e, () => g(e, n));
}
async function v(e, n, s) {
  return h(e, async () => {
    const t = await g(e, s);
    n(t);
    const o = a(t, e);
    return await w(e, o), o;
  });
}
function E(e) {
  const n = new Map(e.groups.map((r) => [r.id, r.name])), s = new Map(Object.entries(e.memberships)), t = new Map([...s].map(([r, c]) => [r, c.map((l) => n.get(l)).filter(Boolean)])), o = e.activeSection || e.sections && e.sections[0] || "默认";
  return { lists: e.groups.map((r) => ({
    ...r,
    description: "本地分组",
    isPrivate: !0,
    pinned: !!r.pinned,
    section: r.section || "默认",
    totalCount: [...s.values()].filter((c) => c.includes(r.id)).length
  })), repoListIds: s, repoListNames: t, sections: e.sections || ["默认"], activeSection: o };
}
function L(e, n) {
  const s = n.trim();
  if (!s || s.length > 100 || ["全部", "未分类"].includes(s)) throw new Error("请输入 1-100 字的分组名，不能使用系统保留名称。");
  if (e.groups.some((o) => o.name === s)) throw new Error("本地分组已存在。");
  const t = e.activeSection || "默认";
  e.groups.push({ id: `local:${crypto.randomUUID()}`, name: s, section: t });
}
function k(e, n) {
  const s = n.trim();
  if (!s || s.length > 30) throw new Error("请输入 1-30 字的分组标签名。");
  if (e.sections || (e.sections = ["默认"]), e.sections.includes(s)) throw new Error("该分组标签已存在。");
  return e.sections.push(s), e.activeSection = s, s;
}
function A(e, n) {
  if (!e.sections || e.sections.length <= 1) throw new Error("至少保留一个分组。");
  const s = e.sections.indexOf(n);
  if (s < 0) return;
  e.sections.splice(s, 1);
  const t = e.sections[0];
  e.activeSection === n && (e.activeSection = t), e.groups.forEach((o) => {
    o.section === n && (o.section = t);
  });
}
function O(e, n) {
  e.sections && e.sections.includes(n) && (e.activeSection = n);
}
function x(e, n) {
  e.groups = e.groups.filter((s) => s.id !== n);
  for (const s of Object.keys(e.memberships)) e.memberships[s] = e.memberships[s].filter((t) => t !== n);
}
function G(e, n, s) {
  const t = s.trim();
  if (!t || t.length > 100 || ["全部", "未分类"].includes(t)) throw new Error("请输入 1-100 字的新分组名，不能使用系统保留名称。");
  const o = e.groups.find((i) => i.id === n);
  if (!o) throw new Error("未找到要重命名的分组。");
  if (e.groups.some((i) => i.id !== n && i.name === t)) throw new Error("已存在同名本地分组。");
  o.name = t;
}
function B(e, n) {
  const s = e.groups.find((i) => i.id === n);
  if (!s) throw new Error("未找到要操作的分组。");
  const t = !s.pinned;
  s.pinned = t;
  const o = e.groups.indexOf(s);
  if (e.groups.splice(o, 1), t)
    e.groups.unshift(s);
  else {
    const i = e.groups.findIndex((r) => !r.pinned);
    i >= 0 ? e.groups.splice(i, 0, s) : e.groups.push(s);
  }
  return t;
}
function j(e, n, s) {
  if (n === s) return;
  const t = e.groups.findIndex((r) => r.id === n), o = e.groups.findIndex((r) => r.id === s);
  if (t < 0 || o < 0) return;
  const [i] = e.groups.splice(t, 1);
  e.groups.splice(o, 0, i);
}
function M(e, n, s, t = "add") {
  if (s !== null && !e.groups.some((o) => o.id === s)) throw new Error("目标本地分组已不存在，请刷新核对。");
  for (const o of n) {
    const i = o.toLowerCase(), r = e.memberships[i] || [];
    e.memberships[i] = t === "clear" ? [] : t === "toggle" && r.includes(s) ? r.filter((c) => c !== s) : [.../* @__PURE__ */ new Set([...r, s])];
  }
}
export {
  k as a,
  M as b,
  v as c,
  G as d,
  j as e,
  x as f,
  L as g,
  S as h,
  b as l,
  E as p,
  A as r,
  O as s,
  B as t
};
