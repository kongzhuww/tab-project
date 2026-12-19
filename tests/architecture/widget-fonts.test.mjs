
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
const text = p => readFile(new URL("../../"+p, import.meta.url), "utf8");
async function code(p) {
  return stripTypeScriptTypes(await text(p)).replace(/^import .*?;\s*$/gm,"").replace(/^export /gm,"");
}

test("widget fonts are isolated, validated, load from storage and stay readable", async () => {
  const persisted = {"tabProjectWidgetFont:home-sites":"serif"};
  let resolveStorage, watcher;
  const writes = [];
  const globals = {
    reactive: x => x,
    localStorage: {getItem: () => null},
    hasExtensionLocalStorage: () => true,
    readExtensionStorage: () => new Promise(resolve => { resolveStorage = resolve; }),
    watchLocalStorageKeys: (keys, handler) => { assert.equal(keys.length,8); watcher=handler; },
    syncMirroredValue: async (key, val) => { writes.push([key,val]); }
  };
  vm.createContext(globals);
  vm.runInContext(await code("src/sdk/ui/font-presets.ts")+"\n"+await code("src/modules/widget-font-store.ts")+
    "\nglobalThis.api={getHomeWidgetFont,getHomeWidgetFontFamily,setHomeWidgetFont};",globals);
  const {getHomeWidgetFont,getHomeWidgetFontFamily,setHomeWidgetFont} = globals.api;
  assert.equal(getHomeWidgetFont("home-sites"),"system");
  assert.match(getHomeWidgetFontFamily("home-sites"),/--tp-font-body/);
  await setHomeWidgetFont("home-motto","sans");
  resolveStorage({...persisted,"tabProjectWidgetFont:home-motto":"mono"}); await Promise.resolve();
  assert.equal(getHomeWidgetFont("home-motto"),"sans");
  assert.equal(getHomeWidgetFont("home-sites"),"serif");
  assert.equal(getHomeWidgetFont("home-aihot"),"system");
  assert.match(getHomeWidgetFontFamily("home-sites"),/Microsoft YaHei/);
  watcher({"tabProjectWidgetFont:home-search":{newValue:"invalid"}});
  assert.equal(getHomeWidgetFont("home-search"),"system");
  await setHomeWidgetFont("home-sites","system");
  assert.deepEqual(writes,[["tabProjectWidgetFont:home-motto","sans"],["tabProjectWidgetFont:home-sites","system"]]);
});

test("widget settings cover all nine homepage targets and keep clock reset separate", async () => {
  const modal=await text("src/modules/WidgetSettingsModal.vue");
  for(const id of ["motto","clock","search","weather","player","sites","github","aihot","todo"]) assert.match(modal,new RegExp('"home-'+id+'":'));
  assert.match(modal,/:widget-id="widgetKey"/);
  const form=await text("src/clock/WidgetTypographySettings.vue");
  assert.match(form,/isClock\.value \? DEFAULT_CLOCK_FONT_ID : "system"/);
  assert.ok(form.includes('v-if="!isClock && fontId !== defaultFontId"'));
});
