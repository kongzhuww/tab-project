export const sliders = [
  ["opacity", 15, 92, "%"], ["blur", 0, 36, "px"],
  ["saturate", 100, 220, "%"], ["highlight", 0, 100, "%"],
] as const;

export const presets = {
  crystal: { opacity: 25, blur: 10, saturate: 165, highlight: 82 },
  balanced: { opacity: 64, blur: 18, saturate: 145, highlight: 56 },
  frosted: { opacity: 84, blur: 32, saturate: 120, highlight: 38 },
  solid: { opacity: 92, blur: 0, saturate: 100, highlight: 0 },
};
export const defaultGlass = { ...presets.balanced, refraction: false, gpuSave: true };
export type Glass = typeof defaultGlass;

export function normalizeGlass(raw: unknown): Glass {
  const g = { ...defaultGlass };
  if (!raw || typeof raw !== "object") return g;
  const input = raw as Glass;
  for (const [key, min, max] of sliders) {
    if (Number.isFinite(input[key])) g[key] = Math.min(max, Math.max(min, Math.round(input[key])));
  }
  g.refraction = input.refraction === true;
  g.gpuSave = input.gpuSave !== false;
  return g;
}

export function cachedGlass() {
  try { return normalizeGlass(JSON.parse(localStorage.getItem("liquidGlass") || "null")); }
  catch { return { ...defaultGlass }; }
}

export function applyGlass(raw: unknown, persist = true) {
  const g = normalizeGlass(raw);
  const root = document.documentElement;
  const solid = sliders.every(([key]) => g[key] === presets.solid[key]);
  root.style.setProperty("--tp-lg-opacity", String(solid ? 1 : g.opacity / 100));
  root.style.setProperty("--tp-lg-blur", g.blur + "px");
  root.style.setProperty("--tp-lg-saturate", g.saturate + "%");
  root.style.setProperty("--tp-lg-highlight", String(g.highlight / 100));
  root.toggleAttribute("data-lg-rim", g.highlight > 0 && !solid);
  root.toggleAttribute("data-lg-solid", solid);
  root.toggleAttribute("data-lg-save", g.gpuSave);
  root.toggleAttribute("data-lg-refract", g.refraction && g.highlight > 0);
  updateLens(g.highlight);
  if (g.refraction && document.body) installLens();
  if (persist) {
    try { localStorage.setItem("liquidGlass", JSON.stringify(g)); } catch {}
  }
}

let strength = 0;
let maps: Element[] = [];
function updateLens(value: number) {
  strength = value;
  maps.forEach((map, i) => map.setAttribute("scale", String(value * (0.24 + (i - 1) * .009))));
}

// Gradient of a rounded box. Snell's law bends incident light toward
// the normal as it enters glass (IOR 1.5). Only the bevel has slope.
export function lensMap(size = 128) {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; ++i) {
    const x = (i % size + .5) / size - .5;
    const y = (Math.floor(i / size) + .5) / size - .5;
    const u = Math.abs(x) - .32, v = Math.abs(y) - .32;
    const d = Math.hypot(Math.max(u, 0), Math.max(v, 0));
    const angle = Math.asin(Math.min(1, d / .18));
    const bend = 127 * Math.sin(angle - Math.asin(Math.sin(angle) / 1.5)) / (d || 1);
    pixels.set([128 - Math.sign(x) * Math.max(u, 0) * bend,
      128 - Math.sign(y) * Math.max(v, 0) * bend, 0, 255], i * 4);
  }
  return pixels;
}

export function installLens() {
  if (maps.length || !document.documentElement.hasAttribute("data-lg-refract")) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.putImageData(new ImageData(lensMap(), 128, 128), 0, 0);
  const ns = "http://www.w3.org/2000/svg";
  function node(tag: string, attrs: Record<string, string>) {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }
  const svg = node("svg", { width: "0", height: "0", "aria-hidden": "true" });
  svg.style.position = "absolute";
  const bounds = { x: "0%", y: "0%", width: "100%", height: "100%" };
  const lens = node("filter", { id: "tp-lens", "color-interpolation-filters": "sRGB", ...bounds });
  const image = node("feImage", { ...bounds, preserveAspectRatio: "none", result: "bevel" });
  const url = canvas.toDataURL();
  image.setAttribute("href", url);
  lens.append(image);
  maps = ["red", "green", "blue"].map((result, channel) => {
    const map = node("feDisplacementMap", { in: "SourceGraphic", in2: "bevel", xChannelSelector: "R", yChannelSelector: "G" });
    const matrix = Array(20).fill(0);
    matrix[channel * 6] = matrix[18] = 1;
    lens.append(map, node("feColorMatrix", { values: matrix.join(" "), result }));
    return map;
  });
  updateLens(strength);
  lens.append(node("feBlend", { in: "red", in2: "green", mode: "screen", result: "rg" }),
    node("feBlend", { in: "rg", in2: "blue", mode: "screen" }));
  svg.append(lens);
  document.body.append(svg);
  // Chromium does not consistently dispatch load on SVG feImage.
  const probe = new Image();
  probe.src = url;
  void probe.decode().then(() => {
    if (svg.isConnected) document.documentElement.toggleAttribute("data-lg-ready", true);
  }).catch(() => {});
}
