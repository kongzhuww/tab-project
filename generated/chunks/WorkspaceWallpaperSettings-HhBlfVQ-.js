import { u as g, s as W } from "./workspace-wallpaper-D9S9pmM7.js";
import { W as I, D as E, a as D } from "./wallpaper.service-DvbIHOBU.js";
import { l as $, g as B, v as L, s as N, a as x } from "./SettingsView-9e3Eutpo.js";
import { d as A, o as U, e as F, f as v, g as f, h as p, m as C, F as w, i as y, t as h, j as S, b as _ } from "./vendor-vue-CDQTI_pw.js";
import { _ as H } from "./_plugin-vue_export-helper-C2nGjmsA.js";
async function O(u = !1) {
  const n = [
    { id: "builtin-mountain", title: "默认山景", kind: "内置", builtin: "mountain" }
  ], { history: s } = await I.loadHistory();
  let t = await $();
  if (u || !t.length) {
    const e = await B();
    e && await L(e, u) && (t = await N(e));
  }
  const i = t.map((e) => ({ id: `workshop:${e.id}`, title: e.title, kind: e.type === "video" ? "工坊视频" : e.type === "web" ? "工坊网页" : "暂不支持", unavailable: e.type !== "video" && e.type !== "web", workshop: e })), r = new Set(t.map((e) => e.id)), m = s.filter((e) => !e.value?.workshopId).map((e) => ({ id: `history:${e.id}`, title: e.title || "未命名壁纸", kind: e.kind || "壁纸库", history: e }));
  for (const e of s) {
    const k = e.value?.workshopId, b = e.value?.type;
    k && !r.has(String(k)) && (b === "video" || b === "web") && (i.push({ id: `workshop:${k}`, title: e.title || "工坊壁纸", kind: b === "video" ? "工坊视频" : "工坊网页", unavailable: !1, workshop: { id: String(k), title: e.title || "工坊壁纸", type: b, entryFile: e.value.entry } }), r.add(String(k)));
  }
  return [...n, ...m, ...i];
}
async function T(u) {
  const n = u.id;
  if (u.builtin === "mountain") return { sourceId: n, kind: "image", src: E };
  if (u.workshop) {
    const t = await x(u.workshop);
    if (t.type === "video") {
      const i = t.files.find((r) => r.path === t.entry) || t.files.find((r) => /^video\//.test(r.file.type) || /\.(mp4|webm|mkv|mov)$/i.test(r.path));
      if (!i) throw new Error("未找到壁纸视频文件");
      return { sourceId: n, kind: "video", blob: i.file };
    }
    return { sourceId: n, kind: "web", pack: t };
  }
  const s = u.history?.value;
  if (typeof s == "string") return { sourceId: n, kind: "image", src: s };
  if (s?.type === "style" && typeof s.style == "string") return { sourceId: n, kind: "css", background: s.style.replace(/^\s*background\s*:\s*/i, "").replace(/;\s*$/, "") };
  if (s?.type === "db") {
    const t = await D(s.storageKey);
    if (!(t instanceof Blob)) throw new Error("壁纸文件未找到，请在壁纸库重新添加");
    return { sourceId: n, kind: /^video\//i.test(t.type) || /\.(mp4|webm|mov)$/i.test(t.name || "") ? "video" : "image", blob: t };
  }
  throw new Error("这款壁纸暂不支持作为工作区背景");
}
const V = { class: "workspace-wallpapers" }, G = ["aria-label", "value", "disabled", "onChange"], K = { value: "" }, P = ["value", "disabled"], M = ["value"], R = { class: "workspace-wallpaper-switch" }, j = ["checked", "disabled", "onChange"], q = {
  key: 0,
  role: "alert",
  class: "field-hint"
}, z = /* @__PURE__ */ A({
  __name: "WorkspaceWallpaperSettings",
  setup(u) {
    const n = [
      { id: "bilibili", label: "B站收藏夹", state: g("bilibili") },
      { id: "todoist", label: "Todoist", state: g("todoist") },
      { id: "github", label: "GitHub", state: g("github") }
    ], s = _([]), t = _(null), i = _("");
    let r = !0;
    async function m(d = !1) {
      try {
        const o = await O(d);
        r && (s.value = o);
      } catch {
        r && (i.value = "读取壁纸库失败，请重新打开设置。");
      }
    }
    function e(d, o) {
      o === "local" && d.heroBackgroundHistory && m();
    }
    U(() => {
      m(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener(e);
    }), F(() => {
      r = !1, typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(e);
    });
    async function k(d, o) {
      const a = o.target, l = s.value.find((c) => c.id === a.value);
      if (l) {
        t.value = d.id, i.value = "";
        try {
          const c = await T(l);
          await W(d.id, { selection: c, image: null, name: l.title, enabled: !0 });
        } catch (c) {
          a.value = d.state.value.value.selection?.sourceId || "", i.value = c instanceof Error ? c.message : "壁纸读取失败";
        } finally {
          t.value = null;
        }
      }
    }
    async function b(d, o) {
      const a = o.target, l = a.checked;
      t.value = d.id, i.value = "";
      try {
        await W(d.id, { enabled: l });
      } catch (c) {
        a.checked = !l, i.value = c instanceof Error ? c.message : "设置保存失败";
      } finally {
        t.value = null;
      }
    }
    return (d, o) => (v(), f("div", V, [
      o[1] || (o[1] = p("label", null, [
        C("工作区背景 "),
        p("em", null, "WORKSPACE BACKGROUNDS")
      ], -1)),
      o[2] || (o[2] = p("p", { class: "field-hint" }, "从壁纸库或已连接的 Steam 工坊中选择，三个工作区各自独立，默认关闭；更换主界面壁纸不会影响这里。", -1)),
      (v(), f(w, null, y(n, (a) => p("div", {
        key: a.id,
        class: "workspace-wallpaper-row"
      }, [
        p("strong", null, h(a.label), 1),
        p("select", {
          "aria-label": `${a.label}壁纸`,
          value: a.state.value.value.selection?.sourceId || "",
          disabled: !!t.value,
          onChange: (l) => k(a, l)
        }, [
          p("option", K, h(a.state.value.value.image ? `原图片：${a.state.value.value.name}` : "选择已有壁纸"), 1),
          (v(!0), f(w, null, y(s.value, (l) => (v(), f("option", {
            key: l.id,
            value: l.id,
            disabled: l.unavailable
          }, h(l.title) + " · " + h(l.kind), 9, P))), 128)),
          a.state.value.value.selection && !s.value.some((l) => l.id === a.state.value.value.selection?.sourceId) ? (v(), f("option", {
            key: 0,
            value: a.state.value.value.selection.sourceId
          }, h(a.state.value.value.name) + "（已保存）", 9, M)) : S("", !0)
        ], 40, G),
        p("label", R, [
          p("input", {
            type: "checkbox",
            checked: a.state.value.value.enabled,
            disabled: !!t.value || !a.state.value.value.image && !a.state.value.value.selection,
            onChange: (l) => b(a, l)
          }, null, 40, j),
          o[0] || (o[0] = C(" 启用", -1))
        ])
      ])), 64)),
      i.value ? (v(), f("p", q, h(i.value), 1)) : S("", !0),
      (v(!0), f(w, null, y(n.filter((a) => a.state.error.value), (a) => (v(), f("p", {
        key: a.id,
        role: "alert",
        class: "field-hint"
      }, h(a.label) + "：" + h(a.state.error.value), 1))), 128))
    ]));
  }
}), ee = /* @__PURE__ */ H(z, [["__scopeId", "data-v-4ec3a50d"]]);
export {
  ee as default
};
