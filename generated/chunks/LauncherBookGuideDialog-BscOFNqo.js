import { d as S, o as B, h as T, b as o, y as A, k as D, z as x, e as l, f as e, t as s, m as u, F as v, l as _, n as N, O as P, D as R, x as w, g as C } from "./vendor-vue-F3c1IavX.js";
import { _ as V } from "./_plugin-vue_export-helper-BHnenOGm.js";
const z = ["aria-label"], F = { class: "launcher-book-spread" }, G = { class: "launcher-book-page page-left" }, I = { class: "page-header" }, $ = { class: "page-meta" }, K = { class: "page-tag" }, M = {
  key: 0,
  class: "page-badge"
}, O = { class: "page-number" }, U = { class: "page-body" }, W = { class: "page-title" }, j = { class: "page-steps" }, q = { class: "step-icon" }, H = { class: "step-detail" }, J = { class: "step-title" }, Q = { class: "step-desc" }, X = {
  key: 0,
  class: "step-tip"
}, Y = { class: "launcher-book-page page-right" }, Z = { class: "page-header" }, ee = { class: "page-meta" }, te = { class: "page-tag" }, se = {
  key: 0,
  class: "page-badge"
}, ae = { class: "page-number" }, oe = { class: "page-body" }, ne = { class: "page-title" }, le = { class: "page-steps" }, ie = { class: "step-icon" }, ce = { class: "step-detail" }, de = { class: "step-title" }, re = { class: "step-desc" }, pe = {
  key: 0,
  class: "step-tip"
}, ue = { class: "launcher-book-footer" }, he = ["disabled"], ge = { class: "book-chapter-switcher" }, ve = ["onClick"], _e = { class: "chapter-name" }, be = { class: "chapter-pages" }, fe = ["disabled"], ke = /* @__PURE__ */ S({
  __name: "LauncherBookGuideDialog",
  props: {
    open: { type: Boolean },
    title: { default: "书签看板使用手册" },
    spreads: {},
    helpSelector: { default: ".launcher-page-help" }
  },
  emits: ["close"],
  setup(h, { emit: E }) {
    const r = h, b = w(null), g = E, n = w(0), L = [
      {
        chapterTitle: "基础篇 · 文件夹与整理",
        left: {
          tag: "第 1 篇 · 结构搭建",
          title: "🗂️ 文件夹怎么创建？",
          badge: "基础技巧",
          steps: [
            {
              icon: "🖱️",
              title: "在空白处点击鼠标右键",
              desc: "书签主面板没有突兀的新建按钮。请在图标之间的任意空白区域点击鼠标右键。"
            },
            {
              icon: "📐",
              title: "选择大文件夹或中文件夹",
              desc: "「大文件夹」支持 2×2 大格九宫格预览，适合高频分类；「中文件夹」紧凑小巧，适合日常书签归档。"
            },
            {
              icon: "✏️",
              title: "命名与大小调整",
              desc: "右键文件夹可直接重命名，也可在「扩大为大收藏夹 / 收缩为中收藏夹」之间随时切换。",
              tip: "所有整理都会实时写入浏览器原生书签，可同步到你的浏览器账号。"
            }
          ]
        },
        right: {
          tag: "第 2 篇 · 整理归纳",
          title: "🎯 书签怎么整理到文件夹？",
          badge: "核心交互",
          steps: [
            {
              icon: "🛡️",
              title: "外层拖拽为什么默认调整顺序？",
              desc: "在外层拖拽图标时，系统优先保证顺滑调换排序；将书签拖向目标文件夹上停留即可高亮并放入其中。"
            },
            {
              icon: "📂",
              title: "点击文件夹打开独立整理视窗",
              desc: "点击任意文件夹即可在轻量浮窗内浏览和拖拽调整内部书签，也支持右键「移到外层」或移动到其他分区。"
            },
            {
              icon: "📥",
              title: "跨分区拖入与直接收藏",
              desc: "可从侧滑书签面板拖入网页，或在浏览器右上角扩展菜单、侧边栏一键把当前标签页保存到目标书签分区。",
              tip: "在文件夹之间拖动排序时支持实时占位预览，所见即所得。"
            }
          ]
        }
      },
      {
        chapterTitle: "进阶篇 · 分区与快捷技巧",
        left: {
          tag: "第 3 篇 · 分区与筛选",
          title: "📑 分区标签与快速定位",
          badge: "空间延展",
          steps: [
            {
              icon: "🗂️",
              title: "顶部标签即书签栏第一层目录",
              desc: "顶部分区标签对应浏览器书签栏下的一级文件夹（可在浏览器书签管理器中新增或调整顺序）。"
            },
            {
              icon: "🚀",
              title: "跨分区快速迁移",
              desc: "按住任意书签或子文件夹，直接拖动到顶部分区标签上松手，即可移动到目标一级书签目录下。"
            },
            {
              icon: "🔍",
              title: "搜索定位与右键直达",
              desc: "在顶部搜索框直接检索书签，点击「定位书签」即可自动切换到对应分区与层级位置。",
              tip: "右键顶部分区标签还可以原地重命名或清理该板块。"
            }
          ]
        },
        right: {
          tag: "第 4 篇 · 效率进阶",
          title: "✨ 预览、任务与轮盘联动",
          badge: "效率倍增",
          steps: [
            {
              icon: "👁️",
              title: "书签右键直接预览网页",
              desc: "右键书签选择「预览」，无需打开新标签页即可轻量查看页面简介与内嵌预览。"
            },
            {
              icon: "📋",
              title: "从书签创建待办任务",
              desc: "右键书签选择「创建任务」，可直接将当前网址与标题发送到 Todoist 工作区。"
            },
            {
              icon: "🎡",
              title: "快捷导航轮盘 Alt + E 直达",
              desc: "在任意时刻按下 Alt + E 唤起环形快捷轮盘；在「快捷书签」编辑模式下点击桌面书签即可加入或移出轮盘。",
              tip: "快捷技巧：轮盘跟随光标位置就地呼出，再次按下 Alt + E 即可随时收起。"
            }
          ]
        }
      }
    ], p = C(() => r.spreads?.length ? r.spreads : L), i = C(() => p.value[n.value] || p.value[0]);
    function f() {
      n.value > 0 && n.value--;
    }
    function k() {
      n.value < p.value.length - 1 && n.value++;
    }
    function m(d) {
      r.open && (d.key === "Escape" ? g("close") : d.key === "ArrowLeft" ? f() : d.key === "ArrowRight" && k());
    }
    function y(d) {
      if (!r.open) return;
      const t = d.target;
      if (t?.closest(r.helpSelector)) return;
      const a = b.value;
      a && !a.contains(t) && g("close");
    }
    return B(() => {
      window.addEventListener("keydown", m), window.addEventListener("pointerdown", y, !0);
    }), T(() => {
      window.removeEventListener("keydown", m), window.removeEventListener("pointerdown", y, !0);
    }), (d, t) => (o(), A(R, { to: "body" }, [
      D(P, { name: "book-fade" }, {
        default: x(() => [
          h.open ? (o(), l("aside", {
            key: 0,
            class: "launcher-book-window",
            role: "region",
            "aria-label": h.title
          }, [
            e("div", {
              ref_key: "bookCaseRef",
              ref: b,
              class: "launcher-book-case"
            }, [
              e("button", {
                type: "button",
                class: "launcher-book-close-ribbon",
                title: "合上说明书 (Esc)",
                "aria-label": "关闭指南",
                onClick: t[0] || (t[0] = (a) => g("close"))
              }, [...t[1] || (t[1] = [
                e("span", { class: "ribbon-tail" }, null, -1),
                e("span", { class: "ribbon-icon" }, "✕", -1)
              ])]),
              e("div", F, [
                e("div", G, [
                  e("header", I, [
                    e("div", $, [
                      e("span", K, s(i.value.left.tag), 1),
                      i.value.left.badge ? (o(), l("span", M, s(i.value.left.badge), 1)) : u("", !0)
                    ]),
                    e("span", O, "P. " + s(n.value * 2 + 1), 1)
                  ]),
                  e("div", U, [
                    e("h3", W, s(i.value.left.title), 1),
                    e("div", j, [
                      (o(!0), l(v, null, _(i.value.left.steps, (a, c) => (o(), l("div", {
                        key: c,
                        class: "step-card"
                      }, [
                        e("div", q, s(a.icon), 1),
                        e("div", H, [
                          e("div", J, s(a.title), 1),
                          e("div", Q, s(a.desc), 1),
                          a.tip ? (o(), l("div", X, [
                            t[2] || (t[2] = e("span", { class: "tip-dot" }, null, -1)),
                            e("span", null, s(a.tip), 1)
                          ])) : u("", !0)
                        ])
                      ]))), 128))
                    ])
                  ]),
                  t[3] || (t[3] = e("div", { class: "page-corner page-corner-left" }, null, -1))
                ]),
                t[6] || (t[6] = e("div", { class: "launcher-book-spine" }, [
                  e("div", { class: "spine-line" }, [
                    e("span", { class: "spine-stitch" }),
                    e("span", { class: "spine-stitch" }),
                    e("span", { class: "spine-stitch" }),
                    e("span", { class: "spine-stitch" })
                  ])
                ], -1)),
                e("div", Y, [
                  e("header", Z, [
                    e("div", ee, [
                      e("span", te, s(i.value.right.tag), 1),
                      i.value.right.badge ? (o(), l("span", se, s(i.value.right.badge), 1)) : u("", !0)
                    ]),
                    e("span", ae, "P. " + s(n.value * 2 + 2), 1)
                  ]),
                  e("div", oe, [
                    e("h3", ne, s(i.value.right.title), 1),
                    e("div", le, [
                      (o(!0), l(v, null, _(i.value.right.steps, (a, c) => (o(), l("div", {
                        key: c,
                        class: "step-card"
                      }, [
                        e("div", ie, s(a.icon), 1),
                        e("div", ce, [
                          e("div", de, s(a.title), 1),
                          e("div", re, s(a.desc), 1),
                          a.tip ? (o(), l("div", pe, [
                            t[4] || (t[4] = e("span", { class: "tip-dot" }, null, -1)),
                            e("span", null, s(a.tip), 1)
                          ])) : u("", !0)
                        ])
                      ]))), 128))
                    ])
                  ]),
                  t[5] || (t[5] = e("div", { class: "page-corner page-corner-right" }, null, -1))
                ])
              ]),
              e("footer", ue, [
                e("button", {
                  type: "button",
                  class: "book-flip-btn",
                  disabled: n.value === 0,
                  onClick: f
                }, [...t[7] || (t[7] = [
                  e("span", { class: "arrow" }, "◀", -1),
                  e("span", null, "上一章", -1)
                ])], 8, he),
                e("div", ge, [
                  (o(!0), l(v, null, _(p.value, (a, c) => (o(), l("button", {
                    key: c,
                    type: "button",
                    class: N(["chapter-tab", { active: c === n.value }]),
                    onClick: (me) => n.value = c
                  }, [
                    t[8] || (t[8] = e("span", { class: "chapter-dot" }, null, -1)),
                    e("span", _e, s(a.chapterTitle), 1),
                    e("span", be, "（" + s(c * 2 + 1) + "~" + s(c * 2 + 2) + "页）", 1)
                  ], 10, ve))), 128))
                ]),
                e("button", {
                  type: "button",
                  class: "book-flip-btn",
                  disabled: n.value === p.value.length - 1,
                  onClick: k
                }, [...t[9] || (t[9] = [
                  e("span", null, "下一章", -1),
                  e("span", { class: "arrow" }, "▶", -1)
                ])], 8, fe)
              ])
            ], 512)
          ], 8, z)) : u("", !0)
        ]),
        _: 1
      })
    ]));
  }
}), Ce = /* @__PURE__ */ V(ke, [["__scopeId", "data-v-883a1731"]]);
export {
  Ce as default
};
