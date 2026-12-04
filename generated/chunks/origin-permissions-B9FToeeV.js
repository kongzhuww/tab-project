const n = ["https://*/*", "http://*/*"];
function t(e) {
  try {
    const r = new URL(String(e || "").trim());
    return r.protocol !== "https:" && r.protocol !== "http:" || !r.hostname ? null : `${r.protocol}//${r.hostname}/*`;
  } catch {
    return null;
  }
}
async function s(e) {
  const r = t(e);
  if (!r) return !1;
  if (typeof chrome > "u" || !chrome?.permissions?.contains) return !0;
  try {
    return !!await chrome.permissions.contains({ origins: [r] });
  } catch {
    return !1;
  }
}
async function i(e) {
  const r = t(e);
  if (!r) return !1;
  if (typeof chrome > "u" || !chrome?.permissions?.request) return !0;
  try {
    return !!await chrome.permissions.request({ origins: [r] });
  } catch {
    return !1;
  }
}
async function a(e, r = {}) {
  if (!t(e))
    throw new Error(`${r.label || "目标地址"}格式无效，仅支持 http:// 或 https:// 站点`);
  return await s(e) ? !0 : r.request ? i(e) : !1;
}
async function u() {
  if (typeof chrome > "u" || !chrome?.permissions?.request) return !0;
  try {
    return chrome.permissions.contains && await chrome.permissions.contains({ origins: [...n] }) ? !0 : !!await chrome.permissions.request({ origins: [...n] });
  } catch {
    return !1;
  }
}
export {
  a as e,
  u as r
};
