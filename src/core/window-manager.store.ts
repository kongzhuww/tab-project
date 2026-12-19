import { reactive, readonly, type DeepReadonly } from "vue";
import { getDockModule, listDockModules, touchDockModuleTransition } from "../modules/registry";
import { shortcutCaptureState } from "../services/shortcut-catalog";

export interface RegisteredWindowActions {
  open?: () => void;
  close?: () => void;
  minimize?: () => void;
  isOpen?: () => boolean;
}

const windowCustomActions: Record<string, RegisteredWindowActions> = {};

export function registerWindowActions(id: string, actions: RegisteredWindowActions): void {
  windowCustomActions[id] = actions;
}

/**
 * 窗口条目配置模型
 */
export interface WindowRegistration {
  id: string;
  title?: string;
  icon?: string;
  element?: HTMLElement | null;
  getElement?: () => HTMLElement | null;
  onActivate?: () => void | Promise<void>;
  onMinimize?: () => void | Promise<void>;
  onClose?: () => boolean | Promise<boolean>;
  onFreeze?: () => void;
  onThaw?: () => void;
  preserveZIndex?: boolean;
}

export interface WindowEntry {
  title: string;
  icon: string;
  element?: HTMLElement | null;
  getElement?: (() => HTMLElement | null) | null;
  onActivate?: (() => void | Promise<void>) | null;
  onMinimize?: (() => void | Promise<void>) | null;
  onClose?: (() => boolean | Promise<boolean>) | null;
  onFreeze?: (() => void) | null;
  onThaw?: (() => void) | null;
  preserveZIndex?: boolean;
}

export interface WorkspaceToolDef {
  id: string;
  title: string;
  icon: string;
  openId: string;
}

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

export interface WindowManagerSnapshot {
  activeId: string;
  openOrder: string[];
  highestZ: number;
  activeTools: string[];
  frozenList: string[];
  minimizedWindows: MinimizedWindowItem[];
}

export const DEFAULT_WORKSPACE_TOOLS: WorkspaceToolDef[] = [];

export const windowManagerState = reactive<WindowManagerSnapshot>({
  activeId: "",
  openOrder: [],
  highestZ: 85,
  activeTools: [],
  frozenList: [],
  minimizedWindows: []
});
const state = windowManagerState;

const registry = new Map<string, WindowEntry>();
const freezeTimers = new Map<string, ReturnType<typeof setTimeout>>();
const frozenSet = new Set<string>();
const IDLE_FREEZE_DELAY = 15000;

type StateChangeCallback = (activeTools: string[], activeId: string) => void;
const subscribers = new Set<StateChangeCallback>();
const modalStack: (() => boolean | void)[] = [];

function notifySubscribers(): void {
  const tools = [...state.activeTools];
  const activeId = state.activeId;
  for (const cb of subscribers) {
    try {
      cb(tools, activeId);
    } catch (err) {
      console.warn("[WindowManager] subscriber error:", err);
    }
  }
}

function getEntryElement(entry?: WindowEntry, id?: string): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (!entry && id) {
    if (id === "wallpaper") return document.getElementById("wallpaper-workspace");
    return document.getElementById(`${id}-workspace`) || document.getElementById(`card-${id}`) || document.getElementById(id);
  }
  if (!entry) return null;
  if (typeof entry.getElement === "function") {
    const el = entry.getElement();
    if (el) entry.element = el;
    return el;
  }
  if (!entry.element && id) {
    if (id === "wallpaper") entry.element = document.getElementById("wallpaper-workspace");
    else entry.element = document.getElementById(`${id}-workspace`) || document.getElementById(`card-${id}`) || document.getElementById(id);
  }
  return entry.element || null;
}

export function isWindowVisible(id: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const module = getDockModule(id);
  if (module) return module.lifecycle.isVisible();
  if (windowCustomActions[id]?.isOpen) {
    return Boolean(windowCustomActions[id].isOpen!());
  }
  const entry = registry.get(id);
  const el = getEntryElement(entry, id);
  if (!el) {
    return false;
  }
  if (el.tagName === "DIALOG") return (el as HTMLDialogElement).open;
  return !el.hidden && el.style.display !== "none";
}

