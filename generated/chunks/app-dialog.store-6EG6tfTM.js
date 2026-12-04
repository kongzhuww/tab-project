import { r as a } from "./vendor-vue-CDQTI_pw.js";
const e = a({
  isOpen: !1,
  type: "confirm",
  title: "",
  message: "",
  value: "",
  placeholder: "",
  inputType: "text",
  confirmText: "确定",
  cancelText: "取消",
  danger: !1,
  resolve: void 0
}), n = {
  prompt(t) {
    return new Promise((l) => {
      e.isOpen = !0, e.type = "prompt", e.title = t.title || "请输入", e.message = t.message || "", e.value = t.defaultValue || "", e.placeholder = t.placeholder || "", e.inputType = t.inputType || "text", e.confirmText = t.confirmText || "确定", e.cancelText = t.cancelText || "取消", e.danger = !1, e.resolve = l;
    });
  },
  confirm(t) {
    return new Promise((l) => {
      e.isOpen = !0, e.type = "confirm", e.title = t.title || "请确认", e.message = t.message || "", e.value = "", e.confirmText = t.confirmText || "确定", e.cancelText = t.cancelText || "取消", e.danger = t.danger ?? !0, e.resolve = l;
    });
  },
  alert(t) {
    return new Promise((l) => {
      e.isOpen = !0, e.type = "alert", e.title = t.title || "提示", e.message = t.message || "", e.value = "", e.confirmText = t.confirmText || "我知道了", e.cancelText = "", e.danger = !1, e.resolve = () => l();
    });
  },
  handleConfirm() {
    const t = e.resolve, l = e.type, r = e.value;
    e.isOpen = !1, e.resolve = void 0, t && t(l === "prompt" ? r : l === "confirm" ? !0 : void 0);
  },
  handleCancel() {
    const t = e.resolve, l = e.type;
    e.isOpen = !1, e.resolve = void 0, t && t(l === "prompt" ? null : l === "confirm" ? !1 : void 0);
  }
};
typeof window < "u" && (window.appDialog = n);
export {
  n as a,
  e as b
};
