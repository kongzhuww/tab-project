import { d as z, b as q, w as ie, o as ee, e as i, f as r, g as A, u as t, t as o, F as W, i as e, k as j, l as I, m as R, y as Y, D as le, q as ce, p as de, v as ue, h as B, x as M, s as D, n as he, J as me, j as K, E as ae, r as pe } from "./vendor-vue-DOKIb4WN.js";
import { c as F, t as s, o as ye, _ as U, i as ge } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { i as X, j as Z, k as _, l as w, m as N, o as L, p as J, q as fe, r as T, u as ve, n as _e } from "./main-DqqsUm3Z.js";
import { n as we } from "./store-BB1cxibH.js";
import "./fullscreen-cards.store-CgLQgcUE.js";
import { f as re, d as ke, e as be, S as xe } from "./drawer-store-DqG4xkyB.js";
import { i as Ce, a as k, h as G } from "./store-B3664ZzS.js";
import { a as $e } from "./store-UelU3czc.js";
import { b as Se } from "./aihot.service-CGMUzs5u.js";
import Te from "./LauncherBookGuideDialog-CzommsHA.js";
import { b as Q } from "./api-client-BN2purJU.js";
import { W as Me } from "./wallpaper.service-ZSwsuQ50.js";
const Ie = {
  key: 0,
  class: "notice"
}, Ae = {
  key: 1,
  class: "muted small"
}, De = {
  key: 2,
  class: "notice"
}, Le = {
  key: 3,
  class: "notice"
}, He = { class: "wx-cur" }, Ee = { class: "wx-emoji" }, Ne = { class: "wx-temp" }, Pe = { class: "wx-sub" }, Oe = { class: "wx-rain" }, We = { class: "wx-hours" }, Be = { class: "hh" }, Fe = { class: "he" }, Re = { class: "ht" }, Ge = { class: "wx-days" }, je = ["open"], Ke = { class: "weather-forecast-head" }, ze = { class: "weather-forecast-city-info" }, Ve = { class: "weather-forecast-icon" }, Ye = { id: "weather-forecast-city-title" }, qe = { class: "small muted" }, Ue = { class: "weather-forecast-actions" }, Xe = ["title"], Ze = ["title"], Je = {
  key: 0,
  class: "weather-metrics-grid"
}, Qe = { class: "weather-metric-item" }, et = { class: "metric-label" }, tt = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, ot = { class: "weather-metric-item" }, st = { class: "metric-label" }, nt = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, it = { class: "weather-metric-item" }, at = { class: "metric-label" }, rt = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, lt = { class: "weather-metric-item" }, ct = { class: "metric-label" }, dt = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, ut = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, ht = { class: "day-date-col" }, mt = { class: "day-name" }, pt = { class: "day-date small muted" }, yt = { class: "day-weather-col" }, gt = { class: "day-emoji" }, ft = { class: "day-cond" }, vt = { class: "day-rain-col" }, _t = {
  key: 0,
  class: "rain-tag"
}, wt = {
  key: 1,
  class: "rain-tag empty"
}, kt = { class: "day-temp-bar-col" }, bt = { class: "low-temp" }, xt = { class: "temp-track" }, Ct = { class: "high-temp" }, $t = { class: "weather-location-head" }, St = { class: "weather-location-title-row" }, Tt = { class: "weather-location-title" }, Mt = ["title"], It = { class: "weather-input-wrapper" }, At = ["placeholder"], Dt = ["title"], Lt = {
  type: "submit",
  class: "weather-location-submit"
}, Ht = { key: 0 }, Et = { class: "weather-section-subtitle" }, Nt = {
  key: 0,
  class: "weather-location-suggestions"
}, Pt = ["onClick"], Ot = { class: "weather-suggestion-name" }, Wt = { class: "weather-suggestion-sub" }, Bt = {
  key: 1,
  class: "weather-suggestion-empty"
}, Ft = { key: 1 }, Rt = { class: "weather-section-subtitle" }, Gt = { class: "weather-quick-chips-grid" }, jt = ["onClick"], Kt = /* @__PURE__ */ z({
  __name: "WeatherWidgetLegacy",
  setup(V) {
    const S = M(() => ({
      fontFamily: w.side.fontFamily,
      ...w.side.isCustomColor ? { color: w.side.colorHex } : {}
    })), C = D(!1), v = D({ x: 0, y: 0 }), g = D(""), x = D(null), $ = D(null), f = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], n = M(() => {
      const d = g.value.trim();
      return d ? Z.filterCities(d, 6) : [];
    });
    function a(d) {
      const te = d?.clientX ?? window.innerWidth / 2 - 140, oe = d?.clientY ?? window.innerHeight / 2 - 320 / 2, se = Math.max(12, Math.min(window.innerWidth - 280 - 12, te)), ne = Math.max(12, Math.min(window.innerHeight - 320 - 12, oe));
      v.value = { x: se, y: ne }, C.value = !0, g.value = "", he(() => {
        $.value?.focus();
      });
    }
    function b() {
      C.value = !1, g.value = "";
    }
    async function H(d) {
      const y = d.trim();
      y && (b(), await Z.changeCity(y));
    }
    function P() {
      const d = g.value.trim();
      d && H(d);
    }
    function O(d) {
      if (!C.value) return;
      const y = d.target;
      x.value && !x.value.contains(y) && b();
    }
    function m(d) {
      C.value && d.key === "Escape" && (d.preventDefault(), b());
    }
    q(() => {
      X.setRefreshAction(() => {
        Z.loadWeather();
      }), X.setChangeLocationAction((d) => {
        a(d);
      }), Z.loadWeather(), ie(F, () => {
        Z.reformatCurrentWeather();
      }), window.addEventListener("pointerdown", O, !0), window.addEventListener("keydown", m, !0);
    }), ee(() => {
      window.removeEventListener("pointerdown", O, !0), window.removeEventListener("keydown", m, !0);
    });
    function u(d) {
      d.target?.closest("a, button, input, .weather-location-context-menu") || X.openForecastModal();
    }
    function c(d) {
      d.preventDefault(), a(d);
    }
    function p() {
      X.closeForecastModal();
    }
    function h(d) {
      d.target?.id === "weather-forecast-dialog" && p();
    }
    return (d, y) => (i(), r("div", {
      class: "weather-widget-container",
      style: A(S.value),
      onClick: u,
      onContextmenu: c
    }, [
      t(_).state === "unconfigured" ? (i(), r("p", Ie, o(t(s)("weather.noCitySet")), 1)) : t(_).state === "loading" ? (i(), r("p", Ae, o(t(s)("common.loading")), 1)) : t(_).state === "not_found" ? (i(), r("p", De, o(t(s)("weather.cityNotFound", { city: t(_).city })), 1)) : t(_).state === "error" ? (i(), r("p", Le, o(t(_).errorMessage || t(s)("weather.loadFailed")), 1)) : t(_).state === "ready" && t(_).data ? (i(), r(W, { key: 4 }, [
        e("div", He, [
          e("span", Ee, o(t(_).data.currentEmoji), 1),
          e("span", Ne, o(t(_).data.currentTemp) + "°", 1)
        ]),
        e("p", Pe, o(t(_).data.subText), 1),
        e("p", Oe, o(t(_).data.rainText), 1),
        e("div", We, [
          (i(!0), r(W, null, j(t(_).data.hours, (l, E) => (i(), r("div", {
            key: E,
            class: "wx-h"
          }, [
            e("span", Be, o(l.time), 1),
            e("span", Fe, o(l.emoji), 1),
            e("span", Re, o(l.temp) + "°", 1)
          ]))), 128))
        ]),
        e("div", Ge, [
          (i(!0), r(W, null, j(t(_).data.days, (l, E) => (i(), r("span", { key: E }, o(l.label) + " " + o(l.emoji) + " " + o(l.tempRange), 1))), 128))
        ])
      ], 64)) : I("", !0),
      e("dialog", {
        id: "weather-forecast-dialog",
        class: "weather-forecast-dialog",
        open: t(_).forecastModalOpen,
        onClick: h
      }, [
        e("div", {
          class: "weather-forecast-shell",
          onClick: y[1] || (y[1] = R(() => {
          }, ["stop"]))
        }, [
          e("header", Ke, [
            e("div", ze, [
              e("span", Ve, o(t(_).data?.currentEmoji || "🌤️"), 1),
              e("div", null, [
                e("h3", Ye, o(t(_).city || t(_).data?.cityName || t(s)("weather.forecastTitle")), 1),
                e("p", qe, o(t(_).data?.subText || t(s)("weather.forecastSub")), 1)
              ])
            ]),
            e("div", Ue, [
              e("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: t(s)("weather.refreshTitle"),
                onClick: y[0] || (y[0] = (l) => t(X).refresh())
              }, o(t(s)("weather.refresh")), 9, Xe),
              e("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: t(s)("common.close"),
                onClick: p
              }, " ✕ ", 8, Ze)
            ])
          ]),
          t(_).detailInfo ? (i(), r("div", Je, [
            e("div", Qe, [
              e("span", et, o(t(s)("weather.metric.humidity")), 1),
              e("span", tt, o(t(_).detailInfo.humidity || "50%"), 1)
            ]),
            e("div", ot, [
              e("span", st, o(t(s)("weather.metric.wind")), 1),
              e("span", nt, o(t(_).detailInfo.wind || (t(F) === "en" ? "Breeze" : "微风")), 1)
            ]),
            e("div", it, [
              e("span", at, o(t(s)("weather.metric.uv")), 1),
              e("span", rt, o(t(_).detailInfo.uvIndex || (t(F) === "en" ? "Moderate" : "中等")), 1)
            ]),
            e("div", lt, [
              e("span", ct, o(t(s)("weather.metric.aqi")), 1),
              e("span", dt, o(t(_).detailInfo.airQuality || (t(F) === "en" ? "Good" : "良")), 1)
            ])
          ])) : I("", !0),
          e("div", ut, [
            (i(!0), r(W, null, j(t(_).forecastDays, (l, E) => (i(), r("div", {
              key: E,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              e("div", ht, [
                e("span", mt, o(l.dayName), 1),
                e("span", pt, o(l.date), 1)
              ]),
              e("div", yt, [
                e("span", gt, o(l.emoji), 1),
                e("span", ft, o(l.condition), 1)
              ]),
              e("div", vt, [
                l.rainProb > 0 ? (i(), r("span", _t, "☂️ " + o(l.rainProb) + "%", 1)) : (i(), r("span", wt, o(t(s)("weather.metric.noRain")), 1))
              ]),
              e("div", kt, [
                e("span", bt, o(l.lowTemp) + "°", 1),
                e("div", xt, [
                  e("div", {
                    class: "temp-range-fill",
                    style: A({
                      left: `${Math.max(0, Math.min(100, (l.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (l.highTemp - l.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                e("span", Ct, o(l.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, je),
      (i(), Y(le, { to: "body" }, [
        C.value ? (i(), r("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: x,
          class: "weather-location-context-menu",
          style: A({ left: `${v.value.x}px`, top: `${v.value.y}px` }),
          onClick: y[5] || (y[5] = R(() => {
          }, ["stop"])),
          onContextmenu: y[6] || (y[6] = R(() => {
          }, ["prevent"]))
        }, [
          e("div", $t, [
            e("div", St, [
              e("span", Tt, o(t(s)("weather.menu.changeLocation")), 1),
              e("span", {
                class: "weather-location-curr-badge",
                title: t(_).city
              }, [
                y[7] || (y[7] = e("span", { class: "weather-curr-dot" }, null, -1)),
                ce(" " + o(t(_).city || t(s)("weather.menu.unset")), 1)
              ], 8, Mt)
            ])
          ]),
          e("form", {
            class: "weather-location-form",
            onSubmit: R(P, ["prevent"])
          }, [
            e("div", It, [
              y[8] || (y[8] = e("span", { class: "weather-input-icon" }, "🔍", -1)),
              de(e("input", {
                ref_key: "inputRef",
                ref: $,
                class: "weather-location-input",
                placeholder: t(s)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": y[2] || (y[2] = (l) => g.value = l),
                onKeydown: y[3] || (y[3] = (l) => t(ye)(l, P)),
                autocomplete: "off"
              }, null, 40, At), [
                [ue, g.value]
              ]),
              g.value ? (i(), r("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: y[4] || (y[4] = (l) => g.value = ""),
                title: t(s)("weather.menu.clearInput")
              }, "✕", 8, Dt)) : I("", !0)
            ]),
            e("button", Lt, o(t(s)("weather.menu.submit")), 1)
          ], 32),
          g.value.trim() ? (i(), r("div", Ht, [
            e("div", Et, o(t(s)("weather.menu.suggestions")), 1),
            n.value.length ? (i(), r("div", Nt, [
              (i(!0), r(W, null, j(n.value, (l) => (i(), r("button", {
                key: l.name + l.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (E) => H(l.name)
              }, [
                e("span", Ot, o(l.name), 1),
                e("span", Wt, o(l.admin), 1)
              ], 8, Pt))), 128))
            ])) : (i(), r("div", Bt, o(t(s)("weather.menu.emptySuggestion")), 1))
          ])) : (i(), r("div", Ft, [
            e("div", Rt, o(t(s)("weather.menu.commonCities")), 1),
            e("div", Gt, [
              (i(), r(W, null, j(f, (l) => e("button", {
                key: l,
                type: "button",
                class: B(["weather-quick-chip", { active: t(_).city === l }]),
                onClick: (E) => H(l)
              }, o(l), 11, jt)), 64))
            ])
          ]))
        ], 36)) : I("", !0)
      ]))
    ], 36));
  }
}), zt = /* @__PURE__ */ U(Kt, [["__scopeId", "data-v-bb78ea68"]]), Vt = ["title"], Yt = ["placeholder"], qt = { class: "motto-content" }, Ut = ["title"], Xt = { class: "motto-menu-header" }, Zt = { class: "dim" }, Jt = { class: "motto-history-label" }, Qt = { class: "motto-history-list" }, eo = {
  key: 0,
  class: "motto-history-empty dim"
}, to = ["onClick"], oo = { class: "motto-item-date" }, so = ["title"], no = ["title", "onClick"], io = /* @__PURE__ */ z({
  __name: "HeroMottoLegacy",
  setup(V) {
    const S = D(!1), C = D(""), v = D(null), g = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function x(m) {
      const u = g[m];
      return u ? s(u) : m;
    }
    const $ = M(() => L.customText ? x(L.customText) : w.greetingText);
    function f() {
      N.closeMenu(), C.value = L.customText || w.greetingText, S.value = !0, he(() => {
        v.value?.focus(), v.value?.select();
      });
    }
    function n() {
      if (!S.value) return;
      S.value = !1;
      const m = C.value.trim();
      N.setCustomMotto(m), m && we.fetch(s("motto.appName"), s("motto.updated", { text: m }));
    }
    function a() {
      S.value = !1;
    }
    function b(m) {
      ge(m) || (m.key === "Enter" ? (m.preventDefault(), n()) : m.key === "Escape" && (m.preventDefault(), a()));
    }
    function H(m) {
      S.value || (m.preventDefault(), m.stopPropagation(), N.stepHistory(m.deltaY > 0 ? 1 : -1));
    }
    function P(m) {
      m.preventDefault(), m.stopPropagation(), N.openMenu(m.clientX, m.clientY);
    }
    function O(m) {
      L.menuOpen && (m.target.closest(".motto-context-menu") || N.closeMenu());
    }
    return q(() => {
      N.init(), window.addEventListener("click", O);
    }), ee(() => {
      window.removeEventListener("click", O);
    }), (m, u) => (i(), r(W, null, [
      e("div", {
        class: "hero-motto-wrapper",
        title: t(s)("motto.hint"),
        onWheel: H,
        onContextmenu: P
      }, [
        S.value ? de((i(), r("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: v,
          "onUpdate:modelValue": u[0] || (u[0] = (c) => C.value = c),
          class: "hero-motto-input",
          type: "text",
          placeholder: t(s)("motto.placeholder"),
          maxlength: "60",
          onBlur: n,
          onKeydown: b
        }, null, 40, Yt)), [
          [ue, C.value]
        ]) : (i(), r("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: A({
            color: t(w).greetColor,
            textShadow: t(w).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: f
        }, [
          e("span", qt, o($.value), 1),
          t(L).history.length > 1 ? (i(), r("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: t(s)("motto.scrollHint")
          }, "⇕", 8, Ut)) : I("", !0)
        ], 4))
      ], 40, Vt),
      (i(), Y(le, { to: "body" }, [
        t(L).menuOpen ? (i(), r("div", {
          key: 0,
          class: "motto-context-menu",
          style: A({ left: `${t(L).menuPos.x}px`, top: `${t(L).menuPos.y}px` }),
          onClick: u[3] || (u[3] = R(() => {
          }, ["stop"])),
          onContextmenu: u[4] || (u[4] = R(() => {
          }, ["prevent"]))
        }, [
          e("div", Xt, [
            e("span", null, o(t(s)("motto.customTitle")), 1),
            e("small", Zt, o(t(s)("motto.recordsCount", { count: t(L).history.length })), 1)
          ]),
          e("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: f
          }, [
            u[5] || (u[5] = e("i", null, "✎", -1)),
            e("span", null, o(t(s)("motto.editCurrent")), 1)
          ]),
          u[8] || (u[8] = e("div", { class: "motto-menu-divider" }, null, -1)),
          e("div", Jt, o(t(s)("motto.historyLabel")), 1),
          e("div", Qt, [
            t(L).history.length ? (i(!0), r(W, { key: 1 }, j(t(L).history, (c) => (i(), r("div", {
              key: c.id,
              class: B(["motto-history-item", { active: t(L).customText === c.text }]),
              onClick: (p) => t(N).selectHistory(c)
            }, [
              e("span", oo, o(c.date), 1),
              e("span", {
                class: "motto-item-text",
                title: x(c.text)
              }, o(x(c.text)), 9, so),
              e("button", {
                type: "button",
                class: "motto-item-del",
                title: t(s)("motto.deleteEntry"),
                onClick: R((p) => t(N).deleteEntry(c.id), ["stop"])
              }, "×", 8, no)
            ], 10, to))), 128)) : (i(), r("div", eo, o(t(s)("motto.historyEmpty")), 1))
          ]),
          u[9] || (u[9] = e("div", { class: "motto-menu-divider" }, null, -1)),
          e("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: u[1] || (u[1] = //@ts-ignore
            (...c) => t(N).resetToSystem && t(N).resetToSystem(...c))
          }, [
            u[6] || (u[6] = e("i", null, "↻", -1)),
            e("span", null, o(t(s)("motto.resetGreeting")), 1)
          ]),
          t(L).history.length ? (i(), r("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: u[2] || (u[2] = //@ts-ignore
            (...c) => t(N).clearHistory && t(N).clearHistory(...c))
          }, [
            u[7] || (u[7] = e("i", null, "🗑", -1)),
            e("span", null, o(t(s)("motto.clearAll")), 1)
          ])) : I("", !0)
        ], 36)) : I("", !0)
      ]))
    ], 64));
  }
}), ao = /* @__PURE__ */ U(io, [["__scopeId", "data-v-b7aa491f"]]), ro = /* @__PURE__ */ z({
  __name: "HeroClockLegacy",
  setup(V) {
    const S = [
      "clock.weekday.sun",
      "clock.weekday.mon",
      "clock.weekday.tue",
      "clock.weekday.wed",
      "clock.weekday.thu",
      "clock.weekday.fri",
      "clock.weekday.sat"
    ];
    function C(n) {
      return n < 5 ? s("clock.greeting.lateNight") : n < 9 ? s("clock.greeting.morning") : n < 12 ? s("clock.greeting.forenoon") : n < 14 ? s("clock.greeting.noon") : n < 18 ? s("clock.greeting.afternoon") : n < 23 ? s("clock.greeting.evening") : s("clock.greeting.lateNight");
    }
    function v() {
      const n = J.state.timezone;
      if (!n || n === "local") return /* @__PURE__ */ new Date();
      try {
        const a = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: n });
        return new Date(a);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function g() {
      const n = (E) => String(E).padStart(2, "0"), a = v(), b = a.getHours(), H = a.getMinutes(), P = a.getSeconds(), O = a.getFullYear(), m = a.getMonth() + 1, u = a.getDate(), c = a.getDay(), p = `${n(b)}:${n(H)}`, h = `:${n(P)}`, d = C(b), y = s(S[c]), l = s("clock.datePattern", {
        year: O,
        month: m,
        day: u,
        week: y
      });
      fe.updateTime(p, h, d, l);
    }
    function x(n) {
      n.preventDefault(), J.open({ clientX: n.clientX, clientY: n.clientY });
    }
    function $() {
      document.hidden ? f && (clearInterval(f), f = null) : (g(), f || (f = setInterval(g, 1e3)));
    }
    let f = null;
    return J.initPreferences(), g(), q(() => {
      J.initPreferences(), ie(F, () => {
        g();
      }), re.activeId || (g(), f = setInterval(g, 1e3)), document.addEventListener("visibilitychange", $);
    }), ie(
      () => re.activeId,
      (n) => {
        n ? f && (clearInterval(f), f = null) : document.hidden || (g(), f || (f = setInterval(g, 1e3)));
      }
    ), ee(() => {
      f && (clearInterval(f), f = null), document.removeEventListener("visibilitychange", $);
    }), (n, a) => (i(), r("div", {
      class: "hero-clock-vue-container",
      onContextmenu: x
    }, [
      e("p", {
        id: "clock",
        class: "clock",
        style: A({
          fontFamily: t(w).fontFamily,
          color: t(w).colorHex,
          textShadow: t(w).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        ce(o(t(w).timeText), 1),
        e("span", {
          id: "secs",
          style: A({ color: t(w).colorHex })
        }, o(t(w).secsText), 5)
      ], 4),
      e("p", {
        id: "date",
        class: "date",
        style: A({
          color: t(w).dateColor,
          textShadow: t(w).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, o(t(w).dateText), 5)
    ], 32));
  }
}), lo = /* @__PURE__ */ U(ro, [["__scopeId", "data-v-84cef62e"]]), co = {
  key: 0,
  class: "home-music-degraded-box"
}, uo = { class: "degraded-badge-row" }, ho = { class: "degraded-status" }, mo = { class: "degraded-host-tag" }, po = { class: "degraded-title-row" }, yo = ["title"], go = { class: "degraded-track-artist" }, fo = ["title"], vo = { class: "degraded-progress-bar-wrap" }, _o = { class: "degraded-actions" }, wo = { class: "degraded-time" }, ko = { class: "home-vinyl-box" }, bo = ["title"], xo = ["src", "alt"], Co = { class: "home-music-right" }, $o = ["title"], So = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, To = ["title"], Mo = { class: "home-music-seek-row" }, Io = {
  id: "home-music-cur",
  class: "home-music-time"
}, Ao = ["value"], Do = {
  id: "home-music-dur",
  class: "home-music-time"
}, Lo = { class: "home-music-actions" }, Ho = ["title"], Eo = ["title"], No = ["title"], Po = ["title"], Oo = /* @__PURE__ */ z({
  __name: "HomeMusicCardLegacy",
  setup(V) {
    const S = M(() => ({
      fontFamily: w.side.fontFamily,
      ...w.side.isCustomColor ? { color: w.side.colorHex } : {}
    }));
    q(() => {
      setTimeout(() => {
        Ce();
      }, 200);
    });
    const C = M(() => ke.visible || be.visible), v = M(() => !k.title || k.title === "点击播放" ? s("home.music.defaultTitle") : k.title), g = M(() => !k.artist || k.artist === "作者" ? s("home.music.defaultArtist") : k.artist), x = M(() => k.mode === "shuffle" ? "🔀" : k.mode === "one" ? "🔂" : "🔁");
    function $(n) {
      const a = n.target, b = Number(a.value);
      G.seek(b);
    }
    function f() {
      G.update({ coverUrl: "" });
    }
    return (n, a) => (i(), r("div", {
      id: "home-music-player-view",
      class: B(["home-music-player-view", { "is-degraded": C.value }]),
      style: A(S.value)
    }, [
      C.value ? (i(), r("div", co, [
        e("div", uo, [
          a[6] || (a[6] = e("span", { class: "degraded-icon" }, "🎧", -1)),
          e("strong", ho, o(t(s)("home.music.backgroundListening")), 1),
          e("span", mo, o(t(s)("home.music.workspaceReady")), 1)
        ]),
        e("div", po, [
          e("h3", {
            class: "degraded-track-title",
            title: v.value
          }, o(v.value || t(s)("home.music.standby")), 9, yo),
          e("p", go, o(g.value), 1),
          e("p", {
            class: "home-music-current-lyric",
            title: t(k).currentLyric || ""
          }, o(t(k).currentLyric || "暂无歌词"), 9, fo)
        ]),
        e("div", vo, [
          e("div", {
            class: "degraded-progress-bar-fill",
            style: A({ width: t(k).progressPercent + "%" })
          }, null, 4)
        ]),
        e("div", _o, [
          e("button", {
            type: "button",
            class: "degraded-btn",
            onClick: a[0] || (a[0] = (b) => t(G).togglePlay())
          }, o(t(k).playing ? t(s)("home.music.pause") : t(s)("home.music.play")), 1),
          e("span", wo, o(t(k).formattedCurrent) + " / " + o(t(k).formattedDuration), 1)
        ])
      ])) : (i(), r(W, { key: 1 }, [
        e("div", ko, [
          e("div", {
            id: "home-vinyl-needle",
            class: B(["home-vinyl-needle", { playing: t(k).playing }])
          }, [...a[7] || (a[7] = [
            me('<svg viewBox="0 0 32 52" fill="none" data-v-9720050c><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-9720050c></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-9720050c></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-9720050c></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-9720050c></rect></svg>', 1)
          ])], 2),
          e("div", {
            id: "home-vinyl-disc",
            class: B(["home-vinyl-disc", { playing: t(k).playing }]),
            title: t(s)("home.music.togglePlay"),
            onClick: a[1] || (a[1] = (b) => t(G).togglePlay())
          }, [
            t(k).coverUrl ? (i(), r("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: t(k).coverUrl,
              alt: t(s)("home.music.coverAlt"),
              onError: f
            }, null, 40, xo)) : I("", !0),
            a[8] || (a[8] = e("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, bo)
        ]),
        e("div", Co, [
          e("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: v.value
          }, o(v.value), 9, $o),
          e("p", So, o(g.value), 1),
          e("p", {
            class: "home-music-current-lyric",
            title: t(k).currentLyric || ""
          }, o(t(k).currentLyric || "暂无歌词"), 9, To),
          e("div", Mo, [
            e("span", Io, o(t(k).formattedCurrent), 1),
            e("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: t(k).progressPercent,
              onInput: $
            }, null, 40, Ao),
            e("span", Do, o(t(k).formattedDuration), 1)
          ]),
          e("div", Lo, [
            e("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.prevTrack"),
              onClick: a[2] || (a[2] = (b) => t(G).prev())
            }, " ⏮ ", 8, Ho),
            e("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: t(s)("home.music.togglePlay"),
              onClick: a[3] || (a[3] = (b) => t(G).togglePlay())
            }, o(t(k).playing ? "⏸" : "▶"), 9, Eo),
            e("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.nextTrack"),
              onClick: a[4] || (a[4] = (b) => t(G).next())
            }, " ⏭ ", 8, No),
            e("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: t(s)("home.music.playMode"),
              onClick: a[5] || (a[5] = (b) => t(G).cycleMode())
            }, o(x.value), 9, Po)
          ])
        ])
      ], 64))
    ], 6));
  }
}), Wo = /* @__PURE__ */ U(Oo, [["__scopeId", "data-v-9720050c"]]), Bo = { class: "card-head aihot-home-head" }, Fo = { class: "title" }, Ro = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, Go = {
  key: 0,
  class: "muted small"
}, jo = {
  key: 1,
  class: "notice small"
}, Ko = {
  key: 2,
  class: "muted small aihot-home-empty"
}, zo = {
  key: 3,
  class: "aihot-home-rich-list"
}, Vo = ["href", "title", "onClick"], Yo = { class: "aihot-home-rich-main" }, qo = { class: "aihot-home-rich-title" }, Uo = {
  key: 0,
  class: "aihot-home-rich-summary"
}, Xo = { class: "aihot-home-rich-meta" }, Zo = { class: "aihot-home-rich-meta-left" }, Jo = {
  key: 0,
  class: "aihot-home-rich-tag"
}, Qo = { class: "aihot-home-rich-source" }, es = { class: "aihot-home-rich-time" }, ts = 6, os = /* @__PURE__ */ z({
  __name: "LauncherAiHotCardLegacy",
  setup(V) {
    const S = M(() => ({
      fontFamily: w.bottom.fontFamily,
      ...w.bottom.isCustomColor ? { color: w.bottom.colorHex } : {}
    })), C = {
      "ai-models": "aihot.card.cat.models",
      "ai-products": "aihot.card.cat.products",
      industry: "aihot.card.cat.industry",
      paper: "aihot.card.cat.paper",
      tip: "aihot.card.cat.tip",
      code: "aihot.card.cat.code",
      hardware: "aihot.card.cat.hardware",
      robot: "aihot.card.cat.robot"
    }, v = D([]), g = D(0), x = D(!0), $ = D("");
    function f(c) {
      return F.value === "en" && c.originalTitle ? c.originalTitle : c.title;
    }
    function n(c) {
      const p = c.source?.name || c.sourceName || "AI HOT";
      return F.value === "en" && p.includes("：") ? p.split("：")[0].trim() : p;
    }
    function a(c) {
      if (!c.category) return "";
      const p = C[c.category];
      if (p)
        try {
          return s(p);
        } catch {
        }
      return c.category;
    }
    const b = M(() => F.value !== "en" ? v.value : [...v.value].sort((c, p) => {
      const h = !!(c.originalTitle && /[a-zA-Z]{3,}/.test(c.originalTitle)), d = !!(p.originalTitle && /[a-zA-Z]{3,}/.test(p.originalTitle));
      return h && !d ? -1 : !h && d ? 1 : 0;
    }));
    function H(c) {
      const p = c.publishedAt || c.published || "";
      if (!p) return F.value === "en" ? "Latest" : "最新";
      const h = Number(p), d = Number.isFinite(h) && h > 0 ? new Date(h > 1e12 ? h : h * 1e3) : new Date(p);
      if (isNaN(d.getTime())) return String(p).slice(0, 16) || (F.value === "en" ? "Latest" : "最新");
      const y = (ne) => String(ne).padStart(2, "0"), l = d.getFullYear(), E = y(d.getMonth() + 1), te = y(d.getDate()), oe = y(d.getHours()), se = y(d.getMinutes());
      return `${l}-${E}-${te} ${oe}:${se}`;
    }
    const P = [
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
      const p = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(p) && p.length)
        return p;
      const h = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const d of h)
        try {
          const y = localStorage.getItem(d);
          if (y) {
            const l = JSON.parse(y);
            if (Array.isArray(l) && l.length) return l;
            if (l && Array.isArray(l.items) && l.items.length) return l.items;
          }
        } catch {
        }
      return [];
    }
    async function m(c = !1) {
      if (!c && v.value.length > 0) return;
      const p = O();
      p.length ? (v.value = p, x.value = !1) : v.value.length || (v.value = [...P], x.value = !1);
      try {
        const h = await Se.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (h.length) {
          v.value = h, g.value = 0, $.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(h.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        v.value.length || (v.value = [...P]);
      } finally {
        x.value = !1;
      }
    }
    function u(c, p) {
      if (p.ctrlKey || p.metaKey || p.shiftKey || p.button === 1) return;
      p.preventDefault();
      const h = c.links?.original || c.links?.aihot || c.url || "#";
      $e.openArticle(
        {
          id: c.id,
          title: f(c),
          summary: c.summary,
          sourceName: n(c),
          published: H(c),
          url: h
        },
        ""
      );
    }
    return q(() => {
      m();
    }), (c, p) => (i(), r("section", {
      class: "launcher-group launcher-aihot launcher-todoist size-large",
      id: "launcher-todoist",
      style: A(S.value)
    }, [
      e("header", Bo, [
        p[0] || (p[0] = e("span", { class: "bar cyan" }, null, -1)),
        e("strong", Fo, o(t(s)("aihot.card.title")), 1)
      ]),
      e("div", Ro, [
        x.value && !b.value.length ? (i(), r("p", Go, o(t(s)("aihot.card.loading")), 1)) : $.value && !b.value.length ? (i(), r("p", jo, o($.value), 1)) : b.value.length ? (i(), r("div", zo, [
          (i(!0), r(W, null, j(b.value.slice(g.value, g.value + ts), (h, d) => (i(), r("a", {
            key: h.id || h.title,
            class: "aihot-home-rich-card",
            href: h.links?.original || h.links?.aihot || h.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${f(h)}
${h.summary || ""}
${t(s)("aihot.card.viewInReader")}`,
            onClick: (y) => u(h, y)
          }, [
            e("span", {
              class: B(["aihot-home-rich-rank", { top: g.value + d < 3 }])
            }, o(g.value + d + 1), 3),
            e("div", Yo, [
              e("h3", qo, o(f(h)), 1),
              h.summary ? (i(), r("p", Uo, o(h.summary), 1)) : I("", !0),
              e("div", Xo, [
                e("div", Zo, [
                  a(h) ? (i(), r("span", Jo, o(a(h)), 1)) : I("", !0),
                  e("span", Qo, o(n(h)), 1)
                ]),
                e("time", es, o(H(h)), 1)
              ])
            ])
          ], 8, Vo))), 128))
        ])) : (i(), r("p", Ko, o(t(s)("aihot.card.empty")), 1))
      ])
    ], 4));
  }
}), ss = /* @__PURE__ */ U(os, [["__scopeId", "data-v-19f5a361"]]), ns = ["aria-hidden", "inert"], is = { class: "launcher-sites-actions" }, as = ["aria-expanded"], rs = /* @__PURE__ */ z({
  __name: "HomeBookmarksSectionLegacy",
  setup(V) {
    const S = ae(() => import("./BookmarkLauncherDialog-DqevMJHE.js")), C = ae(() => import("./HomeTodoistCard-CbqfMWZS.js")), v = M(() => Q.isInstalled("daily-aihot") && T.showHomeNews), g = M(() => Q.isInstalled("todoist") && T.showTodo), x = M(
      () => _e(T.bottomOrder).filter((m) => m === "sites" ? T.showSites : m === "media" ? v.value : g.value)
    );
    function $(m) {
      if (x.value.length < 2) return {};
      const u = x.value.indexOf(m) + 1;
      return u <= 0 ? {} : { gridColumn: String(u), gridRow: "1" };
    }
    const f = M(() => ({
      fontFamily: w.bottom.fontFamily,
      ...w.bottom.isCustomColor ? { color: w.bottom.colorHex } : {},
      ...$("sites")
    })), n = D(!1), a = D(!1);
    function b() {
      n.value = !0;
    }
    function H() {
      n.value = !1;
    }
    function P() {
      a.value = !a.value;
    }
    function O() {
      a.value = !1;
    }
    return (m, u) => (i(), r(W, null, [
      e("section", {
        class: B(["launcher-group launcher-sites size-large", { "home-module-hidden": !t(T).showSites }]),
        style: A(f.value),
        "aria-hidden": !t(T).showSites,
        inert: !t(T).showSites
      }, [
        e("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: u[0] || (u[0] = R(() => {
          }, ["stop"]))
        }, [
          u[2] || (u[2] = e("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          e("div", is, [
            e("button", {
              class: B(["launcher-page-launch", { active: a.value }]),
              type: "button",
              title: "分类启动台：分类管理与添加网站",
              "aria-label": "打开分类启动台",
              "aria-expanded": a.value,
              onClick: P
            }, [...u[1] || (u[1] = [
              me('<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true" data-v-99fcc556><rect x="2" y="2" width="5" height="5" rx="1.2" data-v-99fcc556></rect><rect x="9" y="2" width="5" height="5" rx="1.2" data-v-99fcc556></rect><rect x="2" y="9" width="5" height="5" rx="1.2" data-v-99fcc556></rect><rect x="9" y="9" width="5" height="5" rx="1.2" data-v-99fcc556></rect></svg>', 1)
            ])], 10, as),
            e("button", {
              class: "launcher-page-help",
              type: "button",
              title: "使用指南：如何创建文件夹与整理书签",
              "aria-label": "使用指南与技巧",
              onClick: b
            }, " ? ")
          ])
        ], 32),
        K(ve, { "header-target": "#bookmark-board-header" })
      ], 14, ns),
      v.value ? (i(), r("div", {
        key: 0,
        class: "launcher-media-stack",
        style: A($("media"))
      }, [
        K(ss)
      ], 4)) : I("", !0),
      g.value ? (i(), Y(t(C), {
        key: 1,
        style: A($("todo"))
      }, null, 8, ["style"])) : I("", !0),
      K(Te, {
        open: n.value,
        onClose: H
      }, null, 8, ["open"]),
      a.value ? (i(), Y(t(S), {
        key: 2,
        open: a.value,
        onClose: O
      }, null, 8, ["open"])) : I("", !0)
    ], 64));
  }
}), ls = /* @__PURE__ */ U(rs, [["__scopeId", "data-v-99fcc556"]]), cs = { class: "launcher-inner" }, ds = { class: "launcher-overview" }, us = ["aria-hidden", "inert", "title"], hs = { class: "card-head" }, ms = { id: "wx-title" }, ps = { id: "weather-body" }, ys = { class: "launcher-center" }, gs = {
  class: "hero-clock",
  id: "hero-clock"
}, fs = ["aria-hidden", "inert"], vs = { class: "card-head" }, _s = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, Ls = /* @__PURE__ */ z({
  __name: "AppLauncherLegacy",
  setup(V) {
    const S = M(() => Q.isInstalled("daily-aihot") && T.showHomeNews), C = M(() => Q.isInstalled("todoist") && T.showTodo), v = pe({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), g = Object.keys(v);
    function x(f, n) {
      v[f] = typeof n == "number" && Number.isFinite(n) ? Math.max(0, Math.min(80, n)) : 6;
    }
    function $(f, n) {
      if (n === "local")
        for (const a of g) f[a] && x(a, f[a].newValue);
    }
    return q(() => {
      Me.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(g).then((f) => {
        for (const n of g) x(n, f[n]);
      }), chrome.storage.onChanged.addListener($));
    }), ee(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener($);
    }), (f, n) => (i(), r("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: A({
        "--sites-opacity": (100 - v.sitesTransparency) / 100,
        "--weather-opacity": (100 - v.weatherTransparency) / 100,
        "--news-opacity": (100 - v.newsTransparency) / 100,
        "--player-opacity": (100 - v.playerTransparency) / 100
      })
    }, [
      n[3] || (n[3] = e("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      e("div", cs, [
        e("div", ds, [
          e("section", {
            class: B(["launcher-widget launcher-weather", { "home-module-hidden": !t(T).showWeather }]),
            "aria-hidden": !t(T).showWeather,
            inert: !t(T).showWeather,
            "data-home-module": "weather",
            title: t(s)("weather.widgetSwitchTip")
          }, [
            e("header", hs, [
              n[1] || (n[1] = e("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              e("h2", ms, o(t(s)("weather.widgetTitle")), 1)
            ]),
            e("div", ps, [
              t(T).showWeather ? (i(), Y(zt, { key: 0 })) : I("", !0)
            ])
          ], 10, us),
          e("div", ys, [
            e("div", gs, [
              K(ao),
              K(lo)
            ]),
            e("form", {
              id: "search",
              class: "search",
              onSubmit: n[0] || (n[0] = R(() => {
              }, ["prevent"]))
            }, [
              K(xe)
            ], 32)
          ]),
          e("section", {
            class: B(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !t(T).showHomePlayer }]),
            "aria-hidden": !t(T).showHomePlayer,
            inert: !t(T).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            e("header", vs, [
              n[2] || (n[2] = e("span", { class: "bar music-purple" }, null, -1)),
              e("h2", null, o(t(s)("home.music.player")), 1)
            ]),
            e("div", _s, [
              t(T).showHomePlayer ? (i(), Y(Wo, { key: 0 })) : I("", !0)
            ])
          ], 10, fs)
        ]),
        e("div", {
          id: "launcher-groups",
          class: B(["launcher-groups", {
            "has-sites": t(T).showSites,
            "has-media": S.value,
            "has-todo": C.value
          }])
        }, [
          K(ls)
        ], 2)
      ]),
      n[4] || (n[4] = e("input", {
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
  Ls as default
};
