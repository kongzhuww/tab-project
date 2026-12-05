import { c as e } from "./chunks/vendor-vue-B7rxKSVJ.js";
import { e as i, a as t } from "./chunks/_plugin-vue_export-helper-5cqEDKY9.js";
import { _ as a } from "./chunks/TodoistWorkspace.vue_vue_type_script_setup_true_lang-B07g-Vej.js";
import { b as r } from "./chunks/main-workspace-store-D2UdXRww.js";
i();
r.isCalendarOpen = !1;
window.addEventListener("message", (o) => {
  o.source !== window.parent || o.origin !== window.location.origin || o.data?.type !== "tab-todoist-embedded-visibility" || typeof o.data.visible != "boolean" || (t.visible = o.data.visible);
});
e(a, { embedded: !0 }).mount("#todoist-embedded-root");
