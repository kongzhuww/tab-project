import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('shortcuts settings expand inline feature previews when clicking row blank space without try-trigger buttons', async () => {
  const [sectionSrc, previewSrc, cssSrc, runtimeSrc] = await Promise.all([
    readFile(new URL('../../src/settings/SettingsShortcutsSection.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/settings/ShortcutFeaturePreview.vue', import.meta.url), 'utf8'),
    readFile(new URL('../../src/settings/settings-view.css', import.meta.url), 'utf8'),
    readFile(new URL('../../src/nav-wheel/runtime.ts', import.meta.url), 'utf8'),
  ]);

  assert.match(sectionSrc, /<ShortcutFeaturePreview\b/);
  assert.match(sectionSrc, /splitIntoColumns/);
  assert.match(sectionSrc, /onAccordionEnter/);
  assert.match(sectionSrc, /handleRowHeadClick\(tool\.id,\s*\$event\)/);
  assert.match(sectionSrc, /handleRowHeadClick\(item\.id,\s*\$event\)/);
  assert.match(sectionSrc, /if\s*\(target\?\.closest\("button"\)\)\s*return;/);
  assert.match(sectionSrc, /@click\.stop="startRecordShortcut\(tool\.id\)"/);
  assert.match(sectionSrc, /@click\.stop="openBrowserShortcutSettings"/);

  assert.match(runtimeSrc, /export function getNavWheelPreviewItems\(/);
  assert.match(previewSrc, /getNavWheelPreviewItems/);
  for (const id of [
    'nav-wheel',
    'toolbox',
    'settings',
    'search',
    'todoist',
    'music',
    'stickers',
    'open-side-panel',
    'focus-newtab',
  ]) {
    assert.ok(previewSrc.includes(id), `ShortcutFeaturePreview should cover ${id}`);
  }
  assert.doesNotMatch(previewSrc, /\/bm\b|\/sites\b|toolId === 'bookmarks'/);
  assert.doesNotMatch(previewSrc, /triggerToolShortcut|试触发|立即试/);

  assert.ok(/\.shortcuts-grid\s*\{[^}]*align-items:\s*start;/s.test(sectionSrc), '.shortcuts-grid must keep align-items: start');
  assert.ok(/\.fixed-shortcuts-grid\s*\{[^}]*align-items:\s*start;/s.test(sectionSrc), '.fixed-shortcuts-grid must keep align-items: start');
  assert.ok(/\.shortcut-row\.is-expanded/.test(sectionSrc), 'SettingsShortcutsSection.vue must style .shortcut-row.is-expanded');
  assert.ok(!/#a855f7|#c084fc/i.test(sectionSrc), 'SettingsShortcutsSection.vue must not use legacy purple hex');
  assert.ok(!/#a855f7|#c084fc/i.test(cssSrc), 'settings-view.css must not use legacy purple hex');
});
