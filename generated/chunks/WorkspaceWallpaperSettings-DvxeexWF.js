import { C as $ } from "./CustomSelect-CVWWNcmR.js";
import { u as w, s as y } from "./workspace-wallpaper-Du8jvldo.js";
import { W as I, D as E, a as D } from "./wallpaper.service-ZSwsuQ50.js";
import { l as B, g as N, v as L, s as x, a as A } from "./SettingsView-CdT77Bx-.js";
import { d as O, b as U, o as V, e as k, f as b, i as v, q as W, F as _, k as S, t as m, j as F, l as H, s as g } from "./vendor-vue-DOKIb4WN.js";
import { _ as T } from "./_plugin-vue_export-helper-ChBdJx0p.js";
async function G(c = !1) {
  const n = [
    { id: "builtin-mountain", title: "默认山景", kind: "内置", builtin: "mountain" }
  ], { history: o } = await I.loadHistory();
  let t = await B();
  if (c || !t.length) {
    const e = await N();
    e && await L(e, c) && (t = await x(e));
  }
  const i = t.map((e) => ({ id: `workshop:${e.id}`, title: e.title, kind: e.type === "video" ? "工坊视频" : e.type === "web" ? "工坊网页" : "暂不支持", unavailable: e.type !== "video" && e.type !== "web", workshop: e })), d = new Set(t.map((e) => e.id)), h = o.filter((e) => !e.value?.workshopId).map((e) => ({ id: `history:${e.id}`, title: e.title || "未命名壁纸", kind: e.kind || "壁纸库", history: e }));
  for (const e of o) {
    const p = e.value?.workshopId, f = e.value?.type;
    p && !d.has(String(p)) && (f === "video" || f === "web") && (i.push({ id: `workshop:${p}`, title: e.title || "工坊壁纸", kind: f === "video" ? "工坊视频" : "工坊网页", unavailable: !1, workshop: { id: String(p), title: e.title || "工坊壁纸", type: f, entryFile: e.value.entry } }), d.add(String(p)));
  }
  return [...n, ...h, ...i];
}
async function K(c) {
  const n = c.id;
  if (c.builtin === "mountain") return { sourceId: n, kind: "image", src: E };
  if (c.workshop) {
    const t = await A(c.workshop);
    if (t.type === "video") {
      const i = t.files.find((d) => d.path === t.entry) || t.files.find((d) => /^video\//.test(d.file.type) || /\.(mp4|webm|mkv|mov)$/i.test(d.path));
      if (!i) throw new Error("未找到壁纸视频文件");
      return { sourceId: n, kind: "video", blob: i.file };
    }
    return { sourceId: n, kind: "web", pack: t };
  }
  const o = c.history?.value;
  if (typeof o == "string") return { sourceId: n, kind: "image", src: o };
  if (o?.type === "style" && typeof o.style == "string") return { sourceId: n, kind: "css", background: o.style.replace(/^\s*background\s*:\s*/i, "").replace(/;\s*$/, "") };
  if (o?.type === "db") {
    const t = await D(o.storageKey);
    if (!(t instanceof Blob)) throw new Error("壁纸文件未找到，请在壁纸库重新添加");
    return { sourceId: n, kind: /^video\//i.test(t.type) || /\.(mp4|webm|mov)$/i.test(t.name || "") ? "video" : "image", blob: t };
  }
  throw new Error("这款壁纸暂不支持作为工作区背景");
}
const P = { class: "workspace-wallpapers" }, M = { class: "workspace-wallpaper-switch" }, R = ["checked", "disabled", "onChange"], j = {
  key: 0,
  role: "alert",
  class: "field-hint"
}, q = /* @__PURE__ */ O({
  __name: "WorkspaceWallpaperSettings",
  setup(c) {
    const n = [
      { id: "bilibili", label: "B站收藏夹", state: w("bilibili") },
      { id: "todoist", label: "Todoist", state: w("todoist") },
      { id: "github", label: "GitHub", state: w("github") }
    ], o = g([]), t = g(null), i = g("");
    let d = !0;
    async function h(r = !1) {
      try {
        const l = await G(r);
        d && (o.value = l);
      } catch {
        d && (i.value = "读取壁纸库失败，请重新打开设置。");
      }
    }
    function e(r, l) {
      l === "local" && r.heroBackgroundHistory && h();
    }
    U(() => {
      h(), typeof chrome < "u" && chrome.storage?.onChanged?.addListener(e);
    }), V(() => {
      d = !1, typeof chrome < "u" && chrome.storage?.onChanged?.removeListener(e);
    });
    function p(r) {
      const l = r.state.value.value, a = [
        { value: "", label: l.image ? `原图片：${l.name}` : "选择已有壁纸" },
        ...o.value.map((s) => ({
          value: s.id,
          label: `${s.title} · ${s.kind}`,
          disabled: s.unavailable
        }))
      ];
      return l.selection && !o.value.some((s) => s.id === l.selection?.sourceId) && a.push({ value: l.selection.sourceId, label: `${l.name}（已保存）` }), a;
    }
    async function f(r, l) {
      const a = String(l), s = o.value.find((u) => u.id === a);
      if (s) {
        t.value = r.id, i.value = "";
        try {
          const u = await K(s);
          await y(r.id, { selection: u, image: null, name: s.title, enabled: !0 });
        } catch (u) {
          i.value = u instanceof Error ? u.message : "壁纸读取失败";
        } finally {
          t.value = null;
        }
      }
    }
    async function C(r, l) {
      const a = l.target, s = a.checked;
      t.value = r.id, i.value = "";
      try {
        await y(r.id, { enabled: s });
      } catch (u) {
        a.checked = !s, i.value = u instanceof Error ? u.message : "设置保存失败";
      } finally {
        t.value = null;
      }
    }
    return (r, l) => (k(), b("div", P, [
      l[1] || (l[1] = v("label", null, [
        W("工作区背景 "),
        v("em", null, "WORKSPACE BACKGROUNDS")
      ], -1)),
      l[2] || (l[2] = v("p", { class: "field-hint" }, "从壁纸库或已连接的 Steam 工坊中选择，三个工作区各自独立，默认关闭；更换主界面壁纸不会影响这里。", -1)),
      (k(), b(_, null, S(n, (a) => v("div", {
        key: a.id,
        class: "workspace-wallpaper-row"
      }, [
        v("strong", null, m(a.label), 1),
        F($, {
          class: "workspace-wallpaper-select",
          size: "sm",
          "aria-label": `${a.label}壁纸`,
          "model-value": a.state.value.value.selection?.sourceId || "",
          options: p(a),
          disabled: !!t.value,
          onChange: (s) => f(a, s)
        }, null, 8, ["aria-label", "model-value", "options", "disabled", "onChange"]),
        v("label", M, [
          v("input", {
            type: "checkbox",
            checked: a.state.value.value.enabled,
            disabled: !!t.value || !a.state.value.value.image && !a.state.value.value.selection,
            onChange: (s) => C(a, s)
          }, null, 40, R),
          l[0] || (l[0] = W(" 启用", -1))
        ])
      ])), 64)),
      i.value ? (k(), b("p", j, m(i.value), 1)) : H("", !0),
      (k(!0), b(_, null, S(n.filter((a) => a.state.error.value), (a) => (k(), b("p", {
        key: a.id,
        role: "alert",
        class: "field-hint"
      }, m(a.label) + "：" + m(a.state.error.value), 1))), 128))
    ]));
  }
}), ee = /* @__PURE__ */ T(q, [["__scopeId", "data-v-8dfe048f"]]);
export {
  ee as default
};
