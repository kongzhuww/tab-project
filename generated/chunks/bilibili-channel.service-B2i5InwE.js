import { b as C, c as ue } from "./bilibili.service-lHBSZER6.js";
import { a as v, b as W } from "./up-group-manager-store-C2_LKebB.js";
import { H as L, J as H, I as se, K as de, L as D } from "./drawer-store-DqG4xkyB.js";
class pe {
  constructor(e) {
    this.dependencies = e, this.state = {
      videos: [],
      page: 1,
      pageSize: 24,
      freshIdx: 1,
      loading: !1,
      pendingScroll: !1
    }, this.active = !1, this.request = null, this.pages = /* @__PURE__ */ new Map();
  }
  setActive(e) {
    this.active = e, e || this.cancel();
  }
  cancel() {
    const e = this.request;
    this.request = null, clearTimeout(this.timeout), this.timeout = void 0, e?.abort(), this.state.loading = !1, this.state.pendingScroll = !1;
  }
  loadRecommendations(e = !1) {
    return e && this.pages.clear(), this.load(e ? 1 : this.state.page, e ? 1 : this.state.freshIdx, !1);
  }
  refresh() {
    return this.load(this.state.page + 1, this.state.freshIdx + 1, !1);
  }
  goToPage(e) {
    if (this.state.loading || !Number.isFinite(e)) return Promise.resolve();
    const i = Math.max(1, Math.floor(e)), t = this.pages.get(i);
    return t && t.pageSize === this.state.pageSize && this.active ? (Object.assign(this.state, { videos: t.videos, page: i, freshIdx: t.nextFreshIdx, pendingScroll: !0 }), this.publishRecommendationSnapshot(), Promise.resolve()) : this.load(i, this.state.freshIdx, !0);
  }
  async load(e, i, t) {
    if (!this.active) return;
    this.cancel();
    const s = new AbortController();
    this.request = s;
    const r = () => this.active && this.request === s;
    let f = !1;
    this.timeout = setTimeout(() => {
      f = !0, s.abort();
    }, 15e3), this.state.loading = !0, this.dependencies.publish({ specialLoading: !0, specialError: "" });
    try {
      const o = this.state.pageSize || 24;
      let a = [], c = i;
      for (let p = 0; p < 3 && a.length < o; p++) {
        const u = new URLSearchParams({ ps: String(o), fresh_idx: String(c), fresh_type: "3" });
        let l = [], g;
        try {
          const h = await this.dependencies.api(`https://api.bilibili.com/x/web-interface/index/top/feed/rcmd?${u}`, s.signal);
          if (!Array.isArray(h?.item)) throw new Error("推荐接口返回格式异常");
          l = h.item;
        } catch (h) {
          if (s.signal.aborted) throw h;
          g = h;
        }
        if (!r()) return;
        if (s.signal.throwIfAborted(), !l.length && !a.length) {
          const h = await this.dependencies.api(`https://api.bilibili.com/x/web-interface/popular?ps=${o}&pn=${e}`, s.signal);
          if (!Array.isArray(h?.list)) throw new Error("热门接口返回格式异常");
          l = h.list;
        }
        if (!r()) return;
        if (s.signal.throwIfAborted(), !l.length) {
          if (g) throw g;
          break;
        }
        a = a.concat(l), c++;
      }
      const d = a.slice(0, o).map((p) => ({
        bvid: p.bvid || (p.aid ? `av${p.aid}` : ""),
        aid: p.aid || p.id,
        title: p.title || "未命名推荐视频",
        cover: (p.pic || "").replace(/^http:/, "https:"),
        duration: Number(p.duration || 0),
        play: Number(p.stat?.view || 0),
        upper: p.owner?.name || p.author || "UP主",
        upMid: String(p.owner?.mid || p.mid || ""),
        pubTs: p.pubdate || 0,
        pubTimeDesc: p.pubdate ? new Date(p.pubdate * 1e3).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) : "推荐"
      }));
      if (!r()) return;
      s.signal.throwIfAborted(), this.pages.set(e, { videos: d, nextFreshIdx: c, pageSize: o }), Object.assign(this.state, { videos: d, page: e, freshIdx: c, pendingScroll: t }), this.publishRecommendationSnapshot();
    } catch (o) {
      if (!r() || s.signal.aborted && !f) return;
      this.dependencies.publish({ specialLoading: !1, specialError: f ? "推荐加载超时，请手动重试" : o instanceof Error ? o.message : "推荐加载失败" });
    } finally {
      r() && (clearTimeout(this.timeout), this.timeout = void 0, this.request = null, this.state.loading = !1, this.state.pendingScroll = !1, this.dependencies.publish({ specialLoading: !1 }));
    }
  }
  publishRecommendationSnapshot() {
    if (!this.active) return;
    const e = this.state.videos.map((i) => ({
      id: String(i.bvid || i.aid || ""),
      aid: String(i.aid || ""),
      bvid: String(i.bvid || ""),
      title: String(i.title || "未命名推荐视频"),
      cover: String(i.cover || "").replace(/^http:/, "https:"),
      url: i.bvid ? `https://www.bilibili.com/video/${i.bvid}` : "#",
      duration: H(i.duration),
      playCount: L(i.play),
      author: String(i.upper || "UP主"),
      authorMid: String(i.upMid || ""),
      authorFace: "",
      favoriteDate: String(i.pubTimeDesc || "推荐"),
      selected: !1,
      writable: !1
    }));
    this.dependencies.publish({
      specialLoading: !1,
      specialError: "",
      specialTitle: "个性推荐",
      specialSubtitle: "根据您的喜好与全站热门为您推荐",
      specialBadge: `第 ${this.state.page} 批`,
      specialPage: this.state.page,
      specialVideos: e
    }), this.state.pendingScroll && (this.state.pendingScroll = !1, this.dependencies.scrollToStart());
  }
}
function K(n, e) {
  const i = /* @__PURE__ */ new Set(), t = [e], s = /* @__PURE__ */ new Set();
  for (; t.length; ) {
    const r = t.pop();
    if (s.has(r)) continue;
    s.add(r), (n.find((o) => o.id === r)?.upMids || []).forEach((o) => i.add(String(o))), n.forEach((o) => {
      o.parentId === r && t.push(o.id);
    });
  }
  return Array.from(i);
}
function he(n, e, i, t) {
  if (!["root", "into", "before", "after"].includes(t)) return "不支持的分组移动方式";
  const s = n.filter((o) => String(o.id) === e);
  if (!e || s.length !== 1) return "来源分组不存在或 ID 重复，请刷新检查";
  if (e === i) return "不能将分组移动到自身";
  if (t === "root") return null;
  if (!i) return "请选择目标分组";
  const r = /* @__PURE__ */ new Set();
  let f = i;
  for (; f; ) {
    if (f === e) return "不能将分组移动到自己的子分组中或旁边";
    if (r.has(f)) return "目标分组存在循环父子关系，本次移动未执行";
    r.add(f);
    const o = n.filter((a) => String(a.id) === f);
    if (o.length !== 1) return "目标分组或其父分组缺失、ID 重复，本次移动未执行";
    f = String(o[0].parentId || "");
  }
  return null;
}
function fe(n) {
  const e = /* @__PURE__ */ new Map();
  n.forEach((r) => {
    const f = String(r.parentId || "");
    e.has(f) || e.set(f, []), e.get(f).push(r);
  });
  const i = [], t = /* @__PURE__ */ new Set(), s = (r = "", f = 0) => {
    (e.get(r) || []).forEach((o) => {
      t.has(String(o.id)) || (t.add(String(o.id)), i.push({
        id: String(o.id),
        name: String(o.name || "未命名分组"),
        parentId: String(o.parentId || ""),
        upMids: (o.upMids || []).map(String),
        depth: f
      }), s(String(o.id), f + 1));
    });
  };
  return s(), n.forEach((r) => {
    t.has(String(r.id)) || i.push({
      id: String(r.id),
      name: String(r.name || "未命名分组"),
      parentId: "",
      upMids: (r.upMids || []).map(String),
      depth: 0
    });
  }), i;
}
async function ge(n) {
  const { reset: e, signal: i, check: t, readStorage: s, getAggregateCache: r, readUpVideos: f } = n, o = { ...n.feed, offsetHistory: [...n.feed.offsetHistory] };
  let a = n.followings, c = null;
  const d = await C.api("https://api.bilibili.com/x/web-interface/nav", { signal: i });
  if (t(), !d.isLogin) throw new Error("未登录 B站");
  const p = await s(i);
  t();
  const u = new Set((Array.isArray(p.biliUnfollowedMidsV1) ? p.biliUnfollowedMidsV1 : []).map(String)), l = (Array.isArray(p.biliFollowingGroupsV1) ? p.biliFollowingGroupsV1 : []).map((w) => ({
    ...w,
    upMids: (Array.isArray(w.upMids) ? w.upMids : []).filter((U) => !u.has(String(U)))
  }));
  Array.isArray(p.biliFollowingsCacheV1?.list) && (a = p.biliFollowingsCacheV1.list.filter((w) => !u.has(String(w.mid))));
  const g = o.currentGroupId;
  if (g && g !== "__all__") {
    if (!l.find((F) => F.id === g))
      return o.videos = [], o.hasMore = !1, { feed: o, groups: l, followings: a, aggregateCache: c };
    const U = K(l, g);
    if (!U.length)
      return o.videos = [], o.hasMore = !1, { feed: o, groups: l, followings: a, aggregateCache: c };
    let M = U;
    if (o.selectedUpMid) {
      if (!U.includes(o.selectedUpMid)) throw new Error("该 UP 已不在当前分组，请重新选择");
      M = [o.selectedUpMid];
    }
    const I = JSON.stringify([String(d.mid), g, o.selectedUpMid, [...U].sort()]), G = r(I);
    let x = [];
    if (!e && G && Date.now() - G.timestamp < 9e4)
      x = G.videos;
    else {
      const F = o.selectedUpMid ? 24 : Math.max(4, Math.ceil(24 / Math.min(M.length, 8))), z = 6;
      for (let T = 0; T < M.length; T += z) {
        const E = M.slice(T, T + z), R = await Promise.allSettled(E.map((V) => f(V, F, i)));
        if (t(), R.some((V) => V.status === "rejected")) throw new Error("部分 UP 动态读取失败，请手动重试");
        R.forEach((V) => {
          V.status === "fulfilled" && Array.isArray(V.value) && x.push(...V.value);
        });
      }
      x.sort((T, E) => (E.pubTs || 0) - (T.pubTs || 0)), c = { key: I, videos: x };
    }
    const P = o.pageSize || 24, B = (o.page - 1) * P, A = x.slice(B, B + P);
    return o.videos = A, o.hasMore = x.length > B + P, { feed: o, groups: l, followings: a, aggregateCache: c };
  }
  const h = o.pageSize || 24, b = [];
  let m = o.offsetHistory[o.page - 1] || "", S = 0;
  if (m.startsWith("local-page:")) {
    const w = JSON.parse(m.slice(11));
    m = w.offset, S = w.skip;
  }
  let y = 0;
  for (; b.length < h && y < 4; ) {
    y++;
    const w = new URLSearchParams({
      timezone_offset: "-480",
      type: "video",
      features: "itemOpusStyle,listOnlyfans,opusBigCover,decorationCard,forwardListHidden"
    });
    m && w.set("offset", m), o.updateBaseline && w.set("update_baseline", o.updateBaseline);
    const U = m, M = await C.api(`https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all?${w.toString()}`, { signal: i });
    if (t(), !Array.isArray(M?.items)) throw new Error("关注动态返回格式异常");
    const I = M?.items || [];
    o.nextOffset = M?.offset || "", o.hasMore = !!M?.has_more, M?.update_baseline && (o.updateBaseline = M.update_baseline), m = o.nextOffset;
    for (let G = S; G < I.length; G++) {
      const x = I[G], P = x?.modules?.module_dynamic || {}, B = P.major || {}, A = B.archive || B.ugc_season?.sections?.[0]?.episodes?.[0]?.arc || P.major?.archive;
      if (!A) continue;
      const F = x?.modules?.module_author || {}, z = F.pub_time || (F.pub_ts ? new Date(F.pub_ts * 1e3).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) : "近期"), T = A.stat || {}, E = Number(T.play || 0), R = A.bvid && String(A.bvid).startsWith("BV") ? String(A.bvid) : "", V = A.title || x?.modules?.module_dynamic?.desc?.text || "未命名视频", le = A.cover || "", ce = Number(A.duration_text ? se(A.duration_text) : A.duration || 0);
      if (b.push({
        bvid: R,
        aid: A.aid,
        title: V,
        cover: le,
        duration: ce,
        play: E,
        upper: F.name || "关注的UP主",
        upMid: String(F.mid || ""),
        pubTs: F.pub_ts || 0,
        pubTimeDesc: z
      }), b.length >= h) {
        G + 1 < I.length && (o.nextOffset = `local-page:${JSON.stringify({ offset: U, skip: G + 1 })}`, o.hasMore = !0);
        break;
      }
    }
    if (S = 0, !o.hasMore || !m) break;
  }
  return o.videos = b, { feed: o, groups: l, followings: a, aggregateCache: c };
}
class me {
  constructor(e) {
    this.options = e, this.feedState = {
      videos: [],
      page: 1,
      pageSize: 24,
      offsetHistory: [""],
      currentOffset: "",
      nextOffset: "",
      updateBaseline: "",
      hasMore: !0,
      loading: !1,
      pendingScroll: !1,
      currentGroupId: "__all__",
      selectedUpMid: ""
    }, this.followingActive = !1, this.followingRequest = null, this.groupFeedAggregationCache = /* @__PURE__ */ new Map();
  }
  clearAggregationCache() {
    this.groupFeedAggregationCache.clear();
  }
  cancelFollowing() {
    const e = this.followingRequest;
    this.followingRequest = null, clearTimeout(this.followingTimeout), e?.abort(), this.feedState.loading = !1, this.feedState.pendingScroll = !1;
  }
  setFollowingActive(e) {
    this.followingActive = e, e || (this.cancelFollowing(), v.state.organizer.mode === "following" && v.updateOrganizer({ specialLoading: !1 }));
  }
  openFollowingView() {
    this.options.suspendEmbeddedPlayback(), v.updateOrganizer({ mode: "following", specialLoading: !1, specialError: "" }), this.publishFeedSnapshot(), this.feedState.videos.length || this.loadFollowing(!0);
  }
  async loadFollowing(e = !1, i = {}) {
    if (!this.followingActive) return;
    this.cancelFollowing();
    const t = new AbortController();
    this.followingRequest = t;
    const s = t.signal, r = () => this.followingActive && this.followingRequest === t, f = JSON.stringify(this.options.getUpGroups()), o = JSON.stringify(this.options.getFollowingsCache()), a = () => {
      if (s.throwIfAborted(), !r()) throw new DOMException("Stale following request", "AbortError");
      if (JSON.stringify(this.options.getUpGroups()) !== f) throw new Error("关注分组已变更，请刷新后重试");
    }, c = { ...this.feedState, ...i, offsetHistory: [...this.feedState.offsetHistory] }, d = c.currentGroupId !== this.feedState.currentGroupId || c.selectedUpMid !== this.feedState.selectedUpMid;
    this.followingTimeout = setTimeout(() => {
      r() && (this.cancelFollowing(), v.updateOrganizer({ specialLoading: !1, specialError: "关注动态加载超时，请手动重试" }));
    }, 3e4), !d && c.page > this.feedState.page && c.currentGroupId === "__all__" && (c.offsetHistory[this.feedState.page] = this.feedState.nextOffset), (e || d) && (c.page = 1, c.offsetHistory = [""], c.currentOffset = "", c.nextOffset = "", c.updateBaseline = "", c.hasMore = !0, c.videos = []), c.loading = !0, this.feedState.loading = !0, v.updateOrganizer({ specialLoading: !0, specialError: "" });
    try {
      const p = await ge({
        feed: c,
        followings: this.options.getFollowingsCache(),
        reset: e,
        signal: s,
        check: a,
        readStorage: (u) => this.options.readChannelStorage(
          ["biliFollowingGroupsV1", "biliFollowingsCacheV1", "biliUnfollowedMidsV1"],
          u
        ),
        getAggregateCache: (u) => this.groupFeedAggregationCache.get(u),
        readUpVideos: (u, l, g) => this.options.fetchUpLatestVideos(u, l, g)
      });
      a(), Object.assign(this.feedState, p.feed), this.options.setUpGroups(p.groups), JSON.stringify(this.options.getFollowingsCache()) === o && this.options.setFollowingsCache(p.followings), p.aggregateCache && this.groupFeedAggregationCache.set(p.aggregateCache.key, {
        timestamp: Date.now(),
        videos: p.aggregateCache.videos
      }), this.publishFeedSnapshot();
    } catch (p) {
      r() && !s.aborted && v.updateOrganizer({ specialLoading: !1, specialError: p?.message || "未知错误" });
    } finally {
      r() && (clearTimeout(this.followingTimeout), this.followingRequest = null, this.feedState.loading = !1, this.feedState.pendingScroll = !1, v.updateOrganizer({ specialLoading: !1 }));
    }
  }
  publishFeedSnapshot() {
    if (!this.followingActive) return;
    const e = !this.feedState.currentGroupId || this.feedState.currentGroupId === "__all__", i = this.options.getUpGroups(), t = this.options.getFollowingsCache(), s = e ? null : i.find((d) => d.id === this.feedState.currentGroupId), r = (this.feedState.videos || []).map((d) => ({
      id: String(d.bvid || d.aid || ""),
      aid: String(d.aid || ""),
      bvid: String(d.bvid || ""),
      title: String(d.title || "未命名视频"),
      cover: String(d.cover || "").replace(/^http:/, "https:"),
      url: d.bvid ? `https://www.bilibili.com/video/${d.bvid}` : d.aid ? `https://www.bilibili.com/video/av${d.aid}` : "#",
      duration: H(d.duration),
      playCount: L(d.play),
      author: String(d.upper || "关注的UP主"),
      authorMid: String(d.upMid || ""),
      authorFace: "",
      favoriteDate: String(d.pubTimeDesc || "近期"),
      selected: !1,
      writable: !1
    })), f = [
      { id: "__all__", name: "全部关注", count: t?.length || 0, active: e, child: !1 },
      ...(i || []).map((d) => ({
        id: String(d.id),
        name: String(d.name || "未命名分组"),
        count: K(i, d.id).length,
        active: String(d.id) === String(this.feedState.currentGroupId),
        child: !!d.parentId
      }))
    ], o = s ? K(i, s.id) : [], a = new Map((t || []).map((d) => [String(d.mid), d])), c = o.map((d) => {
      const p = a.get(String(d));
      return {
        id: String(d),
        name: String(p?.name || `UP ${d}`),
        face: String(p?.face || ""),
        sign: String(p?.sign || ""),
        active: String(d) === String(this.feedState.selectedUpMid)
      };
    });
    v.updateOrganizer({
      specialLoading: !1,
      specialError: "",
      specialTitle: "正在关注",
      specialSubtitle: e ? "已关注 UP 主投稿视频更新 · 与 B站账号实时同步" : `聚合分组「${s?.name || ""}」中 UP 主发布的最新视频`,
      specialBadge: e ? `第 ${this.feedState.page} 页` : String(s?.name || "自定义分组"),
      specialPage: this.feedState.page,
      specialVideos: r,
      followingGroups: f,
      followingMembers: c,
      followingHasMore: !!(this.feedState.hasMore && (!e || this.feedState.nextOffset))
    }), this.feedState.pendingScroll && (this.feedState.pendingScroll = !1, document.querySelector("#fo-body")?.closest("section")?.scrollIntoView({ block: "start" }));
  }
}
async function oe(n) {
  const e = await C.getBiliJct();
  if (!e) return { ok: !1, reason: "未检测到 B站 登录态（bili_jct 缺失）" };
  try {
    const i = new URLSearchParams({
      fid: String(n),
      act: "1",
      re_src: "11",
      csrf: e,
      csrf_token: e
    }), s = await (await fetch("https://api.bilibili.com/x/relation/modify", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      body: i.toString()
    })).json();
    return s.code === 0 || s.code === 22002 || s.code === 22014 ? { ok: !0 } : { ok: !1, reason: s.message || "code " + s.code };
  } catch (i) {
    return { ok: !1, reason: i?.message || "网络请求失败" };
  }
}
async function ne(n) {
  const e = await C.getBiliJct();
  if (!e) return { ok: !1, reason: "未检测到 B站 登录态（bili_jct 缺失）" };
  try {
    const i = new URLSearchParams({
      fid: String(n),
      act: "2",
      re_src: "11",
      csrf: e,
      csrf_token: e
    }), s = await (await fetch("https://api.bilibili.com/x/relation/modify", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      body: i.toString()
    })).json();
    return s.code === 0 || s.code === 22002 || s.code === 22014 ? { ok: !0 } : { ok: !1, reason: s.message || "code " + s.code };
  } catch (i) {
    return { ok: !1, reason: i?.message || "网络请求失败" };
  }
}
async function be(n, e = "", i = "", t = !1) {
  const s = globalThis;
  let r = s.LogicWeaverBiliUpGroupManager;
  if (r || (await new Promise((c) => setTimeout(c, 120)), r = s.LogicWeaverBiliUpGroupManager), !r) {
    n.notifyToast("关注分组管理器尚未加载，请刷新页面");
    return;
  }
  await n.initGroups();
  const f = localStorage.getItem("bili_upg_only_ungrouped_pref");
  r.open({ query: i || "", onlyUngrouped: f === "true" });
  const o = () => {
    const c = fe(n.getGroups() || []), d = new Map(c.map((l) => [l.id, l.name])), p = /* @__PURE__ */ new Map();
    c.forEach(
      (l) => l.upMids.forEach((g) => {
        const h = p.get(String(g)) || [];
        h.push(l.id), p.set(String(g), h);
      })
    );
    const u = c.some((l) => l.id === r.state.activeGroupId) ? r.state.activeGroupId : c.some((l) => l.id === e) ? e : c[0]?.id || "";
    r.update({
      loading: !1,
      error: "",
      groups: c,
      activeGroupId: u,
      followings: (n.getFollowings() || []).map((l) => {
        const g = p.get(String(l.mid)) || [];
        return {
          mid: String(l.mid),
          name: String(l.name || `UP ${l.mid}`),
          face: String(l.face || ""),
          sign: String(l.sign || ""),
          groupIds: g,
          groupName: g.map((h) => d.get(h)).filter(Boolean).join(" / ")
        };
      })
    });
  }, a = async () => {
    try {
      await n.saveGroups(), o(), s.__refreshBiliUpGroupManager = o;
    } catch (c) {
      r.update({ error: c?.message || "分组保存失败，请检查存储" });
    }
  };
  r.setActionHandler(async (c, d) => {
    if (c === "close") {
      localStorage.setItem("bili_upg_only_ungrouped_pref", r.state.onlyUngrouped ? "true" : "false"), delete s.__refreshBiliUpGroupManager, r.setActionHandler(null);
      return;
    }
    if (c === "refresh") {
      r.update({ refreshing: !0, error: "" });
      try {
        await n.loadFollowedUps(!0, () => {
          o(), r.update({ refreshing: !1 });
        }), o();
      } catch (p) {
        r.update({ error: p?.message || "刷新关注列表失败" });
      } finally {
        r.update({ refreshing: !1 });
      }
      return;
    }
    if (c === "create-group") {
      const p = String(d?.name || "").trim();
      if (!p) return;
      const u = String(d?.parentId || "");
      n.getGroups().push({
        id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: p,
        parentId: u || null,
        upMids: [],
        createdAt: Date.now()
      }), await a(), n.notifyToast(u ? `已创建子分组「${p}」` : `已创建分组「${p}」`);
      return;
    }
    if (c === "rename-group") {
      const u = n.getGroups().find((g) => String(g.id) === String(d?.id)), l = String(d?.name || "").trim();
      u && l && (u.name = l, await a());
      return;
    }
    if (c === "delete-group") {
      const p = String(d || ""), u = n.getGroups(), l = u.find((g) => String(g.id) === p);
      if (!l) return;
      n.showConfirmModal({
        title: "删除关注分组",
        content: `确定删除分组「${l.name}」吗？分组中的 UP 主不会被取消关注。`,
        confirmText: "删除",
        onConfirm: async () => {
          const g = l.parentId || null;
          u.forEach((h) => {
            String(h.parentId || "") === p && (h.parentId = g);
          }), n.setGroups(u.filter((h) => String(h.id) !== p)), await a();
        }
      });
      return;
    }
    if (c === "move-group") {
      const p = String(d?.sourceId || ""), u = String(d?.targetId || ""), l = String(d?.mode ?? "into"), g = n.getGroups(), h = he(g, p, u, l);
      if (h) {
        r.update({ error: h });
        return;
      }
      const b = g.find((m) => String(m.id) === p);
      if (!b) return;
      if (l === "root") b.parentId = null;
      else {
        const m = g.find((S) => String(S.id) === u);
        if (!m) return;
        if (b.parentId = l === "into" ? m.id : m.parentId || null, l !== "into") {
          const S = g.indexOf(b);
          g.splice(S, 1);
          const y = g.indexOf(m);
          g.splice(y + (l === "after" ? 1 : 0), 0, b);
        }
      }
      await a();
      return;
    }
    if (c === "toggle-member") {
      const p = n.getGroups(), u = p.find((b) => String(b.id) === String(d?.groupId)), l = String(d?.mid || "");
      if (!u || !l) return;
      const g = p.some(
        (b) => String(b.id) !== String(u.id) && (b.upMids || []).map(String).includes(l)
      ), h = (u.upMids || []).map(String).indexOf(l);
      if (h < 0 && g) return;
      r.update({ busyMid: l }), h >= 0 ? u.upMids.splice(h, 1) : u.upMids.push(l), await a(), r.update({ busyMid: "" });
      return;
    }
    if (c === "move-member") {
      const p = n.getGroups(), u = p.find((g) => String(g.id) === String(d?.groupId)), l = String(d?.mid || "");
      if (!u || !l) return;
      r.update({ busyMid: l });
      for (const g of p)
        g.upMids = (g.upMids || []).filter((h) => String(h) !== l);
      u.upMids.some((g) => String(g) === l) || u.upMids.push(l), await a(), r.update({ busyMid: "" });
      return;
    }
    if (c === "batch-members") {
      const p = n.getGroups(), u = p.find((b) => String(b.id) === String(d?.groupId)), l = Array.isArray(d?.mids) ? d.mids.map(String).filter(Boolean) : [], g = d?.mode === "remove" ? "remove" : "add";
      if (!u || !l.length) return;
      const h = new Set(l);
      if (r.update({ busyMid: l[0] }), g === "remove")
        u.upMids = (u.upMids || []).filter((b) => !h.has(String(b)));
      else {
        for (const m of p)
          String(m.id) !== String(u.id) && (m.upMids = (m.upMids || []).filter((S) => !h.has(String(S))));
        const b = new Set((u.upMids || []).map(String));
        for (const m of l)
          b.has(m) || (u.upMids.push(m), b.add(m));
      }
      await a(), r.update({ busyMid: "" });
      return;
    }
    if (c === "preview-up") {
      const u = n.getFollowings().find((l) => String(l.mid) === String(d?.mid));
      u && n.previewUp(
        { preventDefault() {
        }, stopPropagation() {
        }, clientX: Number(d?.clientX || 0), clientY: Number(d?.clientY || 0) },
        u
      );
    }
  }), s.__refreshBiliUpGroupManager = o;
  try {
    await n.loadFollowedUps(!1, o), o(), t && r.update({ activeGroupId: e || r.state.activeGroupId });
  } catch (c) {
    r.update({ loading: !1, error: c?.message || "无法读取关注列表" });
  }
}
const N = /* @__PURE__ */ new Map(), j = /* @__PURE__ */ new Map();
function Se(n) {
  n != null ? N.delete(String(n)) : N.clear();
}
async function re(n, e = 6, i) {
  i?.throwIfAborted();
  const t = String(n), s = N.get(t);
  if (!i && s && Date.now() - s.timestamp < 3e5)
    return s.videos.slice(0, e);
  if (!i && j.has(t))
    try {
      return (await j.get(t) || []).slice(0, e);
    } catch {
      return [];
    }
  const r = (async () => {
    try {
      try {
        const c = await C.api(
          `https://api.bilibili.com/x/v2/medialist/resource/list?type=1&biz_id=${t}&ps=${Math.max(e, 6)}`,
          { signal: i }
        );
        if (i?.throwIfAborted(), Array.isArray(c?.media_list) && c.media_list.length > 0) {
          const d = [];
          for (const p of c.media_list) {
            const u = p.bv_id || (p.id ? `av${p.id}` : ""), l = Number(p.pubtime || 0);
            let g = "最新";
            if (l > 0) {
              const h = new Date(l * 1e3), b = /* @__PURE__ */ new Date();
              h.getFullYear() === b.getFullYear() ? g = `${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}` : g = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
            }
            if (d.push({
              bvid: u,
              aid: p.id,
              title: p.title || "未命名视频",
              cover: (p.cover || "").replace(/^http:/, "https:"),
              duration: Number(p.duration || 0),
              play: Number(p.cnt_info?.play || 0),
              upper: p.upper?.name || "关注的UP主",
              upMid: t,
              pubTs: l,
              pubTimeDesc: g
            }), d.length >= e) break;
          }
          if (d.length > 0)
            return i || N.set(t, { timestamp: Date.now(), videos: d }), d;
        }
      } catch (c) {
        if (i?.aborted) throw c;
      }
      const o = await C.api(
        `https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space?host_mid=${t}&features=itemOpusStyle`,
        { signal: i }
      );
      if (i?.throwIfAborted(), !Array.isArray(o?.items)) {
        if (i) throw new Error("UP 动态返回格式异常");
        return [];
      }
      const a = [];
      for (const c of o.items) {
        const d = c?.modules?.module_dynamic || {}, p = d.major || {}, u = p.archive || p.ugc_season?.sections?.[0]?.episodes?.[0]?.arc || d.major?.archive;
        if (!u) continue;
        const l = c?.modules?.module_author || {}, g = l.pub_ts || (l.pub_time ? Math.floor(new Date(l.pub_time).getTime() / 1e3) : 0), h = l.pub_time || (l.pub_ts ? new Date(l.pub_ts * 1e3).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) : "近期"), b = u.stat || {}, m = Number(b.play || 0), S = u.bvid || (u.aid ? `av${u.aid}` : ""), y = u.title || c?.modules?.module_dynamic?.desc?.text || "未命名视频", w = (u.cover || "").replace(/^http:/, "https:"), U = Number(u.duration_text ? se(u.duration_text) : u.duration || 0);
        if (a.push({
          bvid: S,
          aid: u.aid,
          title: y,
          cover: w,
          duration: U,
          play: m,
          upper: l.name || "关注的UP主",
          upMid: t,
          pubTs: g,
          pubTimeDesc: h
        }), a.length >= e) break;
      }
      return i || N.set(t, { timestamp: Date.now(), videos: a }), a;
    } catch (o) {
      if (i) throw o;
      return console.warn(`读取 UP ${n} 视频失败:`, o), [];
    } finally {
      i || j.delete(t);
    }
  })();
  return i || j.set(t, r), (await r || []).slice(0, e);
}
function Y(n) {
  return new Promise((e) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.get(n, e);
    else {
      const i = {};
      n.forEach((t) => {
        try {
          const s = localStorage.getItem(t);
          s && (i[t] = JSON.parse(s));
        } catch {
        }
      }), e(i);
    }
  });
}
function X(n) {
  return new Promise((e, i) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.set(n, () => {
        const t = chrome.runtime?.lastError;
        t ? i(new Error(t.message || "存储写入失败")) : e();
      });
    else
      try {
        Object.entries(n).forEach(([t, s]) => {
          localStorage.setItem(t, JSON.stringify(s));
        }), e();
      } catch (t) {
        i(t);
      }
  });
}
function we(n, e) {
  const t = globalThis.LogicWeaverBiliOrganizerDialogs;
  if (!t) {
    e("确认弹窗尚未加载，请刷新页面");
    return;
  }
  let s = "";
  n.content instanceof Node ? s = n.content.textContent || "" : typeof n.content == "string" && (s = new DOMParser().parseFromString(n.content, "text/html").body.textContent || ""), t.openConfirm(
    {
      title: n.title || "确认提示",
      message: s.trim(),
      confirmText: n.confirmText || "确定",
      cancelText: n.cancelText || "取消",
      danger: n.danger !== !1
    },
    async () => {
      typeof n.onConfirm == "function" && await n.onConfirm();
    }
  );
}
function ve(n, e, i) {
  n.preventDefault?.(), n.stopPropagation?.();
  const t = String(e.mid), s = i.getFollowings() || [];
  if (!e.face || !e.sign) {
    const u = s.find((l) => String(l.mid) === t);
    u && (!e.face && u.face && (e.face = u.face), !e.sign && u.sign && (e.sign = u.sign));
  }
  const r = s.some((u) => String(u.mid) === t), f = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E", o = globalThis;
  if (!o.LogicWeaverBiliUpPreview) return;
  const a = 320, c = 280;
  let d = n.clientX + 10, p = n.clientY + 10;
  d + a > window.innerWidth - 12 && (d = Math.max(12, n.clientX - a - 10)), p + c > window.innerHeight - 12 && (p = Math.max(12, n.clientY - c - 10)), o.LogicWeaverBiliUpPreview.open(
    {
      mid: t,
      name: e.name || "UP主",
      face: e.face || f,
      sign: e.sign || "暂无个人简介",
      followed: r,
      left: d,
      top: p,
      loading: !0,
      error: "",
      videos: []
    },
    async (u) => {
      if (u) {
        const l = await oe(t);
        if (l.ok) {
          let g = i.getFollowings();
          g || (g = [], i.setFollowings(g)), g.some((h) => String(h.mid) === t) || g.unshift({ mid: t, name: e.name || "UP主", face: e.face || "", sign: e.sign || "" });
          try {
            const h = await Y(["biliFollowingsCacheV1", "biliUnfollowedMidsV1"]), m = (Array.isArray(h.biliUnfollowedMidsV1) ? h.biliUnfollowedMidsV1 : []).filter((y) => String(y) !== t), S = h.biliFollowingsCacheV1 || {};
            await X({
              biliFollowingsCacheV1: { mid: S.mid || "", updatedAt: Date.now(), list: g },
              biliUnfollowedMidsV1: m
            });
          } catch {
          }
          return i.refreshManager?.(), i.notifyToast(`已关注「${e.name || t}」`), !0;
        } else
          return i.notifyToast(`关注失败：${l.reason || "网络异常"}`), !1;
      } else {
        const l = await ne(t);
        if (l.ok) {
          const g = i.getFollowings();
          g && i.setFollowings(g.filter((h) => String(h.mid) !== t)), (i.getGroups() || []).forEach((h) => {
            h.upMids = (h.upMids || []).filter((b) => String(b) !== t);
          }), await i.saveGroups();
          try {
            const h = await Y(["biliFollowingsCacheV1", "biliUnfollowedMidsV1"]), b = Array.isArray(h.biliUnfollowedMidsV1) ? h.biliUnfollowedMidsV1 : [], m = new Set(b.map(String));
            m.add(t);
            const S = h.biliFollowingsCacheV1 || {}, y = (S.list || i.getFollowings() || []).filter((w) => String(w.mid) !== t);
            await X({
              biliFollowingsCacheV1: { mid: S.mid || "", updatedAt: Date.now(), list: y },
              biliUnfollowedMidsV1: Array.from(m)
            });
          } catch {
          }
          return Se(t), i.clearAggregationCache(), i.refreshManager?.(), i.notifyToast(`已取消关注「${e.name || t}」`), !0;
        } else
          return i.notifyToast(`取消关注失败：${l.reason || "网络异常"}`), !1;
      }
    }
  ), (!e.face || !e.sign) && C.api(`https://api.bilibili.com/x/space/wbi/acc/info?mid=${t}`).then((u) => {
    if (u) {
      const l = u.face ? String(u.face).replace(/^http:/, "https:") : e.face, g = u.sign || e.sign;
      o.LogicWeaverBiliUpPreview.update({ face: l, sign: g });
    }
  }).catch(() => {
  }), re(e.mid, 3).then((u) => {
    if (!u.length) {
      o.LogicWeaverBiliUpPreview.update({ loading: !1, videos: [] });
      return;
    }
    o.LogicWeaverBiliUpPreview.update({
      loading: !1,
      videos: u.slice(0, 3).map((l) => ({
        bvid: l.bvid,
        title: l.title,
        cover: l.cover,
        duration: l.duration ? H(l.duration) : "",
        playCount: L(l.play),
        published: l.pubTimeDesc || "最新",
        url: l.bvid ? `https://www.bilibili.com/video/${l.bvid}` : "#"
      }))
    });
  }).catch(() => {
    o.LogicWeaverBiliUpPreview.update({ loading: !1, error: "加载失败，请重试" });
  });
}
function ye(n) {
  const e = globalThis;
  typeof e.showBiliToast == "function" && e.showBiliToast(n);
}
async function Ce(n, e = ye) {
  let i = n.aid;
  const t = n.bvid || "";
  if (!i && t)
    try {
      i = (await C.api(
        `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(t)}`
      ))?.aid, i && (n.aid = i);
    } catch (a) {
      console.error("解析视频 aid 失败", a);
    }
  if (!i)
    return e("未能获取到该视频 AID，请稍后重试"), { ok: !1, reason: "未能获取到该视频 AID" };
  const s = await C.getUserNav();
  if (!s.isLogin)
    return e("未能获取到 B站收藏夹，请确认已登录 B站"), { ok: !1, reason: "未能获取到 B站收藏夹" };
  const r = await C.getCreatedFolders(s.mid);
  if (!r || !r.length)
    return e("未能获取到 B站收藏夹，请确认已登录 B站"), { ok: !1, reason: "未能获取到 B站收藏夹" };
  const f = r.find((a) => a.title === "收集箱") || r.find((a) => a.title && a.title.includes("收集箱")) || r.find((a) => a.title && a.title.includes("收件箱")) || r.find((a) => a.title === "默认收藏夹") || r.find((a) => a.title && a.title.includes("默认")) || r[0];
  if (!f?.id)
    return e("未找到目标收藏夹，请检查 B站 收藏夹设置"), { ok: !1, reason: "未找到目标收藏夹" };
  e(`正在保存至「${f.title}」…`);
  const o = await C.addVideoToFavorite(f.id, i);
  if (o.ok)
    return e(`已成功保存到「${f.title}」`), { ok: !0, targetFolder: f };
  {
    const a = o.reason || "保存失败";
    return a.includes("已") || a.includes("exist") || a.includes("11201") ? e(`该视频已在「${f.title}」中`) : e(`保存失败：${a}`), o;
  }
}
function Ae(n) {
  const e = Array.isArray(n?.cues) ? n.cues : [], i = String(n?.desc || "").trim(), t = Array.isArray(n?.viewPoints) ? n.viewPoints : [], s = [];
  if (t.length > 0)
    for (let r = 0; r < t.length; r++) {
      const f = t[r], o = Math.max(0, Number(f.from || 0)), a = r + 1 < t.length ? Number(t[r + 1].from || 0) : 0, c = Math.max(o, Number(f.to || a || (e.length ? e[e.length - 1].to : o + 120))), d = String(f.content || f.title || f.part_name || `第 ${r + 1} 节`).trim(), p = e.filter((u) => u.from >= o && (a ? u.from < a : u.from <= c));
      s.push({
        id: r,
        from: o,
        to: c,
        title: d,
        cues: p.map((u, l) => ({ index: l, from: u.from, to: u.to, content: u.content })),
        source: "viewpoint"
      });
    }
  if (!s.length && i) {
    const r = /(?:^|\r?\n)\s*(?:\[?(\d{1,2}:)?(\d{1,2}):(\d{2})\]?)\s*(?:[-–—|：:\s]\s*)?([^\r\n]{2,80})/g;
    let f;
    const o = [];
    for (; (f = r.exec(i)) !== null; ) {
      const a = f[1] ? parseInt(f[1], 10) : 0, c = parseInt(f[2], 10), d = parseInt(f[3], 10), p = a * 3600 + c * 60 + d, u = f[4].replace(/^[-–—|：:\s]+/, "").trim();
      u && !/^(点赞|投币|收藏|关注|交流群|合作|vx|微信|qq|微博)/i.test(u) && o.push({ from: p, title: u });
    }
    if (o.length >= 2) {
      let a = !0;
      for (let c = 1; c < o.length; c++)
        if (o[c].from <= o[c - 1].from) {
          a = !1;
          break;
        }
      if (a)
        for (let c = 0; c < o.length; c++) {
          const d = o[c], p = o[c + 1], u = d.from, l = p ? p.from : e.length ? e[e.length - 1].to : u + 120, g = e.filter((h) => h.from >= u && (p ? h.from < p.from : h.from <= l));
          s.push({
            id: c,
            from: u,
            to: l,
            title: d.title,
            cues: g.map((h, b) => ({ index: b, from: h.from, to: h.to, content: h.content })),
            source: "desc"
          });
        }
    }
  }
  if (!s.length && e.length > 0) {
    let r = [], f = e[0].from;
    const o = (a = null) => {
      if (!r.length) return;
      const c = r[0].from, d = r[r.length - 1].to, p = r[0].content || "", u = p.replace(/^(那么|其实|所以|大家好|今天|那我们|接下来|然后|就是说)[,，\s]*/g, "").trim(), l = (u.length >= 4 ? u.slice(0, 24) : p.slice(0, 24)) || `小节 ${s.length + 1}`;
      s.push({
        id: s.length,
        from: c,
        to: a !== null ? a : d,
        title: l,
        cues: r.map((g, h) => ({ index: h, from: g.from, to: g.to, content: g.content })),
        source: "smart"
      }), r = [];
    };
    for (let a = 0; a < e.length; a++) {
      const c = e[a], d = e[a + 1];
      r.push(c);
      const p = c.to - f, u = d ? d.from - c.to : 0, l = /[。！？!?]$/.test(c.content), g = d && /^(接下来|第二|第三|第四|另外|总的来说|最后|在.+方面|回顾|来看)/.test(d.content);
      (u >= 2.2 && (p >= 18 || r.length >= 4) || p >= 45 && (l || g) || p >= 75 && (l || u >= 1)) && d && (o(d.from), f = d.from);
    }
    o();
  }
  return s.forEach((r) => {
    if (r.cues && r.cues.length > 0) {
      const f = r.cues.map((u) => u.content.trim()).filter(Boolean), o = [], a = [];
      let c = [], d = [], p = 0;
      for (let u = 0; u < r.cues.length; u++) {
        const l = r.cues[u];
        let g = (l.content || "").trim();
        g && (/[。！？!?；;：:，,、…”’）》】）]$/.test(g) || (u === r.cues.length - 1 || /^(为什么|为何|怎么|如何|什么|是否|谁)/.test(g) ? g += "。" : g += "，"), c.push(g), d.push({
          index: u,
          from: Number(l.from || 0),
          to: Number(l.to || 0),
          content: g
        }), p += g.length, /[。！？!?]$/.test(g) && (p >= 85 || d.length >= 4) && (o.push(c.join("")), a.push(d), c = [], d = [], p = 0));
      }
      c.length && (o.push(c.join("")), a.push(d)), r.paragraphs = o.length ? o : [f.join("，") + "。"], r.paragraphCues = a.length ? a : [r.cues.map((u, l) => ({ index: l, from: u.from, to: u.to, content: u.content }))];
    } else
      r.paragraphs = [r.title || "本小节暂无文本内容。"], r.paragraphCues = [];
  }), s;
}
async function Me(n) {
  const { channelKey: e, channel: i, cache: t, visibleCount: s, force: r, signal: f, readArchive: o } = n;
  if (f.throwIfAborted(), !i) throw new Error("订阅频道不存在");
  if (!r && t && Date.now() - t.at < 600 * 1e3 && t.editions?.length) {
    let h = s;
    return { editions: t.editions.map((m) => {
      const S = m.documents.slice(0, h);
      return h -= S.length, { ...m, documents: S };
    }).filter((m) => m.documents.length), cached: !0 };
  }
  const a = await o(f) || {}, c = Array.isArray(a[e]) ? a[e] : [], d = await C.api(`https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space?host_mid=${i.mid}`, { signal: f });
  if (f.throwIfAborted(), !Array.isArray(d?.items)) throw new Error("订阅动态返回格式异常");
  const u = d.items.map((h) => {
    const b = h?.modules || {}, m = b.module_author || {}, S = b.module_dynamic || {}, y = S.major?.archive || {}, w = y.bvid || "";
    return w ? {
      bvid: w,
      title: y.title || S.desc?.text || "视频投稿",
      desc: S.desc?.text || y.desc || "",
      cover: (y.cover || "").replace(/^http:/, "https:"),
      pubTs: Number(m.pub_ts || h.pub_ts || 0),
      author: m.name || i.fallbackName,
      play: y.stat?.play || 0,
      danmaku: y.stat?.danmaku || 0,
      durationText: y.duration_text || "",
      mid: i.mid
    } : null;
  }).filter(Boolean).sort((h, b) => b.pubTs - h.pubTs).slice(0, s), l = (h) => {
    const b = new Date(h * 1e3);
    return `${b.getFullYear()}-${String(b.getMonth() + 1).padStart(2, "0")}-${String(b.getDate()).padStart(2, "0")}`;
  }, g = [];
  for (const h of u) {
    f.throwIfAborted();
    const b = l(h.pubTs);
    let m = g.find((w) => w.date === b);
    m || (m = { date: b, documents: [], createdAt: Date.now() }, g.push(m));
    const S = r ? null : c.find((w) => w.date === b)?.documents?.find((w) => w.bvid === h.bvid);
    if (S?.hasSubtitle) {
      m.documents.push(S);
      continue;
    }
    const y = await C.fetchVideoSubtitleDetails(h.bvid, void 0, f);
    f.throwIfAborted(), m.documents.push({
      ...h,
      aid: y.aid || null,
      text: y.ok ? y.bodyText || h.desc || "没有字幕" : h.desc || "没有字幕",
      cues: y.cues || [],
      hasSubtitle: y.ok,
      viewPoints: y.viewPoints || []
    });
  }
  return { editions: g, cached: !1 };
}
const $ = "biliSubCustomChannelsV1", _ = "biliSubVideoArchivesV1";
function Ue(n) {
  return new Promise((e) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.get(n, e);
    else {
      const i = {};
      n.forEach((t) => {
        try {
          const s = localStorage.getItem(t);
          s && (i[t] = JSON.parse(s));
        } catch {
        }
      }), e(i);
    }
  });
}
function xe(n) {
  return new Promise((e, i) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.set(n, () => {
        const t = chrome.runtime?.lastError;
        t ? i(new Error(t.message || "存储写入失败")) : e();
      });
    else
      try {
        Object.entries(n).forEach(([t, s]) => {
          localStorage.setItem(t, JSON.stringify(s));
        }), e();
      } catch (t) {
        i(t);
      }
  });
}
function q(n, e) {
  const i = globalThis;
  typeof i.showBiliToast == "function" && i.showBiliToast(n, e);
}
class Fe {
  constructor(e) {
    this.options = e, this.subChannels = {}, this.subState = {
      channelKey: "",
      viewMode: "srt",
      loading: !1,
      editions: [],
      activeDate: "",
      activeDocBvid: "",
      visibleCounts: {},
      cache: {}
    }, this.subCustomChannelsLoaded = !1, this.subscriptionActive = !1, this.subscriptionRevision = 0, this.subscriptionRequest = null, this.subscriptionArchiveQueue = Promise.resolve();
  }
  async ensureSubCustomChannels(e) {
    if (e?.throwIfAborted(), this.subCustomChannelsLoaded) return;
    const i = e ? await this.options.readChannelStorage([$], e) : await Ue([$]);
    if (e?.throwIfAborted(), this.subCustomChannelsLoaded) return;
    (Array.isArray(i[$]) ? i[$] : []).forEach((s) => {
      if (!s?.mid) return;
      const r = `up-${s.mid}`;
      this.subChannels[r] = {
        mid: String(s.mid),
        fallbackName: s.name || `UP ${s.mid}`,
        title: s.name || `UP ${s.mid}`,
        custom: !0
      };
    }), this.subCustomChannelsLoaded = !0;
  }
  async saveSubCustomChannels() {
    const e = Object.values(this.subChannels).filter((i) => i.custom).map((i) => ({ mid: i.mid, name: i.fallbackName }));
    await xe({ [$]: e });
  }
  async subscribeFollowedBiliUp(e) {
    const i = String(e?.mid || "");
    if (!i) return;
    const t = this.subscriptionRevision;
    await this.ensureSubCustomChannels();
    const s = `up-${i}`;
    this.subChannels[s] = {
      mid: i,
      fallbackName: e.name || `UP ${i}`,
      title: e.name || `UP ${i}`,
      custom: !0
    }, this.subState.cache[s] ||= { at: 0, editions: [] }, this.subState.visibleCounts[s] = 3, await this.saveSubCustomChannels(), this.subscriptionActive && t === this.subscriptionRevision && await this.loadSubVideo(!0, { channelKey: s });
  }
  async addBiliSubChannel() {
    const i = globalThis.LogicWeaverBiliOrganizerDialogs;
    if (!i) {
      q("添加弹窗尚未加载，请刷新页面");
      return;
    }
    const t = /* @__PURE__ */ new Map();
    i.openChannelPicker(async (s) => {
      const r = t.get(String(s));
      if (!r) throw new Error("未找到该 UP 主");
      await this.subscribeFollowedBiliUp(r);
    });
    try {
      await this.options.initUpGroups();
      const s = await this.options.loadFollowedUps(!1), r = new Set(Object.values(this.subChannels).map((o) => String(o.mid)));
      (s || []).forEach((o) => t.set(String(o.mid), o));
      const f = (this.options.getUpGroups() || []).map((o) => ({
        id: String(o.id),
        name: String(o.name || "未命名分组"),
        mids: K(this.options.getUpGroups(), o.id)
      }));
      i.updateChannelPicker({
        loading: !1,
        error: "",
        groups: f,
        items: (s || []).map((o) => ({
          mid: String(o.mid),
          name: String(o.name || `UP ${o.mid}`),
          face: String(o.face || ""),
          added: r.has(String(o.mid))
        }))
      });
    } catch (s) {
      i.updateChannelPicker({ loading: !1, error: s?.message || "无法读取关注列表" });
    }
  }
  getActiveSubscriptionDocument() {
    const i = (this.subState.editions || []).flatMap((t) => t.documents || []);
    return i.find((t) => t.bvid === this.subState.activeDocBvid) || i[0] || null;
  }
  publishSubscriptionSnapshot() {
    if (!this.subscriptionActive) return;
    const e = this.subState.channelKey, i = this.subChannels[e], t = (this.subState.editions || []).flatMap((a) => a.documents || []), s = this.getActiveSubscriptionDocument(), r = s ? this.extractChapters(s) : [], f = Array.isArray(s?.cues) ? s.cues : [], o = de(s?.desc || s?.text || "");
    v.updateOrganizer({
      subscriptionTitle: String(i?.fallbackName || i?.title || "订阅视频"),
      subscriptionSubtitle: "订阅视频 · AI 逐字字幕稿 · 点击台词即刻跳转播放",
      subscriptionScriptMode: "lyrics",
      subscriptionChannels: Object.entries(this.subChannels).map(([a, c]) => ({
        id: a,
        name: String(c.fallbackName || c.title || a),
        active: a === e
      })),
      subscriptionVideos: t.map((a) => ({
        bvid: String(a.bvid || ""),
        title: String(a.title || a.bvid || "未命名视频"),
        duration: String(a.durationText || ""),
        active: a.bvid === s?.bvid
      })),
      subscriptionChapters: r.map((a) => ({
        title: String(a.title || "未命名章节"),
        from: Number(a.from || 0),
        to: Number(a.to || 0),
        fromText: D(a.from),
        toText: D(a.to),
        paragraphs: (a.paragraphs || []).map(String),
        paragraphCues: (a.paragraphCues || []).map(
          (c) => (c || []).map((d, p) => ({
            index: Number(d.index ?? p),
            from: Number(d.from || 0),
            to: Number(d.to || 0),
            timeText: D(d.from),
            content: String(d.content || "")
          }))
        ),
        cues: (a.cues || []).map((c, d) => ({
          index: Number(c.index ?? d),
          from: Number(c.from || 0),
          to: Number(c.to || 0),
          timeText: D(c.from),
          content: String(c.content || "")
        }))
      })),
      subscriptionCues: f.map((a, c) => ({
        index: c,
        from: Number(a.from || 0),
        to: Number(a.to || 0),
        timeText: D(a.from),
        content: String(a.content || "")
      })),
      subscriptionDescription: o,
      subscriptionCurrent: s ? {
        bvid: String(s.bvid || ""),
        aid: String(s.aid || ""),
        title: String(s.title || s.bvid || "未命名视频"),
        author: String(s.author || i?.fallbackName || "UP主"),
        cover: String(s.cover || "").replace(/^http:/, "https:"),
        description: String(s.desc || ""),
        playCount: L(s.play || 0),
        danmakuCount: L(s.danmaku || 0),
        duration: String(s.durationText || "")
      } : null
    });
  }
  extractChapters(e) {
    return Ae(e);
  }
  async copyActiveSubscriptionScript() {
    const e = this.getActiveSubscriptionDocument(), i = v.state.organizer.subscriptionCues || [], t = e ? String(e.text || e.cues?.map((s) => s.content).filter(Boolean).join(`
`) || "").trim() : i.map((s) => s.content).filter(Boolean).join(`
`).trim();
    if (!t) {
      q("当前视频暂无可复制的字幕稿");
      return;
    }
    try {
      await navigator.clipboard.writeText(t), q("字幕稿已复制为纯文本");
    } catch {
      q("复制失败，请检查剪贴板权限");
    }
  }
  cancelSubscription() {
    this.subscriptionRevision++;
    const e = this.subscriptionRequest;
    this.subscriptionRequest = null, clearTimeout(this.subscriptionTimer), e?.abort(), this.subState.loading = !1;
  }
  setSubscriptionActive(e) {
    this.subscriptionActive = e, e || (this.cancelSubscription(), v.state.organizer.mode === "subscription" && v.updateOrganizer({ subscriptionLoading: !1 }));
  }
  loadSubVideoData(e, i, t, s) {
    return Me({
      channelKey: e,
      channel: this.subChannels[e],
      cache: this.subState.cache[e],
      visibleCount: i,
      force: t,
      signal: s,
      readArchive: async (r) => (await this.options.readChannelStorage([_], r))[_]
    });
  }
  async loadSubVideo(e = !1, i = {}) {
    if (!this.subscriptionActive) return;
    this.cancelSubscription();
    const t = new AbortController();
    this.subscriptionRequest = t;
    const s = t.signal, r = () => this.subscriptionActive && this.subscriptionRequest === t, f = () => {
      if (s.throwIfAborted(), !r()) throw new DOMException("Stale subscription read", "AbortError");
    };
    let o = i.channelKey || this.subState.channelKey;
    this.subState.loading = !0, v.updateOrganizer({ subscriptionLoading: !0, subscriptionError: "" }), this.subscriptionTimer = setTimeout(() => {
      r() && (this.cancelSubscription(), v.updateOrganizer({ subscriptionLoading: !1, subscriptionError: "字幕订阅读取超时，请手动重试" }));
    }, 6e4);
    try {
      if (await this.ensureSubCustomChannels(s), f(), this.subChannels[o] || (o = Object.keys(this.subChannels)[0] || ""), !o) {
        this.subState.channelKey = "", this.subState.editions = [], this.subState.activeDocBvid = "", this.publishSubscriptionSnapshot();
        return;
      }
      this.subState.channelKey || (this.subState.channelKey = o);
      const a = i.visibleCount ?? Math.max(3, Number(this.subState.visibleCounts[o] || 3));
      this.publishSubscriptionSnapshot();
      const { editions: c, cached: d } = await this.loadSubVideoData(o, a, e, s);
      f();
      const p = d ? Promise.resolve() : this.subscriptionArchiveQueue.catch(() => {
      }).then(async () => {
        f();
        const u = await this.options.readChannelStorage([_], s);
        f();
        const l = u[_];
        if (l != null && (typeof l != "object" || Array.isArray(l))) throw new Error("字幕归档格式异常，未覆盖");
        await new Promise((g, h) => {
          const b = { [_]: { ...l, [o]: c } };
          try {
            typeof chrome < "u" && chrome?.storage?.local ? chrome.storage.local.set(b, () => {
              chrome.runtime?.lastError ? h(new Error("字幕归档保存失败")) : g();
            }) : (localStorage.setItem(_, JSON.stringify(b[_])), g());
          } catch (m) {
            h(m);
          }
        });
      });
      d || (this.subscriptionArchiveQueue = p.catch(() => {
      })), await p, f(), o !== this.subState.channelKey && (this.subState.activeDate = "", this.subState.activeDocBvid = ""), this.subState.channelKey = o, this.subState.visibleCounts[o] = a, this.subState.editions = c, d || (this.subState.cache[o] = { at: Date.now(), editions: c }), this.publishSubscriptionSnapshot();
    } catch (a) {
      r() && !s.aborted && v.updateOrganizer({ subscriptionError: `${this.subChannels[o]?.fallbackName || o}：${a?.message || "字幕订阅读取失败"}（未切换或增加条数，可重新选择该频道重试）` });
    } finally {
      r() && (clearTimeout(this.subscriptionTimer), this.subscriptionRequest = null, this.subState.loading = !1, v.updateOrganizer({ subscriptionLoading: !1 }));
    }
  }
  openLocalPlaybackView(e) {
    e?.bvid && (this.options.suspendEmbeddedPlayback(), W.openVideo({
      bvid: e.bvid,
      aid: e.aid || e.id || "",
      title: e.title || e.bvid,
      author: e.author || e.upper || "",
      cover: e.cover || "",
      url: e.videoUrl || `https://www.bilibili.com/video/${e.bvid}`
    }));
  }
  async openSubVideoView() {
    this.options.suspendEmbeddedPlayback(), v.updateOrganizer({ mode: "subscription", subscriptionLoading: !1, subscriptionError: "" }), this.publishSubscriptionSnapshot(), await this.loadSubVideo(!1);
  }
}
const Ge = "biliEmbeddedPlaybackPositionsV1", Q = /* @__PURE__ */ new Map();
let Z = 0;
function Ve(n) {
  return new Promise((e, i) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.set(n, () => {
        const t = chrome.runtime?.lastError;
        t ? i(new Error(t.message || "存储写入失败")) : e();
      });
    else
      try {
        Object.entries(n).forEach(([t, s]) => {
          localStorage.setItem(t, JSON.stringify(s));
        }), e();
      } catch (t) {
        i(t);
      }
  });
}
function ae(n) {
  const e = n?.dataset?.bvid;
  !e || !Number.isFinite(n.currentTime) || (Q.set(e, Math.max(0, n.currentTime)), clearTimeout(Z), Z = window.setTimeout(() => {
    Ve({ [Ge]: Object.fromEntries(Q) }).catch(() => {
    });
  }, 350));
}
function Te(n = document) {
  const e = n.querySelector(".bili-sub-native-video");
  e && (ae(e), e.pause()), n.querySelectorAll(
    ".bili-mini-player video, #bili-theater-video, #bili-radio-audio, video, audio"
  ).forEach((i) => {
    try {
      i.pause();
    } catch {
    }
  });
}
function J(n) {
  const e = globalThis;
  typeof e.showBiliToast == "function" && e.showBiliToast(n);
}
function _e(n) {
  v.onAction((e, i) => {
    switch (e) {
      case "open-sub-video":
        n.openSubVideoView();
        break;
      case "open-cache":
        n.openCachedView();
        break;
      case "cache-play": {
        const t = v.state.organizer.cachedVideos.find((s) => s.id === String(i));
        t && import("./cache.service-Ba9jlSOR.js").then(({ openCachedBiliVideo: s }) => s(t));
        break;
      }
      case "cache-open-web": {
        const t = v.state.organizer.cachedVideos.find((s) => s.id === String(i));
        t?.bvid && chrome?.tabs?.create?.({ url: `https://www.bilibili.com/video/${t.bvid}`, active: !0 });
        break;
      }
      case "cache-delete":
        J("删除缓存请先在缓存文件夹中手动处理");
        break;
      case "special-play-page":
        import("./organizer-actions-BQg5mtPf.js").then(({ biliOrganizerActions: t }) => t.playSpecialPage());
        break;
      case "open-following":
        n.openFollowingView();
        break;
      case "open-recommendations":
        n.openRecommendationView();
        break;
      case "recommendations-refresh":
        n.recommendations.refresh();
        break;
      case "recommendations-page":
        n.recommendations.goToPage(Number(i));
        break;
      case "following-refresh":
        n.loadFollowing(!0);
        break;
      case "following-group":
        n.loadFollowing(!1, { currentGroupId: String(i || "__all__"), selectedUpMid: "", page: 1 });
        break;
      case "following-member":
        n.loadFollowing(!1, { selectedUpMid: String(i || ""), page: 1 });
        break;
      case "following-page": {
        const t = Number(i);
        if (n.feedState.loading || !Number.isInteger(t) || t < 1 || Math.abs(t - n.feedState.page) !== 1 || t > n.feedState.page && (!n.feedState.hasMore || n.feedState.currentGroupId === "__all__" && !n.feedState.nextOffset)) break;
        n.loadFollowing(!1, { page: t, pendingScroll: !0 });
        break;
      }
      case "following-manage-groups": {
        const t = n.feedState.currentGroupId !== "__all__" ? n.feedState.currentGroupId : "";
        n.openBiliUpGroupManagerDialog(t, "", i === "create");
        break;
      }
      case "following-preview-member": {
        const t = (n.upGroupsState.followingsCache || []).find((s) => String(s.mid) === String(i?.id));
        t && n.showUpRecentVideosPreview(
          { preventDefault() {
          }, stopPropagation() {
          }, clientX: i?.clientX || 0, clientY: i?.clientY || 0 },
          { mid: String(t.mid), name: t.name, face: t.face, sign: t.sign || "" }
        );
        break;
      }
      case "subscription-channel": {
        const t = String(i || "");
        t && n.subChannels[t] && n.loadSubVideo(!1, { channelKey: t });
        break;
      }
      case "subscription-video": {
        const t = String(i || "");
        if (t && t !== n.subState.activeDocBvid) {
          n.subState.activeDocBvid = t;
          const s = (n.subState.editions || []).find((r) => (r.documents || []).some((f) => f.bvid === t));
          s && (n.subState.activeDate = s.date), n.publishSubscriptionSnapshot();
        }
        break;
      }
      case "subscription-add-channel":
        n.addBiliSubChannel();
        break;
      case "subscription-load-more": {
        if (n.subState.loading) break;
        const t = n.subState.channelKey;
        if (!t) break;
        const s = Math.max(3, Number(n.subState.visibleCounts[t] || 3)) + 3;
        n.loadSubVideo(!0, { visibleCount: s });
        break;
      }
      case "subscription-copy-script":
        n.copyActiveSubscriptionScript();
        break;
      case "subscription-refresh":
        n.loadSubVideo(!0);
        break;
      case "subscription-script-mode": {
        localStorage.setItem("biliSubScriptMode", "lyrics"), n.publishSubscriptionSnapshot();
        break;
      }
      case "subscription-seek": {
        const t = Number(i?.from), s = n.getActiveSubscriptionDocument(), r = v.state.organizer.subscriptionCurrent;
        if (Number.isFinite(t) && (s || r)) {
          const f = document.querySelector(".bili-sub-native-video");
          f ? (f.currentTime = Math.max(0, t - 0.1), f.play().catch(() => {
          })) : s && (W.openVideo({
            bvid: s.bvid,
            aid: String(s.aid || ""),
            title: s.title || s.bvid,
            cover: s.cover
          }), setTimeout(() => {
            const o = document.querySelector("#bili-theater-video");
            o && (o.currentTime = Math.max(0, t - 0.1), o.play().catch(() => {
            }));
          }, 100));
        }
        break;
      }
      case "subscription-copy-description": {
        const t = n.getActiveSubscriptionDocument(), s = v.state.organizer, r = t?.desc || t?.text || s.subscriptionCurrent?.description || s.subscriptionDescription.join(`
`);
        r && navigator.clipboard.writeText(r).then(() => {
          J("视频简介已复制");
        }).catch(() => {
          J("复制简介失败");
        });
        break;
      }
      case "subscription-open-player": {
        const t = n.getActiveSubscriptionDocument();
        t && W.openVideo({
          bvid: t.bvid,
          aid: String(t.aid || ""),
          title: t.title || t.bvid,
          cover: t.cover
        });
        break;
      }
    }
  });
}
function ee(n) {
  return new Promise((e) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.get(n, e);
    else {
      const i = {};
      n.forEach((t) => {
        try {
          const s = localStorage.getItem(t);
          s && (i[t] = JSON.parse(s));
        } catch {
        }
      }), e(i);
    }
  });
}
function te(n, e) {
  return new Promise((i, t) => {
    let s = !1;
    const r = (o, a) => {
      s || (s = !0, e.removeEventListener("abort", f), a ? t(a) : i(o || {}));
    }, f = () => r(void 0, new DOMException("Channel read cancelled", "AbortError"));
    if (e.aborted) {
      f();
      return;
    }
    e.addEventListener("abort", f, { once: !0 });
    try {
      if (typeof chrome < "u" && chrome?.storage?.local)
        chrome.storage.local.get(n, (o) => {
          const a = chrome.runtime?.lastError;
          r(o, a ? new Error("读取频道本地数据失败") : void 0);
        });
      else {
        const o = {};
        for (const a of n) {
          const c = localStorage.getItem(a);
          c !== null && (o[a] = JSON.parse(c));
        }
        r(o);
      }
    } catch (o) {
      r(void 0, o);
    }
  });
}
function ie(n) {
  return new Promise((e, i) => {
    if (typeof chrome < "u" && chrome?.storage?.local)
      chrome.storage.local.set(n, () => {
        const t = chrome.runtime?.lastError;
        t ? i(new Error(t.message || "存储写入失败")) : e();
      });
    else
      try {
        Object.entries(n).forEach(([t, s]) => {
          localStorage.setItem(t, JSON.stringify(s));
        }), e();
      } catch (t) {
        i(t);
      }
  });
}
function O(n, e) {
  const i = globalThis;
  typeof i.showBiliToast == "function" && i.showBiliToast(n, e);
}
class k {
  constructor() {
    this.following = new me({
      suspendEmbeddedPlayback: () => this.suspendEmbeddedPlayback(),
      getUpGroups: () => this.upGroupsState.groups,
      setUpGroups: (e) => {
        this.upGroupsState.groups = e;
      },
      getFollowingsCache: () => this.upGroupsState.followingsCache,
      setFollowingsCache: (e) => {
        this.upGroupsState.followingsCache = e;
      },
      readChannelStorage: (e, i) => te(e, i),
      fetchUpLatestVideos: (e, i, t) => this.fetchUpLatestVideos(e, i, t)
    }), this.feedState = this.following.feedState, this.upGroupsState = {
      groups: [],
      followingsCache: [],
      loadingFollowings: !1,
      selectedManageGroupId: ""
    }, this.recommendations = new pe({
      api: (e, i) => C.api(e, { signal: i }),
      publish: (e) => v.updateOrganizer(e),
      scrollToStart: () => document.querySelector("#fo-body")?.closest("section")?.scrollIntoView({ block: "start" })
    }), this.rcmdState = this.recommendations.state, this.subscription = new Fe({
      suspendEmbeddedPlayback: () => this.suspendEmbeddedPlayback(),
      getUpGroups: () => this.upGroupsState.groups,
      initUpGroups: () => this.initBiliUpGroups(),
      loadFollowedUps: (e) => this.loadFollowedUps(e),
      readChannelStorage: (e, i) => te(e, i)
    }), this.subChannels = this.subscription.subChannels, this.subState = this.subscription.subState, this.actionSubscriptionBound = !1, this.searchActions = {
      search: async (e, i = 1, t = 12) => {
        const { ik: s, sk: r } = await C.getWbiKeys(), { signedQuery: f } = ue(
          { search_type: "video", keyword: e, page: i, page_size: t },
          s,
          r
        );
        return C.api(`https://api.bilibili.com/x/web-interface/wbi/search/type?${f}`);
      },
      favorite: (e) => this.saveBiliVideoToDefaultFavorite({ ...e }),
      cache: async (e) => {
        const { cacheBiliVideo: i } = await import("./cache.service-Ba9jlSOR.js");
        return i({ ...e });
      },
      local: (e) => (this.openLocalPlaybackView({ ...e, videoUrl: `https://www.bilibili.com/video/${e.bvid}` }), !0)
    }, this.bindFavoritesActions();
  }
  static getInstance() {
    return k.instance || (k.instance = new k()), k.instance;
  }
  // ---------- 1. 关注分组与 UP 主管理 ----------
  async initBiliUpGroups() {
    const e = await ee(["biliFollowingGroupsV1", "biliFollowingsCacheV1", "biliUnfollowedMidsV1"]);
    this.upGroupsState.groups = Array.isArray(e.biliFollowingGroupsV1) ? e.biliFollowingGroupsV1 : [];
    const i = new Set((Array.isArray(e.biliUnfollowedMidsV1) ? e.biliUnfollowedMidsV1 : []).map(String));
    if (Array.isArray(e.biliFollowingsCacheV1?.list) && (this.upGroupsState.followingsCache = e.biliFollowingsCacheV1.list.filter(
      (t) => !i.has(String(t?.mid))
    )), i.size > 0 && this.upGroupsState.groups.length > 0) {
      let t = !1;
      this.upGroupsState.groups.forEach((s) => {
        if (Array.isArray(s.upMids)) {
          const r = s.upMids.length;
          s.upMids = s.upMids.filter((f) => !i.has(String(f))), s.upMids.length !== r && (t = !0);
        }
      }), t && await this.saveBiliUpGroups();
    }
  }
  async saveBiliUpGroups() {
    await ie({ biliFollowingGroupsV1: this.upGroupsState.groups });
  }
  async loadFollowedUps(e = !1, i) {
    const t = await ee(["biliFollowingsCacheV1", "biliUnfollowedMidsV1"]), s = new Set((Array.isArray(t.biliUnfollowedMidsV1) ? t.biliUnfollowedMidsV1 : []).map(String));
    if (!e && this.upGroupsState.followingsCache?.length && Date.now() - Number(t.biliFollowingsCacheV1?.updatedAt || 0) < 36e5)
      return this.upGroupsState.followingsCache = this.upGroupsState.followingsCache.filter(
        (r) => !s.has(String(r?.mid))
      ), this.upGroupsState.followingsCache;
    if (!e && t.biliFollowingsCacheV1?.list?.length && Date.now() - (t.biliFollowingsCacheV1.updatedAt || 0) < 36e5)
      return this.upGroupsState.followingsCache = t.biliFollowingsCacheV1.list.filter(
        (r) => !s.has(String(r?.mid))
      ), this.upGroupsState.followingsCache;
    this.upGroupsState.loadingFollowings = !0;
    try {
      const r = await C.getUserNav();
      if (!r.isLogin) return [];
      const f = String(r.mid), o = 24, a = await C.api(`https://api.bilibili.com/x/relation/followings?vmid=${f}&ps=${o}&pn=1`);
      if (!Array.isArray(a?.list)) return [];
      const c = /* @__PURE__ */ new Map(), d = (g) => {
        for (const h of g)
          !h?.mid || s.has(String(h.mid)) || c.set(String(h.mid), {
            mid: String(h.mid),
            name: h.uname || "UP主",
            face: String(h.face || "").replace(/^http:/, "https:"),
            sign: h.sign || ""
          });
        this.upGroupsState.followingsCache = Array.from(c.values()), i?.();
      };
      d(a.list);
      const p = Math.ceil(Number(a.total || a.list.length) / o);
      let u = !0;
      for (let g = 2; g <= p; g += 2) {
        const h = [g, g + 1].filter((m) => m <= p), b = await Promise.allSettled(h.map((m) => C.api(`https://api.bilibili.com/x/relation/followings?vmid=${f}&ps=${o}&pn=${m}`)));
        for (const m of b)
          m.status === "fulfilled" && Array.isArray(m.value?.list) ? d(m.value.list) : u = !1;
      }
      const l = Array.from(c.values());
      return u ? await ie({ biliFollowingsCacheV1: { mid: f, updatedAt: Date.now(), list: l } }) : O("部分关注分页加载失败，可稍后刷新重试"), l;
    } catch (r) {
      return console.error("加载关注列表异常:", r), (this.upGroupsState.followingsCache || []).filter((f) => !s.has(String(f?.mid)));
    } finally {
      this.upGroupsState.loadingFollowings = !1;
    }
  }
  fetchUpLatestVideos(e, i = 6, t) {
    return re(e, i, t);
  }
  followBiliUp(e) {
    return oe(e);
  }
  unfollowBiliUp(e) {
    return ne(e);
  }
  showCustomConfirmModal(e) {
    we(e, O);
  }
  showUpRecentVideosPreview(e, i) {
    const t = globalThis;
    ve(e, i, {
      getFollowings: () => this.upGroupsState.followingsCache,
      setFollowings: (s) => {
        this.upGroupsState.followingsCache = s;
      },
      getGroups: () => this.upGroupsState.groups,
      saveGroups: () => this.saveBiliUpGroups(),
      clearAggregationCache: () => this.following.clearAggregationCache(),
      notifyToast: (s) => O(s),
      refreshManager: () => {
        typeof t.__refreshBiliUpGroupManager == "function" && t.__refreshBiliUpGroupManager();
      }
    });
  }
  openBiliUpGroupManagerDialog(e = "", i = "", t = !1) {
    return be(
      {
        initGroups: () => this.initBiliUpGroups(),
        getGroups: () => this.upGroupsState.groups,
        setGroups: (s) => {
          this.upGroupsState.groups = s;
        },
        getFollowings: () => this.upGroupsState.followingsCache,
        saveGroups: () => this.saveBiliUpGroups(),
        loadFollowedUps: (s, r) => this.loadFollowedUps(s, r),
        showConfirmModal: (s) => this.showCustomConfirmModal(s),
        previewUp: (s, r) => this.showUpRecentVideosPreview(s, r),
        notifyToast: (s) => O(s)
      },
      e,
      i,
      t
    );
  }
  // ---------- 2. 正在关注流 (委托至 BiliFollowingCoordinator) ----------
  setFollowingActive(e) {
    this.following.setFollowingActive(e);
  }
  openFollowingView() {
    this.following.openFollowingView();
  }
  loadFollowing(e = !1, i = {}) {
    return this.following.loadFollowing(e, i);
  }
  publishFeedSnapshot() {
    this.following.publishFeedSnapshot();
  }
  // ---------- 3. 个性推荐流 (Recommendations) ----------
  openRecommendationView() {
    this.suspendEmbeddedPlayback(), v.updateOrganizer({ mode: "recommendations", specialLoading: !1, specialError: "" }), this.publishRecommendationSnapshot(), this.recommendations.state.videos.length || this.loadRecommendations(!0);
  }
  setRecommendationsActive(e) {
    this.recommendations.setActive(e), !e && v.state.organizer.mode === "recommendations" && v.updateOrganizer({ specialLoading: !1 });
  }
  loadRecommendations(e = !1) {
    return this.recommendations.loadRecommendations(e);
  }
  publishRecommendationSnapshot() {
    this.recommendations.publishRecommendationSnapshot();
  }
  saveBiliVideoToDefaultFavorite(e) {
    return Ce(e, O);
  }
  // ---------- 5. 订阅频道与 AI 章节字幕台 (委托至 BiliSubscriptionCoordinator) ----------
  ensureSubCustomChannels(e) {
    return this.subscription.ensureSubCustomChannels(e);
  }
  saveSubCustomChannels() {
    return this.subscription.saveSubCustomChannels();
  }
  subscribeFollowedBiliUp(e) {
    return this.subscription.subscribeFollowedBiliUp(e);
  }
  addBiliSubChannel() {
    return this.subscription.addBiliSubChannel();
  }
  getActiveSubscriptionDocument() {
    return this.subscription.getActiveSubscriptionDocument();
  }
  publishSubscriptionSnapshot() {
    this.subscription.publishSubscriptionSnapshot();
  }
  extractChapters(e) {
    return this.subscription.extractChapters(e);
  }
  copyActiveSubscriptionScript() {
    return this.subscription.copyActiveSubscriptionScript();
  }
  setSubscriptionActive(e) {
    this.subscription.setSubscriptionActive(e);
  }
  loadSubVideo(e = !1, i = {}) {
    return this.subscription.loadSubVideo(e, i);
  }
  rememberEmbeddedPosition(e) {
    ae(e);
  }
  suspendEmbeddedPlayback(e = document) {
    Te(e);
  }
  openLocalPlaybackView(e) {
    this.subscription.openLocalPlaybackView(e);
  }
  openSubVideoView() {
    return this.subscription.openSubVideoView();
  }
  // ---------- 6. 独立页快捷频道与动作总线 ----------
  openCachedView() {
    return import("./organizer-actions-BQg5mtPf.js").then(({ biliOrganizerActions: e }) => e.openCache());
  }
  bindFavoritesActions() {
    this.actionSubscriptionBound || (this.actionSubscriptionBound = !0, _e(this));
  }
}
const ke = k.getInstance();
export {
  Ge as BILI_EMBEDDED_POS_KEY,
  _ as BILI_SUB_ARCHIVES_KEY,
  $ as BILI_SUB_CHANNELS_KEY,
  k as BilibiliChannelService,
  ke as bilibiliChannelService,
  L as formatBiliCompactNumber,
  H as formatBiliDuration,
  D as formatSrtTime,
  se as parseDurationToSeconds,
  de as parseTranscriptParagraphs
};
