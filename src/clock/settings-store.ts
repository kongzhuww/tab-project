import { reactive } from "vue";
import { activeWidgetSettingsId, closeWidgetSettings, openWidgetSettings } from "../modules/widget-settings-store";
import { clockController, type HomeStyleTarget } from "./store";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, watchLocalStorageKeys } from "../core/storage-repo";

declare const chrome: any;

export interface ClockFontItem {
  id: string;
  label: string;
  font: string;
  sample: string;
}

export interface ClockColorItem {
  id: string;
  label: string;
  hex: string;
}

export interface ClockTimezoneItem {
  id: string;
  label: string;
  offset: string;
}

export const CLOCK_FONTS: ClockFontItem[] = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
];

export const CLOCK_COLORS: ClockColorItem[] = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
];

export const CLOCK_TIMEZONES: ClockTimezoneItem[] = [
  { id: "local", label: "📍 本地系统时区", offset: "Local" },
  { id: "Asia/Shanghai", label: "🇨🇳 北京 / 香港", offset: "UTC+8" },
  { id: "Asia/Tokyo", label: "🇯🇵 东京 / 首尔", offset: "UTC+9" },
  { id: "Europe/London", label: "🇬🇧 伦敦 / 格林威治", offset: "UTC+0/+1" },
  { id: "Europe/Paris", label: "🇫🇷 巴黎 / 柏林", offset: "UTC+1/+2" },
  { id: "America/New_York", label: "🇺🇸 纽约 / 东部时间", offset: "UTC-5/-4" },
  { id: "America/Los_Angeles", label: "🇺🇸 洛杉矶 / 西部时间", offset: "UTC-8/-7" },
  { id: "Australia/Sydney", label: "🇦🇺 悉尼", offset: "UTC+10/+11" },
  { id: "UTC", label: "🌐 协调世界时 (UTC)", offset: "UTC" }
];

export interface ClockSettingsState {
  mounted: boolean;
  isOpen: boolean;
  x: number;
  y: number;
  font: string;
  color: string;
  timezone: string;
  sideFont: string;
  sideColor: string;
  bottomFont: string;
  bottomColor: string;
}

const state = reactive<ClockSettingsState>({
  mounted: false,
  get isOpen() { return activeWidgetSettingsId.value === "home-clock"; },
  x: 200,
  y: 200,
  font: "mono",
  color: "auto",
  timezone: "local",
  sideFont: "mono",
  sideColor: "auto",
  bottomFont: "mono",
  bottomColor: "auto",
});

const STORAGE_KEYS: Record<HomeStyleTarget, { font: string; color: string }> = {
  clock: { font: "lw_clock_font", color: "lw_clock_color" },
  side: { font: "lw_side_font", color: "lw_side_color" },
  bottom: { font: "lw_bottom_font", color: "lw_bottom_color" },
};

function applyFontToTarget(target: HomeStyleTarget, fontId: string): void {
  const item = CLOCK_FONTS.find((f) => f.id === fontId);
  if (!item) return;
  clockController.applyModuleConfig(target, { fontFamily: item.font });
}

function applyColorToTarget(target: HomeStyleTarget, colorId: string): void {
  if (colorId === "auto") {
    clockController.applyModuleConfig(target, { isCustomColor: false });
    return;
  }
  const item = CLOCK_COLORS.find((c) => c.id === colorId);
  if (item) {
    clockController.applyModuleConfig(target, { colorHex: item.hex, isCustomColor: true });
  }
}

type ClockSettingsActionCallback = (action: string, payload?: any) => void | Promise<void>;
let actionCallback: ClockSettingsActionCallback | null = null;