// 现代窗口休眠冻结器与响应式唤醒引擎
export const LogicWeaverDomFreezer = {
  freeze(id: string): void {
    LogicWeaverDomFreezer.cancelFreeze(id);
    if (!id || frozenSet.has(id)) return;
    if (isWindowVisible(id)) return;

    const entry = registry.get(id);
    const el = getEntryElement(entry, id);
    if (!el) return;

    frozenSet.add(id);
    state.frozenList = Array.from(frozenSet);
    el.classList.add("workspace-frozen");
    el.setAttribute("data-frozen", "true");
    try {
      (el as unknown as { inert: boolean }).inert = true;
    } catch (_) {}

    if (typeof entry?.onFreeze === "function") {
      try {
        entry.onFreeze();
      } catch (err) {
        console.warn(`[DomFreezer] onFreeze error on ${id}`, err);
      }
    }
    if (typeof window !== "undefined") {
      try {
        window.dispatchEvent(new CustomEvent("logicweaver:dom-freeze", { detail: { id } }));
      } catch (_) {}
    }
  },

  thaw(id: string): void {
    LogicWeaverDomFreezer.cancelFreeze(id);
    if (!id) return;
    const wasFrozen = frozenSet.has(id);
    frozenSet.delete(id);
    state.frozenList = Array.from(frozenSet);

    const entry = registry.get(id);
    const el = getEntryElement(entry, id);
    if (!el) return;

    el.classList.remove("workspace-frozen");
    el.removeAttribute("data-frozen");
    try {
      (el as unknown as { inert: boolean }).inert = false;
    } catch (_) {}

    if (wasFrozen && typeof entry?.onThaw === "function") {
      try {
        entry.onThaw();
      } catch (err) {
        console.warn(`[DomFreezer] onThaw error on ${id}`, err);
      }
    }
    if (wasFrozen && typeof window !== "undefined") {
      try {
        window.dispatchEvent(new CustomEvent("logicweaver:dom-thaw", { detail: { id } }));
      } catch (_) {}
    }
  },

  scheduleFreeze(id: string, delay = IDLE_FREEZE_DELAY): void {
    if (!id || frozenSet.has(id)) return;
    LogicWeaverDomFreezer.cancelFreeze(id);
    const timer = setTimeout(() => {
      freezeTimers.delete(id);
      LogicWeaverDomFreezer.freeze(id);
    }, delay);
    freezeTimers.set(id, timer);
  },

  cancelFreeze(id: string): void {
    if (freezeTimers.has(id)) {
      clearTimeout(freezeTimers.get(id));
      freezeTimers.delete(id);
    }
  },

  isFrozen(id: string): boolean {
    return frozenSet.has(id);
  },

  getFrozenList(): string[] {
    return Array.from(frozenSet);
  },

  IDLE_FREEZE_DELAY
};

const activeMinimizingIds = new Set<string>();
const activeClosingIds = new Set<string>();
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

function recordMinimizedWindow(id: string, entry?: WindowEntry, win?: HTMLElement | null): void {
  const module = getDockModule(id);
  const existingIdx = state.minimizedWindows.findIndex((item) => item.id === id);
  const existing = existingIdx >= 0 ? state.minimizedWindows[existingIdx] : null;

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
    state.minimizedWindows.splice(existingIdx, 1);
  }
  state.minimizedWindows.unshift(nextItem);
}

function removeMinimizedWindow(id: string): void {
  minimizedSnapshots.delete(id);
  const idx = state.minimizedWindows.findIndex((item) => item.id === id);
  if (idx >= 0) {
    state.minimizedWindows.splice(idx, 1);
  }
}

