import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  HERO_COMPONENT_SPECS,
  homePrefsState
} from "../../src/launcher/home-prefs-state.ts";

test("home-siren widget is registered in hero grid and defaults off", async () => {
  const heroGrid = await readFile("src/launcher/hero-grid.ts", "utf8");
  assert.match(heroGrid, /"home-siren":\s*"siren"/);
  assert.match(heroGrid, /\bsiren:\s*"home-siren"/);
  assert.equal(HERO_COMPONENT_SPECS.siren.label, "莱茵唱片");
  assert.equal(HERO_COMPONENT_SPECS.siren.defaultSize.cols, 2);
  assert.equal(HERO_COMPONENT_SPECS.siren.defaultSize.rows, 2);
  assert.equal(homePrefsState.showHomeSiren, false);
});

test("RhineMusicWidget renders cover art above track switching controls", async () => {
  const widget = await readFile("src/music/RhineMusicWidget.vue", "utf8");
  const launcher = await readFile("src/layout/AppLauncher.vue", "utf8");
  const shelf = await readFile("src/launcher/HeroWidgetShelf.vue", "utf8");

  assert.match(widget, /rhine-mini-cover/);
  assert.match(widget, /DEFAULT_SIREN_COVER/);
  assert.match(widget, /homeMusicController\.prev\(\)/);
  assert.match(widget, /homeMusicController\.togglePlay\(\)/);
  assert.match(widget, /homeMusicController\.next\(\)/);
  assert.match(launcher, /RhineMusicWidget/);
  assert.match(launcher, /data-hero-widget="siren"/);
  assert.match(shelf, /home-siren/);
});
