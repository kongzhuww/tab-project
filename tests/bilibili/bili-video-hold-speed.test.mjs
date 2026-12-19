import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadTsModule } from '../helpers/load-ts.mjs';

const {
  createVideoHoldSpeedController,
  BILI_VIDEO_HOLD_DELAY_MS,
  BILI_VIDEO_HOLD_BOOST_RATE,
  BILI_VIDEO_TAP_SEEK_SECONDS,
  BILI_VIDEO_REWIND_TICK_MS,
  BILI_VIDEO_SPEED_STEPS
} = await loadTsModule('src/bilibili/video-hold-speed-core.ts');

function createKeyEvent(key, extra = {}) {
  let prevented = false;
  let stopped = false;
  return {
    key,
    repeat: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    isComposing: false,
    target: null,
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {
      stopped = true;
    },
    get prevented() {
      return prevented;
    },
    get stopped() {
      return stopped;
    },
    ...extra
  };
}

test('short press of ArrowRight seeks +5s and ArrowLeft seeks -5s (clamped at 0)', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const video = { currentTime: 12, duration: 120, playbackRate: 1.25, paused: false };
  const hudEvents = [];
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => true,
    onHudChange: (hud) => hudEvents.push(hud)
  });

  const rightDown = createKeyEvent('ArrowRight');
  assert.equal(ctrl.handleKeyDown(rightDown), true);
  assert.equal(rightDown.prevented, true);
  assert.equal(rightDown.stopped, true);

  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS - 1);
  assert.equal(video.playbackRate, 1.25);
  assert.equal(ctrl.isBoosting, false);

  const rightUp = createKeyEvent('ArrowRight');
  assert.equal(ctrl.handleKeyUp(rightUp), true);
  assert.equal(video.currentTime, 12 + BILI_VIDEO_TAP_SEEK_SECONDS);
  assert.equal(video.playbackRate, 1.25);
  assert.equal(hudEvents.at(-1)?.boosting, false);
  assert.equal(hudEvents.at(-1)?.direction, 'forward');

  // Short press ArrowLeft seeks -5s and clamps to 0
  video.currentTime = 3;
  assert.equal(ctrl.handleKeyDown(createKeyEvent('ArrowLeft')), true);
  t.mock.timers.tick(50);
  assert.equal(ctrl.handleKeyUp(createKeyEvent('ArrowLeft')), true);
  assert.equal(video.currentTime, 0);
  assert.equal(hudEvents.at(-1)?.direction, 'backward');
  assert.match(hudEvents.at(-1)?.text || '', /快退 5 秒/);

  t.mock.timers.tick(1000);
  assert.equal(hudEvents.at(-1), null);
});

test('holding ArrowRight activates 3.0x speed, blocks repeat +5s skips, and restores original speed on release', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const baseRate = 1.5;
  const video = { currentTime: 30, duration: 200, playbackRate: baseRate, paused: false };
  const hudEvents = [];
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => true,
    getBaseRate: () => baseRate,
    onHudChange: (hud) => hudEvents.push(hud)
  });

  const firstDown = createKeyEvent('ArrowRight');
  assert.equal(ctrl.handleKeyDown(firstDown), true);
  assert.equal(firstDown.prevented, true);

  t.mock.timers.tick(150);
  const earlyRepeat = createKeyEvent('ArrowRight', { repeat: true });
  assert.equal(ctrl.handleKeyDown(earlyRepeat), true);
  assert.equal(earlyRepeat.prevented, true);
  assert.equal(video.currentTime, 30);

  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS - 150);
  assert.equal(ctrl.isBoosting, true);
  assert.equal(video.playbackRate, BILI_VIDEO_HOLD_BOOST_RATE);
  assert.equal(video.currentTime, 30);
  assert.deepEqual(hudEvents.at(-1), { text: '3.0x 倍速中', boosting: true, direction: 'forward' });

  const holdRepeat = createKeyEvent('ArrowRight', { repeat: true });
  assert.equal(ctrl.handleKeyDown(holdRepeat), true);
  assert.equal(holdRepeat.prevented, true);
  assert.equal(video.currentTime, 30);

  const up = createKeyEvent('ArrowRight');
  assert.equal(ctrl.handleKeyUp(up), true);
  assert.equal(up.prevented, true);
  assert.equal(ctrl.isBoosting, false);
  assert.equal(ctrl.isHolding, false);
  assert.equal(video.playbackRate, 1.5);
  assert.equal(video.currentTime, 30);
  assert.equal(hudEvents.at(-1), null);
});

