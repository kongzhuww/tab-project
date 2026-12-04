import { d as re, w as j, o as ue, e as de, f as o, l as ve, u as c, g as a, h as e, t as i, k as q, q as m, j as b, F as ce, n as A, p as pe, v as we, T as me, s as h, b as v } from "./vendor-vue-CDQTI_pw.js";
import { u as be } from "./useWindowDraggable-MRCnwUWe.js";
import { i as G, o as fe, _ as ye } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { w as ke } from "./web-task-store-B3zmH-8M.js";
import { w as _e, x as ge, y as he } from "./main-wB4zeSc9.js";
const Ce = ["aria-label"], Te = { class: "wp-title-group" }, Pe = ["src"], Ee = {
  key: 1,
  class: "wp-favicon-fallback"
}, Me = { class: "wp-title-meta" }, $e = ["title"], xe = { class: "wp-badge" }, Ne = {
  class: "wp-lock-icon",
  "aria-hidden": "true"
}, Se = ["title"], Ue = {
  class: "wp-segmented",
  role: "tablist",
  "aria-label": "预览模式"
}, De = ["aria-selected"], Le = ["aria-selected"], Re = {
  key: 0,
  class: "wp-segmented wp-viewport-switch",
  role: "group",
  "aria-label": "视口宽度"
}, We = { class: "wp-body" }, ze = {
  key: 0,
  class: "wp-empty-state"
}, Fe = {
  key: 0,
  class: "wp-progress-bar",
  "aria-hidden": "true"
}, He = {
  key: 1,
  class: "wp-notice-banner",
  role: "status"
}, Be = { class: "wp-notice-actions" }, Ie = ["src"], Ke = {
  key: 2,
  class: "wp-card-stage"
}, Oe = { class: "wp-site-card" }, Ve = { class: "wp-browser-chrome" }, je = { class: "chrome-url" }, qe = ["src"], Ae = {
  key: 1,
  class: "wp-card-gradient"
}, Ge = ["src"], Je = {
  key: 1,
  class: "wp-card-hero-globe"
}, Qe = { class: "wp-card-hero-title" }, Xe = { class: "wp-card-content" }, Ye = { class: "wp-card-meta-row" }, Ze = {
  key: 0,
  class: "wp-site-pill"
}, et = { class: "wp-site-host" }, tt = { class: "wp-card-desc" }, lt = { class: "wp-card-footer-btns" }, st = {
  key: 0,
  class: "wp-sidebar"
}, ot = { class: "wp-side-section wp-side-head" }, at = ["src"], nt = {
  key: 1,
  class: "wp-side-icon-fallback"
}, it = { class: "wp-side-head-text" }, rt = ["href"], ut = { class: "wp-side-section" }, dt = { class: "wp-side-label-row" }, vt = ["disabled"], ct = { class: "wp-browser-chrome compact" }, pt = { class: "chrome-url" }, wt = { class: "wp-mini-preview-box" }, mt = ["src"], bt = {
  key: 1,
  class: "wp-mini-placeholder"
}, ft = { class: "wp-side-section" }, yt = { class: "wp-side-label-row" }, kt = {
  key: 0,
  class: "wp-site-tag"
}, _t = { class: "wp-side-desc" }, gt = { class: "wp-side-section" }, ht = { class: "wp-side-label-row" }, Ct = {
  key: 0,
  class: "wp-note-editor"
}, Tt = ["disabled"], Pt = { class: "wp-note-actions" }, Et = ["disabled"], Mt = ["disabled"], $t = {
  key: 0,
  class: "wp-note-error"
}, xt = { class: "wp-side-footer" }, Nt = /* @__PURE__ */ re({
  __name: "WebSitePreviewModal",
  setup(St) {
    const f = _e, C = ge, l = h(() => f.target), r = h(() => f.meta), x = h(() => f.metaLoading), u = h(() => he(l.value?.url || "")), p = h(() => {
      try {
        return u.value ? new URL(u.value).hostname : "";
      } catch {
        return "";
      }
    }), J = h(() => u.value.startsWith("https://")), d = v("live"), T = v("desktop"), N = v(!0), L = v(0), P = v(!1), S = v(!1), $ = v(!1), y = v(!1), k = v(!1), E = v(""), F = h(() => !!l.value?.url), w = v(!1), U = v(""), _ = v(!1), g = v("");
    let M, R;
    const {
      panelRef: Q,
      headerRef: X,
      initialStyle: Y,
      isDragging: Z,
      isResizing: ee,
      stopInteractions: H,
      onHeaderPointerDown: B,
      onResizePointerDown: D,
      bringToFront: te
    } = be({
      windowId: "web-site-preview",
      managed: !1,
      storageKey: "webSitePreviewPositionV1",
      defaultWidth: typeof window < "u" ? Math.min(1120, Math.max(680, window.innerWidth - 120)) : 1040,
      defaultHeight: typeof window < "u" ? Math.min(720, Math.max(460, window.innerHeight - 100)) : 660,
      defaultLeft: typeof window < "u" ? Math.max(40, Math.floor((window.innerWidth - Math.min(1120, Math.max(680, window.innerWidth - 120))) / 2)) : 120,
      defaultTop: 48,
      minWidth: 520,
      minHeight: 380,
      active: () => f.isOpen
    });
    function I() {
      clearTimeout(M), P.value = !!u.value, S.value = !1, $.value = !1, u.value && (M = setTimeout(() => {
        P.value && (S.value = !0, P.value = !1);
      }, 6e3));
    }
    j(
      () => [f.isOpen, u.value],
      ([n, t]) => {
        if (!n) {
          clearTimeout(M), H(), w.value = !1, g.value = "";
          return;
        }
        y.value = !1, k.value = !1, w.value = !1, g.value = "", d.value = t ? "live" : "card", L.value++, I(), te();
      },
      { immediate: !0 }
    ), j(() => r.value?.imageUrl, () => {
      k.value = !1;
    });
    function le() {
      L.value++, I(), C.refreshMeta();
    }
    function se() {
      clearTimeout(M), P.value = !1, S.value = !1, $.value = !1;
    }
    function oe() {
      clearTimeout(M), P.value = !1, $.value = !0;
    }
    async function K() {
      const n = u.value || l.value?.url || "";
      if (n) {
        clearTimeout(R);
        try {
          await navigator.clipboard.writeText(n), E.value = "已复制链接 ✓";
        } catch {
          E.value = "复制失败";
        }
        R = setTimeout(() => {
          E.value = "";
        }, 1800);
      }
    }
    function W() {
      const n = u.value;
      n && window.open(n, "_blank", "noopener,noreferrer");
    }
    function ae() {
      l.value && ke.open({
        id: l.value.id,
        title: l.value.title,
        url: u.value || l.value.url,
        icon: l.value.icon,
        note: l.value.note,
        category: l.value.category,
        source: l.value.source
      });
    }
    function ne() {
      U.value = l.value?.note || "", g.value = "", w.value = !0;
    }
    async function O() {
      const n = l.value?.url;
      if (!(!n || _.value)) {
        _.value = !0, g.value = "";
        try {
          const t = U.value.trim(), s = globalThis.chrome;
          if (s?.storage?.local) {
            const z = { ...(await s.storage.local.get("bookmarkRemarks"))?.bookmarkRemarks || {} };
            t ? z[n] = t : delete z[n], await s.storage.local.set({ bookmarkRemarks: z });
          }
          C.updateNote(t), w.value = !1;
        } catch (t) {
          g.value = t?.message || "备注保存失败";
        } finally {
          _.value = !1;
        }
      }
    }
    function ie(n) {
      if (!G(n)) {
        if (n.key === "Escape") {
          n.preventDefault(), n.stopPropagation(), w.value = !1;
          return;
        }
        fe(n, () => {
          O();
        });
      }
    }
    function V(n) {
      !f.isOpen || n.key !== "Escape" || G(n) || w.value || (n.preventDefault(), n.stopPropagation(), C.close());
    }
    return ue(() => {
      window.addEventListener("keydown", V);
    }), de(() => {
      clearTimeout(M), clearTimeout(R), H(), window.removeEventListener("keydown", V);
    }), (n, t) => (o(), ve(me, { to: "body" }, [
      c(f).isOpen && l.value ? (o(), a("aside", {
        key: 0,
        ref_key: "panelRef",
        ref: Q,
        class: "web-preview-window",
        style: A(c(Y)),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": "网站预览 - " + (l.value.title || l.value.url)
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: X,
          class: "wp-header",
          onPointerdown: t[9] || (t[9] = //@ts-ignore
          (...s) => c(B) && c(B)(...s))
        }, [
          e("div", Te, [
            l.value.icon && !y.value ? (o(), a("img", {
              key: 0,
              src: l.value.icon,
              alt: "",
              class: "wp-favicon",
              onError: t[0] || (t[0] = (s) => y.value = !0)
            }, null, 40, Pe)) : (o(), a("span", Ee, "🌐")),
            e("div", Me, [
              e("strong", {
                class: "wp-title",
                title: l.value.title || l.value.url
              }, i(l.value.title || p.value || l.value.url), 9, $e),
              e("span", xe, i(l.value.category || (l.value.source === "bookmark" ? "书签" : "常用网站")), 1)
            ])
          ]),
          e("div", {
            class: "wp-address-bar no-drag",
            onPointerdown: t[1] || (t[1] = q(() => {
            }, ["stop"]))
          }, [
            e("span", Ne, i(J.value ? "🔒" : "🔗"), 1),
            e("button", {
              type: "button",
              class: "wp-url-copy-btn",
              title: E.value || `点击复制链接：${l.value.url}`,
              onClick: K
            }, i(E.value || l.value.url), 9, Se),
            e("button", {
              type: "button",
              class: "wp-icon-btn",
              title: "刷新预览",
              "aria-label": "刷新预览",
              onClick: le
            }, "↻")
          ], 32),
          e("div", {
            class: "wp-actions no-drag",
            onPointerdown: t[8] || (t[8] = q(() => {
            }, ["stop"]))
          }, [
            e("div", Ue, [
              e("button", {
                type: "button",
                role: "tab",
                "aria-selected": d.value === "live",
                class: m({ active: d.value === "live" }),
                onClick: t[2] || (t[2] = (s) => d.value = "live")
              }, "🌐 实时网页", 10, De),
              e("button", {
                type: "button",
                role: "tab",
                "aria-selected": d.value === "card",
                class: m({ active: d.value === "card" }),
                onClick: t[3] || (t[3] = (s) => d.value = "card")
              }, "🪪 站点名片", 10, Le)
            ]),
            d.value === "live" ? (o(), a("div", Re, [
              e("button", {
                type: "button",
                class: m({ active: T.value === "desktop" }),
                title: "桌面视口",
                onClick: t[4] || (t[4] = (s) => T.value = "desktop")
              }, "🖥", 2),
              e("button", {
                type: "button",
                class: m({ active: T.value === "mobile" }),
                title: "手机视口 (390px)",
                onClick: t[5] || (t[5] = (s) => T.value = "mobile")
              }, "📱", 2)
            ])) : b("", !0),
            e("button", {
              type: "button",
              class: m(["wp-tool-btn", { active: N.value }]),
              title: "展开或收起右侧站点详情",
              onClick: t[6] || (t[6] = (s) => N.value = !N.value)
            }, "ⓘ 详情", 2),
            e("button", {
              type: "button",
              class: "wp-tool-btn primary",
              title: "在浏览器新标签页打开",
              onClick: W
            }, "↗ 打开"),
            e("button", {
              type: "button",
              class: "wp-close-btn",
              title: "关闭预览 (Esc)",
              "aria-label": "关闭预览",
              onClick: t[7] || (t[7] = //@ts-ignore
              (...s) => c(C).close && c(C).close(...s))
            }, "✕")
          ], 32)
        ], 544),
        e("div", We, [
          e("div", {
            class: m(["wp-stage", { "is-mobile": d.value === "live" && T.value === "mobile" }])
          }, [
            u.value ? d.value === "live" ? (o(), a(ce, { key: 1 }, [
              P.value ? (o(), a("div", Fe, [...t[25] || (t[25] = [
                e("span", null, null, -1)
              ])])) : b("", !0),
              S.value || $.value ? (o(), a("div", He, [
                e("span", null, i($.value ? "该网站未能完成内嵌加载，可切换「站点名片」或直接在新标签页打开。" : "页面加载较慢或被站点脚本限制内嵌？可随时切到「站点名片」或新标签页查看。"), 1),
                e("div", Be, [
                  e("button", {
                    type: "button",
                    onClick: t[10] || (t[10] = (s) => d.value = "card")
                  }, "查看站点名片"),
                  e("button", {
                    type: "button",
                    onClick: W
                  }, "新标签页打开 ↗")
                ])
              ])) : b("", !0),
              e("div", {
                class: m(["wp-frame-shell", { mobile: T.value === "mobile" }])
              }, [
                (o(), a("iframe", {
                  key: `${u.value}#${L.value}`,
                  src: u.value,
                  class: "wp-iframe",
                  style: A({ pointerEvents: c(Z) || c(ee) ? "none" : "auto" }),
                  sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox",
                  referrerpolicy: "no-referrer",
                  onLoad: se,
                  onError: oe
                }, null, 44, Ie))
              ], 2)
            ], 64)) : (o(), a("div", Ke, [
              e("article", Oe, [
                e("div", Ve, [
                  t[26] || (t[26] = e("span", { class: "dot red" }, null, -1)),
                  t[27] || (t[27] = e("span", { class: "dot yellow" }, null, -1)),
                  t[28] || (t[28] = e("span", { class: "dot green" }, null, -1)),
                  e("span", je, i(p.value || u.value), 1)
                ]),
                e("div", {
                  class: m(["wp-card-hero", { "has-image": !!(r.value?.imageUrl && !k.value) }])
                }, [
                  r.value?.imageUrl && !k.value ? (o(), a("img", {
                    key: 0,
                    src: r.value.imageUrl,
                    alt: "",
                    class: "wp-card-cover",
                    referrerpolicy: "no-referrer",
                    onError: t[11] || (t[11] = (s) => k.value = !0)
                  }, null, 40, qe)) : (o(), a("div", Ae, [
                    l.value.icon && !y.value ? (o(), a("img", {
                      key: 0,
                      src: l.value.icon,
                      alt: "",
                      class: "wp-card-hero-icon",
                      onError: t[12] || (t[12] = (s) => y.value = !0)
                    }, null, 40, Ge)) : (o(), a("span", Je, "🌐")),
                    e("div", Qe, i(r.value?.title || l.value.title || p.value), 1),
                    e("small", null, i(p.value), 1)
                  ]))
                ], 2),
                e("div", Xe, [
                  e("div", Ye, [
                    r.value?.siteName ? (o(), a("span", Ze, i(r.value.siteName), 1)) : b("", !0),
                    e("span", et, i(p.value), 1)
                  ]),
                  e("h3", null, i(r.value?.title || l.value.title || p.value), 1),
                  e("p", tt, i(x.value ? "正在读取网站摘要与封面信息…" : r.value?.description || r.value?.error || "该站点未提供公开摘要信息。"), 1),
                  e("div", lt, [
                    e("button", {
                      type: "button",
                      class: "wp-tool-btn",
                      onClick: t[13] || (t[13] = (s) => d.value = "live")
                    }, "🌐 尝试实时网页预览"),
                    e("button", {
                      type: "button",
                      class: "wp-tool-btn primary",
                      onClick: W
                    }, "↗ 在新标签页打开")
                  ])
                ])
              ])
            ])) : (o(), a("div", ze, [...t[24] || (t[24] = [
              e("div", { class: "wp-empty-icon" }, "🔗", -1),
              e("h4", null, "无法预览此链接", -1),
              e("p", null, "仅支持预览 HTTP / HTTPS 协议的网站地址。", -1)
            ])]))
          ], 2),
          N.value ? (o(), a("aside", st, [
            e("div", ot, [
              l.value.icon && !y.value ? (o(), a("img", {
                key: 0,
                src: l.value.icon,
                alt: "",
                class: "wp-side-icon",
                onError: t[14] || (t[14] = (s) => y.value = !0)
              }, null, 40, at)) : (o(), a("span", nt, "🌐")),
              e("div", it, [
                e("h4", null, i(l.value.title || p.value || "未命名网站"), 1),
                e("a", {
                  href: u.value || l.value.url,
                  target: "_blank",
                  rel: "noreferrer",
                  class: "wp-side-link"
                }, i(l.value.url), 9, rt)
              ])
            ]),
            e("div", ut, [
              e("div", dt, [
                t[29] || (t[29] = e("span", null, "站点名片", -1)),
                e("button", {
                  type: "button",
                  class: "wp-mini-link",
                  disabled: x.value,
                  onClick: t[15] || (t[15] = (s) => c(C).refreshMeta())
                }, i(x.value ? "读取中…" : "↻ 更新"), 9, vt)
              ]),
              e("button", {
                type: "button",
                class: "wp-mini-browser",
                title: "切换站点名片视图",
                onClick: t[17] || (t[17] = (s) => d.value = d.value === "live" ? "card" : "live")
              }, [
                e("div", ct, [
                  t[30] || (t[30] = e("span", { class: "dot red" }, null, -1)),
                  t[31] || (t[31] = e("span", { class: "dot yellow" }, null, -1)),
                  t[32] || (t[32] = e("span", { class: "dot green" }, null, -1)),
                  e("span", pt, i(p.value), 1)
                ]),
                e("div", wt, [
                  r.value?.imageUrl && !k.value ? (o(), a("img", {
                    key: 0,
                    src: r.value.imageUrl,
                    alt: "",
                    referrerpolicy: "no-referrer",
                    onError: t[16] || (t[16] = (s) => k.value = !0)
                  }, null, 40, mt)) : (o(), a("div", bt, [
                    e("span", null, i(r.value?.title || l.value.title || p.value), 1)
                  ]))
                ])
              ])
            ]),
            e("div", ft, [
              e("div", yt, [
                t[33] || (t[33] = e("span", null, "网站简介", -1)),
                r.value?.siteName ? (o(), a("span", kt, i(r.value.siteName), 1)) : b("", !0)
              ]),
              e("p", _t, i(x.value ? "正在读取页面元信息…" : r.value?.description || r.value?.error || "暂无公开描述。"), 1)
            ]),
            e("div", gt, [
              e("div", ht, [
                t[34] || (t[34] = e("span", null, "网站备注", -1)),
                F.value && !w.value ? (o(), a("button", {
                  key: 0,
                  type: "button",
                  class: "wp-mini-link",
                  onClick: ne
                }, "✏️ 编辑")) : b("", !0)
              ]),
              w.value ? (o(), a("div", Ct, [
                pe(e("textarea", {
                  "onUpdate:modelValue": t[18] || (t[18] = (s) => U.value = s),
                  rows: "3",
                  maxlength: "200",
                  placeholder: "输入网站备注…",
                  disabled: _.value,
                  onKeydown: ie
                }, null, 40, Tt), [
                  [we, U.value]
                ]),
                e("div", Pt, [
                  e("button", {
                    type: "button",
                    class: "wp-tool-btn",
                    disabled: _.value,
                    onClick: t[19] || (t[19] = (s) => w.value = !1)
                  }, "取消", 8, Et),
                  e("button", {
                    type: "button",
                    class: "wp-tool-btn primary",
                    disabled: _.value,
                    onClick: O
                  }, i(_.value ? "保存中…" : "保存"), 9, Mt)
                ]),
                g.value ? (o(), a("p", $t, i(g.value), 1)) : b("", !0)
              ])) : (o(), a("p", {
                key: 1,
                class: m(["wp-side-note", { empty: !l.value.note }])
              }, i(l.value.note || (F.value ? "暂无备注，点击右上角编辑添加" : "暂无备注")), 3))
            ]),
            e("div", xt, [
              e("button", {
                type: "button",
                class: "wp-tool-btn",
                onClick: K
              }, i(E.value || "📋 复制网址"), 1),
              e("button", {
                type: "button",
                class: "wp-tool-btn",
                onClick: ae
              }, "✓ 创建任务")
            ])
          ])) : b("", !0)
        ]),
        e("i", {
          class: "wp-resize-handle n",
          "aria-hidden": "true",
          onPointerdown: t[20] || (t[20] = (s) => c(D)(s, "n"))
        }, null, 32),
        e("i", {
          class: "wp-resize-handle e",
          "aria-hidden": "true",
          onPointerdown: t[21] || (t[21] = (s) => c(D)(s, "e"))
        }, null, 32),
        e("i", {
          class: "wp-resize-handle s",
          "aria-hidden": "true",
          onPointerdown: t[22] || (t[22] = (s) => c(D)(s, "s"))
        }, null, 32),
        e("i", {
          class: "wp-resize-handle w",
          "aria-hidden": "true",
          onPointerdown: t[23] || (t[23] = (s) => c(D)(s, "w"))
        }, null, 32)
      ], 12, Ce)) : b("", !0)
    ]));
  }
}), Ft = /* @__PURE__ */ ye(Nt, [["__scopeId", "data-v-ab105a92"]]);
export {
  Ft as default
};
