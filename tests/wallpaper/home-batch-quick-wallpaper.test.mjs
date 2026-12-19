import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('quick search wallpaper is enabled by default and uses the current wallpaper with mountain fallback', async () => {
  const [view, launcher, wallpaper, options, syncSchema] = await Promise.all(['src/settings/settings-session.ts', 'src/search/SearchLauncher.vue', 'src/services/wallpaper.service.ts', 'src/services/options.service.ts', 'src/services/sync-schema.ts'].map(read));
  assert.match(view, /showQuickSearchWallpaper: true/);
  assert.match(launcher, /const showWallpaper = ref\(true\)/);
  assert.match(launcher, /WallpaperService\.initWallpaper\(\{ fallbackWhenNone: true \}\)/);
  assert.match(launcher, /changes\.showQuickSearchWallpaper/);
  assert.match(wallpaper, /DEFAULT_MOUNTAIN_VALUE = "assets\/newtab-mountains\.avif"/);
  assert.match(options, /"showQuickSearchWallpaper"/);
  assert.match(syncSchema, /"showQuickSearchWallpaper"/);
});

test('Bilibili video menu adds the selected video to the default radio series', async () => {
  const view = await read('src/bilibili/BilibiliWorkspace.vue');
  assert.match(view, /runContextMenuAction\('add-radio'\)/);
  assert.match(view, /biliRadioController\.addToDefaultSeries/);
  assert.match(view, /parseDurationToSeconds\(video\.duration\)/);
});

test('widget transparency settings clamp percentages and wire homepage glass cards', async () => {
  const [widgetSettings, glassCss, sites, github, news, weather, music] = await Promise.all([
    read('src/modules/WidgetSettingsModal.vue'),
    read('src/toolkit/glass-surface.css'),
    read('src/bookmarks/HomeBookmarksSection.vue'),
    read('src/github/HomeGitHubSection.vue'),
    read('src/launcher/LauncherAiHotCard.vue'),
    read('src/weather/WeatherWidget.vue'),
    read('src/music/HomeMusicCard.vue'),
  ]);

  assert.match(widgetSettings, /clampTransparencyPercent/);
  assert.match(widgetSettings, /class="ws-range"/);
  assert.match(widgetSettings, /writeExtensionStorage/);

  assert.match(glassCss, /--lw-glass-opacity-scale/);
  assert.match(sites, /--lw-glass-opacity-scale[\s\S]*--sites-opacity/);
  assert.match(github, /--lw-glass-opacity-scale[\s\S]*--github-opacity/);
  assert.match(news, /--lw-glass-opacity-scale[\s\S]*--news-opacity/);
  assert.match(weather, /--lw-glass-opacity-scale[\s\S]*--weather-opacity/);
  assert.match(music, /--lw-glass-opacity-scale[\s\S]*--player-opacity/);
});