test('holding ArrowLeft rewinds smoothly at 3.0x speed and resumes playback on release', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let clock = 1000;
  let playCalls = 0;
  let pauseCalls = 0;
  const video = {
    currentTime: 30,
    duration: 200,
    playbackRate: 1.25,
    paused: false,
    seeking: false,
    play() {
      playCalls += 1;
      video.paused = false;
      return Promise.resolve();
    },
    pause() {
      pauseCalls += 1;
      video.paused = true;
    }
  };
  const hudEvents = [];
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => true,
    now: () => clock,
    onHudChange: (hud) => hudEvents.push(hud)
  });

  ctrl.handleKeyDown(createKeyEvent('ArrowLeft'));
  clock += BILI_VIDEO_HOLD_DELAY_MS;
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);

  assert.equal(ctrl.isBoosting, true);
  assert.equal(ctrl.activeDirection, 'backward');
  assert.equal(pauseCalls, 1);
  assert.deepEqual(hudEvents.at(-1), { text: '3.0x 快退中', boosting: true, direction: 'backward' });

  // Simulate 1s of holding left at 3.0x -> rewinds ~3.0s
  const steps = Math.floor(1000 / BILI_VIDEO_REWIND_TICK_MS);
  for (let i = 0; i < steps; i++) {
    clock += BILI_VIDEO_REWIND_TICK_MS;
    t.mock.timers.tick(BILI_VIDEO_REWIND_TICK_MS);
  }
  const elapsedSec = (steps * BILI_VIDEO_REWIND_TICK_MS) / 1000;
  assert.ok(Math.abs(video.currentTime - (30 - elapsedSec * 3)) < 1e-6);

  // Release ArrowLeft -> restores playbackRate and resumes play
  ctrl.handleKeyUp(createKeyEvent('ArrowLeft'));
  assert.equal(ctrl.isHolding, false);
  assert.equal(ctrl.isBoosting, false);
  assert.equal(playCalls, 1);
  assert.equal(video.paused, false);
  assert.equal(video.playbackRate, 1.25);
  assert.equal(hudEvents.at(-1), null);
});

test('ArrowUp and ArrowDown adjust speed across [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3] while holding', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let clock = 5000;
  const video = { currentTime: 50, duration: 200, playbackRate: 1, paused: false, play() {}, pause() {} };
  const hudEvents = [];
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => true,
    now: () => clock,
    onHudChange: (hud) => hudEvents.push(hud)
  });

  // 1. Holding ArrowRight starts at 3.0x; stepping down walks every tier down to 0.5x
  ctrl.handleKeyDown(createKeyEvent('ArrowRight'));
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);
  assert.equal(video.playbackRate, 3);

  const expectedDescending = [...BILI_VIDEO_SPEED_STEPS].slice(0, -1).reverse();
  for (const expectedRate of expectedDescending) {
    const downKey = createKeyEvent('ArrowDown');
    assert.equal(ctrl.handleKeyDown(downKey), true);
    assert.equal(downKey.prevented, true);
    assert.equal(downKey.stopped, true);
    assert.equal(video.playbackRate, expectedRate);
    // Releasing ArrowDown must NOT cancel the active ArrowRight hold
    assert.equal(ctrl.handleKeyUp(createKeyEvent('ArrowDown')), false);
    assert.equal(ctrl.isHolding, true);
  }

  // Pressing ArrowDown again clamps at 0.5
  ctrl.handleKeyDown(createKeyEvent('ArrowDown'));
  assert.equal(video.playbackRate, 0.5);
  assert.equal(hudEvents.at(-1)?.text, '0.5x 倍速中');

  // Stepping up walks every tier back up to 3.0x
  const expectedAscending = [...BILI_VIDEO_SPEED_STEPS].slice(1);
  for (const expectedRate of expectedAscending) {
    const upKey = createKeyEvent('ArrowUp');
    assert.equal(ctrl.handleKeyDown(upKey), true);
    assert.equal(upKey.prevented, true);
    assert.equal(video.playbackRate, expectedRate);
  }

  // Pressing ArrowUp again clamps at 3.0
  ctrl.handleKeyDown(createKeyEvent('ArrowUp'));
  assert.equal(video.playbackRate, 3);
  assert.equal(hudEvents.at(-1)?.text, '3.0x 倍速中');

  // Release ArrowRight restores original rate (1.0)
  ctrl.handleKeyUp(createKeyEvent('ArrowRight'));
  assert.equal(video.playbackRate, 1);

  // 2. Holding ArrowLeft also supports ArrowDown / ArrowUp speed adjustment
  ctrl.handleKeyDown(createKeyEvent('ArrowLeft'));
  clock += BILI_VIDEO_HOLD_DELAY_MS;
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);
  assert.equal(ctrl.currentRate, 3);

  ctrl.handleKeyDown(createKeyEvent('ArrowDown'));
  assert.equal(ctrl.currentRate, 2.5);
  assert.equal(hudEvents.at(-1)?.text, '2.5x 快退中');

  ctrl.handleKeyDown(createKeyEvent('ArrowDown'));
  assert.equal(ctrl.currentRate, 2);
  assert.equal(hudEvents.at(-1)?.text, '2.0x 快退中');

  clock += 1000;
  t.mock.timers.tick(BILI_VIDEO_REWIND_TICK_MS);
  ctrl.handleKeyUp(createKeyEvent('ArrowLeft'));
  assert.equal(ctrl.isHolding, false);
});

