declare const chrome: any;

export const DEFAULT_WINDOW_FOCUS_COLOR = "#0ea5e9";
export const WINDOW_FOCUS_STORAGE_KEY = "windowFocusColor";

export type FocusColorLabelKey =
  | "theme.focusColor.presetSky"
  | "theme.focusColor.presetEmerald"
  | "theme.focusColor.presetViolet"
  | "theme.focusColor.presetRose"
  | "theme.focusColor.presetAmber"
  | "theme.focusColor.presetRhine"
  | "theme.focusColor.presetSlate";

export interface FocusColorPreset {
  hex: string;
  labelKey: FocusColorLabelKey;
}

export const WINDOW_FOCUS_PRESETS: readonly FocusColorPreset[] = [
  { hex: "#0ea5e9", labelKey: "theme.focusColor.presetSky" },
  { hex: "#10b981", labelKey: "theme.focusColor.presetEmerald" },
  { hex: "#8b5cf6", labelKey: "theme.focusColor.presetViolet" },
  { hex: "#f43f5e", labelKey: "theme.focusColor.presetRose" },
  { hex: "#f59e0b", labelKey: "theme.focusColor.presetAmber" },
  { hex: "#ed821b", labelKey: "theme.focusColor.presetRhine" },
  { hex: "#64748b", labelKey: "theme.focusColor.presetSlate" }
];

let runtimeInitialized = false;

/** Normalize a CSS hex color to lowercase 6-digit `#rrggbb`, falling back cleanly. */
export function normalizeFocusColor(value: unknown, fallback = DEFAULT_WINDOW_FOCUS_COLOR): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

/** Apply the unified `--window-focus-color` token to the root document and optional local cache. */
export function applyFocusColor(value: unknown, options: { persistLocal?: boolean } = {}): string {
  const color = normalizeFocusColor(value);
  if (typeof document !== "undefined" && document.documentElement?.style) {
    document.documentElement.style.setProperty("--window-focus-color", color);
  }
  if (options.persistLocal && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(WINDOW_FOCUS_STORAGE_KEY, color);
    } catch {}
  }
  return color;
}

/** Sync `--window-focus-color` on startup and across open extension tabs. */
export function initFocusColorRuntime(): void {
  if (typeof document === "undefined") return;
  try {
    const cached = typeof localStorage !== "undefined" ? localStorage.getItem(WINDOW_FOCUS_STORAGE_KEY) : null;
    if (cached) applyFocusColor(cached);
    else applyFocusColor(DEFAULT_WINDOW_FOCUS_COLOR);
  } catch {
    applyFocusColor(DEFAULT_WINDOW_FOCUS_COLOR);
  }

  if (runtimeInitialized) return;
  runtimeInitialized = true;

  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    try {
      void chrome.storage.local.get([WINDOW_FOCUS_STORAGE_KEY]).then((data: Record<string, unknown>) => {
        if (data?.[WINDOW_FOCUS_STORAGE_KEY]) {
          applyFocusColor(data[WINDOW_FOCUS_STORAGE_KEY], { persistLocal: true });
        }
      }).catch(() => {});
    } catch {}
  }

  if (typeof chrome !== "undefined" && chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes: Record<string, { newValue?: unknown }>, areaName: string) => {
      if (areaName !== "local" || !changes?.[WINDOW_FOCUS_STORAGE_KEY]) return;
      applyFocusColor(changes[WINDOW_FOCUS_STORAGE_KEY].newValue, { persistLocal: true });
    });
  }
}
