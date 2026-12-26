import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source=file=>readFile(new URL('../../'+file,import.meta.url),'utf8');

test('search suggestions keep paired selection colors and opaque surfaces without local important overrides',async()=>{
  const [box,base,theme]=await Promise.all([
    source('src/search/SearchBox.vue'),source('src/styles/search.css'),source('src/styles/search-theme.css'),
  ]);
  assert.doesNotMatch(box,/\.search-suggestion\.is-selected\s*\{[^}]*!important/);
  assert.match(base,/\.search-suggestion:is\(:hover, :focus-visible, \.is-selected\)[^}]*color: var\(--heading\)/);
  assert.match(base,/\.search-suggestion-meta\s*\{[^}]*color: var\(--text\)/);
  assert.match(base,/\.search-suggestion:is\(\.is-selected, :focus-visible\) \.search-suggestion-meta \{ color: inherit/);
  assert.match(theme,/\.search-suggestion:is\(\.is-selected, :focus-visible\)\s*\{[^}]*background: var\(--astra-menu-active\);[^}]*color: var\(--astra-menu-active-text\)/);
  assert.match(theme,/html\[data-theme="lonetrail"\] #search-suggestions\s*\{\s*background: var\(--panel\)/);
  assert.doesNotMatch(base,/html\[data-theme="dark"\] \.search-suggestions\s*\{[^}]*backdrop-filter/);
});

test('AI HOT reuses SDK content-switch motion keyed only to the feed window',async()=>{
  const card=await source('src/launcher/LauncherAiHotCard.vue');
  assert.match(card,/import \{[^}]*useContentSwitchMotion[^}]*\} from "\.\.\/sdk\/ui"/);
  assert.match(card,/useContentSwitchMotion\(\s*\(\) => feedWindow\.value,/);
  assert.match(card,/direction: next => next === "7d" \? 1 : -1/);
  assert.match(card,/suspended: \(\) => isRssMode\.value/);
  assert.match(card,/ref="feedPanelRef"[^>]*id="aihot-home-body"[^>]*@pointerdown\.capture="stopFeedMotion"/);
  assert.doesNotMatch(card,/useContentSwitchMotion\(\s*\(\) => (?:newsPool|pageOffset|currentPage)/);
  assert.doesNotMatch(card,/<TransitionGroup\b|:key="feedWindow"/);
});