export const windowManagerController = {
  pushModalCloser(closer: () => boolean | void): () => void {
    modalStack.push(closer);
    return () => {
      const idx = modalStack.indexOf(closer);
      if (idx !== -1) modalStack.splice(idx, 1);
    };
  },

  popModalCloser(): boolean {
    while (modalStack.length > 0) {
      const closer = modalStack.pop();
      if (closer) {
        const res = closer();
        if (res !== false) return true;
      }
    }
    return false;
  },

  getSnapshot(): DeepReadonly<WindowManagerSnapshot> {
    return readonly(state);
  },

  register(config: WindowRegistration): void {
    if (!config?.id) return;
    registry.set(config.id, {
      title: config.title || config.id,
      icon: config.icon || "▣",
      element: config.element || null,
      getElement: typeof config.getElement === "function" ? config.getElement : null,
      onActivate: config.onActivate,
      onMinimize: config.onMinimize,
      onClose: config.onClose,
      onFreeze: config.onFreeze,
      onThaw: config.onThaw,
      preserveZIndex: Boolean(config.preserveZIndex)
    });
    if (getDockModule(config.id)?.lifecycle.isVisible()) this.bringToFront(config.id);
    this.render();
  },

  unregister(id: string, owner?: () => HTMLElement | null): void {
    const entry = registry.get(id);
    if (!entry || (owner && entry.getElement !== owner)) return;
    LogicWeaverDomFreezer.cancelFreeze(id);
    frozenSet.delete(id);
    state.frozenList = Array.from(frozenSet);
    removeMinimizedWindow(id);
    registry.delete(id);
    this.render();
  },

  render(): void {
    if (typeof document === "undefined") return;
    const host = document.getElementById("workspace-tabs");
    if (host) {
      host.replaceChildren();
      host.hidden = true;
    }
    document.documentElement.classList.remove("has-workspace-tabs");

    // 计算当前所有处于打开/可见状态的工具
    const activeToolSet = new Set<string>();
    for (const tool of DEFAULT_WORKSPACE_TOOLS) {
      if (isWindowVisible(tool.id)) {
        activeToolSet.add(tool.id);
      }
    }
    for (const module of listDockModules()) {
      if (module.presentation !== "card" && module.lifecycle.isVisible()) activeToolSet.add(module.id);
    }
    for (const id of state.openOrder) {
      if (isWindowVisible(id)) {
        activeToolSet.add(id);
      }
    }
    for (const [id] of registry.entries()) {
      if (isWindowVisible(id)) {
        activeToolSet.add(id);
      }
    }

    state.activeTools = Array.from(activeToolSet);
    notifySubscribers();
  },

  releaseFocus(id: string): void {
    if (state.activeId !== id) return;
    getEntryElement(registry.get(id), id)?.classList.remove("workspace-focused");
    state.activeId = "";
    LogicWeaverDomFreezer.scheduleFreeze(id);
    this.render();
  },

  bringToFront(id: string): void {
    // Fullscreen cards do not own floating-window focus or z-order.
    if (getDockModule(id)?.presentation === "card") {
      if (isWindowVisible(id)) LogicWeaverDomFreezer.thaw(id);
      return;
    }
    if (isWindowVisible(id)) removeMinimizedWindow(id);
    const entry = registry.get(id);
    const win = getEntryElement(entry, id);
    if (win) {
      win.hidden = false;
      win.removeAttribute("hidden");
      if (win.style.display === "none") win.style.display = "";
      if (!entry?.preserveZIndex) {
        win.style.zIndex = String(++state.highestZ);
      }
    }
    if (state.activeId !== id) {
      if (state.activeId) {
        const prevId = state.activeId;
        const prevWin = getEntryElement(registry.get(prevId), prevId);
        prevWin?.classList.remove("workspace-focused");
        LogicWeaverDomFreezer.scheduleFreeze(prevId);
      }
      state.activeId = id;
      win?.classList.add("workspace-focused");
      this.render();
    }
    LogicWeaverDomFreezer.thaw(id);
  },

  activate(id: string): void {
    if (getDockModule(id)?.presentation === "card") {
      this.open(id);
      return;
    }
    removeMinimizedWindow(id);
    const entry = registry.get(id);
    if (!state.openOrder.includes(id)) state.openOrder.push(id);
    if (state.activeId && state.activeId !== id) {
      const prevId = state.activeId;
      const prevWin = getEntryElement(registry.get(prevId), prevId);
      prevWin?.classList.remove("workspace-focused");
      LogicWeaverDomFreezer.scheduleFreeze(prevId);
    }
    state.activeId = id;
    LogicWeaverDomFreezer.thaw(id);
    entry?.onActivate?.();
    const win = getEntryElement(entry, id);
    if (win) {
      win.hidden = false;
      win.removeAttribute("hidden");
      if (win.style.display === "none") win.style.display = "";
      if (!entry?.preserveZIndex) {
        win.style.zIndex = String(++state.highestZ);
      }
      win.classList.add("workspace-focused");
    }
    this.render();
    setTimeout(() => this.render(), 80);
  },

  open(id: string): void {
    removeMinimizedWindow(id);
    const module = getDockModule(id);
    if (module) {
      if (module.lifecycle.canOpen && !module.lifecycle.canOpen()) return;
      touchDockModuleTransition(id);
      module.lifecycle.open();
      if (!module.lifecycle.isVisible() || module.presentation === "card") return;
      if (!state.openOrder.includes(id)) state.openOrder.push(id);
      this.bringToFront(id);
      this.render();
      return;
    }
    this.handleToolClick(id);
  },

  handleToolClick(id: string): void {
    const isCurrentlyVisible = isWindowVisible(id);
    const isCurrentlyFocused = state.activeId === id && isCurrentlyVisible;
    if (getDockModule(id)) {
      if (isCurrentlyFocused) void this.close(id);
      else this.open(id);
      return;
    }

    // 1. 若当前已打开且在最顶层，再次点击收起/最小化
    if (isCurrentlyFocused) {
      if (windowCustomActions[id]?.close) {
        windowCustomActions[id].close!();
        const el = document.getElementById(`${id}-workspace`) || document.getElementById(id);
        if (el) el.style.display = "none";
        state.activeId = "";
        const idx = state.activeTools.indexOf(id);
        if (idx >= 0) state.activeTools.splice(idx, 1);
        this.render();
        return;
      }
      const entry = registry.get(id);
      if (typeof entry?.onMinimize === "function") {
        this.minimize(id);
      } else if (typeof entry?.onClose === "function") {
        void this.close(id);
      } else {
        const el = getEntryElement(entry, id);
        if (el) {
          if (el.tagName === "DIALOG") (el as HTMLDialogElement).close();
          else el.hidden = true;
        }
        LogicWeaverDomFreezer.freeze(id);
        state.activeId = "";
        this.render();
      }
      return;
    }

    // 2. 若在屏幕底层，置顶并获取焦点
    if (isCurrentlyVisible) {
      this.bringToFront(id);
      return;
    }

    // 3. Legacy workspace activation

    if (windowCustomActions[id]?.open) {
      const el = document.getElementById(`${id}-workspace`) || document.getElementById(id);
      if (el) {
        el.hidden = false;
        el.style.display = "";
      }
      windowCustomActions[id].open!();
      if (!state.openOrder.includes(id)) state.openOrder.push(id);
      if (!state.activeTools.includes(id)) state.activeTools.push(id);
      state.activeId = id;
      this.bringToFront(id);
      this.render();
      return;
    }

    // 4. 尚未打开，执行注册项激活
    if (registry.has(id) && typeof registry.get(id)?.onActivate === "function") {
      this.activate(id);
      return;
    }

    // 触发顶栏或原生 trigger 按钮按需懒加载
    if (typeof document !== "undefined") {
      const tool = DEFAULT_WORKSPACE_TOOLS.find((t) => t.id === id);
      const openId = tool?.openId || `${id}-top-open`;
      const trigger = document.getElementById(openId);
      if (trigger) {
        trigger.click();
        setTimeout(() => {
          if (!state.openOrder.includes(id)) state.openOrder.push(id);
          state.activeId = id;
          this.render();
        }, 50);
        return;
      }
    }

    if (registry.has(id)) {
      this.activate(id);
    }
  },

  toggle(id: string): void {
    this.handleToolClick(id);
  },

  restore(id: string): void {
    removeMinimizedWindow(id);
    const module = getDockModule(id);
    if (module) {
      this.open(id);
      return;
    }
    if (windowCustomActions[id]?.open) {
      const el = typeof document !== "undefined"
        ? (document.getElementById(`${id}-workspace`) || document.getElementById(id))
        : null;
      if (el) {
        el.hidden = false;
        el.style.display = "";
      }
      windowCustomActions[id].open!();
      if (!state.openOrder.includes(id)) state.openOrder.push(id);
      if (!state.activeTools.includes(id)) state.activeTools.push(id);
      state.activeId = id;
      this.bringToFront(id);
      this.render();
      return;
    }
    this.activate(id);
  },

  minimize(id: string): void {
    if (activeMinimizingIds.has(id)) return;
    activeMinimizingIds.add(id);
    try {
      const module = getDockModule(id);
      if (module?.presentation === "card") { touchDockModuleTransition(id); module.lifecycle.hide(); return; }
      const entry = registry.get(id);
      const win = getEntryElement(entry, id);
      recordMinimizedWindow(id, entry, win);
      if (module) { touchDockModuleTransition(id); module.lifecycle.hide(); }
      if (windowCustomActions[id]?.minimize) {
        windowCustomActions[id].minimize!();
        const el = document.getElementById(`${id}-workspace`) || document.getElementById(id);
        if (el) el.style.display = "none";
      }
      if (!module) entry?.onMinimize?.();
    if (win) {
      win.classList.remove("workspace-focused");
      if (win.tagName === "DIALOG") {
        if ((win as HTMLDialogElement).open) (win as HTMLDialogElement).close();
      } else {
        win.hidden = true;
      }
    }
    LogicWeaverDomFreezer.freeze(id);
    if (state.activeId === id) {
      const remaining = state.openOrder.filter((item) => item !== id && isWindowVisible(item));
      state.activeId = remaining.length ? remaining[remaining.length - 1] : "";
      if (state.activeId) {
        const nextEntry = registry.get(state.activeId);
        const nextWin = getEntryElement(nextEntry, state.activeId);
        if (nextWin) {
          if (!nextEntry?.preserveZIndex) {
            nextWin.style.zIndex = String(++state.highestZ);
          }
          nextWin.classList.add("workspace-focused");
          LogicWeaverDomFreezer.thaw(state.activeId);
        }
      }
    }
    this.render();
    } finally {
      activeMinimizingIds.delete(id);
    }
  },

  async close(id: string): Promise<void> {
    if (activeClosingIds.has(id)) return;
    activeClosingIds.add(id);
    try {
      const module = getDockModule(id);
      if (module?.presentation === "card") { touchDockModuleTransition(id); module.lifecycle.hide(); return; }
      if (module) { touchDockModuleTransition(id); module.lifecycle.hide(); }
      if (windowCustomActions[id]?.close) {
        windowCustomActions[id].close!();
        const el = document.getElementById(`${id}-workspace`) || document.getElementById(id);
        if (el) el.style.display = "none";
      }
      const index = state.openOrder.indexOf(id);
      const entry = registry.get(id);
      let allowed = true;
      try {
        if (!module && entry?.onClose) {
          allowed = await entry.onClose();
        }
      } catch (error) {
        console.warn(`[WindowManager] Could not close ${id}`, error);
        allowed = false;
      }
      if (allowed === false) return;

    removeMinimizedWindow(id);
    LogicWeaverDomFreezer.cancelFreeze(id);
    LogicWeaverDomFreezer.thaw(id);
    const wasActive = state.activeId === id;
    const win = getEntryElement(entry, id);
    win?.classList.remove("workspace-focused");
      if (win) {
        if (win.tagName === "DIALOG") {
          if ((win as HTMLDialogElement).open) (win as HTMLDialogElement).close();
        } else {
          win.hidden = true;
        }
      }
      if (index >= 0) state.openOrder.splice(index, 1);
      if (wasActive) {
        state.activeId = "";
        const remaining = state.openOrder.filter((item) => isWindowVisible(item));
        if (remaining.length) {
          this.bringToFront(remaining[remaining.length - 1]);
        } else {
          this.render();
        }
      } else {
        this.render();
      }
    } finally {
      activeClosingIds.delete(id);
    }
  },

  update(id: string, changes: { title?: string; icon?: string } = {}): void {
    const entry = registry.get(id);
    if (!entry) return;
    if (typeof changes.title === "string" && changes.title.trim()) entry.title = changes.title.trim();
    if (typeof changes.icon === "string") entry.icon = changes.icon;
    this.render();
  },

  isOpen(id: string): boolean {
    return isWindowVisible(id) || state.openOrder.includes(id);
  },

  isActive(id: string): boolean {
    return state.activeId === id && isWindowVisible(id);
  },

  getActiveId(): string {
    return state.activeId;
  },

  getOpenOrder(): string[] {
    return [...state.openOrder];
  },

  onStateChange(callback: StateChangeCallback): () => void {
    subscribers.add(callback);
    callback([...state.activeTools], state.activeId);
    return () => {
      subscribers.delete(callback);
    };
  },

  freezer: LogicWeaverDomFreezer
};

