import { r as t } from "./vendor-vue-CDQTI_pw.js";
const s = t({
  bilibili: null,
  github: null,
  netease: null
});
let c = 0;
function u(e, r) {
  const n = r.trim();
  n && (s[e] = { id: ++c, keyword: n });
}
function i(e) {
  const r = s[e];
  return s[e] = null, r;
}
export {
  i as c,
  u as r,
  s as w
};
