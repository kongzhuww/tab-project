import { c as e } from "./chunks/vendor-vue-DOKIb4WN.js";
import { e as i, a as t } from "./chunks/_plugin-vue_export-helper-ChBdJx0p.js";
import { _ as a } from "./chunks/TodoistWorkspace.vue_vue_type_script_setup_true_lang-C7Ao1GVM.js";
import { b as r } from "./chunks/main-workspace-store-BrCJTas0.js";
i();
r.isCalendarOpen = !1;
window.addEventListener("message", (o) => {
  o.source !== window.parent || o.origin !== window.location.origin || o.data?.type !== "tab-todoist-embedded-visibility" || typeof o.data.visible != "boolean" || (t.visible = o.data.visible);
});
e(a, { embedded: !0 }).mount("#todoist-embedded-root");
