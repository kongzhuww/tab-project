import { w as t, c as n } from "./api-client-CwOtWpkb.js";
import { C as i } from "./vendor-vue-F3c1IavX.js";
const s = i(null);
function e(o) {
  o && (t.open("todoist"), s.value = { id: o, transition: n("todoist") });
}
export {
  e as openTodoistTask,
  s as pendingTodoistTask
};
