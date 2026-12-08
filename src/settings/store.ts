import { reactive } from "vue";

export type SettingsSection = "modules" | "market" | "shortcuts" | "privacy" | "wallpaper" | "sync" | "accounts" | "about";

export interface SettingsDialogState {
  mounted: boolean;
  isOpen: boolean;
  frameSrc: string;
  activeSection: SettingsSection;
  requestedSection: SettingsSection | null;
  sectionRequest: number;
}

const state = reactive<SettingsDialogState>({
  mounted: false,
  isOpen: false,
  frameSrc: "",
  activeSection: "modules",
  requestedSection: null,
  sectionRequest: 0
});

type SettingsActionCallback = (action: string, payload?: any) => void | Promise<void>;
let actionCallback: SettingsActionCallback | null = null;

export const settingsController = {
  state,

  setMounted(mounted: boolean) {
    state.mounted = mounted;
  },

  setActiveSection(section: SettingsSection) {
    state.activeSection = section;
  },

  onAction(cb: SettingsActionCallback) {
    actionCallback = cb;
  },

  dispatch(action: string, payload?: any) {
    if (actionCallback) {
      return actionCallback(action, payload);
    }
    return undefined;
  },

  open(section?: SettingsSection) {
    if (section) {
      state.requestedSection = section;
      ++state.sectionRequest;
    }
    state.isOpen = true;
    this.dispatch("open");
  },

  minimize() {
    state.isOpen = false;
    this.dispatch("minimize");
  },

  close() {
    state.isOpen = false;
    this.dispatch("close");
  },

  toggle() {
    if (state.isOpen) this.minimize();
    else this.open();
  }
};
