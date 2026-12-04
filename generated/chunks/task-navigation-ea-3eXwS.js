import { w as t, b as n } from "./window-manager.store-DYh1bOf9.js";
import { E as i } from "./vendor-vue-CDQTI_pw.js";
const s = i(null);
function e(o) {
  o && (t.open("todoist"), s.value = { id: o, transition: n("todoist") });
}
export {
  e as openTodoistTask,
  s as pendingTodoistTask
};
