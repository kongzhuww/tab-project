import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

async function loadMiniPlayerStore() {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../../src/bilibili/mini-player-store.ts', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'node',
    target: 'node20',
    external: ['node:*']
  });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
}

test('biliMiniPlayerController supports multiple concurrent playing videos without replacement', async () => {
  const {
    biliMiniPlayerController,
    biliMiniPlayerSessions,
    biliMiniPlayerState,
    biliActiveMiniPlayerId
  } = await loadMiniPlayerStore();

  try {
    await biliMiniPlayerController.openVideo({
      bvid: 'BV1multiAlpha',
      aid: '1001',
      title: 'Video Alpha',
      cachedSourceUrl: 'blob:alpha'
    });

    await biliMiniPlayerController.openVideo({
      bvid: 'BV1multiBeta',
      aid: '1002',
      title: 'Video Beta',
      cachedSourceUrl: 'blob:beta'
    });

    assert.equal(biliMiniPlayerSessions.length, 2, 'Opening a second video must keep the first session open');

    const alpha = biliMiniPlayerSessions.find((s) => s.bvid === 'BV1multiAlpha');
    const beta = biliMiniPlayerSessions.find((s) => s.bvid === 'BV1multiBeta');
    assert.ok(alpha && beta);
    assert.equal(alpha.isOpen, true);
    assert.equal(alpha.isPlaying, true);
    assert.equal(alpha.videoSrc, 'blob:alpha');
    assert.equal(beta.isOpen, true);
    assert.equal(beta.isPlaying, true);
    assert.equal(beta.videoSrc, 'blob:beta');

    assert.notEqual(
      `${alpha.x},${alpha.y}`,
      `${beta.x},${beta.y}`,
      'Additional floating video windows should cascade so both remain visible'
    );
    assert.ok(beta.zIndex > alpha.zIndex, 'Newly opened video should start in front');
    assert.equal(biliActiveMiniPlayerId.value, beta.id);

    // Collapsing Alpha must not collapse or stop Beta
    biliMiniPlayerController.toggleCollapse(true, alpha.id);
    assert.equal(alpha.collapsed, true);
    assert.equal(alpha.isPlaying, true);
    assert.equal(beta.collapsed, false);
    assert.equal(beta.isPlaying, true);

    // Focusing an already-open cached video wakes and brings it to front without spawning a 3rd duplicate tab
    await biliMiniPlayerController.openVideo({
      bvid: 'BV1multiAlpha',
      aid: '1001',
      title: 'Video Alpha'
    });
    assert.equal(biliMiniPlayerSessions.length, 2);
    assert.equal(alpha.collapsed, false);
    assert.ok(alpha.zIndex > beta.zIndex);
    assert.equal(biliActiveMiniPlayerId.value, alpha.id);

    // Closing Alpha must keep Beta open and playing, and transfer active focus to Beta
    biliMiniPlayerController.close(alpha.id);
    assert.equal(biliMiniPlayerSessions.length, 1);
    assert.equal(biliMiniPlayerSessions[0].bvid, 'BV1multiBeta');
    assert.equal(biliMiniPlayerSessions[0].isPlaying, true);
    assert.equal(biliActiveMiniPlayerId.value, beta.id);
    assert.equal(biliMiniPlayerState.bvid, 'BV1multiBeta');
  } finally {
    biliMiniPlayerController.closeAll();
  }

  assert.equal(biliMiniPlayerSessions.length, 0);
  assert.equal(biliMiniPlayerState.isOpen, false);
});

test('Bilibili toolbar renders multiple video tabs and multi-instance player host', async () => {
  const workspace = await readFile('src/bilibili/BiliFavoritesPane.vue', 'utf8');
  const host = await readFile('src/bilibili/BiliMiniPlayerHost.vue', 'utf8');
  const overlays = await readFile('src/layout/AppOverlays.vue', 'utf8');

  assert.match(workspace, /v-for="tab in biliMiniPlayerSessions"/);
  assert.match(workspace, /handleTabCloseVideo\(tab\)/);
  assert.match(workspace, /handleTabOpenSubtitle\(tab\)/);
  assert.match(workspace, /handleTabFocusOrExpand\(tab\)/);
  assert.match(host, /v-for="session in biliMiniPlayerSessions"/);
  assert.match(overlays, /BiliMiniPlayerHost/);
});
