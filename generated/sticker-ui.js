import { d as D, o as F, e as M, f as a, g as n, h as o, j as d, A as v, t as h, F as g, i as P, u as w, q as V, G as y, b as p, c as z } from "./chunks/vendor-vue-CDQTI_pw.js";
import { _ as L, e as $ } from "./chunks/_plugin-vue_export-helper-DUfK8-rK.js";
import { S as j } from "./chunks/StickerBoard-CnNdwT_N.js";
import { a as f } from "./chunks/stickers.service-C_zvKQDc.js";
import { w as q } from "./chunks/InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { g as b, i as S, s as G } from "./chunks/quick-links-export.service-47lUQVLn.js";
const H = { class: "sticker-app" }, Q = {
  key: 0,
  class: "sticker-side-nav"
}, U = {
  key: 1,
  class: "sticker-side-tools"
}, J = {
  key: 2,
  class: "sticker-page-section"
}, K = { class: "sticker-page-grid" }, O = {
  key: 0,
  class: "sticker-empty"
}, R = ["title", "onClick"], X = ["src"], Y = ["hidden"], Z = /* @__PURE__ */ D({
  __name: "StickerStandalone",
  setup(et) {
    const C = y(() => import("./chunks/SettingsDialog-CKa66W5j.js")), I = y(() => import("./chunks/AppPromptModal-DQs39doL.js")), m = document.body.dataset.mode === "sidepanel", l = p([]), i = p("等待扫描"), u = p(""), _ = p(!1);
    let k = 0;
    function r(s, e = !1) {
      u.value = s, _.value = e, clearTimeout(k), k = window.setTimeout(() => {
        u.value = "";
      }, 2800);
    }
    F(() => {
      f.onToast = r;
    }), M(() => {
      f.onToast = void 0, clearTimeout(k);
    });
    function A() {
      location.href = "stickers.html";
    }
    async function B() {
      try {
        const s = await b();
        if (!S(s)) throw new Error("当前标签页不是普通网页");
        const e = await G(s);
        r(e.ok ? "已保存到书签栏" : e.error || "保存失败", !e.ok);
      } catch (s) {
        r(s?.message || "保存失败", !0);
      }
    }
    async function W() {
      i.value = "正在扫描…", l.value = [];
      try {
        const s = await b();
        if (!S(s) || !s?.id) throw new Error("当前标签页不是普通网页");
        const e = await chrome.scripting.executeScript({
          target: { tabId: s.id },
          func: () => [...document.images].map((t) => ({
            url: t.currentSrc || t.src,
            width: t.naturalWidth || t.width,
            height: t.naturalHeight || t.height,
            alt: t.alt || ""
          })).filter((t) => t.url && !t.url.startsWith("blob:") && t.width >= 32 && t.height >= 32).filter((t, c, x) => x.findIndex((N) => N.url === t.url) === c).sort((t, c) => c.width * c.height - t.width * t.height).slice(0, 80)
        });
        l.value = e?.[0]?.result || [], i.value = `${l.value.length} 张 · 点击保存`;
      } catch (s) {
        i.value = "扫描失败", r(s?.message || "无法扫描当前页", !0);
      }
    }
    async function E(s) {
      try {
        const e = await q(() => f.saveImageToFavoritesAny({ url: s.url }));
        if (!e.ok) throw new Error(e.error);
        r("图片已保存到当前图库");
      } catch (e) {
        r(e?.message || "保存图片失败", !0);
      }
    }
    return (s, e) => (a(), n(g, null, [
      o("main", H, [
        m ? (a(), n("nav", Q, [...e[0] || (e[0] = [
          o("a", { href: "sidepanel.html" }, "← 工具首页", -1),
          o("span", null, "表情包", -1)
        ])])) : d("", !0),
        v(j),
        m ? (a(), n("div", U, [
          o("button", {
            type: "button",
            onClick: A
          }, "完整工具 ↗"),
          o("button", {
            type: "button",
            onClick: B
          }, "☆ 保存网页到常用网站")
        ])) : d("", !0),
        m ? (a(), n("section", J, [
          o("header", null, [
            o("div", null, [
              e[1] || (e[1] = o("strong", null, "当前网页图片", -1)),
              o("span", null, h(i.value), 1)
            ]),
            o("button", {
              type: "button",
              onClick: W
            }, "扫描当前页")
          ]),
          o("div", K, [
            i.value.endsWith("0 张 · 点击保存") ? (a(), n("div", O, "当前页面没有可收集的图片")) : d("", !0),
            (a(!0), n(g, null, P(l.value, (t) => (a(), n("button", {
              key: t.url,
              type: "button",
              class: "sticker-page-image",
              title: t.alt || t.url,
              onClick: (c) => E(t)
            }, [
              o("img", {
                src: t.url,
                loading: "lazy",
                alt: ""
              }, null, 8, X),
              o("i", null, h(t.width) + "×" + h(t.height), 1)
            ], 8, R))), 128))
          ])
        ])) : d("", !0)
      ]),
      v(w(C)),
      v(w(I)),
      o("div", {
        id: "sticker-toast",
        class: V(["sticker-toast", { bad: _.value }]),
        hidden: !u.value
      }, h(u.value), 11, Y)
    ], 64));
  }
}), tt = /* @__PURE__ */ L(Z, [["__scopeId", "data-v-c3af3c31"]]);
$();
const T = document.getElementById("vue-sticker-standalone-root");
T && z(tt).mount(T);
