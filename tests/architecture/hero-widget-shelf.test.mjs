
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { computed, reactive } from 'vue';
import { DEFAULT_HERO_MATRIX_SIZES, HERO_COMPONENT_SPECS, HERO_TOP_WIDGET_SIZES } from '../../src/launcher/home-prefs-state.ts';

const text = p => readFile(new URL('../../'+p,import.meta.url),'utf8');

async function fixture(installWorks = true, overrides = {}) {
  const original = { todo:{col:7,row:7,cols:6,rows:2}, sites:{col:1,row:4,cols:6,rows:3} };
  const prefs = reactive({ showSites: true, heroGridPlacements: original, bottomMatrixSizes: {} });
  const writes=[];
  const installed=reactive(new Set());
  let normalizeCalls = 0;
  const ctx=vm.createContext({
    reactive, computed, DEFAULT_HERO_MATRIX_SIZES, HERO_COMPONENT_SPECS, HERO_TOP_WIDGET_SIZES,
    homePrefsState:prefs, HERO_GRID_COLUMNS:12,HERO_GRID_MIN_ROWS:8,
    HERO_ID_TO_WIDGET_MARKET:{todo:"home-todo"},WIDGET_MARKET_TO_HERO_ID:{"home-todo":"todo"},
    resolveComponentSpan:()=>({cols:6,rows:2}), normalizeHeroGridPlacements:x=>{normalizeCalls+=1;return x;}, computeHeroGridTotalRows:()=>8,
    checkHeroPlacement:({col})=>({valid:col!==1,outOfBounds:false,conflicts:col===1?["sites"]:[]}),
    getHeroComponentLabel:x=>x, setAllowSitesGithubOverlap:async()=>{},
    saveHeroGridPlacements:async x=>{writes.push(x);prefs.heroGridPlacements=x;},
    settingsController:{state:{isOpen:false}},
    pluginMarketController:{state:{isOpen:false},isInstalled:id=>id==="home-sites"?prefs.showSites:installed.has(id),install:async id=>{if(installWorks)installed.add(id);return installWorks;},uninstall:async id=>installed.delete(id)},
    ...overrides,
  });
  const code=stripTypeScriptTypes(await text('src/launcher/hero-placement-store.ts'))
    .replace(/^import\s[^;]+?;\s*$/gm,'').replace(/^export /gm,'');
  vm.runInContext(code+'\nglobalThis.api={startAddHeroWidget,commitHeroPlacementAt,cancelCurrentHeldWidgetOrExit,returnHeroWidgetToShelf,getHeroComponentGridStyle,heroPlacementState};',ctx);
  return { ...ctx.api, prefs, installed, writes, getNormalizeCalls: () => normalizeCalls };
}

test('shelf drop keeps edit mode and leaves the original widgets in place', async()=>{
  const a=await fixture();
  a.startAddHeroWidget('home-todo',{keepEditing:true});
  assert.equal((await a.commitHeroPlacementAt(1,5)).valid,false);
  assert.equal(a.writes.length,0);
  assert.equal(a.installed.size,0);
  assert.equal((await a.commitHeroPlacementAt(7,8)).valid,true);
  assert.equal(a.installed.has('home-todo'),true);
  assert.equal(a.prefs.heroGridPlacements.todo.row,8);
  assert.equal(a.prefs.heroGridPlacements.sites.row,4);
  assert.equal(a.heroPlacementState.editing,true);
  assert.equal(a.heroPlacementState.originMode,'edit');
  assert.equal(a.heroPlacementState.placingWidgetId,null);
});

test('dropping outside or failed activation leaves the reservation unchanged', async()=>{
  const a=await fixture(false);
  a.startAddHeroWidget('home-todo',{keepEditing:true});
  a.cancelCurrentHeldWidgetOrExit();
  assert.equal(a.heroPlacementState.editing,true);
  assert.equal(a.heroPlacementState.placingWidgetId,null);
  assert.equal(a.writes.length,0);
  a.startAddHeroWidget('home-todo',{keepEditing:true});
  assert.equal((await a.commitHeroPlacementAt(7,8)).valid,false);
  assert.equal(a.prefs.heroGridPlacements.todo.row,7);
  assert.equal(a.heroPlacementState.editing,true);
});

