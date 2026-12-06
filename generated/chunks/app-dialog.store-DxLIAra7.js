import { r } from "./vendor-vue-DOKIb4WN.js";
const e = r({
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
  prompt(l) {
    return e.isOpen && e.resolve && this.handleCancel(), new Promise((t) => {
      e.isOpen = !0, e.type = "prompt", e.title = l.title || "请输入", e.message = l.message || "", e.value = l.defaultValue || "", e.placeholder = l.placeholder || "", e.inputType = l.inputType || "text", e.confirmText = l.confirmText || "确定", e.cancelText = l.cancelText || "取消", e.danger = !1, e.resolve = t;
    });
  },
  confirm(l) {
    return e.isOpen && e.resolve && this.handleCancel(), new Promise((t) => {
      e.isOpen = !0, e.type = "confirm", e.title = l.title || "请确认", e.message = l.message || "", e.value = "", e.confirmText = l.confirmText || "确定", e.cancelText = l.cancelText || "取消", e.danger = l.danger ?? !0, e.resolve = t;
    });
  },
  alert(l) {
    return e.isOpen && e.resolve && this.handleCancel(), new Promise((t) => {
      e.isOpen = !0, e.type = "alert", e.title = l.title || "提示", e.message = l.message || "", e.value = "", e.confirmText = l.confirmText || "我知道了", e.cancelText = "", e.danger = !1, e.resolve = () => t();
    });
  },
  handleConfirm() {
    const l = e.resolve, t = e.type, a = e.value;
    e.isOpen = !1, e.resolve = void 0, l && l(t === "prompt" ? a : t === "confirm" ? !0 : void 0);
  },
  handleCancel() {
    const l = e.resolve, t = e.type;
    e.isOpen = !1, e.resolve = void 0, l && l(t === "prompt" ? null : t === "confirm" ? !1 : void 0);
  }
};
typeof window < "u" && (window.appDialog = n);
export {
  e as a,
  n as b
};
