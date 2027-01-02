import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadTsModule } from "../helpers/load-ts.mjs";

const text = p => readFile(new URL("../../" + p, import.meta.url), "utf8");

test("widget appearance keeps per-key changes through startup, external edits and failed saves", async t => {
  const initial = Promise.withResolvers();
  const memory = new Map();
  const writes = [];
  const reads = [];
  let notify;
  const local = {
    get(keys) { reads.push(keys); return initial.promise; },
    async set(data) { writes.push(data); },
  };
  const globals = {
    chrome: { storage: { local, onChanged: { addListener(fn) { notify = fn; } } } },
    localStorage: {
      getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, value),
      removeItem: key => memory.delete(key),
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  const { getHomeWidgetFont, getHomeWidgetFontFamily, setHomeWidgetFont,
    getWidgetSkin, setWidgetSkin, inheritedWidgetSkin, widgetSkinsReady } =
    await loadTsModule("src/modules/widget-appearance.ts");
  const ids = ["motto", "clock", "search", "weather", "player", "siren", "sites", "github", "aihot", "todo"];
  const keys = ids.flatMap(id => [
    "tabProjectWidgetSkin:home-" + id,
    ...(id === "clock" ? [] : ["tabProjectWidgetFont:home-" + id]),
  ]);
  assert.deepEqual(reads.flat().sort(), keys.sort());
  assert.equal(widgetSkinsReady.value, false);
  assert.equal(getHomeWidgetFont("home-sites"),"system");
  assert.match(getHomeWidgetFontFamily("home-sites"),/--tp-font-body/);
  assert.equal(getWidgetSkin("home-clock"),"transparent");
  assert.equal(getWidgetSkin("home-search"),"solid");
  assert.equal(getWidgetSkin("home-sites"),"glass");
  assert.equal(inheritedWidgetSkin("home-search","glass"),"glass");
  assert.equal(inheritedWidgetSkin("home-clock","solid"),"solid");

  await setHomeWidgetFont("home-motto", "sans");
  await setWidgetSkin("home-clock", "solid");
  notify({ "tabProjectWidgetFont:home-siren": { newValue: "mono" } }, "local");
  initial.resolve({
    "tabProjectWidgetFont:home-sites": "serif",
    "tabProjectWidgetFont:home-motto": "mono",
    "tabProjectWidgetFont:home-siren": "sans",
    "tabProjectWidgetSkin:home-clock": "glass",
    "tabProjectWidgetSkin:home-aihot": "transparent",
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(getHomeWidgetFont("home-siren"), "mono");
  assert.equal(getHomeWidgetFont("home-motto"),"sans");
  assert.equal(getHomeWidgetFont("home-sites"),"serif");
  assert.equal(getHomeWidgetFont("home-aihot"),"system");
  assert.match(getHomeWidgetFontFamily("home-sites"),/Microsoft YaHei/);
  assert.equal(widgetSkinsReady.value,true);
  assert.equal(getWidgetSkin("home-aihot"),"transparent");
  assert.equal(getWidgetSkin("home-clock"),"solid");
  assert.equal(getWidgetSkin("home-weather"),"transparent");
  assert.equal(getWidgetSkin("home-search"),"solid");
  assert.equal(getWidgetSkin("home-sites"),"glass");

  notify({
    "tabProjectWidgetFont:home-search": { newValue: "invalid" },
    "tabProjectWidgetSkin:home-search": { newValue: "transparent" },
  }, "local");
  assert.equal(getHomeWidgetFont("home-search"), "system");
  assert.equal(getWidgetSkin("home-search"), "transparent");
  assert.equal(getWidgetSkin("home-weather"), "transparent");
  await setHomeWidgetFont("home-sites", "system");
  assert.deepEqual(writes, [
    { "tabProjectWidgetFont:home-motto": "sans" },
    { "tabProjectWidgetSkin:home-clock": "solid" },
    { "tabProjectWidgetFont:home-sites": "system" },
  ]);

  local.set = async () => { throw Error("Storage failed"); };
  await assert.rejects(setWidgetSkin("home-sites", "solid"), /Storage failed/);
  assert.equal(getWidgetSkin("home-sites"), "glass");
  await assert.rejects(setHomeWidgetFont("home-motto", "mono"), /Storage failed/);
  assert.equal(getHomeWidgetFont("home-motto"), "sans");
  assert.equal(memory.get("tabProjectWidgetFont:home-motto"), '"sans"');

  const delayed = Promise.withResolvers();
  local.set = () => delayed.promise;
  const saving = setHomeWidgetFont("home-sites", "sans");
  assert.equal(getHomeWidgetFont("home-sites"), "sans");
  notify({ "tabProjectWidgetFont:home-sites": { newValue: "mono" } }, "local");
  delayed.resolve();
  await saving;
  assert.equal(getHomeWidgetFont("home-sites"), "mono");
  assert.equal(memory.get("tabProjectWidgetFont:home-sites"), '"mono"');
});

test("widget settings cover all ten homepage targets and keep clock reset separate", async () => {
  const modal=await text("src/modules/WidgetSettingsModal.vue");
  for(const id of ["motto","clock","search","weather","player","siren","sites","github","aihot","todo"]) assert.match(modal,new RegExp('"home-'+id+'":'));
  assert.match(modal,/:widget-id="widgetKey"/);
  const form=await text("src/clock/WidgetTypographySettings.vue");
  assert.match(form,/isClock\.value \? DEFAULT_CLOCK_FONT_ID : "system"/);
  assert.ok(form.includes('v-if="!isClock && fontId !== defaultFontId"'));
});

test("skin picker is in widget settings, not the plugin market", async () => {
  assert.match(await text("src/modules/WidgetSettingsModal.vue"), /<HomeSkinPicker.*:widget-id="widgetKey"/);
  assert.doesNotMatch(await text("src/modules/PluginMarketPanel.vue"), /HomeSkinPicker/);
  const launcher = await text("src/layout/AppLauncher.vue");
  assert.match(launcher,/homePrefsReady && widgetSkinsReady/);
  assert.match(launcher,/:data-widget-skin="getWidgetSkin\('home-search'\)"/);
  assert.doesNotMatch(launcher,/data-home-skin/);
});
