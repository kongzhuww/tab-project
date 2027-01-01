import { getDockModule } from "../modules/registry";

export interface MinimizedWindowSnapshot {
  element: HTMLElement;
  width: number;
  height: number;
  scrollOffsets: Array<{ index: number; top: number; left: number }>;
  version: number;
}

export interface MinimizedWindowItem {
  id: string;
  title: string;
  icon: string;
  minimizedAt: number;
  previewLines: string[];
  accentColor: string;
  aspectRatio: number;
  sourceWidth: number;
  sourceHeight: number;
  snapshotVersion: number;
}

export interface MinimizedWindowMeta {
  title?: string;
  icon?: string;
}

const minimizedSnapshots = new Map<string, MinimizedWindowSnapshot>();
let snapshotVersionCounter = 0;

export function getMinimizedWindowSnapshot(id: string): MinimizedWindowSnapshot | null {
  return minimizedSnapshots.get(id) || null;
}

function captureWindowDomSnapshot(
  win: HTMLElement | null | undefined,
  width: number,
  height: number
): MinimizedWindowSnapshot | null {
  if (!win || typeof document === "undefined" || typeof win.cloneNode !== "function") return null;
  if (width <= 40 || height <= 40) return null;

  const isDialog = win.tagName === "DIALOG";
  let clone: HTMLElement;
  if (isDialog) {
    clone = document.createElement("div");
    if (win.attributes) {
      for (const attr of Array.from(win.attributes)) {
        if (attr.name === "id" || attr.name === "open" || attr.name === "hidden" || attr.name === "inert" || attr.name === "data-frozen") {
          continue;
        }
        try {
          clone.setAttribute(attr.name, attr.value);
        } catch (_) {}
      }
    }
    for (const child of Array.from(win.childNodes || [])) {
      clone.appendChild(child.cloneNode(true));
    }
  } else {
    clone = win.cloneNode(true) as HTMLElement;
    clone.removeAttribute?.("id");
    clone.removeAttribute?.("hidden");
    clone.removeAttribute?.("inert");
    clone.removeAttribute?.("data-frozen");
  }

  clone.classList?.remove(
    "workspace-frozen",
    "workspace-focused",
    "is-dragging",
    "is-resizing",
    "dragged",
    "settings-dragging"
  );

  // 1-to-1 pass before mutating clone tree: capture scroll offsets, form values, canvases, and video frames
  const origNodes = typeof win.querySelectorAll === "function" ? Array.from(win.querySelectorAll("*")) : [];
  const cloneNodes = typeof clone.querySelectorAll === "function" ? Array.from(clone.querySelectorAll("*")) : [];
  const scrollOffsets: Array<{ index: number; top: number; left: number }> = [];
  const canvasSnapshots: Array<{ node: HTMLElement; dataUrl: string }> = [];
  const videoSnapshots: Array<{ node: HTMLElement; poster: string }> = [];

  if (origNodes.length === cloneNodes.length) {
    let scrollIdx = 0;
    for (let i = 0; i < origNodes.length; i += 1) {
      const origEl = origNodes[i] as HTMLElement;
      const cloneEl = cloneNodes[i] as HTMLElement;
      if (!origEl || !cloneEl) continue;

      if ((origEl.scrollTop || 0) > 0 || (origEl.scrollLeft || 0) > 0) {
        const idx = scrollIdx++;
        cloneEl.setAttribute("data-stage-scroll-idx", String(idx));
        scrollOffsets.push({ index: idx, top: origEl.scrollTop || 0, left: origEl.scrollLeft || 0 });
      }

      const tag = origEl.tagName;
      if (tag === "INPUT") {
        const origInput = origEl as HTMLInputElement;
        const cloneInput = cloneEl as HTMLInputElement;
        if (origInput.type === "checkbox" || origInput.type === "radio") {
          cloneInput.checked = origInput.checked;
          if (origInput.checked) cloneEl.setAttribute("checked", "");
          else cloneEl.removeAttribute("checked");
        } else if (origInput.type !== "password" && origInput.type !== "file") {
          cloneInput.value = origInput.value;
          cloneEl.setAttribute("value", origInput.value);
        }
      } else if (tag === "TEXTAREA") {
        const origText = origEl as HTMLTextAreaElement;
        (cloneEl as HTMLTextAreaElement).value = origText.value;
        cloneEl.textContent = origText.value;
      } else if (tag === "SELECT") {
        const origSelect = origEl as HTMLSelectElement;
        const cloneOptions = cloneEl.querySelectorAll?.("option") || [];
        Array.from(cloneOptions).forEach((opt, optIdx) => {
          if (optIdx === origSelect.selectedIndex) opt.setAttribute("selected", "");
          else opt.removeAttribute("selected");
        });
      } else if (tag === "CANVAS") {
        try {
          const dataUrl = (origEl as HTMLCanvasElement).toDataURL("image/png");
          if (dataUrl && dataUrl.startsWith("data:image/")) {
            canvasSnapshots.push({ node: cloneEl, dataUrl });
          }
        } catch (_) {}
      } else if (tag === "VIDEO") {
        const origVideo = origEl as HTMLVideoElement;
        let poster = origVideo.poster || "";
        if (!poster && origVideo.videoWidth > 0 && origVideo.videoHeight > 0) {
          try {
            const tmp = document.createElement("canvas");
            const scale = Math.min(1, 420 / origVideo.videoWidth);
            tmp.width = Math.max(1, Math.round(origVideo.videoWidth * scale));
            tmp.height = Math.max(1, Math.round(origVideo.videoHeight * scale));
            const ctx = tmp.getContext("2d");
            if (ctx) {
              ctx.drawImage(origVideo, 0, 0, tmp.width, tmp.height);
              poster = tmp.toDataURL("image/jpeg", 0.78);
            }
          } catch (_) {}
        }
        videoSnapshots.push({ node: cloneEl, poster });
      }
    }
  }

  // Replace canvases & videos with static images so minimized thumbnails never double-decode or double-play
  for (const snap of canvasSnapshots) {
    const img = document.createElement("img");
    img.src = snap.dataUrl;
    img.className = snap.node.className || "";
    img.style.cssText = snap.node.style?.cssText || "";
    img.style.display = "block";
    snap.node.replaceWith?.(img);
  }
  for (const snap of videoSnapshots) {
    if (snap.poster) {
      const img = document.createElement("img");
      img.src = snap.poster;
      img.className = snap.node.className || "";
      img.style.cssText = snap.node.style?.cssText || "";
      img.style.objectFit = "cover";
      snap.node.replaceWith?.(img);
    } else {
      const box = document.createElement("div");
      box.className = snap.node.className || "";
      box.style.cssText = snap.node.style?.cssText || "";
      box.style.background = "var(--surface, #e2e8f0)";
      snap.node.replaceWith?.(box);
    }
  }

  // Strip active media, scripts, iframes, IDs, radio names, and lazy-loading flags
  if (typeof clone.querySelectorAll === "function") {
    clone.querySelectorAll("script, audio, object, embed").forEach((el) => el.remove?.());
    clone.querySelectorAll("iframe").forEach((el) => {
      const placeholder = document.createElement("div");
      placeholder.className = "stage-mini-iframe-placeholder";
      placeholder.textContent = el.getAttribute("title") || "外部插件页面";
      el.replaceWith?.(placeholder);
    });
    clone.querySelectorAll("*").forEach((el) => {
      el.removeAttribute?.("id");
      el.removeAttribute?.("autofocus");
      el.removeAttribute?.("contenteditable");
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") {
        el.removeAttribute?.("name");
      }
      if (el.tagName === "IMG") {
        el.removeAttribute?.("loading");
      }
      if (el.hasAttribute?.("tabindex")) {
        el.setAttribute("tabindex", "-1");
      }
    });
  }

  // Preserve root display & #id-scoped background (e.g. #siren-workspace) when id is stripped
  let rootDisplay = "flex";
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    try {
      const computed = window.getComputedStyle(win);
      if (computed.display && computed.display !== "none") rootDisplay = computed.display;
      if (win.id === "siren-workspace" || win.id === "todoist-workspace") {
        if (computed.background && computed.background !== "none") {
          clone.style.background = computed.background;
        }
        if (computed.color) {
          clone.style.color = computed.color;
        }
      }
    } catch (_) {}
  }

  const w = Math.round(width);
  const h = Math.round(height);
  if (clone.style && typeof clone.style.setProperty === "function") {
    clone.style.setProperty("position", "static", "important");
    clone.style.setProperty("inset", "auto", "important");
    clone.style.setProperty("left", "auto", "important");
    clone.style.setProperty("top", "auto", "important");
    clone.style.setProperty("right", "auto", "important");
    clone.style.setProperty("bottom", "auto", "important");
    clone.style.setProperty("margin", "0", "important");
    clone.style.setProperty("transform", "none", "important");
    clone.style.setProperty("width", `${w}px`, "important");
    clone.style.setProperty("height", `${h}px`, "important");
    clone.style.setProperty("max-width", "none", "important");
    clone.style.setProperty("max-height", "none", "important");
    clone.style.setProperty("min-width", "0", "important");
    clone.style.setProperty("min-height", "0", "important");
    clone.style.setProperty("display", rootDisplay, "important");
    clone.style.setProperty("opacity", "1", "important");
    clone.style.setProperty("visibility", "visible", "important");
    clone.style.setProperty("overflow", "hidden", "important");
    clone.style.setProperty("box-shadow", "none", "important");
    clone.style.setProperty("border", "none", "important");
    clone.style.setProperty("border-radius", "0", "important");
    clone.style.setProperty("pointer-events", "none", "important");
    clone.style.setProperty("user-select", "none", "important");
    clone.style.setProperty("animation", "none", "important");
    clone.style.setProperty("transition", "none", "important");
  }
  clone.setAttribute?.("aria-hidden", "true");
  clone.setAttribute?.("data-stage-snapshot", "true");
  try {
    (clone as unknown as { inert: boolean }).inert = true;
  } catch (_) {}

  return {
    element: clone,
    width: w,
    height: h,
    scrollOffsets,
    version: ++snapshotVersionCounter
  };
}