test('component shelf is edit-only and accepts only its own drag entries',async()=>{
  const launcher=await text('src/layout/AppLauncher.vue');
  const overlay=await text('src/launcher/HeroGridOverlay.vue');
  const shelf=await text('src/launcher/HeroWidgetShelf.vue');
  assert.match(launcher,/v-show="heroPlacementState.editing" id="hero-widget-shelf-host"[^>]*:inert="!heroPlacementState.editing"/);
  assert.match(launcher,/\.hero-widget-shelf-host \{\s*position: absolute;\s*z-index: 90;/);
  assert.doesNotMatch(launcher,/has-widget-shelf/);
  assert.match(overlay,/<Teleport to="#hero-widget-shelf-host">/);
  assert.match(overlay,/!pluginMarketController.isInstalled\(item.id\)/);
  assert.match(shelf,/@pointerdown="emit\('press', item.id, \$event\)"/);
  assert.match(overlay,/window.addEventListener\('pointerup', endShelfPointer, true\)/);
  assert.match(overlay,/const cell = confirmShelfCell\(point\);/);
  assert.match(overlay,/function clickCenteredShelfCell[\s\S]*?const cell = confirmShelfCell\(event\);/);
  assert.match(overlay,/return centerHeroShelfPlacement\(/);
  assert.doesNotMatch(shelf,/setDragImage|:draggable="!props.blocked"/);
});

test('returning a widget hides it immediately, preserves settings and leaves editing open', async()=>{
  const a=await fixture();
  a.installed.add('home-todo');
  a.heroPlacementState.editing=true;
  assert.equal(await a.returnHeroWidgetToShelf('todo'),true);
  assert.equal(a.installed.has('home-todo'),false);
  assert.equal(a.prefs.heroGridPlacements.todo.row,7);
  assert.equal(a.writes.length,0);
  assert.equal(a.heroPlacementState.editing,true);
  a.startAddHeroWidget('home-todo',{keepEditing:true});
  assert.equal((await a.commitHeroPlacementAt(7,8)).valid,true);
  assert.equal(a.installed.has('home-todo'),true);
  assert.equal(a.prefs.heroGridPlacements.todo.row,8);
});

test('pointer drag reaches a drop even when released outside the shelf element', async()=>{
  const events=[];
  const {createShelfPointer}=await import('../../src/launcher/hero-shelf-pointer.ts');
  const input=createShelfPointer({pick:(k,p)=>{events.push(['pick',k,p.clientX]);return true;},move:p=>events.push(['move',p.clientX]),drop:p=>events.push(['drop',p.clientX]),cancel:()=>events.push(['cancel'])});
  const at=(x,id=1)=>({pointerId:id,clientX:x,clientY:40});
  assert.equal(input.begin('home-github',at(10)),true);
  input.move(at(12)); input.move(at(180,2));
  assert.deepEqual(events,[]);
  input.move(at(180)); input.move(at(390));
  assert.equal(input.end(at(440),100),true);
  assert.deepEqual(events,[['pick','home-github',180],['move',180],['move',390],['drop',440]]);
  assert.equal(input.consumesClick(101,'home-github',at(440)),true);
  assert.equal(input.consumesClick(102,'home-github',at(440)),false);
  input.begin('home-clock',at(10));
  assert.equal(input.end(at(12),120),false);
  assert.equal(input.consumesClick(121,'home-clock',at(12)),false);
  input.begin('home-clock',at(10)); input.move(at(180)); input.cancel(1);
  assert.deepEqual(events.at(-1),['cancel']);
  input.begin('home-github',at(10)); input.move(at(390)); input.end(at(440),150);
  assert.equal(input.consumesClick(151,'home-search',at(10)),false);
});

test('getHeroComponentGridStyle reuses reactive normalization and invalidates on layout or size changes', async()=>{
  const a = await fixture(true, {
    resolveComponentSpan: (id, sizes) =>
      id === 'sites' && sizes?.sites === '8x3' ? { cols: 8, rows: 3 } : { cols: 6, rows: id === 'sites' ? 3 : 2 },
  });
  a.prefs.bottomMatrixSizes = { sites: '6x3' };

  assert.deepEqual({ ...a.getHeroComponentGridStyle('todo') }, { '--grid-col': '7', '--grid-row': '7', '--matrix-cols': '6', '--matrix-rows': '2' });
  assert.deepEqual({ ...a.getHeroComponentGridStyle('sites') }, { '--grid-col': '1', '--grid-row': '4', '--matrix-cols': '6', '--matrix-rows': '3' });
  assert.equal(a.getNormalizeCalls(), 1);

  a.prefs.heroGridPlacements = { ...a.prefs.heroGridPlacements, todo: { col: 3, row: 9, cols: 6, rows: 2 } };
  assert.equal(a.getHeroComponentGridStyle('todo')['--grid-row'], '9');
  assert.equal(a.getHeroComponentGridStyle('sites')['--grid-col'], '1');
  assert.equal(a.getNormalizeCalls(), 2);

  a.prefs.bottomMatrixSizes = { sites: '8x3' };
  assert.equal(a.getHeroComponentGridStyle('sites')['--matrix-cols'], '8');
  assert.equal(a.getNormalizeCalls(), 3);

  a.prefs.heroGridPlacements = { todo:{col:7,row:7,cols:6,rows:2}, sites:{col:1,row:4,cols:6,rows:3} };
  a.prefs.bottomMatrixSizes = { sites: '6x3' };
  assert.equal(a.getHeroComponentGridStyle('todo')['--grid-row'], '7');
  assert.equal(a.getHeroComponentGridStyle('sites')['--matrix-cols'], '6');
  assert.equal(a.getNormalizeCalls(), 4);
});
