class y {
  constructor() {
    this.sequence = 0;
  }
  get pending() {
    return !!this.active;
  }
  cancel() {
    this.active?.stop("cancelled");
  }
  begin(p = {}) {
    const { timeoutMs: n, signal: l, isCurrent: v, onStop: f } = p;
    if (n !== void 0 && (!Number.isInteger(n) || n < 1 || n > 3e5))
      throw new RangeError("Read timeout must be between 1 and 300000 milliseconds");
    const E = ++this.sequence, e = new AbortController();
    let u = !1, m;
    const i = () => !u && this.active === r, d = () => i() && !e.signal.aborted && (v?.() ?? !0), b = () => {
      r.stop("parent");
    }, g = (o) => {
      if (u) return !1;
      const a = i();
      u = !0, a && (this.active = void 0), clearTimeout(m), l?.removeEventListener("abort", b), e.abort(new DOMException(o === "timeout" ? "Read session timed out" : "Read session ended", o === "timeout" ? "TimeoutError" : "AbortError"));
      const t = a && this.sequence === E && !this.active;
      if (o && t)
        try {
          f?.(o);
        } catch {
        }
      return t;
    }, w = (o) => d() ? new Promise((a, t) => {
      const h = () => {
        c(), t(e.signal.reason);
      }, c = () => e.signal.removeEventListener("abort", h);
      e.signal.addEventListener("abort", h, { once: !0 });
      try {
        Promise.resolve(o()).then((s) => {
          c();
          try {
            d() ? a(s) : t(e.signal.reason || new DOMException("Read session is no longer current", "AbortError"));
          } catch (A) {
            t(A);
          }
        }, (s) => {
          c(), t(s);
        });
      } catch (s) {
        c(), t(s);
      }
    }) : Promise.reject(e.signal.reason || new DOMException("Read session is no longer current", "AbortError")), r = { signal: e.signal, owns: i, current: d, wait: w, finish: () => g(), stop: g }, R = this.active;
    return this.active = r, R?.stop("replaced"), i() && (l?.aborted ? r.stop("parent") : (l?.addEventListener("abort", b, { once: !0 }), n !== void 0 && (m = setTimeout(() => r.stop("timeout"), n)))), r;
  }
}
export {
  y as R
};
