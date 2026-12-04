import { c as i } from "./chunks/vendor-vue-CDQTI_pw.js";
import { e } from "./chunks/_plugin-vue_export-helper-DUfK8-rK.js";
import { _ as t } from "./chunks/TodoistWorkspace.vue_vue_type_script_setup_true_lang-DycQkCr1.js";
import { t as a } from "./chunks/module-state-B3YxSGkG.js";
import { f as r } from "./chunks/calendar.service-BmPmf8Dm.js";
e();
r.isCalendarOpen = !1;
window.addEventListener("message", (o) => {
  o.source !== window.parent || o.origin !== window.location.origin || o.data?.type !== "tab-todoist-embedded-visibility" || typeof o.data.visible != "boolean" || (a.visible = o.data.visible);
});
i(t, { embedded: !0 }).mount("#todoist-embedded-root");
