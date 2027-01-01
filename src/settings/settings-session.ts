import { watchLocalStorageKeys } from "../core/storage-repo";
import { defaultGlass, normalizeGlass } from "../theme/liquid-glass";
import { inject, provide, reactive, ref, type InjectionKey } from "vue";
import {
  optionsService,
  GLOBAL_SETTINGS_KEYS,
  SHORTCUT_STORAGE_KEY,
  type GlobalSettingsConfig as SettingsConfig,
} from "../services/options.service";
import { settingsController, type SettingsSection } from "./store";
import {
  cloneDefaultHeroGridPlacements,
  DEFAULT_HERO_MATRIX_SIZES,
  DEFAULT_HOME_BOTTOM_ORDER,
  DEFAULT_HOME_SKIN,
  normalizeHeroMatrixSizes,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
} from "../launcher/home-prefs-state";
import { normalizeHeroGridPlacements } from "../launcher/hero-grid";
import { sameSettingValue, cloneSettingValue, SettingsSaveUnconfirmedError } from "./draft-values";
import { dockController, dockState, isValidDockPosition } from "../dock/store";
import { DEFAULT_WINDOW_FOCUS_COLOR, normalizeFocusColor, applyFocusColor } from "../theme/focus-color";
import { appDialog } from "../core/app-dialog.store";
import { isPageTransitionStyle } from "../core/page-transition-style";
import { resolveLegacyQuickSearchFlag } from "./settings-helpers";

declare const chrome: any;

export const defaultForm: SettingsConfig = {
  homeSkin: DEFAULT_HOME_SKIN,
  experimentalHome: true,
  displaySize: "auto",
  city: "",
  showMotto: true,
  showClock: true,
  showSearch: true,
  showWeather: true,
  showSites: true,
  showHomeGitHub: false,
  allowSitesGithubOverlap: false,
  showHomeNews: true,
  showHomePlayer: true,
  showHomeSiren: false,
  showQuickSearchWallpaper: true,
  sitesTransparency: 6,
  githubTransparency: 6,
  weatherTransparency: 6,
  newsTransparency: 6,
  playerTransparency: 6,
  showBili: true,
  showTodo: false,
  showLeftNavigation: true,
  showNavBall: false,
  showBookmarkPanel: true,
  showBookmarkFoldersTop: false,
  showStartupAnimation: false,
  startupAnimationStyle: "endfield",
  pageTransitionEnabled: true,
  pageTransitionStyle: "fade",
  singleNewTab: false,
  enableQuickSearch: false,
  autoOpenSideDrawerOnAiNav: false,
  showHomeMusicVisualizer: true,
  dockPosition: "bottom",
  dockAutoHide: false,
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER],
  bottomMatrixSizes: { ...DEFAULT_HERO_MATRIX_SIZES },
  heroGridPlacements: cloneDefaultHeroGridPlacements(),
  liquidGlass: defaultGlass,
  windowFocusColor: DEFAULT_WINDOW_FOCUS_COLOR,
};

