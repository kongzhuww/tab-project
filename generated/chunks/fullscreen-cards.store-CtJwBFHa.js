import { f as t, g as a, N as d, O as v } from "./drawer-store-6dYO6tLY.js";
import { g as u, x as r, w as g } from "./api-client-CwOtWpkb.js";
const i = ["todoist", "card-github", "daily-aihot", "daily-bilibili", "multica"];
let c = null;
function I() {
  if (c) return;
  const e = document.querySelector("#hero-background-media video");
  e && !e.paused && (c = e, e.pause());
}
function p() {
  const e = c;
  c = null, e?.isConnected && e.play().catch(() => {
  });
}
const f = {
  get activeId() {
    return t.activeId;
  },
  enter(e) {
    if (!i.includes(e)) return;
    const n = u(e);
    if (n?.lifecycle.canOpen && !n.lifecycle.canOpen()) return;
    t.activeId && r(t.activeId), n && r(e), I();
    try {
      sessionStorage.setItem(d, e);
    } catch {
    }
    t.activeId = e, a(t.activeId), e === "daily-bilibili" && window.LogicWeaverBiliFavorites?.loadOrganizer?.();
  },
  exit() {
    if (!t.activeId) {
      a(null);
      return;
    }
    const e = t.activeId;
    r(t.activeId), typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), t.activeId = null;
    try {
      sessionStorage.removeItem(d);
    } catch {
    }
    a(null), g.releaseFocus(e), p();
  },
  cycle() {
    const e = t.activeId, n = i.indexOf(e);
    for (let o = 1; o <= i.length; o++) {
      const l = i[(n + o) % i.length], s = u(l);
      if (!s?.lifecycle.canOpen || s.lifecycle.canOpen()) {
        this.enter(l);
        return;
      }
    }
  }
};
v({ enter: (e) => f.enter(e), exit: () => f.exit() });
export {
  t as fullscreenCardState,
  f as fullscreenCardsController
};