// 全局事件监听：点击置顶与快捷键关闭
if (typeof document !== "undefined" && typeof window !== "undefined") {
  document.addEventListener("pointerdown", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target || target.closest("#workspace-tabs") || target.closest(".mac-dock-shelf") || target.closest(".stage-manager-rail")) return;
    for (const [id, entry] of registry.entries()) {
      const win = getEntryElement(entry, id);
      if (win && win.contains(target)) {
        if (isWindowVisible(id)) {
          windowManagerController.bringToFront(id);
        }
        return;
      }
    }
  }, true);

  window.addEventListener("keydown", (event) => {
    if (shortcutCaptureState.active || event.defaultPrevented || event.isComposing) return;
    const key = String(event.key || "").toLowerCase();
    const isEsc = key === "escape";
    const isCmdW = (event.metaKey || event.ctrlKey) && key === "w";

    if (isEsc) {
      // 1. 优先关闭注册到栈顶的临时浮层或自定义弹窗
      if (windowManagerController.popModalCloser()) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      // 2. 检查是否有顶层右键菜单或气泡面板处于展开状态
      const contextMenus = document.querySelectorAll(
        ".bookmark-note-menu:not([hidden]), .todoist-label-popover:not([hidden])"
      );
      if (contextMenus.length > 0) {
        (contextMenus[contextMenus.length - 1] as HTMLElement).hidden = true;
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      // 3. 关闭或最小化当前激活的最上层主窗口
      if (state.activeId && isWindowVisible(state.activeId)) {
        event.preventDefault();
        event.stopPropagation();
        const targetId = state.activeId;
        const entry = registry.get(targetId);
        if (typeof entry?.onMinimize === "function") windowManagerController.minimize(targetId);
        else void windowManagerController.close(targetId);
        return;
      }
      return;
    }

    if (!isCmdW) return;

    if (state.activeId && isWindowVisible(state.activeId)) {
      event.preventDefault();
      event.stopPropagation();
      const targetId = state.activeId;
      const entry = registry.get(targetId);
      if (typeof entry?.onMinimize === "function") windowManagerController.minimize(targetId);
      else void windowManagerController.close(targetId);
      return;
    }

    for (let i = state.openOrder.length - 1; i >= 0; i--) {
      const id = state.openOrder[i];
      if (isWindowVisible(id)) {
        event.preventDefault();
        event.stopPropagation();
        const entry = registry.get(id);
        if (typeof entry?.onMinimize === "function") windowManagerController.minimize(id);
        else void windowManagerController.close(id);
        return;
      }
    }
  }, true);
}
