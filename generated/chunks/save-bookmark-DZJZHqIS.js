function l(o) {
  return new Promise((t, i) => {
    o((s) => {
      const n = chrome?.runtime?.lastError;
      n ? i(new Error(n.message)) : t(s);
    });
  });
}
function m(o) {
  try {
    return new URL(o).href;
  } catch {
    return o.trim();
  }
}
async function u() {
  if (typeof chrome > "u" || !chrome.bookmarks?.getTree)
    return { rootId: "1", rootTitle: "书签栏", sections: [] };
  const t = (await l((r) => chrome.bookmarks.getTree(r)))?.[0]?.children || [], i = t.find((r) => r.id === "1" && !r.url) || t.find((r) => !r.url) || { id: "1", title: "书签栏", children: [] }, s = i.title || "书签栏", n = (i.children || []).filter((r) => !r.url && r.id).map((r) => ({ id: r.id, title: r.title || "未命名文件夹" }));
  return { rootId: i.id || "1", rootTitle: s, sections: n };
}
async function w(o) {
  if (typeof chrome > "u" || !chrome.bookmarks?.create)
    return { ok: !1, error: "当前环境不支持写入浏览器书签" };
  let t;
  try {
    const e = new URL(o.url);
    if (e.protocol !== "http:" && e.protocol !== "https:")
      return { ok: !1, error: "仅支持 http/https 网址" };
    t = e.href;
  } catch {
    return { ok: !1, error: "网址格式不正确" };
  }
  const { rootId: i, rootTitle: s, sections: n } = await u(), r = (o.targetSection || "").trim(), d = r ? n.find((e) => e.id === r || e.title === r) : void 0, c = d?.id || i, f = d?.title || s;
  if ((await l((e) => chrome.bookmarks.getChildren(c, e)) || []).some((e) => e.url && m(e.url) === t))
    return { ok: !0, existed: !0, folderId: c, folderTitle: f };
  let a = (o.title || "").trim();
  if (!a)
    try {
      a = new URL(t).hostname.replace(/^www\./, "");
    } catch {
      a = t;
    }
  return (await l(
    (e) => chrome.bookmarks.create({ parentId: c, title: a, url: t }, e)
  ))?.id ? { ok: !0, existed: !1, folderId: c, folderTitle: f } : { ok: !1, error: "创建书签失败" };
}
export {
  u as l,
  w as s
};
