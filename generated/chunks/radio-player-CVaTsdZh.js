import { b as A } from "./bilibili.service-lHBSZER6.js";
import { c as m, s as w, b as q, f as $, h as W } from "./store-B3664ZzS.js";
import { a as j, r as z } from "./vendor-vue-DOKIb4WN.js";
function E(e) {
  (!Number.isFinite(e) || e < 0) && (e = 0);
  const t = Math.floor(e / 60), r = Math.floor(e % 60);
  return String(t).padStart(2, "0") + ":" + String(r).padStart(2, "0");
}
const M = typeof localStorage < "u" ? localStorage.getItem("bili_radio_mode") : null, G = () => ({
  active: !1,
  loading: !1,
  playing: !1,
  mode: M === "order" || M === "one" || M === "shuffle" ? M : "order",
  bvid: "",
  title: "B站电台",
  author: "",
  coverUrl: "",
  seriesName: "SoundTrack",
  trackIndex: 1,
  totalTracks: 1,
  currentTime: 0,
  duration: 0,
  formattedCurrent: "00:00",
  formattedDuration: "00:00",
  progressPercent: 0,
  lyric: "B站电台 · 点击磁带或下方队列开始播放"
}), a = z(G()), O = {
  getSnapshot() {
    return j(a);
  },
  update(e) {
    for (const t of Object.keys(e))
      a[t] !== e[t] && (a[t] = e[t]);
    if (typeof e.currentTime == "number" || typeof e.duration == "number") {
      const t = e.currentTime ?? a.currentTime, r = e.duration ?? a.duration, o = E(t), c = E(r);
      if (a.formattedCurrent !== o && (a.formattedCurrent = o), a.formattedDuration !== c && (a.formattedDuration = c), r > 0) {
        const h = Math.round(Math.min(100, Math.max(0, t / r * 100)) * 10) / 10;
        Math.abs(a.progressPercent - h) >= 0.2 && (a.progressPercent = h);
      } else
        a.progressPercent = 0;
    }
  },
  setProgress(e, t) {
    a.currentTime = e, a.duration = t;
    const r = E(e), o = E(t);
    if (a.formattedCurrent !== r && (a.formattedCurrent = r), a.formattedDuration !== o && (a.formattedDuration = o), t > 0) {
      const c = Math.round(Math.min(100, Math.max(0, e / t * 100)) * 10) / 10;
      Math.abs(a.progressPercent - c) >= 0.2 && (a.progressPercent = c);
    } else
      a.progressPercent = 0;
  },
  togglePlay() {
    const e = window.LogicWeaverBiliRadioPlayer;
    if (e) {
      const t = typeof e.getState == "function" ? e.getState() : null;
      if (!t?.active && !t?.playing && !t?.track && !a.active && typeof window.playBiliRadioQueue == "function") {
        window.playBiliRadioQueue(0);
        return;
      }
      if (typeof e.toggle == "function") {
        e.toggle();
        return;
      }
    }
    window.dispatchEvent(new CustomEvent("logicweaver:bili-radio-toggle"));
  },
  toggleMode() {
    const e = a.mode || "order", r = {
      order: "one",
      one: "shuffle",
      shuffle: "order"
    }[e] || "order";
    a.mode = r;
    try {
      localStorage.setItem("bili_radio_mode", r);
    } catch {
    }
    m() && w("bili", "set-mode", { mode: r });
  },
  seek(e) {
    const t = window.LogicWeaverBiliRadioPlayer;
    if (typeof t?.seek == "function") {
      t.seek(e);
      return;
    }
    window.dispatchEvent(new CustomEvent("logicweaver:bili-radio-seek", { detail: { percent: e } }));
  },
  prev() {
    if (typeof window.LogicWeaverBiliRadioPlayer?.prev == "function") {
      window.LogicWeaverBiliRadioPlayer.prev();
      return;
    }
    window.dispatchEvent(new CustomEvent("logicweaver:bili-radio-prev"));
  },
  next() {
    if (typeof window.LogicWeaverBiliRadioPlayer?.next == "function") {
      window.LogicWeaverBiliRadioPlayer.next();
      return;
    }
    window.dispatchEvent(new CustomEvent("logicweaver:bili-radio-next"));
  },
  insertAndPlay(e) {
    const t = window.LogicWeaverBiliRadioPlayer;
    if (t && typeof t.playQueue == "function") {
      t.playQueue({
        name: "📼 装填卡带",
        items: [{
          bvid: e.bvid,
          title: e.title,
          cover: e.cover,
          author: e.author,
          duration: e.duration
        }],
        startIndex: 0
      });
      return;
    }
    window.dispatchEvent(new CustomEvent("logicweaver:bili-radio-insert", { detail: e }));
  }
};
typeof window < "u" && (window.LogicWeaverBiliRadioTape = O);
let i = null, u = !1, b = !1, p = "B站电台", n = [], d = -1, l = null, g, Q = {}, B = 0, f = "", P = null, _ = [], C = /* @__PURE__ */ new Set(), x = null, R = 0, S = Date.now(), k = 0;
function L() {
  P !== null && (clearInterval(P), P = null);
}
function V(e) {
  const t = i;
  if (!t || !u || !l) return;
  const r = _.find((o) => !C.has(o) && /^https?:\/\//i.test(o));
  if (!r || C.size >= 3) {
    L(), f = "音频连接中断，已尝试所有备用线路", s();
    return;
  }
  C.add(r), x = {
    time: Number.isFinite(t.currentTime) ? t.currentTime : 0,
    paused: t.paused
  }, f = "网络波动，正在切换备用线路…", s(), t.src = r, t.load(), x.paused || t.play().catch(() => {
  });
}
function H() {
  L(), S = Date.now(), R = i?.currentTime || 0, k = i?.buffered.length ? i.buffered.end(i.buffered.length - 1) : 0, P = setInterval(() => {
    const e = i;
    if (!e || !u || e.paused || e.ended) {
      S = Date.now();
      return;
    }
    const t = e.currentTime, r = e.buffered.length ? e.buffered.end(e.buffered.length - 1) : 0;
    if (t !== R || r > k) {
      S = Date.now(), R = t, k = r, f === "网络波动，正在切换备用线路…" && (f = "", s());
      return;
    }
    Date.now() - S >= 8e3 && e.readyState < 3 && V();
  }, 1e3);
}
function J() {
  i && (S = Date.now(), R = i.currentTime, f === "网络波动，正在切换备用线路…" && (f = "")), s();
}
function K() {
  const e = i;
  if (e && x) {
    const t = x;
    if (x = null, t.time > 0 && t.time < (e.duration || 1 / 0))
      try {
        e.currentTime = t.time;
      } catch {
      }
    t.paused || e.play().catch(() => {
    });
  }
  s();
}
function X() {
  u && i?.error && V(`音频解码或网络错误 [代码: ${i.error.code}]`);
}
function T() {
  return i || (i = new Audio(), i.id = "bili-radio-audio", i.preload = "auto", i.addEventListener("ended", Y), i.addEventListener("timeupdate", J), i.addEventListener("play", s), i.addEventListener("pause", s), i.addEventListener("loadedmetadata", K), i.addEventListener("error", X), i);
}
function Y() {
  const e = a.mode || "order";
  if (e === "one")
    i && (i.currentTime = 0, i.play().catch(() => {
    }), s());
  else if (e === "shuffle")
    if (n.length <= 1)
      v(0);
    else {
      let t = Math.floor(Math.random() * n.length);
      t === d && n.length > 1 && (t = (d + 1) % n.length), v(t);
    }
  else
    v(d + 1);
}
let I = 0, D = 0, U = !1;
function F(e) {
  u = !!e.active, b = !!e.loading, p = e.name || "B站电台", n = Array.isArray(e.items) ? e.items : [], d = typeof e.index == "number" ? e.index : -1, l = e.track || null, I = Number(e.currentTime) || 0, D = Number(e.duration) || 0, U = !!e.playing, f = e.error || "", s();
}
m() && (q((e, t) => {
  e === "bili" && F(t);
}), $().then((e) => {
  e?.bili && F(e.bili);
}));
function s() {
  const e = m(), t = e ? null : i, r = e ? U : !!(t && !t.paused && !t.ended && u), o = e ? I : t?.currentTime || 0, c = e ? D || l?.duration || 0 : t?.duration && Number.isFinite(t.duration) ? t.duration : l?.duration || 0, h = l?.cues?.find((N) => o >= N.from && o < N.to), y = f || h?.content || (r ? "♪ 伴奏播放中…" : l ? `已暂停 · 《${l.title}》` : "点击磁带继续播放");
  O.update({
    active: u,
    loading: b,
    playing: r,
    bvid: l?.bvid || "",
    title: l?.title || "B站电台",
    author: l?.upper || l?.author || "",
    coverUrl: l?.cover || "",
    seriesName: p,
    trackIndex: d >= 0 ? d + 1 : 1,
    totalTracks: n.length || 1,
    currentTime: o,
    duration: c,
    lyric: y
  }), u && l && (r || W.getSnapshot().isBiliRadio) && W.syncFromBiliRadio({
    playing: r,
    title: l.title || "B站电台",
    artist: l.upper || l.author || p || "哔哩哔哩电台",
    coverUrl: l.cover || "",
    currentTime: o,
    duration: c,
    lyric: y,
    seriesName: p
  });
}
async function Z(e) {
  if (e.streamUrl || e.url) return e;
  const t = await A.getVideoView(e.bvid);
  if (!t?.cid) throw new Error("视频信息不可用");
  const r = await A.fetchAudioStream(e.bvid, t.cid);
  if (!r.sources.length) throw new Error("没有取得视频播放地址");
  return {
    ...e,
    title: t.title || e.title,
    cover: String(t.pic || e.cover || "").replace(/^http:/, "https:"),
    upper: t.owner?.name || e.upper || e.author || "Bilibili",
    duration: Number(t.duration || e.duration || 0),
    cid: t.cid,
    streamUrl: r.sources[0],
    streamUrls: r.sources
  };
}
async function v(e) {
  const t = Q;
  if (!n.length || t.isCurrent?.() === !1) return;
  const r = ++B;
  d = (e % n.length + n.length) % n.length, b = !0, u = !0, f = "", L(), x = null, T().pause(), s();
  try {
    const o = g ? await g(n[d]) : await Z(n[d]);
    if (r !== B || t.isCurrent?.() === !1) return;
    l = o;
    const c = o.streamUrls?.length ? o.streamUrls : o.streamUrl || o.url ? [o.streamUrl || o.url] : [], h = c[0];
    if (!h) throw new Error("没有取得视频播放地址");
    _ = c, C = /* @__PURE__ */ new Set([h]), T().src = h, H(), t.onReady?.(T()), t.autoplay !== !1 && T().play().catch((y) => console.warn("[BiliRadio] 播放失败", y)), o.bvid && !o.cues?.length && A.fetchVideoSubtitleDetails(o.bvid, o.cid).then((y) => {
      r === B && y.ok && l && (l.cues = y.cues);
    }).catch(() => {
    });
  } catch (o) {
    if (r !== B || t.isCurrent?.() === !1) return;
    u = !1, console.warn("[BiliRadio] 解析音轨失败", o), f = o instanceof Error ? o.message : "播放失败";
  } finally {
    r === B && (b = !1, t.isCurrent?.() === !1 && (u = !1), s());
  }
}
const ee = {
  playQueue(e) {
    if (p = e.name || "B站电台", n = Array.isArray(e.items) ? e.items.map((t) => ({ ...t })) : [], g = e.resolveTrack, Q = { isCurrent: e.isCurrent, autoplay: e.autoplay, onReady: e.onReady }, m() && !e.resolveTrack && !e.onReady) {
      const t = Math.max(0, Math.min(n.length - 1, Number(e.startIndex) || 0));
      d = n.length ? t : -1, l = n[t] || null, u = !!n.length, b = !!n.length, f = "", s(), w("bili", "play-queue", {
        name: p,
        items: n,
        startIndex: e.startIndex || 0,
        autoplay: e.autoplay !== !1,
        mode: a.mode || "order"
      });
      return;
    }
    v(e.startIndex || 0);
  },
  playAt(e) {
    if (n.length) {
      if (m() && !g) {
        w("bili", "play-at", { index: e });
        return;
      }
      v(e);
    }
  },
  next() {
    if (m() && !g) {
      w("bili", "next");
      return;
    }
    if ((a.mode || "order") === "shuffle" && n.length > 1) {
      let t = Math.floor(Math.random() * n.length);
      t === d && (t = (d + 1) % n.length), v(t);
    } else
      v(d + 1);
  },
  prev() {
    if (m() && !g) {
      w("bili", "prev");
      return;
    }
    if ((a.mode || "order") === "shuffle" && n.length > 1) {
      let t = Math.floor(Math.random() * n.length);
      t === d && (t = ((d - 1) % n.length + n.length) % n.length), v(t);
    } else
      v(d - 1);
  },
  toggle() {
    if (m() && !g) {
      w("bili", "toggle");
      return;
    }
    const e = T();
    if (!u && !e.src) {
      n.length > 0 && v(d >= 0 ? d : 0);
      return;
    }
    e.paused ? e.play().catch(() => {
    }) : e.pause(), s();
  },
  seek(e) {
    if (m() && !g) {
      w("bili", "seek", { percent: e });
      return;
    }
    const t = T();
    Number.isFinite(t.duration) && t.duration > 0 && (t.currentTime = Math.min(100, Math.max(0, e)) / 100 * t.duration, s());
  },
  getAudioElement() {
    return i;
  },
  getState() {
    return m() && !g ? {
      active: u,
      loading: b,
      name: p,
      items: n,
      index: d,
      track: l,
      currentTime: I,
      duration: D || l?.duration || 0,
      playing: U
    } : {
      active: u,
      loading: b,
      name: p,
      items: n,
      index: d,
      track: l,
      currentTime: i?.currentTime || 0,
      duration: i?.duration || 0,
      playing: !!(i && !i.paused && !i.ended && u)
    };
  },
  syncTape: s
};
typeof window < "u" && (window.LogicWeaverBiliRadioPlayer = ee);
export {
  a,
  ee as b,
  O as r
};