export const clockSettingsController = {
  state,

  setMounted(mounted: boolean) {
    state.mounted = mounted;
  },

  onAction(cb: ClockSettingsActionCallback) {
    actionCallback = cb;
  },

  dispatch(action: string, payload?: any) {
    if (actionCallback) {
      return actionCallback(action, payload);
    }
    return undefined;
  },

  open(coords?: { clientX?: number; clientY?: number; x?: number; y?: number }) {
    const menuWidth = 290;
    const menuHeight = 420;
    const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
    const winH = typeof window !== "undefined" ? window.innerHeight : 800;

    const clickX = coords?.clientX ?? coords?.x ?? winW / 2;
    const clickY = coords?.clientY ?? coords?.y ?? winH / 2;

    const left = Math.max(12, Math.min(clickX - 40, winW - menuWidth - 12));
    const top = Math.max(12, Math.min(clickY + 10, winH - menuHeight - 12));

    state.x = left;
    state.y = top;
    openWidgetSettings("home-clock");
    this.dispatch("open", { x: left, y: top });
  },

  close() {
    if (state.isOpen) closeWidgetSettings();
    this.dispatch("close");
  },

  setModuleFont(target: HomeStyleTarget, fontId: string) {
    if (target === "clock") state.font = fontId;
    else if (target === "side") state.sideFont = fontId;
    else state.bottomFont = fontId;
    applyFontToTarget(target, fontId);
    void syncMirroredValue(STORAGE_KEYS[target].font, fontId, { rawString: true }).catch(() => {});
    this.dispatch("change", { font: state.font, color: state.color, timezone: state.timezone });
  },

  setModuleColor(target: HomeStyleTarget, colorId: string) {
    if (target === "clock") state.color = colorId;
    else if (target === "side") state.sideColor = colorId;
    else state.bottomColor = colorId;
    applyColorToTarget(target, colorId);
    void syncMirroredValue(STORAGE_KEYS[target].color, colorId, { rawString: true }).catch(() => {});
    this.dispatch("change", { font: state.font, color: state.color, timezone: state.timezone });
  },

  setFont(fontId: string) {
    this.setModuleFont("clock", fontId);
  },

  setColor(colorId: string) {
    this.setModuleColor("clock", colorId);
  },

  setTimezone(tzId: string) {
    state.timezone = tzId;
    void syncMirroredValue("lw_clock_tz", tzId, { rawString: true }).catch(() => {});
    this.dispatch("change", { font: state.font, color: state.color, timezone: tzId });
  },

  applyStoredPreferences(data: Record<string, unknown>) {
    const applyStr = (key: string, fn: (val: string) => void) => {
      const val = data[key];
      if (typeof val === "string" && val) {
        try { localStorage.setItem(key, val); } catch {}
        fn(val);
      }
    };
    applyStr(STORAGE_KEYS.clock.font, (v) => { state.font = v; applyFontToTarget("clock", v); });
    applyStr(STORAGE_KEYS.clock.color, (v) => { state.color = v; applyColorToTarget("clock", v); });
    applyStr(STORAGE_KEYS.side.font, (v) => { state.sideFont = v; applyFontToTarget("side", v); });
    applyStr(STORAGE_KEYS.side.color, (v) => { state.sideColor = v; applyColorToTarget("side", v); });
    applyStr(STORAGE_KEYS.bottom.font, (v) => { state.bottomFont = v; applyFontToTarget("bottom", v); });
    applyStr(STORAGE_KEYS.bottom.color, (v) => { state.bottomColor = v; applyColorToTarget("bottom", v); });
    applyStr("lw_clock_tz", (v) => { state.timezone = v; });
  },

  initPreferences() {
    try {
      const savedClockFont = localStorage.getItem(STORAGE_KEYS.clock.font);
      if (savedClockFont) {
        state.font = savedClockFont;
        applyFontToTarget("clock", savedClockFont);
      }
      let savedClockColor = localStorage.getItem(STORAGE_KEYS.clock.color);
      if (!localStorage.getItem("lw_clock_color_v2_migrated")) {
        localStorage.setItem("lw_clock_color_v2_migrated", "1");
        if (savedClockColor === "white") {
          savedClockColor = "auto";
          void syncMirroredValue(STORAGE_KEYS.clock.color, "auto", { rawString: true }).catch(() => {});
        }
      }
      if (savedClockColor) {
        state.color = savedClockColor;
        applyColorToTarget("clock", savedClockColor);
      }

      const savedSideFont = localStorage.getItem(STORAGE_KEYS.side.font) ?? savedClockFont;
      if (savedSideFont) {
        state.sideFont = savedSideFont;
        applyFontToTarget("side", savedSideFont);
      }
      const savedSideColor = localStorage.getItem(STORAGE_KEYS.side.color);
      if (savedSideColor) {
        state.sideColor = savedSideColor;
        applyColorToTarget("side", savedSideColor);
      }

      const savedBottomFont = localStorage.getItem(STORAGE_KEYS.bottom.font) ?? savedClockFont;
      if (savedBottomFont) {
        state.bottomFont = savedBottomFont;
        applyFontToTarget("bottom", savedBottomFont);
      }
      const savedBottomColor = localStorage.getItem(STORAGE_KEYS.bottom.color);
      if (savedBottomColor) {
        state.bottomColor = savedBottomColor;
        applyColorToTarget("bottom", savedBottomColor);
      }

      const savedTz = localStorage.getItem("lw_clock_tz");
      if (savedTz) {
        state.timezone = savedTz;
      }
    } catch (_) {}

    const allKeys = [
      STORAGE_KEYS.clock.font, STORAGE_KEYS.clock.color,
      STORAGE_KEYS.side.font, STORAGE_KEYS.side.color,
      STORAGE_KEYS.bottom.font, STORAGE_KEYS.bottom.color,
      "lw_clock_tz"
    ];
    if (hasExtensionLocalStorage()) {
      void readExtensionStorage(allKeys).then((stored) => {
        this.applyStoredPreferences(stored);
      }).catch(() => {});
    }
  },

  syncConfig(config: { font?: string; color?: string; timezone?: string }) {
    if (config.font) state.font = config.font;
    if (config.color) state.color = config.color;
    if (config.timezone) state.timezone = config.timezone;
  }
};

  if (typeof window !== "undefined") {
    window.addEventListener("logicweaver:sync-restored", (ev: any) => {
      const detail = ev?.detail;
      if (detail && typeof detail === "object") {
        clockSettingsController.applyStoredPreferences(detail);
      }
    });
    watchLocalStorageKeys([
      STORAGE_KEYS.clock.font, STORAGE_KEYS.clock.color,
      STORAGE_KEYS.side.font, STORAGE_KEYS.side.color,
      STORAGE_KEYS.bottom.font, STORAGE_KEYS.bottom.color,
      "lw_clock_tz"
    ], (changes) => {
      const patch: Record<string, unknown> = {};
      for (const [key, entry] of Object.entries(changes)) {
        patch[key] = entry.newValue;
      }
      if (Object.keys(patch).length) {
        clockSettingsController.applyStoredPreferences(patch);
      }
    });
  }
