let t;
const p = typeof TextDecoder < "u" ? new TextDecoder("utf-8", { ignoreBOM: !0, fatal: !0 }) : { decode: () => {
  throw Error("TextDecoder not available");
} };
typeof TextDecoder < "u" && p.decode();
let d = null;
function w() {
  return (d === null || d.byteLength === 0) && (d = new Uint8Array(t.memory.buffer)), d;
}
function g(e, n) {
  return e = e >>> 0, p.decode(w().subarray(e, e + n));
}
let f = 0;
const u = typeof TextEncoder < "u" ? new TextEncoder("utf-8") : { encode: () => {
  throw Error("TextEncoder not available");
} }, A = typeof u.encodeInto == "function" ? function(e, n) {
  return u.encodeInto(e, n);
} : function(e, n) {
  const r = u.encode(e);
  return n.set(r), {
    read: e.length,
    written: r.length
  };
};
function l(e, n, r) {
  if (r === void 0) {
    const a = u.encode(e), _ = n(a.length, 1) >>> 0;
    return w().subarray(_, _ + a.length).set(a), f = a.length, _;
  }
  let i = e.length, s = n(i, 1) >>> 0;
  const o = w();
  let c = 0;
  for (; c < i; c++) {
    const a = e.charCodeAt(c);
    if (a > 127) break;
    o[s + c] = a;
  }
  if (c !== i) {
    c !== 0 && (e = e.slice(c)), s = r(s, i, i = c + e.length * 3, 1) >>> 0;
    const a = w().subarray(s + c, s + i), _ = A(e, a);
    c += _.written, s = r(s, i, c, 1) >>> 0;
  }
  return f = c, s;
}
function O(e, n, r) {
  const i = l(e, t.__wbindgen_malloc, t.__wbindgen_realloc), s = f, o = l(n, t.__wbindgen_malloc, t.__wbindgen_realloc), c = f, a = l(r, t.__wbindgen_malloc, t.__wbindgen_realloc), _ = f;
  return t.web_match_score(i, s, o, c, a, _) >>> 0;
}
function S(e, n) {
  const r = l(e, t.__wbindgen_malloc, t.__wbindgen_realloc), i = f, s = l(n, t.__wbindgen_malloc, t.__wbindgen_realloc), o = f;
  return t.fuzzy_match_score(r, i, s, o) >>> 0;
}
function W(e) {
  const n = t.__wbindgen_export_0.get(e);
  return t.__externref_table_dealloc(e), n;
}
function v(e, n, r) {
  let i, s;
  try {
    const a = l(e, t.__wbindgen_malloc, t.__wbindgen_realloc), _ = f, y = l(n, t.__wbindgen_malloc, t.__wbindgen_realloc), x = f, b = t.rank_candidates_fast(a, _, y, x, r);
    var o = b[0], c = b[1];
    if (b[3])
      throw o = 0, c = 0, W(b[2]);
    return i = o, s = c, g(o, c);
  } finally {
    t.__wbindgen_free(i, s, 1);
  }
}
function M(e) {
  let n, r;
  try {
    const i = l(e, t.__wbindgen_malloc, t.__wbindgen_realloc), s = f, o = t.render_markdown_fast(i, s);
    return n = o[0], r = o[1], g(o[0], o[1]);
  } finally {
    t.__wbindgen_free(n, r, 1);
  }
}
async function T(e, n) {
  if (typeof Response == "function" && e instanceof Response) {
    if (typeof WebAssembly.instantiateStreaming == "function")
      try {
        return await WebAssembly.instantiateStreaming(e, n);
      } catch (i) {
        if (e.headers.get("Content-Type") != "application/wasm")
          console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", i);
        else
          throw i;
      }
    const r = await e.arrayBuffer();
    return await WebAssembly.instantiate(r, n);
  } else {
    const r = await WebAssembly.instantiate(e, n);
    return r instanceof WebAssembly.Instance ? { instance: r, module: e } : r;
  }
}
function m() {
  const e = {};
  return e.wbg = {}, e.wbg.__wbindgen_init_externref_table = function() {
    const n = t.__wbindgen_export_0, r = n.grow(4);
    n.set(0, void 0), n.set(r + 0, void 0), n.set(r + 1, null), n.set(r + 2, !0), n.set(r + 3, !1);
  }, e.wbg.__wbindgen_string_new = function(n, r) {
    return g(n, r);
  }, e;
}
function h(e, n) {
  return t = e.exports, E.__wbindgen_wasm_module = n, d = null, t.__wbindgen_start(), t;
}
function R(e) {
  if (t !== void 0) return t;
  typeof e < "u" && (Object.getPrototypeOf(e) === Object.prototype ? { module: e } = e : console.warn("using deprecated parameters for `initSync()`; pass a single object instead"));
  const n = m();
  e instanceof WebAssembly.Module || (e = new WebAssembly.Module(e));
  const r = new WebAssembly.Instance(e, n);
  return h(r, e);
}
async function E(e) {
  if (t !== void 0) return t;
  if (typeof e < "u" && (Object.getPrototypeOf(e) === Object.prototype ? { module_or_path: e } = e : console.warn("using deprecated parameters for the initialization function; pass a single object instead")), typeof e > "u") {
    const s = "fast_search_bg.wasm";
    e = new URL(s, import.meta.url);
  }
  const n = m();
  (typeof e == "string" || typeof Request == "function" && e instanceof Request || typeof URL == "function" && e instanceof URL) && (e = fetch(e));
  const { instance: r, module: i } = await T(await e, n);
  return h(r, i);
}
export {
  E as default,
  S as fuzzy_match_score,
  R as initSync,
  v as rank_candidates_fast,
  M as render_markdown_fast,
  O as web_match_score
};
