export type Frame = { fit: "cover" | "contain" | "custom"; scale: number; x: number; y: number };
export function normalizeFrame(raw?: unknown): Frame {
  const f = (raw || {}) as Frame;
  function clamp(n: number, min = 0, max = 100, fallback = 50) {
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback;
  }
  return {
    fit: f.fit === "contain" || f.fit === "custom" ? f.fit : "cover",
    scale: clamp(f.scale, 50, 200, 100), x: clamp(f.x), y: clamp(f.y),
  };
}
export function cachedFrame() {
  try { return normalizeFrame(JSON.parse(localStorage.getItem("sceneFrame") || "null")); }
  catch { return normalizeFrame(); }
}
export function applyFrame(raw: unknown, persist = false) {
  const f = normalizeFrame(raw);
  const style = document.documentElement.style;
  style.setProperty("--scene-fit", f.fit === "contain" ? "contain" : "cover");
  style.setProperty("--scene-scale", String(f.scale / 100));
  style.setProperty("--scene-position", f.x + "% " + f.y + "%");
  if (persist) {
    try { localStorage.setItem("sceneFrame", JSON.stringify(f)); } catch {}
  }
}
