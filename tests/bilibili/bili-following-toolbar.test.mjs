import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';
import { readModuleBundle } from '../helpers/scan-source.mjs';

const { resolveTargetPickWheelAction } = await loadTsModule('src/bilibili/layout-wheel.ts');

test('follow group manager is in following header rather than collection header', async () => {
  const biliBundle = await readModuleBundle('src/bilibili', ['.vue']);
  const following = await readFile('src/bilibili/BiliFollowingPane.vue', 'utf8');
  assert.match(following, /id="bili-following-up-group-manager"/);
  assert.match(following, /dispatch\('manage-up-groups'\)/);
  assert.doesNotMatch(following, /following-manage-groups', '(create|manage)'/);
  assert.doesNotMatch(biliBundle, /id="bili-up-group-manager-top"/);
});

test('subscription transcript and comments keep wheel scrolling during folder targeting', () => {
  assert.equal(resolveTargetPickWheelAction(false, null), 'ignore');
  assert.equal(
    resolveTargetPickWheelAction(true, { closest: (sel) => sel.includes('.bili-sub-transcript-body') }),
    'native'
  );
  assert.equal(
    resolveTargetPickWheelAction(true, { closest: (sel) => sel === '.fo-bili-folder-list' }),
    'native'
  );
  assert.equal(
    resolveTargetPickWheelAction(true, { closest: () => null }),
    'redirect-folders'
  );
});

test('mini-player keeps its close and collapse actions anchored at narrow widths', async () => {
  const cssBundle = await readModuleBundle('src/bilibili', ['.css']);
  const player = await readFile('src/bilibili/BiliMiniPlayer.vue', 'utf8');
  assert.match(cssBundle, /\.bili-mini-head\s*\{[^}]*flex-wrap:wrap/);
  assert.match(cssBundle, /\.bili-mini-head \.bili-mini-collapse, \.bili-mini-head \.bili-mini-close\s*\{[^}]*position:absolute/);
  assert.match(player, /class="bili-mini-collapse"/);
  assert.match(player, /class="bili-mini-close"/);
});

test('bilibili favorites and feed video covers do not enable drag ghost arrows', async () => {
  const [favorites, recommendations, following] = await Promise.all([
    readFile('src/bilibili/BiliFavoritesPane.vue', 'utf8'),
    readFile('src/bilibili/BiliRecommendationsPane.vue', 'utf8'),
    readFile('src/bilibili/BiliFollowingPane.vue', 'utf8'),
  ]);
  for (const source of [favorites, recommendations, following]) {
    assert.doesNotMatch(source, /beginVideoDrag/);
    assert.match(source, /class="fo-cover-link" draggable="false"/);
  }
});