test('holding ArrowRight while paused plays at 3.0x and re-pauses on release; ArrowLeft while paused stays paused', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let clock = 0;
  let playCalls = 0;
  let pauseCalls = 0;
  const video = {
    currentTime: 20,
    duration: 100,
    playbackRate: 1,
    paused: true,
    play() {
      playCalls += 1;
      video.paused = false;
      return Promise.resolve();
    },
    pause() {
      pauseCalls += 1;
      video.paused = true;
    }
  };
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => true,
    now: () => clock
  });

  ctrl.handleKeyDown(createKeyEvent('ArrowRight'));
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);
  assert.equal(playCalls, 1);
  assert.equal(video.paused, false);
  assert.equal(video.playbackRate, BILI_VIDEO_HOLD_BOOST_RATE);

  ctrl.handleKeyUp(createKeyEvent('ArrowRight'));
  assert.equal(pauseCalls, 1);
  assert.equal(video.paused, true);
  assert.equal(video.playbackRate, 1);
  assert.equal(video.currentTime, 20);

  // Holding ArrowLeft from paused stays paused on release
  const playCallsBeforeLeft = playCalls;
  ctrl.handleKeyDown(createKeyEvent('ArrowLeft'));
  clock += BILI_VIDEO_HOLD_DELAY_MS;
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);
  clock += 1000;
  ctrl.handleKeyUp(createKeyEvent('ArrowLeft'));
  assert.equal(playCalls, playCallsBeforeLeft);
  assert.equal(video.paused, true);
  assert.ok(video.currentTime < 20);
});

test('ignores modified keys and non-handleable targets; cancel during forward or backward boost cleans up', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let clock = 0;
  let handleable = false;
  const video = { currentTime: 98, duration: 100, playbackRate: 1, paused: false, play() {}, pause() {} };
  const hudEvents = [];
  const ctrl = createVideoHoldSpeedController({
    getVideo: () => video,
    canHandle: () => handleable,
    now: () => clock,
    onHudChange: (hud) => hudEvents.push(hud)
  });

  const nonTarget = createKeyEvent('ArrowRight');
  assert.equal(ctrl.handleKeyDown(nonTarget), false);
  assert.equal(nonTarget.prevented, false);

  handleable = true;
  const metaRight = createKeyEvent('ArrowRight', { metaKey: true });
  assert.equal(ctrl.handleKeyDown(metaRight), false);
  assert.equal(metaRight.prevented, false);

  // ArrowUp outside an active hold must NOT be intercepted
  const standaloneUp = createKeyEvent('ArrowUp');
  assert.equal(ctrl.handleKeyDown(standaloneUp), false);
  assert.equal(standaloneUp.prevented, false);

  // Short press clamps to video duration
  ctrl.handleKeyDown(createKeyEvent('ArrowRight'));
  ctrl.handleKeyUp(createKeyEvent('ArrowRight'));
  assert.equal(video.currentTime, 100);

  // Cancel during active rewind stops timer and restores playbackRate
  ctrl.handleKeyDown(createKeyEvent('ArrowLeft'));
  clock += BILI_VIDEO_HOLD_DELAY_MS;
  t.mock.timers.tick(BILI_VIDEO_HOLD_DELAY_MS);
  clock += 500;
  ctrl.cancel();
  assert.equal(ctrl.isHolding, false);
  assert.equal(ctrl.isBoosting, false);
  assert.equal(video.playbackRate, 1);
  assert.ok(video.currentTime < 100);
  assert.equal(hudEvents.at(-1), null);
});

test('all three Bilibili video players integrate useVideoHoldSpeed and BiliVideoBoostHud', async () => {
  const playerFiles = [
    'src/bilibili/BiliMiniPlayer.vue',
    'src/bilibili/BiliSubscriptionPlayer.vue',
    'src/bilibili/BiliTheaterDialog.vue'
  ];

  for (const relPath of playerFiles) {
    const content = await readFile(new URL(`../../${relPath}`, import.meta.url), 'utf8');
    assert.match(content, /useVideoHoldSpeed/, `${relPath} must use useVideoHoldSpeed`);
    assert.match(content, /BiliVideoBoostHud/, `${relPath} must render BiliVideoBoostHud`);
  }
});
