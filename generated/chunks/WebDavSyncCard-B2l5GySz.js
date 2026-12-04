import { d as X, o as Z, f as c, g as b, h as t, t as v, p as C, v as A, M as H, j as m, b as y, m as U, A as ie, F as j, i as P, n as K, u as re, r as de } from "./vendor-vue-CDQTI_pw.js";
import { w as M, a as ue, i as R, t as N, b as O, l as pe, j as ve, k as ce } from "./webdav.service-D8xCX_m0.js";
import { _ as be } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { g as G, N as Y, r as T, h as fe, b as Q, j as xe, f as ye } from "./sync.service-Cr_i8qXh.js";
import { e as ge } from "./origin-permissions-B9FToeeV.js";
const me = {
  class: "vault-settings",
  "aria-label": "备份加密"
}, we = { class: "status" }, he = { class: "inputs" }, ke = ["disabled"], _e = ["disabled"], $e = { class: "vault-option" }, Se = ["disabled"], Ce = { class: "vault-option" }, De = ["disabled"], ze = { class: "actions" }, Ae = ["disabled"], Ve = ["disabled"], We = ["disabled"], Ue = {
  key: 0,
  role: "status"
}, je = /* @__PURE__ */ X({
  __name: "BackupEncryptionSettings",
  props: {
    webdavPassword: {},
    disabled: { type: Boolean }
  },
  emits: ["changed"],
  setup(S, { emit: B }) {
    const w = S, r = B, h = y(""), o = y(""), f = y(!0), d = y(!1), u = y(!0), k = y(!1), n = y(!1), p = y("");
    async function g() {
      try {
        d.value = !!await M.get(), u.value = d.value ? await ue() : !0, k.value = !0;
      } catch {
        p.value = "无法读取本机口令状态，请检查浏览器存储。";
      }
    }
    async function x() {
      if (!(n.value || w.disabled || !k.value)) {
        if (h.value.length < 8) {
          p.value = "备份口令至少需要 8 个字符。";
          return;
        }
        if (h.value !== o.value) {
          p.value = "两次输入的备份口令不一致。";
          return;
        }
        if (w.webdavPassword && h.value === w.webdavPassword) {
          p.value = "备份口令需与 WebDAV 应用密码不同。";
          return;
        }
        if (!(d.value && !window.confirm("替换本机已记住的备份口令？这不会修改云端加密口令；若新口令不同，仍需原口令才能读取旧备份。"))) {
          n.value = !0, p.value = "";
          try {
            await M.remember(h.value, f.value), await R(u.value), h.value = "", o.value = "", d.value = !0, p.value = "口令已保存；云端同步时才会验证。请先手动上传或恢复一次以建立自动同步基准。", r("changed");
          } catch {
            p.value = "口令保存未确认，请检查浏览器存储后重试。";
          } finally {
            n.value = !1;
          }
        }
      }
    }
    async function z() {
      if (!(n.value || w.disabled) && window.confirm("只清除本设备记住的备份口令，不删除本机登录或云端文件。忘记口令后旧加密备份无法解密；要重新开始请使用新的备份文件名。确认吗？")) {
        n.value = !0, p.value = "";
        try {
          await R(!1), await M.forget(), u.value = !1, d.value = !1, h.value = "", o.value = "", p.value = "已忘记本机口令；现有账号和云端备份未修改。", r("changed");
        } catch {
          p.value = "清除未确认，请检查浏览器存储后重试。";
        } finally {
          n.value = !1;
        }
      }
    }
    async function E() {
      if (!(!k.value || n.value || w.disabled || !d.value)) {
        n.value = !0;
        try {
          await R(u.value), p.value = u.value ? "已开启启动时自动同步；需先手动同步建立基准。" : "已关闭自动同步。";
        } catch {
          u.value = !u.value, p.value = "自动同步设置未确认，请重试。";
        } finally {
          n.value = !1;
        }
      }
    }
    return Z(() => {
      g();
    }), (V, i) => (c(), b("section", me, [
      i[7] || (i[7] = t("strong", null, "🔐 WebDAV 备份加密", -1)),
      i[8] || (i[8] = t("p", null, "上传前在本机加密整个备份；新设备先输入相同口令。忘记口令将无法解密旧备份。", -1)),
      t("p", we, v(k.value ? d.value ? "本机已有备份口令" : "本机尚未设置备份口令" : p.value ? "口令状态不可用" : "正在读取口令状态…"), 1),
      t("div", he, [
        C(t("input", {
          "onUpdate:modelValue": i[0] || (i[0] = (_) => h.value = _),
          disabled: n.value || S.disabled,
          type: "password",
          autocomplete: "new-password",
          placeholder: "独立备份口令（至少 8 位）",
          "aria-label": "备份口令"
        }, null, 8, ke), [
          [A, h.value]
        ]),
        C(t("input", {
          "onUpdate:modelValue": i[1] || (i[1] = (_) => o.value = _),
          disabled: n.value || S.disabled,
          type: "password",
          autocomplete: "new-password",
          placeholder: "再次输入备份口令",
          "aria-label": "确认备份口令"
        }, null, 8, _e), [
          [A, o.value]
        ])
      ]),
      t("label", $e, [
        C(t("input", {
          "onUpdate:modelValue": i[2] || (i[2] = (_) => f.value = _),
          type: "checkbox",
          disabled: n.value || S.disabled
        }, null, 8, Se), [
          [H, f.value]
        ]),
        i[5] || (i[5] = t("span", null, "在这台设备上记住口令（重启后仍可用）", -1))
      ]),
      t("label", Ce, [
        C(t("input", {
          "onUpdate:modelValue": i[3] || (i[3] = (_) => u.value = _),
          type: "checkbox",
          disabled: n.value || S.disabled || !k.value,
          onChange: E
        }, null, 40, De), [
          [H, u.value]
        ]),
        i[6] || (i[6] = t("span", null, "启动时自动同步；出现冲突时暂停并提示", -1))
      ]),
      i[9] || (i[9] = t("small", null, "建议使用至少 12 位、且不与其他服务共用的口令。勾选后口令保存在本机扩展存储中，不是系统钥匙串；不勾选则浏览器退出后清除。口令不会上传至 WebDAV。加密备份不保护 HTTP 连接中传输的 WebDAV 登录密码，请使用 HTTPS。请先更新所有同步设备，旧版插件可能把备份以明文覆盖；云端历史版本也可能保留旧明文。提示词、文章及分类已纳入加密备份。恢复前请更新所有设备并刷新所有旧标签页；冲突时同步会暂停，请继续单独导出备份。", -1)),
      t("div", ze, [
        !k.value && p.value ? (c(), b("button", {
          key: 0,
          type: "button",
          disabled: n.value || S.disabled,
          onClick: i[4] || (i[4] = (_) => {
            p.value = "", g();
          })
        }, "重试读取", 8, Ae)) : m("", !0),
        t("button", {
          type: "button",
          disabled: n.value || S.disabled || !k.value,
          onClick: x
        }, "保存 / 输入备份口令", 8, Ve),
        d.value ? (c(), b("button", {
          key: 1,
          type: "button",
          disabled: n.value || S.disabled,
          onClick: z
        }, "忘记本机口令", 8, We)) : m("", !0)
      ]),
      p.value ? (c(), b("p", Ue, v(p.value), 1)) : m("", !0)
    ]));
  }
}), Ne = /* @__PURE__ */ be(je, [["__scopeId", "data-v-3f49ccdc"]]), Oe = { class: "field full-width" }, Be = { style: { display: "flex", "flex-direction": "column", gap: "10px", background: "color-mix(in srgb, var(--panel) 92%, var(--text) 8%)", padding: "14px", "border-radius": "10px", border: "1px solid var(--border)" } }, Ee = { style: { display: "flex", gap: "10px", "flex-wrap": "wrap" } }, Le = { style: { flex: "1", "min-width": "180px" } }, Pe = { style: { flex: "1", "min-width": "180px" } }, Me = { style: { flex: "1", "min-width": "160px" } }, Re = { style: { display: "flex", gap: "8px", "flex-wrap": "wrap", "align-items": "center", "margin-top": "4px" } }, Te = ["disabled"], Ie = ["disabled"], Fe = ["disabled"], Je = {
  key: 0,
  style: { "font-size": "11px", padding: "6px 10px", "border-radius": "6px", background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }
}, He = {
  key: 1,
  style: { "margin-top": "6px", padding: "12px 14px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "10px" }
}, Ke = { style: { display: "flex", "justify-content": "space-between", "align-items": "center" } }, Ge = { style: { display: "flex", "align-items": "center", gap: "6px" } }, Ye = { style: { "font-size": "14px" } }, Qe = { style: { "font-size": "12px", color: "var(--heading)" } }, Xe = { style: { "font-size": "10px", color: "var(--muted)", background: "var(--surface)", padding: "2px 6px", "border-radius": "4px" } }, Ze = {
  key: 0,
  style: { display: "flex", "flex-direction": "column", gap: "6px" }
}, qe = { style: { margin: "0", "padding-left": "0", "list-style": "none", display: "flex", "flex-direction": "column", gap: "4px", "font-size": "11px", color: "var(--text)" } }, et = { style: { display: "flex", "align-items": "center", gap: "6px" } }, tt = { style: { color: "var(--heading)" } }, at = { class: "field full-width" }, lt = { style: { display: "flex", "flex-direction": "column", gap: "10px", background: "color-mix(in srgb, var(--panel) 92%, var(--text) 8%)", padding: "12px 14px", "border-radius": "10px", border: "1px solid var(--border)" } }, st = { style: { display: "flex", "align-items": "center", gap: "8px", "flex-wrap": "wrap" } }, nt = ["placeholder"], ot = { style: { display: "flex", gap: "10px", "align-items": "center", "flex-wrap": "wrap" } }, it = {
  class: "btn-secondary",
  style: { cursor: "pointer", margin: "0", display: "inline-flex", "align-items": "center" }
}, rt = {
  key: 0,
  style: { padding: "10px 12px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "8px" }
}, dt = { style: { display: "flex", "justify-content": "space-between", "align-items": "center", "flex-wrap": "wrap", gap: "6px" } }, ut = { style: { display: "flex", gap: "6px", "font-size": "11px" } }, pt = { style: { display: "grid", "grid-template-columns": "repeat(auto-fill, minmax(220px, 1fr))", gap: "6px" } }, vt = ["checked", "onChange"], ct = { style: { display: "flex", "flex-direction": "column", gap: "2px" } }, bt = { style: { color: "var(--heading)" } }, ft = {
  key: 0,
  style: { color: "#ef4444", "font-size": "10px", "font-weight": "600" }
}, xt = { style: { color: "var(--muted)", "font-size": "10px", "line-height": "1.3" } }, yt = { style: { display: "flex", "align-items": "center", gap: "8px" } }, gt = {
  key: 1,
  style: { padding: "10px 12px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "8px" }
}, mt = { style: { display: "flex", "justify-content": "space-between", "align-items": "center", "flex-wrap": "wrap", gap: "6px" } }, wt = { style: { "font-size": "12px", color: "var(--heading)" } }, ht = { style: { "font-size": "10.5px", color: "var(--muted)" } }, kt = {
  key: 0,
  style: { "font-size": "11px", color: "#f59e0b", padding: "4px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)" }
}, _t = { style: { display: "flex", "flex-direction": "column", gap: "4px" } }, $t = { style: { display: "flex", "align-items": "center", gap: "6px" } }, St = ["checked", "onChange"], Ct = { style: { color: "var(--heading)" } }, Dt = {
  key: 0,
  style: { color: "#ef4444", "font-size": "10px" }
}, zt = { style: { color: "var(--muted)", "font-size": "10.5px" } }, At = { style: { display: "flex", gap: "8px", "flex-wrap": "wrap", "align-items": "center" } }, Vt = ["disabled"], Wt = ["disabled"], Ut = ["disabled"], Lt = /* @__PURE__ */ X({
  __name: "WebDavSyncCard",
  emits: ["notify"],
  setup(S, { emit: B }) {
    const w = B, r = de({
      webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/",
      webdavUsername: "",
      webdavPassword: "",
      webdavFilename: "logicweaver-settings.json"
    }), h = y({ ...r }), o = y(""), f = y(!1), d = y(""), u = y(!1), k = y(""), n = y(null), p = y(!1), g = y([...Y]), x = y(null), z = y(!1);
    function E(l) {
      try {
        const e = Math.floor((Date.now() - new Date(l).getTime()) / 1e3);
        return e < 60 ? "刚刚" : e < 3600 ? `${Math.floor(e / 60)} 分钟前` : e < 86400 ? `${Math.floor(e / 3600)} 小时前` : `${Math.floor(e / 86400)} 天前`;
      } catch {
        return l;
      }
    }
    async function V(l = !0) {
      const e = N(r).url, a = await ge(e, { request: l, label: "WebDAV 服务器地址" });
      return !a && l && (o.value = "✕ 未授予该 WebDAV 域名的网络访问权限，未发起请求"), a;
    }
    async function i(l = !1) {
      if (!f.value) {
        l || (f.value = !0, o.value = "正在读取云端最新修改动态…");
        try {
          if (!await V(!l)) return;
          const e = N(r), a = await O.download(e);
          if (a.ok && a.data) {
            const s = a.data, $ = s.settings || s, D = await T(), W = fe(D, $);
            n.value = {
              deviceName: s.deviceName || (s.clientDevice === "macOS" ? "Mac" : "Windows PC"),
              clientDevice: s.clientDevice || "PC",
              exportedAt: s.exportedAt,
              timeAgo: s.exportedAt ? E(s.exportedAt) : "未知时间",
              changeSummary: W
            }, l || (o.value = `✓ 已获取云端设备动态（来自 ${n.value.deviceName}，${n.value.timeAgo}）`);
          } else l || (o.value = `✕ 读取失败: ${a.error || "云端无有效记录"}`);
        } catch (e) {
          l || (o.value = `✕ 异常: ${e.message}`);
        } finally {
          l || (f.value = !1);
        }
      }
    }
    async function _() {
      try {
        const l = await pe();
        h.value = { ...l }, Object.assign(r, l), r.webdavUrl && r.webdavUsername && r.webdavPassword && i(!0);
      } catch {
      }
    }
    async function q() {
      if (!f.value) {
        f.value = !0, o.value = "";
        try {
          if (!await V(!0)) return;
          await ve(r, h.value), h.value = { ...r }, o.value = "✓ WebDAV 连接设置已保存", w("notify", "WebDAV 连接设置已保存");
        } catch (l) {
          o.value = `保存失败: ${l.message || "请检查URL格式"}`;
        } finally {
          f.value = !1;
        }
      }
    }
    async function ee() {
      if (!f.value) {
        f.value = !0, o.value = "正在连接 WebDAV 服务器…";
        try {
          if (!await V(!0)) return;
          const l = N(r), e = await O.testConnection(l);
          e.ok ? (o.value = "✓ WebDAV 连接成功！服务器响应正常。", w("notify", "WebDAV 连通性测试通过！")) : o.value = `✕ 连接失败: ${e.message || "请检查服务器地址与密码"}`;
        } catch (l) {
          o.value = `✕ 测试异常: ${l.message}`;
        } finally {
          f.value = !1;
        }
      }
    }
    async function te(l = !1) {
      if (f.value || l && !confirm("当前合并会对 GitHub 分组等集合做并集融合（不会识别旧设备上的删除操作），背包、RSS、音乐或数字员工存在差异时将提示拦截。请先备份两端数据；确定继续合并上传吗？")) return;
      f.value = !0, o.value = l ? "正在与云端合并并上传…" : "正在上传本地配置到云端…";
      let e = !1;
      try {
        if (!await V(!0)) return;
        const a = N(r);
        let s = await O.pushCurrentConfig(a, { mergeRemote: l });
        !l && !s.ok && s.missingCloudBackpack && confirm(ce(s.backpackDiff)) && (o.value = "正在按本机当前背包状态覆盖上传到云端…", s = await O.pushCurrentConfig(a, { mergeRemote: !1, allowBackpackOverwrite: !0 })), s.ok ? (o.value = l ? `✓ 已合并并上传云端（${s.byteLength || 0} 字节）；本机未自动覆盖，可选择合并云端到本地。` : `✓ 上传成功！已将当前本地配置保存至云端 (${s.byteLength || 0} 字节)`, s.baselineRecorded || (o.value += " 但两端未完全一致或服务器未提供 ETag，自动同步基准未建立；请手动核对。"), w("notify", l ? "已合并上传至云端，本机未自动覆盖。" : "已成功上传至云端备份！"), e = !0) : o.value = `✕ 上传失败: ${s.error || "请检查写入权限"}`;
      } catch (a) {
        o.value = `✕ 上传异常: ${a.message}`;
      } finally {
        f.value = !1;
      }
      e && i(!0);
    }
    function I(l) {
      const e = k.value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/^\.+/, "");
      return e ? /\.json$/i.test(e) ? e : `${e}.json` : l;
    }
    function F(l, e) {
      const a = new Blob([JSON.stringify(l, null, 2)], { type: "application/json" }), s = URL.createObjectURL(a), $ = document.createElement("a");
      $.href = s, $.download = e, $.click(), URL.revokeObjectURL(s);
    }
    async function ae() {
      if (confirm("完整本地 JSON 不加密，可能包含 GitHub、Todoist 等凭据。请只保存到可信位置，不要分享。确认导出吗？")) {
        u.value = !1;
        try {
          const l = await T(), e = await Q(l), a = `tab-project-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`, s = I(a);
          F(e, s), d.value = `✓ 完整本地备份已导出（${s}）！`, w("notify", "本地配置快照已成功导出");
        } catch (l) {
          u.value = !0, d.value = `导出失败: ${l.message}`;
        }
      }
    }
    function le(l) {
      const e = g.value.indexOf(l);
      e >= 0 ? g.value.splice(e, 1) : g.value.push(l);
    }
    function L(l) {
      l === "non-sensitive" ? g.value = [...Y] : l === "all" ? g.value = G.map((e) => e.id) : g.value = [];
    }
    async function se() {
      if (!g.value.length) {
        u.value = !0, d.value = "请至少选择一个要导出的模块。";
        return;
      }
      if (!(g.value.includes("credentials") && !confirm("已勾选「账号连接与凭据」，导出文件将包含明文 Token，请勿分享给他人。确认导出吗？"))) {
        u.value = !1;
        try {
          const e = await T(), a = await Q(e, void 0, { modules: g.value });
          if (!Object.keys(a.settings).length) {
            u.value = !0, d.value = "所选模块当前暂无可导出的数据。";
            return;
          }
          const $ = `tab-project-${g.value.length === 1 ? g.value[0] : `${g.value.length}modules`}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`, D = I($);
          F(a, D), d.value = `✓ 已按模块导出 ${D}（${g.value.length} 个模块，${Object.keys(a.settings).length} 项配置）！`, w("notify", "分模块备份已成功导出");
        } catch (e) {
          u.value = !0, d.value = `分模块导出失败: ${e.message}`;
        }
      }
    }
    async function ne(l) {
      const e = l.target, a = e.files?.[0];
      if (a) {
        u.value = !1, d.value = "";
        try {
          const s = await a.text(), $ = JSON.parse(s), D = await xe($);
          if (!D.modules.length)
            throw new Error("备份文件中未检测到可识别的模块数据");
          x.value = {
            fileName: a.name,
            rawData: $,
            preview: D,
            selectedModules: D.modules.filter((W) => !W.sensitive).map((W) => W.id)
          };
        } catch (s) {
          x.value = null, u.value = !0, d.value = `预检失败: ${s.message || "文件格式不匹配"}`;
        } finally {
          e.value = "";
        }
      }
    }
    function oe(l) {
      if (!x.value) return;
      const e = x.value.selectedModules, a = e.indexOf(l);
      a >= 0 ? e.splice(a, 1) : e.push(l);
    }
    async function J(l) {
      const e = x.value;
      if (!e) return;
      if (!e.selectedModules.length) {
        u.value = !0, d.value = "请至少勾选一个要恢复的模块。";
        return;
      }
      const a = e.selectedModules.includes("credentials");
      if (!(!l && !confirm(`确定用「${e.fileName}」覆盖所选 ${e.selectedModules.length} 个模块吗？（未选中的其他模块不受影响）`))) {
        z.value = !0, u.value = !1;
        try {
          const s = await ye(e.rawData, {
            merge: l,
            allowCredentials: a,
            modules: e.selectedModules
          });
          d.value = `✓ ${l ? "合并导入" : "覆盖恢复"}成功！已处理 ${s.restoredCount || 0} 项配置。`, w("notify", `成功导入 ${s.restoredCount || 0} 项配置！建议刷新页面。`), x.value = null;
        } catch (s) {
          u.value = !0, d.value = `恢复失败: ${s.message || "写入失败"}`;
        } finally {
          z.value = !1;
        }
      }
    }
    return Z(() => {
      _();
    }), (l, e) => (c(), b(j, null, [
      t("div", Oe, [
        e[21] || (e[21] = t("label", null, [
          U("☁️ WebDAV 多端云端漫游 "),
          t("em", null, "WEBDAV CLOUD SYNC")
        ], -1)),
        e[22] || (e[22] = t("p", {
          class: "hint",
          style: { margin: "0 0 10px" }
        }, " 支持坚果云、Nextcloud、私有 NAS 或 VPS 搭建的 WebDAV 服务。配置后可实现不同电脑间配置一键漫游同步。 ", -1)),
        t("div", Be, [
          t("div", null, [
            e[14] || (e[14] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "WebDAV 服务器地址", -1)),
            C(t("input", {
              "onUpdate:modelValue": e[0] || (e[0] = (a) => r.webdavUrl = a),
              type: "url",
              placeholder: "https://dav.jianguoyun.com/dav/LogicWeaver/",
              style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
            }, null, 512), [
              [A, r.webdavUrl]
            ]),
            e[15] || (e[15] = t("small", { style: { "font-size": "10px", color: "var(--muted)", "margin-top": "2px", display: "block" } }, "坚果云用户推荐在应用管理生成应用密码，地址填写根目录或子文件夹。", -1))
          ]),
          t("div", Ee, [
            t("div", Le, [
              e[16] || (e[16] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "账号 / 邮箱", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[1] || (e[1] = (a) => r.webdavUsername = a),
                type: "text",
                placeholder: "account@example.com",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [A, r.webdavUsername]
              ])
            ]),
            t("div", Pe, [
              e[17] || (e[17] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "应用专用密码", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[2] || (e[2] = (a) => r.webdavPassword = a),
                type: "password",
                placeholder: "••••••••••••",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [A, r.webdavPassword]
              ])
            ]),
            t("div", Me, [
              e[18] || (e[18] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "备份文件名", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[3] || (e[3] = (a) => r.webdavFilename = a),
                type: "text",
                placeholder: "logicweaver-settings.json",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [A, r.webdavFilename]
              ])
            ])
          ]),
          ie(Ne, {
            "webdav-password": r.webdavPassword,
            disabled: f.value,
            onChanged: e[4] || (e[4] = () => i(!0))
          }, null, 8, ["webdav-password", "disabled"]),
          t("div", Re, [
            t("button", {
              type: "button",
              class: "btn-primary",
              disabled: f.value,
              onClick: q
            }, " 保存连接设置 ", 8, Te),
            t("button", {
              type: "button",
              class: "btn-save-green",
              disabled: f.value,
              title: "将当前本地配置（含添加与删除）上传至云端保存",
              onClick: e[5] || (e[5] = () => te(!1))
            }, " ⬆️ 上传到云端 ", 8, Ie),
            t("button", {
              type: "button",
              class: "btn-secondary",
              disabled: f.value,
              onClick: ee
            }, " 测试连接 ", 8, Fe)
          ]),
          o.value ? (c(), b("div", Je, v(o.value), 1)) : m("", !0),
          n.value ? (c(), b("div", He, [
            t("div", Ke, [
              t("div", Ge, [
                t("span", Ye, v(n.value.clientDevice === "macOS" ? "💻" : "🖥️"), 1),
                t("strong", Qe, v(n.value.deviceName || n.value.clientDevice), 1),
                t("span", Xe, v(n.value.timeAgo), 1)
              ]),
              e[19] || (e[19] = t("span", { style: { "font-size": "10px", color: "var(--muted)" } }, "云端最新版本", -1))
            ]),
            n.value.changeSummary && n.value.changeSummary.length ? (c(), b("div", Ze, [
              e[20] || (e[20] = t("span", { style: { "font-size": "10.5px", color: "var(--muted)" } }, "两端数据对比明细：", -1)),
              t("ul", qe, [
                (c(!0), b(j, null, P(n.value.changeSummary, (a, s) => (c(), b("li", {
                  key: s,
                  style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", padding: "4px 8px", background: "var(--surface)", "border-radius": "6px" }
                }, [
                  t("div", et, [
                    t("strong", tt, "[" + v(a.categoryLabel) + "]", 1),
                    t("span", null, v(a.text), 1)
                  ]),
                  a.badge ? (c(), b("span", {
                    key: 0,
                    style: K({
                      fontSize: "10px",
                      fontWeight: "700",
                      padding: "1px 6px",
                      borderRadius: "4px",
                      whiteSpace: "nowrap",
                      fontFamily: "monospace",
                      backgroundColor: a.badge.type === "plus" ? "rgba(16, 185, 129, 0.15)" : a.badge.type === "minus" ? "rgba(239, 68, 68, 0.15)" : "rgba(59, 130, 246, 0.15)",
                      color: a.badge.type === "plus" ? "#10b981" : a.badge.type === "minus" ? "#ef4444" : "#3b82f6",
                      border: `1px solid ${a.badge.type === "plus" ? "rgba(16, 185, 129, 0.3)" : a.badge.type === "minus" ? "rgba(239, 68, 68, 0.3)" : "rgba(59, 130, 246, 0.3)"}`
                    })
                  }, v(a.badge.text), 5)) : m("", !0)
                ]))), 128))
              ])
            ])) : m("", !0)
          ])) : m("", !0)
        ])
      ]),
      t("div", at, [
        e[27] || (e[27] = t("label", null, [
          U("📦 本地数据快照文件 "),
          t("em", null, "LOCAL BACKUP & RESTORE")
        ], -1)),
        t("div", lt, [
          t("div", st, [
            e[23] || (e[23] = t("label", {
              for: "local-export-filename",
              style: { "font-size": "11.5px", color: "var(--text)", "white-space": "nowrap" }
            }, "自定义导出文件名", -1)),
            C(t("input", {
              id: "local-export-filename",
              "onUpdate:modelValue": e[6] || (e[6] = (a) => k.value = a),
              type: "text",
              placeholder: `留空默认 tab-project-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`,
              style: { flex: "1", "min-width": "210px", "box-sizing": "border-box", padding: "6px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
            }, null, 8, nt), [
              [A, k.value]
            ])
          ]),
          t("div", ot, [
            t("button", {
              type: "button",
              class: "btn-secondary",
              onClick: ae
            }, " 💾 导出全部配置 "),
            t("button", {
              type: "button",
              class: "btn-secondary",
              onClick: e[7] || (e[7] = (a) => p.value = !p.value)
            }, " 🧩 " + v(p.value ? "收起分模块导出" : "按模块分开导出"), 1),
            t("label", it, [
              e[24] || (e[24] = U(" 📂 导入本地 JSON 恢复 ", -1)),
              t("input", {
                type: "file",
                accept: ".json,application/json",
                style: { display: "none" },
                onChange: ne
              }, null, 32)
            ]),
            d.value ? (c(), b("span", {
              key: 0,
              style: K({ fontSize: "11px", color: u.value ? "#ef4444" : "#10b981", fontWeight: "bold" })
            }, v(d.value), 5)) : m("", !0)
          ]),
          p.value ? (c(), b("div", rt, [
            t("div", dt, [
              e[25] || (e[25] = t("strong", { style: { "font-size": "11.5px", color: "var(--heading)" } }, "选择要打包导出的模块（凭据默认不勾选，可安全分享）", -1)),
              t("div", ut, [
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[8] || (e[8] = (a) => L("non-sensitive"))
                }, "全选非敏感"),
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[9] || (e[9] = (a) => L("all"))
                }, "全选含凭据"),
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[10] || (e[10] = (a) => L("none"))
                }, "清空")
              ])
            ]),
            t("div", pt, [
              (c(!0), b(j, null, P(re(G), (a) => (c(), b("label", {
                key: a.id,
                style: { display: "flex", "align-items": "flex-start", gap: "6px", padding: "6px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", "font-size": "11px" }
              }, [
                t("input", {
                  type: "checkbox",
                  checked: g.value.includes(a.id),
                  style: { "margin-top": "2px" },
                  onChange: (s) => le(a.id)
                }, null, 40, vt),
                t("span", ct, [
                  t("strong", bt, [
                    U(v(a.label) + " ", 1),
                    a.sensitive ? (c(), b("span", ft, "[明文]")) : m("", !0)
                  ]),
                  t("span", xt, v(a.description), 1)
                ])
              ]))), 128))
            ]),
            t("div", yt, [
              t("button", {
                type: "button",
                class: "btn-primary",
                onClick: se
              }, " 导出所选模块（" + v(g.value.length) + "） ", 1)
            ])
          ])) : m("", !0),
          x.value ? (c(), b("div", gt, [
            t("div", mt, [
              t("strong", wt, " 🔍 导入预检：" + v(x.value.fileName), 1),
              t("span", ht, v(x.value.preview.scope === "modules" ? "分模块备份" : "完整备份") + " · 来源 " + v(x.value.preview.deviceName || x.value.preview.clientDevice) + " · 共 " + v(x.value.preview.totalKeys) + " 项（" + v((x.value.preview.byteLength / 1024).toFixed(1)) + " KB） ", 1)
            ]),
            x.value.preview.credentialsIncluded ? (c(), b("div", kt, " ⚠️ 该文件包含账号连接与凭据（Token），默认未勾选恢复；如需同步请手动勾选。 ")) : m("", !0),
            t("div", _t, [
              (c(!0), b(j, null, P(x.value.preview.modules, (a) => (c(), b("label", {
                key: a.id,
                style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", padding: "5px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", "font-size": "11px" }
              }, [
                t("span", $t, [
                  t("input", {
                    type: "checkbox",
                    checked: x.value.selectedModules.includes(a.id),
                    onChange: (s) => oe(a.id)
                  }, null, 40, St),
                  t("strong", Ct, v(a.label), 1),
                  a.sensitive ? (c(), b("span", Dt, "[敏感凭据]")) : m("", !0)
                ]),
                t("span", zt, " 包内 " + v(a.itemCount) + " 条 / 本机现有 " + v(a.existingItemCount) + " 条 ", 1)
              ]))), 128))
            ]),
            t("div", At, [
              t("button", {
                type: "button",
                class: "btn-save-green",
                disabled: z.value,
                onClick: e[11] || (e[11] = (a) => J(!0))
              }, " 智能合并导入所选 ", 8, Vt),
              t("button", {
                type: "button",
                class: "btn-secondary",
                disabled: z.value,
                onClick: e[12] || (e[12] = (a) => J(!1))
              }, " 覆盖所选模块 ", 8, Wt),
              t("button", {
                type: "button",
                class: "btn-secondary",
                disabled: z.value,
                onClick: e[13] || (e[13] = (a) => x.value = null)
              }, " 取消 ", 8, Ut)
            ])
          ])) : m("", !0),
          e[26] || (e[26] = t("small", { style: { color: "var(--muted)", "font-size": "10.5px" } }, " 提示：分模块导出默认不包含 GitHub、Todoist、WebDAV 等凭据，适合跨设备同步特定板块或安全分享；导入时会先预检明细，不会误覆盖未选中的模块。 ", -1))
        ])
      ])
    ], 64));
  }
});
export {
  Lt as default
};
