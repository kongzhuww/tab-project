import { r as a } from "./vendor-vue-CDQTI_pw.js";
const i = a({ pending: null });
let r = 0;
function s(e, n, t) {
  i.pending = { id: ++r, kind: "draft", text: e, resource: n, target: t };
}
function d(e, n) {
  i.pending = { id: ++r, kind: e, conversationId: n };
}
export {
  d as a,
  i as b,
  s as r
};