function resolveStageAccent(id: string): string {
  if (id === "music") return "#e11d48";
  if (id === "siren") return "#0ea5e9";
  if (id === "backpack") return "#eab308";
  if (id === "todoist") return "#ef4444";
  if (id === "stickers") return "#6366f1";
  if (id === "wallpaper") return "#10b981";
  if (id === "bili-messages") return "#00aeec";
  if (id === "github-messages") return "#10b981";
  if (id === "settings") return "#0284c7";
  return "#0284c7";
}

function captureWindowPreviewLines(win?: HTMLElement | null): string[] {
  if (!win || typeof win.querySelectorAll !== "function") return [];
  const root = (win.querySelector?.(".lw-window-body") as HTMLElement | null) || win;
  const candidates = root.querySelectorAll(
    "h1, h2, h3, .win-name-text, .ms-netease-tracks-title, .ms-netease-track-name, .ms-siren-detail-title, .td-task-title, .todoist-section-title, .settings-nav-item.active, .win-addr-crumb.current"
  );
  const lines: string[] = [];
  const seen = new Set<string>();
  for (const el of Array.from(candidates)) {
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!text || text.length < 2 || seen.has(text)) continue;
    seen.add(text);
    lines.push(text.length > 26 ? `${text.slice(0, 26)}…` : text);
    if (lines.length >= 4) break;
  }
  return lines;
}

