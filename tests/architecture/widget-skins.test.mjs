
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
const text = p => readFile(new URL("../../"+p,import.meta.url),"utf8");

test("legacy layout is retained and widget appearance changes do not spread", async () => {
  const ids = ["home-motto","home-search","home-weather","home-player","home-sites","home-github","home-aihot","home-todo"];
  const writes = [];
  const memory = {};
  let watch, resolveStorage;
  const ctx = vm.createContext({
    reactive: x => x, ref: value => ({value}), homePrefsState: {homeSkin:"transparent"}, HOME_WIDGET_FONT_IDS: ids,
    localStorage: {getItem: k => memory[k] ?? null, setItem: (k,v) => {memory[k] = v;}, removeItem: k => {delete memory[k];}},
    hasExtensionLocalStorage: () => true, setTimeout, clearTimeout,
    watchLocalStorageKeys: (keys, fn) => {assert.equal(keys.length,9); watch=fn;},
    readExtensionStorage: () => new Promise(resolve => {resolveStorage=resolve;}),
    syncMirroredValue: async (key,val) => {writes.push([key,val]);}
  });
  const source=stripTypeScriptTypes(await text("src/modules/widget-skin-store.ts")).replace(/^import .*?;\s*$/gm,"").replace(/^export /gm,"");
  vm.runInContext(source+"\nglobalThis.api={getWidgetSkin, setWidgetSkin, inheritedWidgetSkin, widgetSkinsReady};",ctx);
  const {getWidgetSkin, setWidgetSkin, inheritedWidgetSkin, widgetSkinsReady} = ctx.api;
  assert.equal(getWidgetSkin("home-clock"),"transparent");
  assert.equal(getWidgetSkin("home-search"),"solid");
  assert.equal(getWidgetSkin("home-sites"),"glass");
  assert.equal(inheritedWidgetSkin("home-search","glass"),"glass");
  assert.equal(inheritedWidgetSkin("home-clock","solid"),"solid");
  await setWidgetSkin("home-clock","solid");
  resolveStorage({"tabProjectWidgetSkin:home-clock":"glass","tabProjectWidgetSkin:home-aihot":"transparent"});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(widgetSkinsReady.value,true);
  assert.equal(getWidgetSkin("home-aihot"),"transparent");
  assert.equal(getWidgetSkin("home-clock"),"solid");
  assert.equal(getWidgetSkin("home-weather"),"transparent");
  assert.equal(getWidgetSkin("home-search"),"solid");
  assert.equal(getWidgetSkin("home-sites"),"glass");
  watch({"tabProjectWidgetSkin:home-search": {newValue:"transparent"}});
  assert.equal(getWidgetSkin("home-search"),"transparent");
  assert.equal(getWidgetSkin("home-weather"),"transparent");
  assert.deepEqual(writes,[["tabProjectWidgetSkin:home-clock","solid"]]);
  ctx.syncMirroredValue=async () => {throw Error("Storage failed");};
  await assert.rejects(setWidgetSkin("home-sites","solid"), /Storage failed/);
  assert.equal(getWidgetSkin("home-sites"),"glass");
});

test("skin picker is in widget settings, not the plugin market", async () => {
  assert.match(await text("src/modules/WidgetSettingsModal.vue"), /<HomeSkinPicker.*:widget-id="widgetKey"/);
  assert.doesNotMatch(await text("src/modules/PluginMarketPanel.vue"), /HomeSkinPicker/);
  const launcher = await text("src/layout/AppLauncher.vue");
  assert.match(launcher,/homePrefsReady && widgetSkinsReady/);
  assert.match(launcher,/:data-widget-skin="getWidgetSkin\('home-search'\)"/);
  assert.doesNotMatch(launcher,/data-home-skin/);
});
