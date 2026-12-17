import { reactive, readonly } from "vue";
import { clockFonts, DEFAULT_CLOCK_FONT_ID } from "../sdk/ui/font-presets";

export interface ModuleTypographyStyle {
  fontFamily: string;
  colorHex: string;
  isCustomColor: boolean;
}

export type HomeStyleTarget = "clock" | "side" | "bottom";

export interface ClockSnapshot {
  timeText: string;
  secsText: string;
  greetingText: string;
  dateText: string;
  fontFamily: string;
  colorHex: string;
  greetColor: string;
  dateColor: string;
  isBlack: boolean;
  isCustomColor: boolean;
  side: ModuleTypographyStyle;
  bottom: ModuleTypographyStyle;
  updatedAt: number | null;
}

export interface ClockController {
  update(snapshot: Partial<ClockSnapshot>): void;
  updateTime(timeText: string, secsText: string, greetingText: string, dateText: string): void;
  applyConfig(config: {
    fontFamily?: string;
    colorHex?: string;
    greetColor?: string;
    dateColor?: string;
    isBlack?: boolean;
    isCustomColor?: boolean;
  }): void;
  applyModuleConfig(
    target: HomeStyleTarget,
    config: {
      fontFamily?: string;
      colorHex?: string;
      isCustomColor?: boolean;
    },
  ): void;
  openSettings(event?: MouseEvent): void;
  setOpenSettingsAction(handler: (event?: MouseEvent) => void): void;
  readonly snapshot: Readonly<ClockSnapshot>;
}

const DEFAULT_FONT_FAMILY = "ui-monospace, SFMono-Regular, Menlo, monospace";

const initialState = (): ClockSnapshot => ({
  timeText: "--:--",
  secsText: ":--",
  greetingText: "你好",
  dateText: "",
  fontFamily: clockFonts.find(({ id }) => id === DEFAULT_CLOCK_FONT_ID)?.font ?? DEFAULT_FONT_FAMILY,
  colorHex: "#ffffff",
  greetColor: "#ffffff",
  dateColor: "#ffffff",
  isBlack: false,
  isCustomColor: false,
  side: {
    fontFamily: DEFAULT_FONT_FAMILY,
    colorHex: "#ffffff",
    isCustomColor: false,
  },
  bottom: {
    fontFamily: DEFAULT_FONT_FAMILY,
    colorHex: "#ffffff",
    isCustomColor: false,
  },
  updatedAt: null
});

export const clockState = reactive<ClockSnapshot>(initialState());

let openSettingsHandler: ((event?: MouseEvent) => void) | null = null;

export const clockController: ClockController = {
  get snapshot() {
    return readonly(clockState);
  },
  update(snapshot) {
    Object.assign(clockState, snapshot);
  },
  updateTime(timeText, secsText, greetingText, dateText) {
    clockState.timeText = timeText;
    clockState.secsText = secsText;
    clockState.greetingText = greetingText;
    clockState.dateText = dateText;
    clockState.updatedAt = Date.now();
  },
  applyConfig(config) {
    if (config.fontFamily !== undefined) clockState.fontFamily = config.fontFamily;
    if (config.colorHex !== undefined) clockState.colorHex = config.colorHex;
    if (config.greetColor !== undefined) clockState.greetColor = config.greetColor;
    if (config.dateColor !== undefined) clockState.dateColor = config.dateColor;
    if (config.isBlack !== undefined) clockState.isBlack = config.isBlack;
    if (config.isCustomColor !== undefined) clockState.isCustomColor = config.isCustomColor;
    clockState.updatedAt = Date.now();
  },
  applyModuleConfig(target, config) {
    if (target === "clock") {
      this.applyConfig({
        ...config,
        ...(config.colorHex !== undefined ? { greetColor: config.colorHex, dateColor: config.colorHex } : {}),
      });
      return;
    }
    const bucket = clockState[target];
    if (config.fontFamily !== undefined) bucket.fontFamily = config.fontFamily;
    if (config.colorHex !== undefined) bucket.colorHex = config.colorHex;
    if (config.isCustomColor !== undefined) bucket.isCustomColor = config.isCustomColor;
    clockState.updatedAt = Date.now();
  },
  openSettings(event) {
    if (openSettingsHandler) openSettingsHandler(event);
    else window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: event?.clientX, clientY: event?.clientY } }));
  },
  setOpenSettingsAction(handler) {
    openSettingsHandler = handler;
  }
};
