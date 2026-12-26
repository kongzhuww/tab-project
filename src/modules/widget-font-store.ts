import { reactive } from "vue";
import { clockFonts, widgetFontFamily } from "../sdk/ui/font-presets";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, watchLocalStorageKeys } from "../core/storage-repo";

export const HOME_WIDGET_FONT_IDS = [
  "home-motto", "home-search", "home-weather", "home-player", "home-siren",
  "home-sites", "home-github", "home-aihot", "home-todo",
] as const;
export type HomeWidgetFontId = typeof HOME_WIDGET_FONT_IDS[number];

const keyFor = (id: HomeWidgetFontId) => "tabProjectWidgetFont:" + id;
const keys = HOME_WIDGET_FONT_IDS.map(keyFor);
function normalize(value: unknown): string {
  return clockFonts.find(preset => preset.id === value)?.id ?? "system";
}

const cache = reactive<Partial<Record<HomeWidgetFontId, string>>>({});
const changed = new Set<HomeWidgetFontId>();
for (const id of HOME_WIDGET_FONT_IDS) {
  try { cache[id] = normalize(JSON.parse(localStorage.getItem(keyFor(id)) ?? "null")); } catch {}
}

if (hasExtensionLocalStorage()) {
  watchLocalStorageKeys(keys, changes => {
    for (const id of HOME_WIDGET_FONT_IDS) {
      const entry = changes[keyFor(id)];
      if (entry) { changed.add(id); cache[id] = normalize(entry.newValue); }
    }
  });
  void readExtensionStorage(keys).then(data => {
    for (const id of HOME_WIDGET_FONT_IDS) {
      const key = keyFor(id);
      if (!changed.has(id) && Object.prototype.hasOwnProperty.call(data, key)) cache[id] = normalize(data[key]);
    }
  }).catch(() => {});
}

export const getHomeWidgetFont = (id: HomeWidgetFontId) => cache[id] ?? "system";
export const getHomeWidgetFontFamily = (id: HomeWidgetFontId) => widgetFontFamily(getHomeWidgetFont(id));

export async function setHomeWidgetFont(id: HomeWidgetFontId, value: string): Promise<void> {
  const next = normalize(value);
  changed.add(id);
  cache[id] = next;
  await syncMirroredValue(keyFor(id), next);
}
