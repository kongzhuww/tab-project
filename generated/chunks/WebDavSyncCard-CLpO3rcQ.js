import { d as Q, o as X, f as c, g as b, h as t, t as p, p as C, v as z, M as F, j as m, b as g, m as U, A as ne, F as O, i as P, n as K, u as oe, r as ie } from "./vendor-vue-CDQTI_pw.js";
import { w as M, a as re, i as T, t as B, b as j, l as de, j as ue, k as pe } from "./webdav.service-DKPw5dvH.js";
import { _ as ve } from "./_plugin-vue_export-helper-C2nGjmsA.js";
import { g as H, N as G, r as R, h as ce, b as Y, j as be, f as fe } from "./sync.service-CErP40Uu.js";
import { e as ye } from "./origin-permissions-B9FToeeV.js";
const xe = {
  class: "vault-settings",
  "aria-label": "备份加密"
}, ge = { class: "status" }, me = { class: "inputs" }, we = ["disabled"], he = ["disabled"], ke = { class: "vault-option" }, _e = ["disabled"], $e = { class: "vault-option" }, Ce = ["disabled"], Se = { class: "actions" }, De = ["disabled"], ze = ["disabled"], Ae = ["disabled"], Ve = {
  key: 0,
  role: "status"
}, We = /* @__PURE__ */ Q({
  __name: "BackupEncryptionSettings",
  props: {
    webdavPassword: {},
    disabled: { type: Boolean }
  },
  emits: ["changed"],
  setup(_, { emit: N }) {
    const w = _, i = N, h = g(""), o = g(""), f = g(!0), r = g(!1), d = g(!0), x = g(!1), v = g(!1), n = g("");
    async function y() {
      try {
        r.value = !!await M.get(), d.value = r.value ? await re() : !0, x.value = !0;
      } catch {
        n.value = "无法读取本机口令状态，请检查浏览器存储。";
      }
    }
    async function S() {
      if (!(v.value || w.disabled || !x.value)) {
        if (h.value.length < 8) {
          n.value = "备份口令至少需要 8 个字符。";
          return;
        }
        if (h.value !== o.value) {
          n.value = "两次输入的备份口令不一致。";
          return;
        }
        if (w.webdavPassword && h.value === w.webdavPassword) {
          n.value = "备份口令需与 WebDAV 应用密码不同。";
          return;
        }
        if (!(r.value && !window.confirm("替换本机已记住的备份口令？这不会修改云端加密口令；若新口令不同，仍需原口令才能读取旧备份。"))) {
          v.value = !0, n.value = "";
          try {
            await M.remember(h.value, f.value), await T(d.value), h.value = "", o.value = "", r.value = !0, n.value = "口令已保存；云端同步时才会验证。请先手动上传或恢复一次以建立自动同步基准。", i("changed");
          } catch {
            n.value = "口令保存未确认，请检查浏览器存储后重试。";
          } finally {
            v.value = !1;
          }
        }
      }
    }
    async function E() {
      if (!(v.value || w.disabled) && window.confirm("只清除本设备记住的备份口令，不删除本机登录或云端文件。忘记口令后旧加密备份无法解密；要重新开始请使用新的备份文件名。确认吗？")) {
        v.value = !0, n.value = "";
        try {
          await T(!1), await M.forget(), d.value = !1, r.value = !1, h.value = "", o.value = "", n.value = "已忘记本机口令；现有账号和云端备份未修改。", i("changed");
        } catch {
          n.value = "清除未确认，请检查浏览器存储后重试。";
        } finally {
          v.value = !1;
        }
      }
    }
    async function D() {
      if (!(!x.value || v.value || w.disabled || !r.value)) {
        v.value = !0;
        try {
          await T(d.value), n.value = d.value ? "已开启启动时自动同步；需先手动同步建立基准。" : "已关闭自动同步。";
        } catch {
          d.value = !d.value, n.value = "自动同步设置未确认，请重试。";
        } finally {
          v.value = !1;
        }
      }
    }
    return X(() => {
      y();
    }), (W, u) => (c(), b("section", xe, [
      u[7] || (u[7] = t("strong", null, "🔐 WebDAV 备份加密", -1)),
      u[8] || (u[8] = t("p", null, "上传前在本机加密整个备份；新设备先输入相同口令。忘记口令将无法解密旧备份。", -1)),
      t("p", ge, p(x.value ? r.value ? "本机已有备份口令" : "本机尚未设置备份口令" : n.value ? "口令状态不可用" : "正在读取口令状态…"), 1),
      t("div", me, [
        C(t("input", {
          "onUpdate:modelValue": u[0] || (u[0] = (k) => h.value = k),
          disabled: v.value || _.disabled,
          type: "password",
          autocomplete: "new-password",
          placeholder: "独立备份口令（至少 8 位）",
          "aria-label": "备份口令"
        }, null, 8, we), [
          [z, h.value]
        ]),
        C(t("input", {
          "onUpdate:modelValue": u[1] || (u[1] = (k) => o.value = k),
          disabled: v.value || _.disabled,
          type: "password",
          autocomplete: "new-password",
          placeholder: "再次输入备份口令",
          "aria-label": "确认备份口令"
        }, null, 8, he), [
          [z, o.value]
        ])
      ]),
      t("label", ke, [
        C(t("input", {
          "onUpdate:modelValue": u[2] || (u[2] = (k) => f.value = k),
          type: "checkbox",
          disabled: v.value || _.disabled
        }, null, 8, _e), [
          [F, f.value]
        ]),
        u[5] || (u[5] = t("span", null, "在这台设备上记住口令（重启后仍可用）", -1))
      ]),
      t("label", $e, [
        C(t("input", {
          "onUpdate:modelValue": u[3] || (u[3] = (k) => d.value = k),
          type: "checkbox",
          disabled: v.value || _.disabled || !x.value,
          onChange: D
        }, null, 40, Ce), [
          [F, d.value]
        ]),
        u[6] || (u[6] = t("span", null, "启动时自动同步；出现冲突时暂停并提示", -1))
      ]),
      u[9] || (u[9] = t("small", null, "建议使用至少 12 位、且不与其他服务共用的口令。勾选后口令保存在本机扩展存储中，不是系统钥匙串；不勾选则浏览器退出后清除。口令不会上传至 WebDAV。加密备份不保护 HTTP 连接中传输的 WebDAV 登录密码，请使用 HTTPS。请先更新所有同步设备，旧版插件可能把备份以明文覆盖；云端历史版本也可能保留旧明文。提示词、文章及分类已纳入加密备份。恢复前请更新所有设备并刷新所有旧标签页；冲突时同步会暂停，请继续单独导出备份。", -1)),
      t("div", Se, [
        !x.value && n.value ? (c(), b("button", {
          key: 0,
          type: "button",
          disabled: v.value || _.disabled,
          onClick: u[4] || (u[4] = (k) => {
            n.value = "", y();
          })
        }, "重试读取", 8, De)) : m("", !0),
        t("button", {
          type: "button",
          disabled: v.value || _.disabled || !x.value,
          onClick: S
        }, "保存 / 输入备份口令", 8, ze),
        r.value ? (c(), b("button", {
          key: 1,
          type: "button",
          disabled: v.value || _.disabled,
          onClick: E
        }, "忘记本机口令", 8, Ae)) : m("", !0)
      ]),
      n.value ? (c(), b("p", Ve, p(n.value), 1)) : m("", !0)
    ]));
  }
}), Ue = /* @__PURE__ */ ve(We, [["__scopeId", "data-v-3f49ccdc"]]), Oe = { class: "field full-width" }, Be = { style: { display: "flex", "flex-direction": "column", gap: "10px", background: "color-mix(in srgb, var(--panel) 92%, var(--text) 8%)", padding: "14px", "border-radius": "10px", border: "1px solid var(--border)" } }, je = { style: { display: "flex", gap: "10px", "flex-wrap": "wrap" } }, Ne = { style: { flex: "1", "min-width": "180px" } }, Ee = { style: { flex: "1", "min-width": "180px" } }, Le = { style: { flex: "1", "min-width": "160px" } }, Pe = { style: { display: "flex", gap: "8px", "flex-wrap": "wrap", "align-items": "center", "margin-top": "4px" } }, Me = ["disabled"], Te = ["disabled"], Re = ["disabled"], Ie = {
  key: 0,
  style: { "font-size": "11px", padding: "6px 10px", "border-radius": "6px", background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" }
}, Je = {
  key: 1,
  style: { "margin-top": "6px", padding: "12px 14px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "10px" }
}, Fe = { style: { display: "flex", "justify-content": "space-between", "align-items": "center" } }, Ke = { style: { display: "flex", "align-items": "center", gap: "6px" } }, He = { style: { "font-size": "14px" } }, Ge = { style: { "font-size": "12px", color: "var(--heading)" } }, Ye = { style: { "font-size": "10px", color: "var(--muted)", background: "var(--surface)", padding: "2px 6px", "border-radius": "4px" } }, Qe = {
  key: 0,
  style: { display: "flex", "flex-direction": "column", gap: "6px" }
}, Xe = { style: { margin: "0", "padding-left": "0", "list-style": "none", display: "flex", "flex-direction": "column", gap: "4px", "font-size": "11px", color: "var(--text)" } }, Ze = { style: { display: "flex", "align-items": "center", gap: "6px" } }, qe = { style: { color: "var(--heading)" } }, et = { class: "field full-width" }, tt = { style: { display: "flex", "flex-direction": "column", gap: "10px", background: "color-mix(in srgb, var(--panel) 92%, var(--text) 8%)", padding: "12px 14px", "border-radius": "10px", border: "1px solid var(--border)" } }, at = { style: { display: "flex", gap: "10px", "align-items": "center", "flex-wrap": "wrap" } }, lt = {
  class: "btn-secondary",
  style: { cursor: "pointer", margin: "0", display: "inline-flex", "align-items": "center" }
}, st = {
  key: 0,
  style: { padding: "10px 12px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "8px" }
}, nt = { style: { display: "flex", "justify-content": "space-between", "align-items": "center", "flex-wrap": "wrap", gap: "6px" } }, ot = { style: { display: "flex", gap: "6px", "font-size": "11px" } }, it = { style: { display: "grid", "grid-template-columns": "repeat(auto-fill, minmax(220px, 1fr))", gap: "6px" } }, rt = ["checked", "onChange"], dt = { style: { display: "flex", "flex-direction": "column", gap: "2px" } }, ut = { style: { color: "var(--heading)" } }, pt = {
  key: 0,
  style: { color: "#ef4444", "font-size": "10px", "font-weight": "600" }
}, vt = { style: { color: "var(--muted)", "font-size": "10px", "line-height": "1.3" } }, ct = { style: { display: "flex", "align-items": "center", gap: "8px" } }, bt = {
  key: 1,
  style: { padding: "10px 12px", "border-radius": "8px", background: "var(--panel)", border: "1px solid var(--border)", display: "flex", "flex-direction": "column", gap: "8px" }
}, ft = { style: { display: "flex", "justify-content": "space-between", "align-items": "center", "flex-wrap": "wrap", gap: "6px" } }, yt = { style: { "font-size": "12px", color: "var(--heading)" } }, xt = { style: { "font-size": "10.5px", color: "var(--muted)" } }, gt = {
  key: 0,
  style: { "font-size": "11px", color: "#f59e0b", padding: "4px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)" }
}, mt = { style: { display: "flex", "flex-direction": "column", gap: "4px" } }, wt = { style: { display: "flex", "align-items": "center", gap: "6px" } }, ht = ["checked", "onChange"], kt = { style: { color: "var(--heading)" } }, _t = {
  key: 0,
  style: { color: "#ef4444", "font-size": "10px" }
}, $t = { style: { color: "var(--muted)", "font-size": "10.5px" } }, Ct = { style: { display: "flex", gap: "8px", "flex-wrap": "wrap", "align-items": "center" } }, St = ["disabled"], Dt = ["disabled"], zt = ["disabled"], Bt = /* @__PURE__ */ Q({
  __name: "WebDavSyncCard",
  emits: ["notify"],
  setup(_, { emit: N }) {
    const w = N, i = ie({
      webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/",
      webdavUsername: "",
      webdavPassword: "",
      webdavFilename: "logicweaver-settings.json"
    }), h = g({ ...i }), o = g(""), f = g(!1), r = g(""), d = g(!1), x = g(null), v = g(!1), n = g([...G]), y = g(null), S = g(!1);
    function E(l) {
      try {
        const e = Math.floor((Date.now() - new Date(l).getTime()) / 1e3);
        return e < 60 ? "刚刚" : e < 3600 ? `${Math.floor(e / 60)} 分钟前` : e < 86400 ? `${Math.floor(e / 3600)} 小时前` : `${Math.floor(e / 86400)} 天前`;
      } catch {
        return l;
      }
    }
    async function D(l = !0) {
      const e = B(i).url, a = await ye(e, { request: l, label: "WebDAV 服务器地址" });
      return !a && l && (o.value = "✕ 未授予该 WebDAV 域名的网络访问权限，未发起请求"), a;
    }
    async function W(l = !1) {
      if (!f.value) {
        l || (f.value = !0, o.value = "正在读取云端最新修改动态…");
        try {
          if (!await D(!l)) return;
          const e = B(i), a = await j.download(e);
          if (a.ok && a.data) {
            const s = a.data, $ = s.settings || s, A = await R(), V = ce(A, $);
            x.value = {
              deviceName: s.deviceName || (s.clientDevice === "macOS" ? "Mac" : "Windows PC"),
              clientDevice: s.clientDevice || "PC",
              exportedAt: s.exportedAt,
              timeAgo: s.exportedAt ? E(s.exportedAt) : "未知时间",
              changeSummary: V
            }, l || (o.value = `✓ 已获取云端设备动态（来自 ${x.value.deviceName}，${x.value.timeAgo}）`);
          } else l || (o.value = `✕ 读取失败: ${a.error || "云端无有效记录"}`);
        } catch (e) {
          l || (o.value = `✕ 异常: ${e.message}`);
        } finally {
          l || (f.value = !1);
        }
      }
    }
    async function u() {
      try {
        const l = await de();
        h.value = { ...l }, Object.assign(i, l), i.webdavUrl && i.webdavUsername && i.webdavPassword && W(!0);
      } catch {
      }
    }
    async function k() {
      if (!f.value) {
        f.value = !0, o.value = "";
        try {
          if (!await D(!0)) return;
          await ue(i, h.value), h.value = { ...i }, o.value = "✓ WebDAV 连接设置已保存", w("notify", "WebDAV 连接设置已保存");
        } catch (l) {
          o.value = `保存失败: ${l.message || "请检查URL格式"}`;
        } finally {
          f.value = !1;
        }
      }
    }
    async function Z() {
      if (!f.value) {
        f.value = !0, o.value = "正在连接 WebDAV 服务器…";
        try {
          if (!await D(!0)) return;
          const l = B(i), e = await j.testConnection(l);
          e.ok ? (o.value = "✓ WebDAV 连接成功！服务器响应正常。", w("notify", "WebDAV 连通性测试通过！")) : o.value = `✕ 连接失败: ${e.message || "请检查服务器地址与密码"}`;
        } catch (l) {
          o.value = `✕ 测试异常: ${l.message}`;
        } finally {
          f.value = !1;
        }
      }
    }
    async function q(l = !1) {
      if (f.value || l && !confirm("当前合并按网站并集处理，无法识别旧设备上的删除操作，已删除的网站可能重新出现。请先备份两端数据；确定继续合并上传吗？")) return;
      f.value = !0, o.value = l ? "正在与云端合并并上传…" : "正在上传本地配置到云端…";
      let e = !1;
      try {
        if (!await D(!0)) return;
        const a = B(i);
        let s = await j.pushCurrentConfig(a, { mergeRemote: l });
        !l && !s.ok && s.missingCloudBackpack && confirm(pe(s.backpackDiff)) && (o.value = "正在按本机当前背包状态覆盖上传到云端…", s = await j.pushCurrentConfig(a, { mergeRemote: !1, allowBackpackOverwrite: !0 })), s.ok ? (o.value = l ? `✓ 已合并并上传云端（${s.byteLength || 0} 字节）；本机未自动覆盖，可选择合并云端到本地。` : `✓ 上传成功！已将当前本地配置保存至云端 (${s.byteLength || 0} 字节)`, s.baselineRecorded || (o.value += " 但两端未完全一致或服务器未提供 ETag，自动同步基准未建立；请手动核对。"), w("notify", l ? "已合并上传至云端，本机未自动覆盖。" : "已成功上传至云端备份！"), e = !0) : o.value = `✕ 上传失败: ${s.error || "请检查写入权限"}`;
      } catch (a) {
        o.value = `✕ 上传异常: ${a.message}`;
      } finally {
        f.value = !1;
      }
      e && W(!0);
    }
    function I(l, e) {
      const a = new Blob([JSON.stringify(l, null, 2)], { type: "application/json" }), s = URL.createObjectURL(a), $ = document.createElement("a");
      $.href = s, $.download = e, $.click(), URL.revokeObjectURL(s);
    }
    async function ee() {
      if (confirm("完整本地 JSON 不加密，可能包含 GitHub、Todoist 和 WebDAV 等凭据。请只保存到可信位置，不要分享。确认导出吗？")) {
        d.value = !1;
        try {
          const l = await R(), e = await Y(l);
          I(e, `logicweaver-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`), r.value = "✓ 完整本地备份已导出！", w("notify", "本地配置快照已成功导出");
        } catch (l) {
          d.value = !0, r.value = `导出失败: ${l.message}`;
        }
      }
    }
    function te(l) {
      const e = n.value.indexOf(l);
      e >= 0 ? n.value.splice(e, 1) : n.value.push(l);
    }
    function L(l) {
      l === "non-sensitive" ? n.value = [...G] : l === "all" ? n.value = H.map((e) => e.id) : n.value = [];
    }
    async function ae() {
      if (!n.value.length) {
        d.value = !0, r.value = "请至少选择一个要导出的模块。";
        return;
      }
      if (!(n.value.includes("credentials") && !confirm("已勾选「账号连接与凭据」，导出文件将包含明文 Token，请勿分享给他人。确认导出吗？"))) {
        d.value = !1;
        try {
          const e = await R(), a = await Y(e, void 0, { modules: n.value });
          if (!Object.keys(a.settings).length) {
            d.value = !0, r.value = "所选模块当前暂无可导出的数据。";
            return;
          }
          const s = n.value.length === 1 ? n.value[0] : `${n.value.length}modules`;
          I(a, `tab-project-${s}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`), r.value = `✓ 已按模块导出（${n.value.length} 个模块，${Object.keys(a.settings).length} 项配置）！`, w("notify", "分模块备份已成功导出");
        } catch (e) {
          d.value = !0, r.value = `分模块导出失败: ${e.message}`;
        }
      }
    }
    async function le(l) {
      const e = l.target, a = e.files?.[0];
      if (a) {
        d.value = !1, r.value = "";
        try {
          const s = await a.text(), $ = JSON.parse(s), A = await be($);
          if (!A.modules.length)
            throw new Error("备份文件中未检测到可识别的模块数据");
          y.value = {
            fileName: a.name,
            rawData: $,
            preview: A,
            selectedModules: A.modules.filter((V) => !V.sensitive).map((V) => V.id)
          };
        } catch (s) {
          y.value = null, d.value = !0, r.value = `预检失败: ${s.message || "文件格式不匹配"}`;
        } finally {
          e.value = "";
        }
      }
    }
    function se(l) {
      if (!y.value) return;
      const e = y.value.selectedModules, a = e.indexOf(l);
      a >= 0 ? e.splice(a, 1) : e.push(l);
    }
    async function J(l) {
      const e = y.value;
      if (!e) return;
      if (!e.selectedModules.length) {
        d.value = !0, r.value = "请至少勾选一个要恢复的模块。";
        return;
      }
      const a = e.selectedModules.includes("credentials");
      if (!(!l && !confirm(`确定用「${e.fileName}」覆盖所选 ${e.selectedModules.length} 个模块吗？（未选中的其他模块不受影响）`))) {
        S.value = !0, d.value = !1;
        try {
          const s = await fe(e.rawData, {
            merge: l,
            allowCredentials: a,
            modules: e.selectedModules
          });
          r.value = `✓ ${l ? "合并导入" : "覆盖恢复"}成功！已处理 ${s.restoredCount || 0} 项配置。`, w("notify", `成功导入 ${s.restoredCount || 0} 项配置！建议刷新页面。`), y.value = null;
        } catch (s) {
          d.value = !0, r.value = `恢复失败: ${s.message || "写入失败"}`;
        } finally {
          S.value = !1;
        }
      }
    }
    return X(() => {
      u();
    }), (l, e) => (c(), b(O, null, [
      t("div", Oe, [
        e[20] || (e[20] = t("label", null, [
          U("☁️ WebDAV 多端云端漫游 "),
          t("em", null, "WEBDAV CLOUD SYNC")
        ], -1)),
        e[21] || (e[21] = t("p", {
          class: "hint",
          style: { margin: "0 0 10px" }
        }, " 支持坚果云、Nextcloud、私有 NAS 或 VPS 搭建的 WebDAV 服务。配置后可实现不同电脑间配置一键漫游同步。 ", -1)),
        t("div", Be, [
          t("div", null, [
            e[13] || (e[13] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "WebDAV 服务器地址", -1)),
            C(t("input", {
              "onUpdate:modelValue": e[0] || (e[0] = (a) => i.webdavUrl = a),
              type: "url",
              placeholder: "https://dav.jianguoyun.com/dav/LogicWeaver/",
              style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
            }, null, 512), [
              [z, i.webdavUrl]
            ]),
            e[14] || (e[14] = t("small", { style: { "font-size": "10px", color: "var(--muted)", "margin-top": "2px", display: "block" } }, "坚果云用户推荐在应用管理生成应用密码，地址填写根目录或子文件夹。", -1))
          ]),
          t("div", je, [
            t("div", Ne, [
              e[15] || (e[15] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "账号 / 邮箱", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[1] || (e[1] = (a) => i.webdavUsername = a),
                type: "text",
                placeholder: "account@example.com",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [z, i.webdavUsername]
              ])
            ]),
            t("div", Ee, [
              e[16] || (e[16] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "应用专用密码", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[2] || (e[2] = (a) => i.webdavPassword = a),
                type: "password",
                placeholder: "••••••••••••",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [z, i.webdavPassword]
              ])
            ]),
            t("div", Le, [
              e[17] || (e[17] = t("label", { style: { "font-size": "11.5px", color: "var(--text)" } }, "备份文件名", -1)),
              C(t("input", {
                "onUpdate:modelValue": e[3] || (e[3] = (a) => i.webdavFilename = a),
                type: "text",
                placeholder: "logicweaver-settings.json",
                style: { width: "100%", "box-sizing": "border-box", padding: "7px 10px", border: "1px solid var(--border)", "border-radius": "7px", background: "var(--panel)", color: "var(--text)", "font-size": "12px" }
              }, null, 512), [
                [z, i.webdavFilename]
              ])
            ])
          ]),
          ne(Ue, {
            "webdav-password": i.webdavPassword,
            disabled: f.value,
            onChanged: e[4] || (e[4] = () => W(!0))
          }, null, 8, ["webdav-password", "disabled"]),
          t("div", Pe, [
            t("button", {
              type: "button",
              class: "btn-primary",
              disabled: f.value,
              onClick: k
            }, " 保存连接设置 ", 8, Me),
            t("button", {
              type: "button",
              class: "btn-save-green",
              disabled: f.value,
              title: "将当前本地配置（含添加与删除）上传至云端保存",
              onClick: e[5] || (e[5] = () => q(!1))
            }, " ⬆️ 上传到云端 ", 8, Te),
            t("button", {
              type: "button",
              class: "btn-secondary",
              disabled: f.value,
              onClick: Z
            }, " 测试连接 ", 8, Re)
          ]),
          o.value ? (c(), b("div", Ie, p(o.value), 1)) : m("", !0),
          x.value ? (c(), b("div", Je, [
            t("div", Fe, [
              t("div", Ke, [
                t("span", He, p(x.value.clientDevice === "macOS" ? "💻" : "🖥️"), 1),
                t("strong", Ge, p(x.value.deviceName || x.value.clientDevice), 1),
                t("span", Ye, p(x.value.timeAgo), 1)
              ]),
              e[18] || (e[18] = t("span", { style: { "font-size": "10px", color: "var(--muted)" } }, "云端最新版本", -1))
            ]),
            x.value.changeSummary && x.value.changeSummary.length ? (c(), b("div", Qe, [
              e[19] || (e[19] = t("span", { style: { "font-size": "10.5px", color: "var(--muted)" } }, "两端数据对比明细：", -1)),
              t("ul", Xe, [
                (c(!0), b(O, null, P(x.value.changeSummary, (a, s) => (c(), b("li", {
                  key: s,
                  style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", padding: "4px 8px", background: "var(--surface)", "border-radius": "6px" }
                }, [
                  t("div", Ze, [
                    t("strong", qe, "[" + p(a.categoryLabel) + "]", 1),
                    t("span", null, p(a.text), 1)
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
                  }, p(a.badge.text), 5)) : m("", !0)
                ]))), 128))
              ])
            ])) : m("", !0)
          ])) : m("", !0)
        ])
      ]),
      t("div", et, [
        e[25] || (e[25] = t("label", null, [
          U("📦 本地数据快照文件 "),
          t("em", null, "LOCAL BACKUP & RESTORE")
        ], -1)),
        t("div", tt, [
          t("div", at, [
            t("button", {
              type: "button",
              class: "btn-secondary",
              onClick: ee
            }, " 💾 导出全部配置 "),
            t("button", {
              type: "button",
              class: "btn-secondary",
              onClick: e[6] || (e[6] = (a) => v.value = !v.value)
            }, " 🧩 " + p(v.value ? "收起分模块导出" : "按模块分开导出"), 1),
            t("label", lt, [
              e[22] || (e[22] = U(" 📂 导入本地 JSON 恢复 ", -1)),
              t("input", {
                type: "file",
                accept: ".json,application/json",
                style: { display: "none" },
                onChange: le
              }, null, 32)
            ]),
            r.value ? (c(), b("span", {
              key: 0,
              style: K({ fontSize: "11px", color: d.value ? "#ef4444" : "#10b981", fontWeight: "bold" })
            }, p(r.value), 5)) : m("", !0)
          ]),
          v.value ? (c(), b("div", st, [
            t("div", nt, [
              e[23] || (e[23] = t("strong", { style: { "font-size": "11.5px", color: "var(--heading)" } }, "选择要打包导出的模块（凭据默认不勾选，可安全分享）", -1)),
              t("div", ot, [
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[7] || (e[7] = (a) => L("non-sensitive"))
                }, "全选非敏感"),
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[8] || (e[8] = (a) => L("all"))
                }, "全选含凭据"),
                t("button", {
                  type: "button",
                  class: "btn-secondary",
                  style: { padding: "2px 8px", "font-size": "11px" },
                  onClick: e[9] || (e[9] = (a) => L("none"))
                }, "清空")
              ])
            ]),
            t("div", it, [
              (c(!0), b(O, null, P(oe(H), (a) => (c(), b("label", {
                key: a.id,
                style: { display: "flex", "align-items": "flex-start", gap: "6px", padding: "6px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", "font-size": "11px" }
              }, [
                t("input", {
                  type: "checkbox",
                  checked: n.value.includes(a.id),
                  style: { "margin-top": "2px" },
                  onChange: (s) => te(a.id)
                }, null, 40, rt),
                t("span", dt, [
                  t("strong", ut, [
                    U(p(a.label) + " ", 1),
                    a.sensitive ? (c(), b("span", pt, "[明文]")) : m("", !0)
                  ]),
                  t("span", vt, p(a.description), 1)
                ])
              ]))), 128))
            ]),
            t("div", ct, [
              t("button", {
                type: "button",
                class: "btn-primary",
                onClick: ae
              }, " 导出所选模块（" + p(n.value.length) + "） ", 1)
            ])
          ])) : m("", !0),
          y.value ? (c(), b("div", bt, [
            t("div", ft, [
              t("strong", yt, " 🔍 导入预检：" + p(y.value.fileName), 1),
              t("span", xt, p(y.value.preview.scope === "modules" ? "分模块备份" : "完整备份") + " · 来源 " + p(y.value.preview.deviceName || y.value.preview.clientDevice) + " · 共 " + p(y.value.preview.totalKeys) + " 项（" + p((y.value.preview.byteLength / 1024).toFixed(1)) + " KB） ", 1)
            ]),
            y.value.preview.credentialsIncluded ? (c(), b("div", gt, " ⚠️ 该文件包含账号连接与凭据（Token），默认未勾选恢复；如需同步请手动勾选。 ")) : m("", !0),
            t("div", mt, [
              (c(!0), b(O, null, P(y.value.preview.modules, (a) => (c(), b("label", {
                key: a.id,
                style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", padding: "5px 8px", "border-radius": "6px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", "font-size": "11px" }
              }, [
                t("span", wt, [
                  t("input", {
                    type: "checkbox",
                    checked: y.value.selectedModules.includes(a.id),
                    onChange: (s) => se(a.id)
                  }, null, 40, ht),
                  t("strong", kt, p(a.label), 1),
                  a.sensitive ? (c(), b("span", _t, "[敏感凭据]")) : m("", !0)
                ]),
                t("span", $t, " 包内 " + p(a.itemCount) + " 条 / 本机现有 " + p(a.existingItemCount) + " 条 ", 1)
              ]))), 128))
            ]),
            t("div", Ct, [
              t("button", {
                type: "button",
                class: "btn-save-green",
                disabled: S.value,
                onClick: e[10] || (e[10] = (a) => J(!0))
              }, " 智能合并导入所选 ", 8, St),
              t("button", {
                type: "button",
                class: "btn-secondary",
                disabled: S.value,
                onClick: e[11] || (e[11] = (a) => J(!1))
              }, " 覆盖所选模块 ", 8, Dt),
              t("button", {
                type: "button",
                class: "btn-secondary",
                disabled: S.value,
                onClick: e[12] || (e[12] = (a) => y.value = null)
              }, " 取消 ", 8, zt)
            ])
          ])) : m("", !0),
          e[24] || (e[24] = t("small", { style: { color: "var(--muted)", "font-size": "10.5px" } }, " 提示：分模块导出默认不包含 GitHub、Todoist、WebDAV 等凭据，适合跨设备同步特定板块或安全分享；导入时会先预检明细，不会误覆盖未选中的模块。 ", -1))
        ])
      ])
    ], 64));
  }
});
export {
  Bt as default
};