function isAssetPathIcon(icon?: string): boolean {
  if (!icon) return false;
  return icon.includes("/") || icon.endsWith(".svg") || icon.endsWith(".png") || icon.endsWith(".webp");
}

export function recordMinimizedWindow(
  minimizedWindows: MinimizedWindowItem[],
  id: string,
  entry?: MinimizedWindowMeta,
  win?: HTMLElement | null
): void {
  const module = getDockModule(id);
  const existingIdx = minimizedWindows.findIndex((item) => item.id === id);
  const existing = existingIdx >= 0 ? minimizedWindows[existingIdx] : null;

  const title = (entry?.title || module?.title || existing?.title || id).trim();
  const icon =
    (isAssetPathIcon(entry?.icon) ? entry!.icon : "") ||
    (isAssetPathIcon(module?.icon) ? module!.icon! : "") ||
    entry?.icon ||
    module?.emoji ||
    existing?.icon ||
    "▣";

  let aspectRatio = existing?.aspectRatio || 1.5;
  let sourceWidth = existing?.sourceWidth || 960;
  let sourceHeight = existing?.sourceHeight || 640;
  let snapshotVersion = existing?.snapshotVersion || 0;
  let previewLines = existing?.previewLines || [];

  const rect = typeof win?.getBoundingClientRect === "function" ? win.getBoundingClientRect() : null;
  if (rect && rect.width > 40 && rect.height > 40) {
    sourceWidth = Math.round(rect.width);
    sourceHeight = Math.round(rect.height);
    aspectRatio = Math.max(1.15, Math.min(1.9, rect.width / rect.height));
    const freshLines = captureWindowPreviewLines(win);
    if (freshLines.length > 0) previewLines = freshLines;
    const snap = captureWindowDomSnapshot(win, rect.width, rect.height);
    if (snap) {
      minimizedSnapshots.set(id, snap);
      snapshotVersion = snap.version;
    }
  }

  const nextItem: MinimizedWindowItem = {
    id,
    title,
    icon,
    minimizedAt: Date.now(),
    previewLines,
    accentColor: resolveStageAccent(id),
    aspectRatio,
    sourceWidth,
    sourceHeight,
    snapshotVersion
  };

  if (existingIdx >= 0) {
    minimizedWindows.splice(existingIdx, 1);
  }
  minimizedWindows.unshift(nextItem);
}

export function removeMinimizedWindow(minimizedWindows: MinimizedWindowItem[], id: string): void {
  minimizedSnapshots.delete(id);
  const idx = minimizedWindows.findIndex((item) => item.id === id);
  if (idx >= 0) {
    minimizedWindows.splice(idx, 1);
  }
}
