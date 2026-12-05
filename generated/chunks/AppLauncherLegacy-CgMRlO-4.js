import { d as F, o as Y, w as oe, h as Q, b as i, e as c, u as t, t as o, F as D, f as e, l as B, m as C, p as P, j as W, y as V, D as ne, s as ae, q as ie, v as re, n as E, x as $, g as G, i as le, G as ce, k as K, E as ue, r as he } from "./vendor-vue-F3c1IavX.js";
import { c as L, t as s, o as me, _ as z, i as pe } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { g as Z, h as X, i as v, m as M, j as T, k as S, l as J, o as ge, p as A, q as ye } from "./main-Dg4m13on.js";
import { n as _e } from "./store-BVpMc6vJ.js";
import "./fullscreen-cards.store-CtJwBFHa.js";
import { f as se, d as fe, e as ve, S as we } from "./drawer-store-6dYO6tLY.js";
import { i as ke, a as b, h as R } from "./store-BpAgCBHe.js";
import { a as be } from "./store-DhXj0R0a.js";
import { b as xe } from "./aihot.service-D49TXU7q.js";
import $e from "./LauncherBookGuideDialog-BFFcy3Xd.js";
import { W as Ce } from "./wallpaper.service-BYFkizvN.js";
const Se = {
  key: 0,
  class: "notice"
}, Te = {
  key: 1,
  class: "muted small"
}, Me = {
  key: 2,
  class: "notice"
}, Ae = {
  key: 3,
  class: "notice"
}, Ie = { class: "wx-cur" }, De = { class: "wx-emoji" }, Le = { class: "wx-temp" }, Ee = { class: "wx-sub" }, Ne = { class: "wx-rain" }, He = { class: "wx-hours" }, Pe = { class: "hh" }, We = { class: "he" }, Oe = { class: "ht" }, Re = { class: "wx-days" }, Be = ["open"], Ge = { class: "weather-forecast-head" }, Fe = { class: "weather-forecast-city-info" }, je = { class: "weather-forecast-icon" }, Ke = { id: "weather-forecast-city-title" }, Ve = { class: "small muted" }, Ye = { class: "weather-forecast-actions" }, ze = ["title"], qe = ["title"], Ue = {
  key: 0,
  class: "weather-metrics-grid"
}, Xe = { class: "weather-metric-item" }, Ze = { class: "metric-label" }, Je = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, Qe = { class: "weather-metric-item" }, et = { class: "metric-label" }, tt = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, ot = { class: "weather-metric-item" }, st = { class: "metric-label" }, nt = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, at = { class: "weather-metric-item" }, it = { class: "metric-label" }, rt = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, lt = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, ct = { class: "day-date-col" }, dt = { class: "day-name" }, ut = { class: "day-date small muted" }, ht = { class: "day-weather-col" }, mt = { class: "day-emoji" }, pt = { class: "day-cond" }, gt = { class: "day-rain-col" }, yt = {
  key: 0,
  class: "rain-tag"
}, _t = {
  key: 1,
  class: "rain-tag empty"
}, ft = { class: "day-temp-bar-col" }, vt = { class: "low-temp" }, wt = { class: "temp-track" }, kt = { class: "high-temp" }, bt = { class: "weather-location-head" }, xt = { class: "weather-location-title-row" }, $t = { class: "weather-location-title" }, Ct = ["title"], St = { class: "weather-input-wrapper" }, Tt = ["placeholder"], Mt = ["title"], At = {
  type: "submit",
  class: "weather-location-submit"
}, It = { key: 0 }, Dt = { class: "weather-section-subtitle" }, Lt = {
  key: 0,
  class: "weather-location-suggestions"
}, Et = ["onClick"], Nt = { class: "weather-suggestion-name" }, Ht = { class: "weather-suggestion-sub" }, Pt = {
  key: 1,
  class: "weather-suggestion-empty"
}, Wt = { key: 1 }, Ot = { class: "weather-section-subtitle" }, Rt = { class: "weather-quick-chips-grid" }, Bt = ["onClick"], Gt = /* @__PURE__ */ F({
  __name: "WeatherWidgetLegacy",
  setup(j) {
    const f = $(!1), g = $({ x: 0, y: 0 }), m = $(""), w = $(null), k = $(null), p = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], y = G(() => {
      const n = m.value.trim();
      return n ? X.filterCities(n, 6) : [];
    });
    function r(n) {
      const q = n?.clientX ?? window.innerWidth / 2 - 140, U = n?.clientY ?? window.innerHeight / 2 - 320 / 2, ee = Math.max(12, Math.min(window.innerWidth - 280 - 12, q)), te = Math.max(12, Math.min(window.innerHeight - 320 - 12, U));
      g.value = { x: ee, y: te }, f.value = !0, m.value = "", le(() => {
        k.value?.focus();
      });
    }
    function h() {
      f.value = !1, m.value = "";
    }
    async function I(n) {
      const u = n.trim();
      u && (h(), await X.changeCity(u));
    }
    function N() {
      const n = m.value.trim();
      n && I(n);
    }
    function O(n) {
      if (!f.value) return;
      const u = n.target;
      w.value && !w.value.contains(u) && h();
    }
    function H(n) {
      f.value && n.key === "Escape" && (n.preventDefault(), h());
    }
    Y(() => {
      Z.setRefreshAction(() => {
        X.loadWeather();
      }), Z.setChangeLocationAction((n) => {
        r(n);
      }), X.loadWeather(), oe(L, () => {
        X.reformatCurrentWeather();
      }), window.addEventListener("pointerdown", O, !0), window.addEventListener("keydown", H, !0);
    }), Q(() => {
      window.removeEventListener("pointerdown", O, !0), window.removeEventListener("keydown", H, !0);
    });
    function _(n) {
      n.preventDefault(), r(n);
    }
    function a() {
      Z.closeForecastModal();
    }
    function d(n) {
      n.target?.id === "weather-forecast-dialog" && a();
    }
    return (n, u) => (i(), c("div", {
      class: "weather-widget-container",
      onContextmenu: _
    }, [
      t(v).state === "unconfigured" ? (i(), c("p", Se, o(t(s)("weather.noCitySet")), 1)) : t(v).state === "loading" ? (i(), c("p", Te, o(t(s)("common.loading")), 1)) : t(v).state === "not_found" ? (i(), c("p", Me, o(t(s)("weather.cityNotFound", { city: t(v).city })), 1)) : t(v).state === "error" ? (i(), c("p", Ae, o(t(v).errorMessage || t(s)("weather.loadFailed")), 1)) : t(v).state === "ready" && t(v).data ? (i(), c(D, { key: 4 }, [
        e("div", Ie, [
          e("span", De, o(t(v).data.currentEmoji), 1),
          e("span", Le, o(t(v).data.currentTemp) + "°", 1)
        ]),
        e("p", Ee, o(t(v).data.subText), 1),
        e("p", Ne, o(t(v).data.rainText), 1),
        e("div", He, [
          (i(!0), c(D, null, B(t(v).data.hours, (l, x) => (i(), c("div", {
            key: x,
            class: "wx-h"
          }, [
            e("span", Pe, o(l.time), 1),
            e("span", We, o(l.emoji), 1),
            e("span", Oe, o(l.temp) + "°", 1)
          ]))), 128))
        ]),
        e("div", Re, [
          (i(!0), c(D, null, B(t(v).data.days, (l, x) => (i(), c("span", { key: x }, o(l.label) + " " + o(l.emoji) + " " + o(l.tempRange), 1))), 128))
        ])
      ], 64)) : C("", !0),
      e("dialog", {
        id: "weather-forecast-dialog",
        class: "weather-forecast-dialog",
        open: t(v).forecastModalOpen,
        onClick: d
      }, [
        e("div", {
          class: "weather-forecast-shell",
          onClick: u[1] || (u[1] = P(() => {
          }, ["stop"]))
        }, [
          e("header", Ge, [
            e("div", Fe, [
              e("span", je, o(t(v).data?.currentEmoji || "🌤️"), 1),
              e("div", null, [
                e("h3", Ke, o(t(v).city || t(v).data?.cityName || t(s)("weather.forecastTitle")), 1),
                e("p", Ve, o(t(v).data?.subText || t(s)("weather.forecastSub")), 1)
              ])
            ]),
            e("div", Ye, [
              e("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: t(s)("weather.refreshTitle"),
                onClick: u[0] || (u[0] = (l) => t(Z).refresh())
              }, o(t(s)("weather.refresh")), 9, ze),
              e("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: t(s)("common.close"),
                onClick: a
              }, " ✕ ", 8, qe)
            ])
          ]),
          t(v).detailInfo ? (i(), c("div", Ue, [
            e("div", Xe, [
              e("span", Ze, o(t(s)("weather.metric.humidity")), 1),
              e("span", Je, o(t(v).detailInfo.humidity || "50%"), 1)
            ]),
            e("div", Qe, [
              e("span", et, o(t(s)("weather.metric.wind")), 1),
              e("span", tt, o(t(v).detailInfo.wind || (t(L) === "en" ? "Breeze" : "微风")), 1)
            ]),
            e("div", ot, [
              e("span", st, o(t(s)("weather.metric.uv")), 1),
              e("span", nt, o(t(v).detailInfo.uvIndex || (t(L) === "en" ? "Moderate" : "中等")), 1)
            ]),
            e("div", at, [
              e("span", it, o(t(s)("weather.metric.aqi")), 1),
              e("span", rt, o(t(v).detailInfo.airQuality || (t(L) === "en" ? "Good" : "良")), 1)
            ])
          ])) : C("", !0),
          e("div", lt, [
            (i(!0), c(D, null, B(t(v).forecastDays, (l, x) => (i(), c("div", {
              key: x,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              e("div", ct, [
                e("span", dt, o(l.dayName), 1),
                e("span", ut, o(l.date), 1)
              ]),
              e("div", ht, [
                e("span", mt, o(l.emoji), 1),
                e("span", pt, o(l.condition), 1)
              ]),
              e("div", gt, [
                l.rainProb > 0 ? (i(), c("span", yt, "☂️ " + o(l.rainProb) + "%", 1)) : (i(), c("span", _t, o(t(s)("weather.metric.noRain")), 1))
              ]),
              e("div", ft, [
                e("span", vt, o(l.lowTemp) + "°", 1),
                e("div", wt, [
                  e("div", {
                    class: "temp-range-fill",
                    style: W({
                      left: `${Math.max(0, Math.min(100, (l.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (l.highTemp - l.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                e("span", kt, o(l.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, Be),
      (i(), V(ne, { to: "body" }, [
        f.value ? (i(), c("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: w,
          class: "weather-location-context-menu",
          style: W({ left: `${g.value.x}px`, top: `${g.value.y}px` }),
          onClick: u[5] || (u[5] = P(() => {
          }, ["stop"])),
          onContextmenu: u[6] || (u[6] = P(() => {
          }, ["prevent"]))
        }, [
          e("div", bt, [
            e("div", xt, [
              e("span", $t, o(t(s)("weather.menu.changeLocation")), 1),
              e("span", {
                class: "weather-location-curr-badge",
                title: t(v).city
              }, [
                u[7] || (u[7] = e("span", { class: "weather-curr-dot" }, null, -1)),
                ae(" " + o(t(v).city || t(s)("weather.menu.unset")), 1)
              ], 8, Ct)
            ])
          ]),
          e("form", {
            class: "weather-location-form",
            onSubmit: P(N, ["prevent"])
          }, [
            e("div", St, [
              u[8] || (u[8] = e("span", { class: "weather-input-icon" }, "🔍", -1)),
              ie(e("input", {
                ref_key: "inputRef",
                ref: k,
                class: "weather-location-input",
                placeholder: t(s)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": u[2] || (u[2] = (l) => m.value = l),
                onKeydown: u[3] || (u[3] = (l) => t(me)(l, N)),
                autocomplete: "off"
              }, null, 40, Tt), [
                [re, m.value]
              ]),
              m.value ? (i(), c("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: u[4] || (u[4] = (l) => m.value = ""),
                title: t(s)("weather.menu.clearInput")
              }, "✕", 8, Mt)) : C("", !0)
            ]),
            e("button", At, o(t(s)("weather.menu.submit")), 1)
          ], 32),
          m.value.trim() ? (i(), c("div", It, [
            e("div", Dt, o(t(s)("weather.menu.suggestions")), 1),
            y.value.length ? (i(), c("div", Lt, [
              (i(!0), c(D, null, B(y.value, (l) => (i(), c("button", {
                key: l.name + l.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (x) => I(l.name)
              }, [
                e("span", Nt, o(l.name), 1),
                e("span", Ht, o(l.admin), 1)
              ], 8, Et))), 128))
            ])) : (i(), c("div", Pt, o(t(s)("weather.menu.emptySuggestion")), 1))
          ])) : (i(), c("div", Wt, [
            e("div", Ot, o(t(s)("weather.menu.commonCities")), 1),
            e("div", Rt, [
              (i(), c(D, null, B(p, (l) => e("button", {
                key: l,
                type: "button",
                class: E(["weather-quick-chip", { active: t(v).city === l }]),
                onClick: (x) => I(l)
              }, o(l), 11, Bt)), 64))
            ])
          ]))
        ], 36)) : C("", !0)
      ]))
    ], 32));
  }
}), Ft = /* @__PURE__ */ z(Gt, [["__scopeId", "data-v-31d0fa0c"]]), jt = ["title"], Kt = ["placeholder"], Vt = { class: "motto-content" }, Yt = ["title"], zt = { class: "motto-menu-header" }, qt = { class: "dim" }, Ut = { class: "motto-history-label" }, Xt = { class: "motto-history-list" }, Zt = {
  key: 0,
  class: "motto-history-empty dim"
}, Jt = ["onClick"], Qt = { class: "motto-item-date" }, eo = ["title"], to = ["title", "onClick"], oo = /* @__PURE__ */ F({
  __name: "HeroMottoLegacy",
  setup(j) {
    const f = $(!1), g = $(""), m = $(null), w = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function k(_) {
      const a = w[_];
      return a ? s(a) : _;
    }
    const p = G(() => S.customText ? k(S.customText) : T.greetingText);
    function y() {
      M.closeMenu(), g.value = S.customText || T.greetingText, f.value = !0, le(() => {
        m.value?.focus(), m.value?.select();
      });
    }
    function r() {
      if (!f.value) return;
      f.value = !1;
      const _ = g.value.trim();
      M.setCustomMotto(_), _ && _e.fetch(s("motto.appName"), s("motto.updated", { text: _ }));
    }
    function h() {
      f.value = !1;
    }
    function I(_) {
      pe(_) || (_.key === "Enter" ? (_.preventDefault(), r()) : _.key === "Escape" && (_.preventDefault(), h()));
    }
    function N(_) {
      f.value || (_.preventDefault(), _.stopPropagation(), M.stepHistory(_.deltaY > 0 ? 1 : -1));
    }
    function O(_) {
      _.preventDefault(), _.stopPropagation(), M.openMenu(_.clientX, _.clientY);
    }
    function H(_) {
      S.menuOpen && (_.target.closest(".motto-context-menu") || M.closeMenu());
    }
    return Y(() => {
      M.init(), window.addEventListener("click", H);
    }), Q(() => {
      window.removeEventListener("click", H);
    }), (_, a) => (i(), c(D, null, [
      e("div", {
        class: "hero-motto-wrapper",
        title: t(s)("motto.hint"),
        onWheel: N,
        onContextmenu: O
      }, [
        f.value ? ie((i(), c("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: m,
          "onUpdate:modelValue": a[0] || (a[0] = (d) => g.value = d),
          class: "hero-motto-input",
          type: "text",
          placeholder: t(s)("motto.placeholder"),
          maxlength: "60",
          onBlur: r,
          onKeydown: I
        }, null, 40, Kt)), [
          [re, g.value]
        ]) : (i(), c("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: W({
            color: t(T).greetColor,
            textShadow: t(T).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: y
        }, [
          e("span", Vt, o(p.value), 1),
          t(S).history.length > 1 ? (i(), c("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: t(s)("motto.scrollHint")
          }, "⇕", 8, Yt)) : C("", !0)
        ], 4))
      ], 40, jt),
      (i(), V(ne, { to: "body" }, [
        t(S).menuOpen ? (i(), c("div", {
          key: 0,
          class: "motto-context-menu",
          style: W({ left: `${t(S).menuPos.x}px`, top: `${t(S).menuPos.y}px` }),
          onClick: a[3] || (a[3] = P(() => {
          }, ["stop"])),
          onContextmenu: a[4] || (a[4] = P(() => {
          }, ["prevent"]))
        }, [
          e("div", zt, [
            e("span", null, o(t(s)("motto.customTitle")), 1),
            e("small", qt, o(t(s)("motto.recordsCount", { count: t(S).history.length })), 1)
          ]),
          e("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: y
          }, [
            a[5] || (a[5] = e("i", null, "✎", -1)),
            e("span", null, o(t(s)("motto.editCurrent")), 1)
          ]),
          a[8] || (a[8] = e("div", { class: "motto-menu-divider" }, null, -1)),
          e("div", Ut, o(t(s)("motto.historyLabel")), 1),
          e("div", Xt, [
            t(S).history.length ? (i(!0), c(D, { key: 1 }, B(t(S).history, (d) => (i(), c("div", {
              key: d.id,
              class: E(["motto-history-item", { active: t(S).customText === d.text }]),
              onClick: (n) => t(M).selectHistory(d)
            }, [
              e("span", Qt, o(d.date), 1),
              e("span", {
                class: "motto-item-text",
                title: k(d.text)
              }, o(k(d.text)), 9, eo),
              e("button", {
                type: "button",
                class: "motto-item-del",
                title: t(s)("motto.deleteEntry"),
                onClick: P((n) => t(M).deleteEntry(d.id), ["stop"])
              }, "×", 8, to)
            ], 10, Jt))), 128)) : (i(), c("div", Zt, o(t(s)("motto.historyEmpty")), 1))
          ]),
          a[9] || (a[9] = e("div", { class: "motto-menu-divider" }, null, -1)),
          e("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: a[1] || (a[1] = //@ts-ignore
            (...d) => t(M).resetToSystem && t(M).resetToSystem(...d))
          }, [
            a[6] || (a[6] = e("i", null, "↻", -1)),
            e("span", null, o(t(s)("motto.resetGreeting")), 1)
          ]),
          t(S).history.length ? (i(), c("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: a[2] || (a[2] = //@ts-ignore
            (...d) => t(M).clearHistory && t(M).clearHistory(...d))
          }, [
            a[7] || (a[7] = e("i", null, "🗑", -1)),
            e("span", null, o(t(s)("motto.clearAll")), 1)
          ])) : C("", !0)
        ], 36)) : C("", !0)
      ]))
    ], 64));
  }
}), so = /* @__PURE__ */ z(oo, [["__scopeId", "data-v-b7aa491f"]]), no = /* @__PURE__ */ F({
  __name: "HeroClockLegacy",
  setup(j) {
    const f = [
      "clock.weekday.sun",
      "clock.weekday.mon",
      "clock.weekday.tue",
      "clock.weekday.wed",
      "clock.weekday.thu",
      "clock.weekday.fri",
      "clock.weekday.sat"
    ];
    function g(r) {
      return r < 5 ? s("clock.greeting.lateNight") : r < 9 ? s("clock.greeting.morning") : r < 12 ? s("clock.greeting.forenoon") : r < 14 ? s("clock.greeting.noon") : r < 18 ? s("clock.greeting.afternoon") : r < 23 ? s("clock.greeting.evening") : s("clock.greeting.lateNight");
    }
    function m() {
      const r = J.state.timezone;
      if (!r || r === "local") return /* @__PURE__ */ new Date();
      try {
        const h = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: r });
        return new Date(h);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function w() {
      const r = (U) => String(U).padStart(2, "0"), h = m(), I = h.getHours(), N = h.getMinutes(), O = h.getSeconds(), H = h.getFullYear(), _ = h.getMonth() + 1, a = h.getDate(), d = h.getDay(), n = `${r(I)}:${r(N)}`, u = `:${r(O)}`, l = g(I), x = s(f[d]), q = s("clock.datePattern", {
        year: H,
        month: _,
        day: a,
        week: x
      });
      ge.updateTime(n, u, l, q);
    }
    function k(r) {
      r.preventDefault(), J.open({ clientX: r.clientX, clientY: r.clientY });
    }
    function p() {
      document.hidden ? y && (clearInterval(y), y = null) : (w(), y || (y = setInterval(w, 1e3)));
    }
    let y = null;
    return J.initPreferences(), w(), Y(() => {
      J.initPreferences(), oe(L, () => {
        w();
      }), se.activeId || (w(), y = setInterval(w, 1e3)), document.addEventListener("visibilitychange", p);
    }), oe(
      () => se.activeId,
      (r) => {
        r ? y && (clearInterval(y), y = null) : document.hidden || (w(), y || (y = setInterval(w, 1e3)));
      }
    ), Q(() => {
      y && (clearInterval(y), y = null), document.removeEventListener("visibilitychange", p);
    }), (r, h) => (i(), c("div", {
      class: "hero-clock-vue-container",
      onContextmenu: k
    }, [
      e("p", {
        id: "clock",
        class: "clock",
        style: W({
          fontFamily: t(T).fontFamily,
          color: t(T).colorHex,
          textShadow: t(T).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        ae(o(t(T).timeText), 1),
        e("span", {
          id: "secs",
          style: W({ color: t(T).colorHex })
        }, o(t(T).secsText), 5)
      ], 4),
      e("p", {
        id: "date",
        class: "date",
        style: W({
          color: t(T).dateColor,
          textShadow: t(T).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, o(t(T).dateText), 5)
    ], 32));
  }
}), ao = /* @__PURE__ */ z(no, [["__scopeId", "data-v-84cef62e"]]), io = {
  key: 0,
  class: "home-music-degraded-box"
}, ro = { class: "degraded-badge-row" }, lo = { class: "degraded-status" }, co = { class: "degraded-host-tag" }, uo = { class: "degraded-title-row" }, ho = ["title"], mo = { class: "degraded-track-artist" }, po = ["title"], go = { class: "degraded-progress-bar-wrap" }, yo = { class: "degraded-actions" }, _o = { class: "degraded-time" }, fo = { class: "home-vinyl-box" }, vo = ["title"], wo = ["src", "alt"], ko = { class: "home-music-right" }, bo = ["title"], xo = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, $o = ["title"], Co = { class: "home-music-seek-row" }, So = {
  id: "home-music-cur",
  class: "home-music-time"
}, To = ["value"], Mo = {
  id: "home-music-dur",
  class: "home-music-time"
}, Ao = { class: "home-music-actions" }, Io = ["title"], Do = ["title"], Lo = ["title"], Eo = ["title"], No = /* @__PURE__ */ F({
  __name: "HomeMusicCardLegacy",
  setup(j) {
    Y(() => {
      setTimeout(() => {
        ke();
      }, 200);
    });
    const f = G(() => fe.visible || ve.visible), g = G(() => !b.title || b.title === "点击播放" ? s("home.music.defaultTitle") : b.title), m = G(() => !b.artist || b.artist === "作者" ? s("home.music.defaultArtist") : b.artist), w = G(() => b.mode === "shuffle" ? "🔀" : b.mode === "one" ? "🔂" : "🔁");
    function k(y) {
      const r = y.target, h = Number(r.value);
      R.seek(h);
    }
    function p() {
      R.update({ coverUrl: "" });
    }
    return (y, r) => (i(), c("div", {
      id: "home-music-player-view",
      class: E(["home-music-player-view", { "is-degraded": f.value }])
    }, [
      f.value ? (i(), c("div", io, [
        e("div", ro, [
          r[6] || (r[6] = e("span", { class: "degraded-icon" }, "🎧", -1)),
          e("strong", lo, o(t(s)("home.music.backgroundListening")), 1),
          e("span", co, o(t(s)("home.music.workspaceReady")), 1)
        ]),
        e("div", uo, [
          e("h3", {
            class: "degraded-track-title",
            title: g.value
          }, o(g.value || t(s)("home.music.standby")), 9, ho),
          e("p", mo, o(m.value), 1),
          e("p", {
            class: "home-music-current-lyric",
            title: t(b).currentLyric || ""
          }, o(t(b).currentLyric || "暂无歌词"), 9, po)
        ]),
        e("div", go, [
          e("div", {
            class: "degraded-progress-bar-fill",
            style: W({ width: t(b).progressPercent + "%" })
          }, null, 4)
        ]),
        e("div", yo, [
          e("button", {
            type: "button",
            class: "degraded-btn",
            onClick: r[0] || (r[0] = (h) => t(R).togglePlay())
          }, o(t(b).playing ? t(s)("home.music.pause") : t(s)("home.music.play")), 1),
          e("span", _o, o(t(b).formattedCurrent) + " / " + o(t(b).formattedDuration), 1)
        ])
      ])) : (i(), c(D, { key: 1 }, [
        e("div", fo, [
          e("div", {
            id: "home-vinyl-needle",
            class: E(["home-vinyl-needle", { playing: t(b).playing }])
          }, [...r[7] || (r[7] = [
            ce('<svg viewBox="0 0 32 52" fill="none" data-v-413ab1e2><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-413ab1e2></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-413ab1e2></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-413ab1e2></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-413ab1e2></rect></svg>', 1)
          ])], 2),
          e("div", {
            id: "home-vinyl-disc",
            class: E(["home-vinyl-disc", { playing: t(b).playing }]),
            title: t(s)("home.music.togglePlay"),
            onClick: r[1] || (r[1] = (h) => t(R).togglePlay())
          }, [
            t(b).coverUrl ? (i(), c("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: t(b).coverUrl,
              alt: t(s)("home.music.coverAlt"),
              onError: p
            }, null, 40, wo)) : C("", !0),
            r[8] || (r[8] = e("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, vo)
        ]),
        e("div", ko, [
          e("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: g.value
          }, o(g.value), 9, bo),
          e("p", xo, o(m.value), 1),
          e("p", {
            class: "home-music-current-lyric",
            title: t(b).currentLyric || ""
          }, o(t(b).currentLyric || "暂无歌词"), 9, $o),
          e("div", Co, [
            e("span", So, o(t(b).formattedCurrent), 1),
            e("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: t(b).progressPercent,
              onInput: k
            }, null, 40, To),
            e("span", Mo, o(t(b).formattedDuration), 1)
          ]),
          e("div", Ao, [
            e("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.prevTrack"),
              onClick: r[2] || (r[2] = (h) => t(R).prev())
            }, " ⏮ ", 8, Io),
            e("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: t(s)("home.music.togglePlay"),
              onClick: r[3] || (r[3] = (h) => t(R).togglePlay())
            }, o(t(b).playing ? "⏸" : "▶"), 9, Do),
            e("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.nextTrack"),
              onClick: r[4] || (r[4] = (h) => t(R).next())
            }, " ⏭ ", 8, Lo),
            e("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.playMode"),
              onClick: r[5] || (r[5] = (h) => t(R).cycleMode())
            }, o(w.value), 9, Eo)
          ])
        ])
      ], 64))
    ], 2));
  }
}), Ho = /* @__PURE__ */ z(No, [["__scopeId", "data-v-413ab1e2"]]), Po = {
  class: "launcher-group launcher-aihot launcher-todoist size-large",
  id: "launcher-todoist"
}, Wo = { class: "card-head aihot-home-head" }, Oo = { class: "title" }, Ro = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, Bo = {
  key: 0,
  class: "muted small"
}, Go = {
  key: 1,
  class: "notice small"
}, Fo = {
  key: 2,
  class: "muted small aihot-home-empty"
}, jo = {
  key: 3,
  class: "aihot-home-rich-list"
}, Ko = ["href", "title", "onClick"], Vo = { class: "aihot-home-rich-main" }, Yo = { class: "aihot-home-rich-title" }, zo = {
  key: 0,
  class: "aihot-home-rich-summary"
}, qo = { class: "aihot-home-rich-meta" }, Uo = { class: "aihot-home-rich-meta-left" }, Xo = {
  key: 0,
  class: "aihot-home-rich-tag"
}, Zo = { class: "aihot-home-rich-source" }, Jo = { class: "aihot-home-rich-time" }, Qo = 6, es = /* @__PURE__ */ F({
  __name: "LauncherAiHotCardLegacy",
  setup(j) {
    const f = {
      "ai-models": "aihot.card.cat.models",
      "ai-products": "aihot.card.cat.products",
      industry: "aihot.card.cat.industry",
      paper: "aihot.card.cat.paper",
      tip: "aihot.card.cat.tip",
      code: "aihot.card.cat.code",
      hardware: "aihot.card.cat.hardware",
      robot: "aihot.card.cat.robot"
    }, g = $([]), m = $(0), w = $(!0), k = $("");
    function p(a) {
      return L.value === "en" && a.originalTitle ? a.originalTitle : a.title;
    }
    function y(a) {
      const d = a.source?.name || a.sourceName || "AI HOT";
      return L.value === "en" && d.includes("：") ? d.split("：")[0].trim() : d;
    }
    function r(a) {
      if (!a.category) return "";
      const d = f[a.category];
      if (d)
        try {
          return s(d);
        } catch {
        }
      return a.category;
    }
    const h = G(() => L.value !== "en" ? g.value : [...g.value].sort((a, d) => {
      const n = !!(a.originalTitle && /[a-zA-Z]{3,}/.test(a.originalTitle)), u = !!(d.originalTitle && /[a-zA-Z]{3,}/.test(d.originalTitle));
      return n && !u ? -1 : !n && u ? 1 : 0;
    }));
    function I(a) {
      const d = a.publishedAt || a.published || "";
      if (!d) return L.value === "en" ? "Latest" : "最新";
      const n = Number(d), u = Number.isFinite(n) && n > 0 ? new Date(n > 1e12 ? n : n * 1e3) : new Date(d);
      if (isNaN(u.getTime())) return String(d).slice(0, 16) || (L.value === "en" ? "Latest" : "最新");
      const l = (de) => String(de).padStart(2, "0"), x = u.getFullYear(), q = l(u.getMonth() + 1), U = l(u.getDate()), ee = l(u.getHours()), te = l(u.getMinutes());
      return `${x}-${q}-${U} ${ee}:${te}`;
    }
    const N = [
      {
        id: "fb-1",
        title: "DeepSeek 发布新一代推理与开源模型架构，算力能效与推理表现获全球瞩目",
        originalTitle: "DeepSeek Unveils Next-Generation Open Reasoning Architecture",
        summary: "新一代模型在长文本理解、复杂数学推导与代码生成领域实现大幅跃升，全面革新开源生态格局与部署成本。",
        category: "ai-models",
        sourceName: "AI Research",
        publishedAt: new Date(Date.now() - 36e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-2",
        title: "Anthropic 正式推出 Claude 3.7 Sonnet 混合推理模型与交互演进",
        originalTitle: "Anthropic Releases Claude 3.7 Sonnet with Hybrid Reasoning",
        summary: "业界首创结合瞬时直答与长思维链展开模式，兼顾极速响应与深层次逻辑推理，编码能力刷新多项基准。",
        category: "ai-models",
        sourceName: "Anthropic Blog",
        publishedAt: new Date(Date.now() - 72e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-3",
        title: "OpenAI 发布 GPT-4.5 预研与多模态感知前沿技术进展报告",
        originalTitle: "OpenAI Frontier Multimodal & System Progress Technical Brief",
        summary: "更大规模的世界知识储备与常识对齐，进一步缩减幻觉率，带来更自然的上下文情感感知与工具调用精度。",
        category: "industry",
        sourceName: "OpenAI Research",
        publishedAt: new Date(Date.now() - 108e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-4",
        title: "具身智能开源机器人开源框架发布，多模态大模型进入物理现实交互新阶段",
        originalTitle: "End-to-End Embodied AI Framework Advances Dexterous Manipulation",
        summary: "从视觉语言感知到肢体灵巧操作的端到端神经驱动方案，大幅降低机器人动作泛化与仿真学习门槛。",
        category: "robot",
        sourceName: "Robotics Weekly",
        publishedAt: new Date(Date.now() - 144e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-5",
        title: "AI 编程智能体大规模落地开发团队，软件工程流水线迈向全面自动化",
        originalTitle: "Autonomous Coding Agents Reshape Modern Software Engineering Pipelines",
        summary: "代码检索、自动修复测试用例、全景架构审查及一键重构工具已无缝嵌入主流 IDE 与 Git 工作流。",
        category: "code",
        sourceName: "Hacker News",
        publishedAt: new Date(Date.now() - 18e6).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-6",
        title: "多模态大模型芯片与集群能效优化报告：端侧低功耗推理成为新焦点",
        originalTitle: "Edge LLM Acceleration & Speculative Decoding Efficiency Report",
        summary: "混合量化与投机解码技术走向成熟，在普通消费级终端与嵌入式边缘硬件上实现高质量全尺寸模型流畅运行。",
        category: "hardware",
        sourceName: "Semiconductor Insights",
        publishedAt: new Date(Date.now() - 216e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      }
    ];
    function O() {
      const d = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(d) && d.length)
        return d;
      const n = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const u of n)
        try {
          const l = localStorage.getItem(u);
          if (l) {
            const x = JSON.parse(l);
            if (Array.isArray(x) && x.length) return x;
            if (x && Array.isArray(x.items) && x.items.length) return x.items;
          }
        } catch {
        }
      return [];
    }
    async function H(a = !1) {
      if (!a && g.value.length > 0) return;
      const d = O();
      d.length ? (g.value = d, w.value = !1) : g.value.length || (g.value = [...N], w.value = !1);
      try {
        const n = await xe.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (n.length) {
          g.value = n, m.value = 0, k.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(n.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        g.value.length || (g.value = [...N]);
      } finally {
        w.value = !1;
      }
    }
    function _(a, d) {
      if (d.ctrlKey || d.metaKey || d.shiftKey || d.button === 1) return;
      d.preventDefault();
      const n = a.links?.original || a.links?.aihot || a.url || "#";
      be.openArticle(
        {
          id: a.id,
          title: p(a),
          summary: a.summary,
          sourceName: y(a),
          published: I(a),
          url: n
        },
        ""
      );
    }
    return Y(() => {
      H();
    }), (a, d) => (i(), c("section", Po, [
      e("header", Wo, [
        d[0] || (d[0] = e("span", { class: "bar cyan" }, null, -1)),
        e("strong", Oo, o(t(s)("aihot.card.title")), 1)
      ]),
      e("div", Ro, [
        w.value && !h.value.length ? (i(), c("p", Bo, o(t(s)("aihot.card.loading")), 1)) : k.value && !h.value.length ? (i(), c("p", Go, o(k.value), 1)) : h.value.length ? (i(), c("div", jo, [
          (i(!0), c(D, null, B(h.value.slice(m.value, m.value + Qo), (n, u) => (i(), c("a", {
            key: n.id || n.title,
            class: "aihot-home-rich-card",
            href: n.links?.original || n.links?.aihot || n.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${p(n)}
${n.summary || ""}
${t(s)("aihot.card.viewInReader")}`,
            onClick: (l) => _(n, l)
          }, [
            e("span", {
              class: E(["aihot-home-rich-rank", { top: m.value + u < 3 }])
            }, o(m.value + u + 1), 3),
            e("div", Vo, [
              e("h3", Yo, o(p(n)), 1),
              n.summary ? (i(), c("p", zo, o(n.summary), 1)) : C("", !0),
              e("div", qo, [
                e("div", Uo, [
                  r(n) ? (i(), c("span", Xo, o(r(n)), 1)) : C("", !0),
                  e("span", Zo, o(y(n)), 1)
                ]),
                e("time", Jo, o(I(n)), 1)
              ])
            ])
          ], 8, Ko))), 128))
        ])) : (i(), c("p", Fo, o(t(s)("aihot.card.empty")), 1))
      ])
    ]));
  }
}), ts = /* @__PURE__ */ z(es, [["__scopeId", "data-v-af219bc1"]]), os = ["aria-hidden", "inert"], ss = { class: "launcher-sites-actions" }, ns = ["aria-expanded"], as = { class: "launcher-media-stack" }, is = /* @__PURE__ */ F({
  __name: "HomeBookmarksSectionLegacy",
  setup(j) {
    const f = ue(() => import("./BookmarkLauncherDialog-BUJEEOXv.js")), g = $(!1), m = $(!1);
    function w() {
      g.value = !0;
    }
    function k() {
      g.value = !1;
    }
    function p() {
      m.value = !m.value;
    }
    function y() {
      m.value = !1;
    }
    return (r, h) => (i(), c(D, null, [
      e("section", {
        class: E(["launcher-group launcher-sites size-large", { "home-module-hidden": !t(A).showSites }]),
        "aria-hidden": !t(A).showSites,
        inert: !t(A).showSites
      }, [
        e("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: h[0] || (h[0] = P(() => {
          }, ["stop"]))
        }, [
          h[2] || (h[2] = e("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          e("div", ss, [
            e("button", {
              class: E(["launcher-page-launch", { active: m.value }]),
              type: "button",
              title: "分类启动台：分类管理与添加网站",
              "aria-label": "打开分类启动台",
              "aria-expanded": m.value,
              onClick: p
            }, [...h[1] || (h[1] = [
              ce('<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true" data-v-ee986636><rect x="2" y="2" width="5" height="5" rx="1.2" data-v-ee986636></rect><rect x="9" y="2" width="5" height="5" rx="1.2" data-v-ee986636></rect><rect x="2" y="9" width="5" height="5" rx="1.2" data-v-ee986636></rect><rect x="9" y="9" width="5" height="5" rx="1.2" data-v-ee986636></rect></svg>', 1)
            ])], 10, ns),
            e("button", {
              class: "launcher-page-help",
              type: "button",
              title: "使用指南：如何创建文件夹与整理书签",
              "aria-label": "使用指南与技巧",
              onClick: w
            }, " ? ")
          ])
        ], 32),
        K(ye, { "header-target": "#bookmark-board-header" })
      ], 10, os),
      e("div", as, [
        t(A).showHomeNews ? (i(), V(ts, { key: 0 })) : C("", !0)
      ]),
      K($e, {
        open: g.value,
        onClose: k
      }, null, 8, ["open"]),
      m.value ? (i(), V(t(f), {
        key: 0,
        open: m.value,
        onClose: y
      }, null, 8, ["open"])) : C("", !0)
    ], 64));
  }
}), rs = /* @__PURE__ */ z(is, [["__scopeId", "data-v-ee986636"]]), ls = { class: "launcher-inner" }, cs = { class: "launcher-overview" }, ds = ["aria-hidden", "inert", "title"], us = { class: "card-head" }, hs = { id: "wx-title" }, ms = { id: "weather-body" }, ps = { class: "launcher-center" }, gs = {
  class: "hero-clock",
  id: "hero-clock"
}, ys = ["aria-hidden", "inert"], _s = { class: "card-head" }, fs = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, vs = {
  id: "launcher-groups",
  class: "launcher-groups has-sites has-media"
}, Ds = /* @__PURE__ */ F({
  __name: "AppLauncherLegacy",
  setup(j) {
    const f = he({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), g = Object.keys(f);
    function m(k, p) {
      f[k] = typeof p == "number" && Number.isFinite(p) ? Math.max(0, Math.min(80, p)) : 6;
    }
    function w(k, p) {
      if (p === "local")
        for (const y of g) k[y] && m(y, k[y].newValue);
    }
    return Y(() => {
      Ce.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(g).then((k) => {
        for (const p of g) m(p, k[p]);
      }), chrome.storage.onChanged.addListener(w));
    }), Q(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(w);
    }), (k, p) => (i(), c("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: W({
        "--sites-opacity": (100 - f.sitesTransparency) / 100,
        "--weather-opacity": (100 - f.weatherTransparency) / 100,
        "--news-opacity": (100 - f.newsTransparency) / 100,
        "--player-opacity": (100 - f.playerTransparency) / 100
      })
    }, [
      p[3] || (p[3] = e("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      e("div", ls, [
        e("div", cs, [
          e("section", {
            class: E(["launcher-widget launcher-weather", { "home-module-hidden": !t(A).showWeather }]),
            "aria-hidden": !t(A).showWeather,
            inert: !t(A).showWeather,
            "data-home-module": "weather",
            title: t(s)("weather.widgetSwitchTip")
          }, [
            e("header", us, [
              p[1] || (p[1] = e("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              e("h2", hs, o(t(s)("weather.widgetTitle")), 1)
            ]),
            e("div", ms, [
              t(A).showWeather ? (i(), V(Ft, { key: 0 })) : C("", !0)
            ])
          ], 10, ds),
          e("div", ps, [
            e("div", gs, [
              K(so),
              K(ao)
            ]),
            e("form", {
              id: "search",
              class: "search",
              onSubmit: p[0] || (p[0] = P(() => {
              }, ["prevent"]))
            }, [
              K(we)
            ], 32)
          ]),
          e("section", {
            class: E(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !t(A).showHomePlayer }]),
            "aria-hidden": !t(A).showHomePlayer,
            inert: !t(A).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            e("header", _s, [
              p[2] || (p[2] = e("span", { class: "bar music-purple" }, null, -1)),
              e("h2", null, o(t(s)("home.music.player")), 1)
            ]),
            e("div", fs, [
              t(A).showHomePlayer ? (i(), V(Ho, { key: 0 })) : C("", !0)
            ])
          ], 10, ys)
        ]),
        e("div", vs, [
          K(rs)
        ])
      ]),
      p[4] || (p[4] = e("input", {
        id: "background-input",
        type: "file",
        accept: "image/*,video/mp4,video/webm,.gif,.mp4,.webm",
        multiple: "",
        hidden: ""
      }, null, -1))
    ], 4));
  }
});
export {
  Ds as default
};
