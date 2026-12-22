import { reactive, ref } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, watchLocalStorageKeys } from "../core/storage-repo";
import { homePrefsState, type HomeSkinId } from "../launcher/home-prefs-state";
import { HOME_WIDGET_FONT_IDS, type HomeWidgetFontId } from "./widget-font-store";

export const WIDGET_SKINS = ["transparent", "glass", "liquid", "solid"] as const;
export type WidgetSkinTarget = HomeWidgetFontId | "home-clock";
export const WIDGET_SKIN_TARGETS = ["home-clock", ...HOME_WIDGET_FONT_IDS] as const;
const keyFor = (id: WidgetSkinTarget) => "tabProjectWidgetSkin:" + id;
const keys = WIDGET_SKIN_TARGETS.map(keyFor);
const settings = reactive<Partial<Record<WidgetSkinTarget, HomeSkinId>>>({});
const touched = new Set<WidgetSkinTarget>();
const hasStorage = hasExtensionLocalStorage();
export const widgetSkinsReady = ref(!hasStorage);

function validSkin(value: unknown): HomeSkinId | undefined {
  return WIDGET_SKINS.find(skin => skin === value);
}

// The former "transparent" home preset only cleared the compact widgets.
// Keep search solid, and keep the reading boards on glass until changed individually.
export function inheritedWidgetSkin(id: WidgetSkinTarget, legacy: HomeSkinId): HomeSkinId {
  if (legacy !== "transparent") return legacy;
  switch (id) {
    case "home-clock": case "home-weather": case "home-player": case "home-motto": return "transparent";
    case "home-search": return "solid";
    default: return "glass";
  }
}
for (const id of WIDGET_SKIN_TARGETS) {
  try { settings[id] = validSkin(JSON.parse(localStorage.getItem(keyFor(id)) ?? "null")); } catch {}
}

if (hasStorage) {
  const timer = setTimeout(() => { widgetSkinsReady.value = true; }, 1200);
  watchLocalStorageKeys(keys, changes => {
    for (const id of WIDGET_SKIN_TARGETS) {
      const entry = changes[keyFor(id)];
      if (entry) {
        touched.add(id);
        settings[id] = validSkin(entry.newValue);
        try {
          if (settings[id] === undefined) localStorage.removeItem(keyFor(id));
          else localStorage.setItem(keyFor(id), JSON.stringify(settings[id]));
        } catch {}
      }
    }
  });
  void readExtensionStorage(keys).then(data => {
    for (const id of WIDGET_SKIN_TARGETS) {
      const key = keyFor(id);
      if (!touched.has(id) && Object.prototype.hasOwnProperty.call(data, key)) settings[id] = validSkin(data[key]);
    }
  }).catch(() => {}).finally(() => {
    clearTimeout(timer);
    widgetSkinsReady.value = true;
  });
}
export const getWidgetSkin = (id: WidgetSkinTarget): HomeSkinId =>
  settings[id] ?? inheritedWidgetSkin(id, homePrefsState.homeSkin);

export async function setWidgetSkin(id: WidgetSkinTarget, next: HomeSkinId): Promise<void> {
  if (!validSkin(next)) return;
  const previous = settings[id];
  touched.add(id);
  settings[id] = next;
  try {
    await syncMirroredValue(keyFor(id), next);
  } catch (error) {
    if (settings[id] === next) {
      settings[id] = previous;
      try {
        if (previous === undefined) localStorage.removeItem(keyFor(id));
        else localStorage.setItem(keyFor(id), JSON.stringify(previous));
      } catch {}
    }
    throw error;
  }
}
