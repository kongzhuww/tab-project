import { d as ae, w as N, n as j, b as ie, o as re, u as s, e as i, f as r, i as o, j as V, t as l, l as p, h as A, q as I, F as K, k as J, p as le, I as ce, g as de, s as v } from "./vendor-vue-DOKIb4WN.js";
import { A as q } from "./AppIcon-CffZG8Sg.js";
import { g as ue } from "./glass-surface-BAxKpsVS.js";
import { a as me } from "./nested-wheel-scroll-NKhZepcT.js";
import { g as e, a as y, b as he, f as ge } from "./repo-detail-store-BlaQ8Wlm.js";
import { i as pe } from "./images-Di01z7cl.js";
import { o as fe } from "./api-client-BN2purJU.js";
import { _ as ve } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const we = {
  key: 0,
  class: "gh-modal-overlay"
}, _e = ["aria-label"], ye = { class: "gh-modal-title-wrap" }, be = { class: "gh-modal-octo-icon" }, ke = ["href"], Ee = { class: "gh-owner" }, xe = { class: "gh-name" }, Ae = { class: "gh-modal-actions" }, Le = {
  key: 0,
  class: "gh-status-tip"
}, Ce = ["disabled"], De = { class: "gh-modal-content" }, Me = { class: "gh-repository-content" }, Re = { class: "gh-modal-ribbon" }, Se = { class: "gh-meta-badges" }, Te = ["title"], He = {
  class: "gh-meta-item gh-meta-stars",
  title: "Stars 关注数"
}, Pe = {
  class: "gh-meta-item gh-meta-forks",
  title: "Forks 派生数"
}, Oe = {
  key: 0,
  class: "gh-meta-item gh-meta-lang",
  title: "主要编程语言"
}, $e = {
  key: 1,
  class: "gh-meta-item gh-meta-license",
  title: "开源许可证协议"
}, ze = {
  key: 2,
  class: "gh-meta-item gh-meta-updated",
  title: "最后代码提交时间"
}, Ne = {
  key: 0,
  class: "gh-modal-desc"
}, Ve = {
  key: 1,
  class: "gh-modal-topics"
}, Ie = {
  key: 0,
  class: "gh-status-tip"
}, qe = { class: "gh-toc-title" }, Be = { class: "gh-toc-arrow" }, Fe = { class: "gh-toc-list" }, Ge = ["onClick"], Ue = { class: "gh-toc-text" }, We = {
  key: 2,
  class: "gh-readme-loading"
}, Ze = {
  key: 3,
  class: "gh-readme-error"
}, Xe = { class: "gh-error-icon" }, Ye = ["href"], je = {
  key: 4,
  class: "gh-readme-loading"
}, Ke = ["innerHTML"], Je = /* @__PURE__ */ ae({
  __name: "GitHubRepoDetailDrawer",
  setup(Qe) {
    const B = ue({ role: "modal", active: !0, radius: 12 }), w = v(""), f = v(!1), b = v(null), L = v(null);
    let k = null;
    const F = v(null), E = v(null), m = v(!document.hidden);
    let C = !0, D = 0, M = 0, R, S = () => {
    }, T = !1, G = 0, U = 0, H = 0, P = 0;
    function Q(n) {
      if (n.target.closest("button, a, input")) return;
      S();
      const t = F.value;
      if (!t || !e.isOpen || !m.value) return;
      T = !0;
      const a = t.getBoundingClientRect();
      H = a.left, P = a.top, G = n.clientX, U = n.clientY, E.value = { x: H, y: P };
      const d = (h) => {
        if (!T) return;
        const _ = h.clientX - G, g = h.clientY - U;
        E.value = {
          x: Math.max(10, Math.min(window.innerWidth - 100, H + _)),
          y: Math.max(10, Math.min(window.innerHeight - 80, P + g))
        };
      }, c = () => {
        T = !1, window.removeEventListener("mousemove", d), window.removeEventListener("mouseup", c);
      };
      S = c, window.addEventListener("mousemove", d), window.addEventListener("mouseup", c);
    }
    function W() {
      y.close();
    }
    function O(n) {
      n.key === "Escape" && e.isOpen && W();
    }
    async function ee(n, t) {
      if (!e.isOpen || !m.value) return;
      const a = D, d = ++M, c = () => e.isOpen && m.value && D === a && d === M;
      clearTimeout(R);
      try {
        await navigator.clipboard.writeText(n), c() && (w.value = `已复制 ${t}`);
      } catch {
        c() && (w.value = "复制未确认");
      }
      c() && (R = setTimeout(() => {
        c() && (w.value = "");
      }, 2e3));
    }
    function te(n) {
      const t = n.target;
      if (!(t instanceof HTMLImageElement)) return;
      const a = t.getAttribute("data-readme-fallback");
      if (a) {
        t.removeAttribute("data-readme-fallback"), t.src = a;
        return;
      }
      t.classList.add("gh-image-unavailable"), t.title = `图片加载失败（可能是源站不可达或私有资源）：${t.getAttribute("src") || "无地址"}`;
    }
    function se(n) {
      const t = n.target, a = t?.closest("img");
      if (a && a.src) {
        n.preventDefault(), n.stopPropagation(), pe.open({ source: a.src, title: a.alt || "图片预览" });
        return;
      }
      const d = t?.closest("a");
      if (d) {
        const c = d.getAttribute("href") || "";
        if (c.startsWith("#")) {
          n.preventDefault(), n.stopPropagation();
          let u = c.slice(1);
          try {
            u = decodeURIComponent(u);
          } catch {
          }
          const $ = b.value;
          Array.from($?.querySelectorAll("[id], a[name]") || []).find((z) => z.id === u || z.id === `user-content-${u}` || z.getAttribute("name") === u)?.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        const h = /^(?:\.?\/)?(README[._a-zA-Z0-9-]*\.md)$/i.exec(c);
        if (h) {
          n.preventDefault(), n.stopPropagation(), y.switchReadme(h[1]);
          return;
        }
        const _ = e.fullName.toLowerCase(), g = new RegExp(`^https?:\\/\\/github\\.com\\/${_}\\/blob\\/[^/]+\\/(README[._a-zA-Z0-9-]*\\.md)$`, "i").exec(c);
        if (g) {
          n.preventDefault(), n.stopPropagation(), y.switchReadme(g[1]);
          return;
        }
        /^(https?:|mailto:)/i.test(d.href) && (n.preventDefault(), n.stopPropagation(), window.open(d.href, "_blank", "noopener,noreferrer"));
      }
    }
    function oe() {
      y.switchReadme();
    }
    function ne(n) {
      if (!b.value) return;
      const t = b.value.querySelectorAll("h1, h2, h3");
      for (const a of Array.from(t))
        if (a.textContent?.trim().includes(n.text)) {
          a.scrollIntoView({ behavior: "smooth", block: "start" }), f.value = !1;
          break;
        }
    }
    N(
      () => [e.readmeHtml, e.isOpen, m.value, e.revision],
      async ([n, t, a], d, c) => {
        let h = !1, _ = 0;
        c(() => {
          h = !0, cancelAnimationFrame(_);
        }), !(!n || !t || !a) && (await j(), !h && (_ = requestAnimationFrame(() => {
          h || !e.isOpen || !m.value || b.value?.querySelectorAll("pre").forEach((g) => {
            if (g.querySelector(".gh-code-copy-btn")) return;
            const u = document.createElement("button");
            u.type = "button", u.className = "gh-code-copy-btn", u.title = "复制代码", u.innerText = "复制", u.addEventListener("click", ($) => {
              $.stopPropagation(), ee(g.querySelector("code")?.innerText || "", "代码");
            }), g.style.position = "relative", g.appendChild(u);
          });
        })));
      }
    );
    function Z() {
      ++D, ++M, clearTimeout(R), w.value = "", f.value = !1, S();
    }
    N(() => [e.revision, e.isOpen, m.value], () => {
      Z(), window.removeEventListener("keydown", O), e.isOpen && m.value && window.addEventListener("keydown", O);
    }, { immediate: !0, flush: "sync" });
    function x() {
      m.value = C && !document.hidden, y.setPageActive(m.value);
    }
    function X() {
      C = !1, x();
    }
    function Y() {
      C = !0, x();
    }
    return ie(() => {
      fe(), document.addEventListener("visibilitychange", x), window.addEventListener("pagehide", X), window.addEventListener("pageshow", Y), x();
    }), N(
      () => [e.isOpen, e.isLoading],
      async ([n]) => {
        k?.(), k = null, n && (await j(), L.value && (k = me(L.value)));
      },
      { immediate: !0 }
    ), re(() => {
      k?.(), k = null, Z(), y.setPageActive(!1), window.removeEventListener("keydown", O), document.removeEventListener("visibilitychange", x), window.removeEventListener("pagehide", X), window.removeEventListener("pageshow", Y);
    }), (n, t) => s(e).isOpen ? (i(), r("div", we, [
      o("div", {
        ref_key: "windowRef",
        ref: F,
        class: A(["gh-modal-window", s(B).class]),
        style: de([s(B).style, E.value ? { position: "fixed", left: `${E.value.x}px`, top: `${E.value.y}px`, margin: "0" } : {}]),
        role: "dialog",
        "aria-modal": "false",
        "aria-label": s(e).fullName
      }, [
        o("header", {
          class: "gh-modal-header",
          onMousedown: Q
        }, [
          o("div", ye, [
            o("span", be, [
              V(q, {
                name: "github",
                size: 18
              })
            ]),
            o("a", {
              href: s(e).htmlUrl,
              target: "_blank",
              rel: "noreferrer",
              class: "gh-modal-repo-name",
              title: "在 GitHub 新标签页打开"
            }, [
              o("span", Ee, l(s(e).owner), 1),
              t[1] || (t[1] = o("span", { class: "gh-sep" }, "/", -1)),
              o("strong", xe, l(s(e).repo), 1),
              t[2] || (t[2] = o("span", { class: "gh-external-arrow" }, "↗", -1))
            ], 8, ke)
          ]),
          o("div", Ae, [
            w.value ? (i(), r("span", Le, l(w.value), 1)) : p("", !0),
            o("button", {
              type: "button",
              class: "gh-btn gh-btn-close",
              disabled: s(he).saving,
              title: "关闭视窗 (Esc)",
              "aria-label": "关闭视窗",
              onClick: W
            }, [
              V(q, {
                name: "close",
                size: 14
              })
            ], 8, Ce)
          ])
        ], 32),
        o("div", De, [
          o("div", Me, [
            o("div", Re, [
              o("div", Se, [
                o("button", {
                  type: "button",
                  class: A(["gh-meta-item gh-meta-zh-btn", { "is-zh": s(e).isZh }]),
                  title: s(e).isZh ? "当前为中文文档 · 点击切换为英文原版" : "当前为英文文档 · 点击切换为中文文档",
                  onClick: oe
                }, [
                  I(l(s(e).isZh ? "🇨🇳 中文版" : "🌐 English") + " ", 1),
                  t[3] || (t[3] = o("span", { class: "zh-toggle-arrow" }, "⇄", -1))
                ], 10, Te),
                o("span", He, [
                  t[4] || (t[4] = I(" ★ ", -1)),
                  o("strong", null, l(s(e).stars.toLocaleString()), 1)
                ]),
                o("span", Pe, [
                  t[5] || (t[5] = I(" ⌥ ", -1)),
                  o("strong", null, l(s(e).forks.toLocaleString()), 1)
                ]),
                s(e).language ? (i(), r("span", Oe, " 💻 " + l(s(e).language), 1)) : p("", !0),
                s(e).license ? (i(), r("span", $e, " 📄 " + l(s(e).license), 1)) : p("", !0),
                s(e).pushedAt ? (i(), r("span", ze, " ⏱ " + l(s(ge)(s(e).pushedAt)), 1)) : p("", !0)
              ]),
              s(e).description ? (i(), r("p", Ne, l(s(e).description), 1)) : p("", !0),
              s(e).topics.length ? (i(), r("div", Ve, [
                (i(!0), r(K, null, J(s(e).topics, (a) => (i(), r("span", {
                  key: a,
                  class: "gh-topic-tag"
                }, " #" + l(a), 1))), 128))
              ])) : p("", !0)
            ]),
            o("main", {
              ref_key: "modalBodyRef",
              ref: L,
              class: "gh-modal-body"
            }, [
              s(e).notice ? (i(), r("p", Ie, l(s(e).notice), 1)) : p("", !0),
              s(e).headings.length > 0 ? (i(), r("aside", {
                key: 1,
                class: A(["gh-modal-toc", { "is-open": f.value }])
              }, [
                o("div", {
                  class: "gh-toc-header",
                  onClick: t[0] || (t[0] = (a) => f.value = !f.value)
                }, [
                  t[6] || (t[6] = o("span", { class: "gh-toc-icon" }, "📑", -1)),
                  o("span", qe, "目录大纲 (" + l(s(e).headings.length) + ")", 1),
                  o("span", Be, l(f.value ? "▲" : "▼"), 1)
                ]),
                le(o("ul", Fe, [
                  (i(!0), r(K, null, J(s(e).headings, (a, d) => (i(), r("li", {
                    key: d,
                    class: A(["gh-toc-item", `level-${a.level}`]),
                    onClick: (c) => ne(a)
                  }, [
                    t[7] || (t[7] = o("span", { class: "gh-toc-bullet" }, "·", -1)),
                    o("span", Ue, l(a.text), 1)
                  ], 10, Ge))), 128))
                ], 512), [
                  [ce, f.value]
                ])
              ], 2)) : p("", !0),
              s(e).isLoading ? (i(), r("div", We, [
                t[8] || (t[8] = o("div", { class: "gh-spinner" }, null, -1)),
                o("span", null, "正在获取并排版 " + l(s(e).fullName) + " 的 README.md …", 1)
              ])) : s(e).error ? (i(), r("div", Ze, [
                o("span", Xe, [
                  V(q, {
                    name: "alert-triangle",
                    size: 24
                  })
                ]),
                o("p", null, l(s(e).error), 1),
                o("a", {
                  href: s(e).htmlUrl,
                  target: "_blank",
                  rel: "noreferrer",
                  class: "gh-btn gh-btn-action"
                }, " 直接前往 GitHub 网页查看 ↗ ", 8, Ye)
              ])) : s(e).hasReadme && !s(e).readmeMarkdown ? (i(), r("p", je, "README 内容为空。")) : (i(), r("article", {
                key: 5,
                ref_key: "readmeContainerRef",
                ref: b,
                class: "gh-readme-rendered markdown-rendered allow-copy",
                onErrorCapture: te,
                innerHTML: s(e).readmeHtml,
                onClick: se
              }, null, 40, Ke))
            ], 512)
          ])
        ])
      ], 14, _e)
    ])) : p("", !0);
  }
}), ct = /* @__PURE__ */ ve(Je, [["__scopeId", "data-v-e2189189"]]);
export {
  ct as default
};
