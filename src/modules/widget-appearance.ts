import { ref, shallowReactive } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys, writeExtensionStorage } from "../core/storage-repo";
import { HERO_COMPONENT_SPECS, homePrefsState, parseHomeSkin, type HomeSkinId, type HomeWidgetId } from "../launcher/home-prefs-state";
import { clockFonts, widgetFontFamily } from "../sdk/ui/font-presets";

type FontTarget = Exclude<HomeWidgetId, "home-clock">;
const fontKey = (id: FontTarget) => "tabProjectWidgetFont:" + id;
const skinKey = (id: HomeWidgetId) => "tabProjectWidgetSkin:" + id;
const validFont = (value: unknown) => clockFonts.find(font => font.id === value)?.id;

// 时钟字体由 clockSettingsController 管理，不读取或写入第二份。
const fields = new Map<string, (value: unknown) => string | undefined>();
for (const { marketId } of Object.values(HERO_COMPONENT_SPECS)) {
  fields.set(skinKey(marketId), parseHomeSkin);
  if (marketId !== "home-clock") fields.set(fontKey(marketId), validFont);
}

const saved = shallowReactive(new Map<string, string | undefined>());
const editing = shallowReactive(new Map<string, { value: string }>());
const current = (key: string) => editing.get(key)?.value ?? saved.get(key);
const awaitingRead = new Set(fields.keys());

for (const [key, validate] of fields) {
  try { saved.set(key, validate(JSON.parse(localStorage.getItem(key) ?? "null"))); } catch {}
}

function accept(key: string, value: string | undefined): void {
  awaitingRead.delete(key);
  saved.set(key, value);
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const hasStorage = hasExtensionLocalStorage();
export const widgetSkinsReady = ref(!hasStorage);
if (hasStorage) {
  const keys = [...fields.keys()];
  const timer = setTimeout(() => { widgetSkinsReady.value = true; }, 1200);
  watchLocalStorageKeys(keys, changes => {
    for (const [key, validate] of fields) {
      if (!changes[key]) continue;
      accept(key, validate(changes[key].newValue));
      editing.delete(key);
    }
  });
  void readExtensionStorage(keys).then(data => {
    for (const [key, validate] of fields) {
      if (awaitingRead.has(key) && Object.hasOwn(data, key)) accept(key, validate(data[key]));
    }
  }).catch(() => {}).finally(() => {
    clearTimeout(timer);
    widgetSkinsReady.value = true;
  });
}

// 预览不写镜像。保存失败后显示最近确认的值，包括等待期间来自其他页面的更新。
async function save(key: string, value: string): Promise<void> {
  if (!fields.has(key)) return;
  const change = { value };
  editing.set(key, change);
  try {
    await writeExtensionStorage({ [key]: value });
    if (editing.get(key) === change) accept(key, value);
  } finally {
    if (editing.get(key) === change) editing.delete(key);
  }
}

export const getHomeWidgetFont = (id: FontTarget) => current(fontKey(id)) ?? "system";
export const getHomeWidgetFontFamily = (id: FontTarget) => widgetFontFamily(getHomeWidgetFont(id));
export const setHomeWidgetFont = (id: FontTarget, value: string) => save(fontKey(id), validFont(value) ?? "system");

// 旧版透明主题只清空紧凑组件；搜索保持实色，看板继承玻璃效果。
export function inheritedWidgetSkin(id: HomeWidgetId, legacy: HomeSkinId): HomeSkinId {
  if (legacy !== "transparent") return legacy;
  switch (id) {
    case "home-clock": case "home-weather": case "home-player": case "home-motto": return "transparent";
    case "home-search": return "solid";
    default: return "glass";
  }
}

export const getWidgetSkin = (id: HomeWidgetId): HomeSkinId =>
  parseHomeSkin(current(skinKey(id))) ?? inheritedWidgetSkin(id, homePrefsState.homeSkin);

export async function setWidgetSkin(id: HomeWidgetId, next: HomeSkinId): Promise<void> {
  if (parseHomeSkin(next)) await save(skinKey(id), next);
}