export function createSettingsSession(active: () => boolean, currentTab: { value: SettingsSection }) {
  const form = reactive<SettingsConfig>({ ...defaultForm });
  const customShortcuts = ref<Record<string, string>>({});
  const recordingToolId = ref<string | null>(null);

  const saveMessage = ref("");
  const isSaveError = ref(false);
  const settingsReady = ref(false);
  const settingsLoading = ref(false);
  const settingsSaving = ref(false);

  let alive = true;
  let hasLoadedDraft = false;
  let reloadPromptOpen = false;
  let storedBaseline: Record<string, any> = {};
  let draftBaseline: Record<string, any> = {};
  let saveTimer: any = null;
  let pendingGlass = false;
  const stopGlass = watchLocalStorageKeys(["liquidGlass"], changes => {
    if (!changes.liquidGlass || !settingsReady.value || settingsSaving.value ||
        !sameSettingValue(form.liquidGlass, draftBaseline.liquidGlass)) return;
    const value = changes.liquidGlass.newValue;
    storedBaseline.liquidGlass = value;
    form.liquidGlass = normalizeGlass(value);
    draftBaseline.liquidGlass = cloneSettingValue(form.liquidGlass);
  });

  function isAlive() {
    return alive;
  }

  function isActive() {
    return active();
  }

  function isCurrentTab(tab: SettingsSection) {
    return currentTab.value === tab;
  }

  function notify(msg: string, isError = false) {
    saveMessage.value = msg;
    isSaveError.value = isError;
    if (saveTimer) clearTimeout(saveTimer);
    if (!isError) {
      saveTimer = setTimeout(() => {
        saveMessage.value = "";
      }, 3500);
    }
  }

  function draftSnapshot(): Record<string, any> {
    const values: Record<string, any> = {};
    for (const key of GLOBAL_SETTINGS_KEYS) values[key] = form[key];
    values[SHORTCUT_STORAGE_KEY] = customShortcuts.value;
    return cloneSettingValue(values);
  }

  async function saveImmediate(key: keyof SettingsConfig) {
    if (key === "liquidGlass" && settingsSaving.value) {
      pendingGlass = true;
      return;
    }
    await handleSave(false, true, [key]);
  }

  async function handleSave(closeAfter = false, silent = false, onlyKeys?: string[]) {
    if (!settingsReady.value || settingsSaving.value || !alive) {
      if (alive) notify("设置尚未读完、保存中或结果待核对，草稿保留；请等待或重读设置。", true);
      return false;
    }
    settingsSaving.value = true;
    try {
      const snapshot = draftSnapshot();
      const payload: Record<string, any> = {};
      const expected: Record<string, unknown> = {};
      for (const key of onlyKeys || Object.keys(snapshot)) {
        if (!sameSettingValue(snapshot[key], draftBaseline[key])) {
          payload[key] = snapshot[key];
          expected[key] = storedBaseline[key];
        }
      }
      const accepted = await optionsService.saveSettings(payload, expected);
      if (!alive) return true;
      const live = draftSnapshot();
      if (Object.prototype.hasOwnProperty.call(payload, SHORTCUT_STORAGE_KEY) &&
          !sameSettingValue(live[SHORTCUT_STORAGE_KEY], snapshot[SHORTCUT_STORAGE_KEY])) {
        throw new SettingsSaveUnconfirmedError("本次修改已保存，但保存期间产生了新的设置草稿；请重读核对后再写入，草稿未覆盖");
      }
      for (const key of Object.keys(payload)) {
        const confirmed = cloneSettingValue(accepted[key]);
        if (key === SHORTCUT_STORAGE_KEY) customShortcuts.value = confirmed;
        storedBaseline[key] = cloneSettingValue(confirmed);
        draftBaseline[key] = cloneSettingValue(confirmed);
      }
      if (!silent) notify(Object.keys(payload).length ? "✓ 本次改动已保存生效" : "没有待保存的改动");
      if (closeAfter) settingsController.close();
      return true;
    } catch (err: any) {
      if (alive) {
        if (err instanceof SettingsSaveUnconfirmedError) settingsReady.value = false;
        notify(err?.message || "保存未确认，草稿保留；请重读核对", true);
      }
      return false;
    } finally {
      settingsSaving.value = false;
      if (pendingGlass && alive && settingsReady.value) {
        pendingGlass = false;
        void saveImmediate("liquidGlass");
      }
    }
  }

  async function loadAll() {
    if (settingsLoading.value || !alive) return;
    settingsLoading.value = true;
    settingsReady.value = false;
    try {
      const cfg = await optionsService.loadGlobalSettings();
      if (!alive) return;
      for (const key of GLOBAL_SETTINGS_KEYS) {
        if (cfg[key] !== undefined && typeof cfg[key] !== typeof defaultForm[key]) {
          throw new Error("设置数据格式异常，未允许覆盖；请核对已有配置");
        }
      }
      for (const key of [SHORTCUT_STORAGE_KEY]) {
        if (cfg[key] !== undefined && (!cfg[key] || typeof cfg[key] !== "object" || Array.isArray(cfg[key]))) {
          throw new Error("设置数据格式异常，未允许覆盖；请核对已有配置");
        }
      }
      Object.assign(form, defaultForm);
      customShortcuts.value = {};

      for (const key of GLOBAL_SETTINGS_KEYS) {
        if (cfg[key] !== undefined) {
          (form as any)[key] = cfg[key];
        }
      }
      const migratedQuickSearch = resolveLegacyQuickSearchFlag(cfg);
      if (migratedQuickSearch !== undefined) form.enableQuickSearch = migratedQuickSearch;
      const resolvedSkin = normalizeHomeSkin(cfg.homeSkin, cfg.experimentalHome);
      form.homeSkin = resolvedSkin;
      form.experimentalHome = true;
      form.bottomOrder = normalizeHomeBottomOrder(form.bottomOrder);
      form.bottomMatrixSizes = normalizeHeroMatrixSizes(form.bottomMatrixSizes);
      form.heroGridPlacements = normalizeHeroGridPlacements(form.heroGridPlacements, form.bottomMatrixSizes);
      form.liquidGlass = normalizeGlass(form.liquidGlass);
      form.windowFocusColor = normalizeFocusColor(form.windowFocusColor);
      applyFocusColor(form.windowFocusColor, { persistLocal: true });
      if (cfg.showStartupAnimation !== undefined) {
        const val = cfg.showStartupAnimation ? "1" : "0";
        try {
          localStorage.setItem("showStartupAnimation", val);
          localStorage.setItem("logicweaverEndfieldLoader", val);
        } catch {}
      }
      if (cfg.startupAnimationStyle) {
        try {
          localStorage.setItem("startupAnimationStyle", cfg.startupAnimationStyle);
          localStorage.setItem("logicweaverStartupStyle", cfg.startupAnimationStyle);
        } catch {}
      }
      form.pageTransitionStyle = isPageTransitionStyle(form.pageTransitionStyle)
        ? form.pageTransitionStyle
        : "fade";

      if (cfg[SHORTCUT_STORAGE_KEY]) {
        customShortcuts.value = cfg[SHORTCUT_STORAGE_KEY];
      }
      if (form.dockPosition && isValidDockPosition(form.dockPosition)) {
        dockController.setPosition(form.dockPosition);
      } else if (dockState.position) {
        form.dockPosition = dockState.position;
      }
      if (typeof cfg.dockAutoHide === "boolean") {
        dockController.setAutoHide(cfg.dockAutoHide);
      } else {
        form.dockAutoHide = dockState.autoHide;
      }

      storedBaseline = cloneSettingValue(cfg);
      draftBaseline = draftSnapshot();
      settingsReady.value = true;
      hasLoadedDraft = true;
      saveMessage.value = "";
      isSaveError.value = false;
    } catch {
      if (alive) {
        settingsReady.value = false;
        notify("设置读取失败或初始化异常，草稿保留，暂不允许保存；可点击重读设置再核对。", true);
      }
    } finally {
      settingsLoading.value = false;
    }
  }

  async function reloadSettings() {
    if (settingsSaving.value || settingsLoading.value || reloadPromptOpen || !alive) return;
    if (hasLoadedDraft && !sameSettingValue(draftSnapshot(), draftBaseline)) {
      reloadPromptOpen = true;
      let discard = false;
      try {
        discard = await appDialog.confirm({
          title: "重读已保存设置",
          message: "将放弃本页未保存的设置草稿，并读取最新已保存设置。是否继续？",
        });
      } finally {
        reloadPromptOpen = false;
      }
      if (!discard || !alive || settingsSaving.value || settingsLoading.value) return;
    }
    recordingToolId.value = null;
    await loadAll();
  }

  function handleBack() {
    if (location.pathname.endsWith("/options.html")) {
      location.assign(chrome.runtime.getURL("newtab.html"));
    } else {
      settingsController.close();
    }
  }

  function dispose() {
    alive = false;
    stopGlass();
    if (saveTimer) clearTimeout(saveTimer);
  }

  return {
    form,
    defaultForm,
    customShortcuts,
    recordingToolId,
    saveMessage,
    isSaveError,
    settingsReady,
    settingsLoading,
    settingsSaving,
    isAlive,
    isActive,
    isCurrentTab,
    notify,
    saveImmediate,
    handleSave,
    loadAll,
    reloadSettings,
    handleBack,
    dispose,
  };
}

export type SettingsSession = ReturnType<typeof createSettingsSession>;

const SETTINGS_SESSION_KEY: InjectionKey<SettingsSession> = Symbol("settings-session");

export function provideSettingsSession(session: SettingsSession) {
  provide(SETTINGS_SESSION_KEY, session);
}

export function useSettingsSession(): SettingsSession {
  const session = inject(SETTINGS_SESSION_KEY);
  if (!session) throw new Error("useSettingsSession() called without provideSettingsSession()");
  return session;
}
