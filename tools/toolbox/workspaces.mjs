import { launchIsolatedChromium } from '../../scripts/lib/isolated-chromium.mjs';
import { root } from './fixture.mjs';

const home = '#mac-dock [data-dock-target="home-launcher"]';
const tool = id => '#mac-dock [data-dock-tool="' + id + '"]';
const card = (id, control) => ({
  open: '#mac-dock [data-dock-target="' + id + '"]',
  panel: '#' + id + '.card-fullscreen', control, close: home
});
const dialog = (id, panel, control, close = '.lw-win-close') =>
  ({ open: tool(id), panel, control, close: panel + ' ' + close });

// Only test local controls. A logged-in feed or successful external request is not required.
export const modules = {
  backpack: dialog('backpack', '.lw-backpack-window', '.win-search-box input'),
  todoist: dialog('todoist', '#todoist-workspace', '#todoist-calendar-toggle-btn', '#todoist-workspace-close'),
  music: dialog('music', '#music-workspace', 'input.lw-search-field'),
  siren: dialog('siren', '#siren-workspace', 'input.lw-search-field'),
  multica: card('multica', '.nav-item.new-button'),
  // AI HOT 已迁到首页。测 24h → 7d → 24h，不等待远端数据。
  'home-aihot': {
    open: '.aihot-home-window-tabs [role=tab]:last-of-type',
    panel: '.aihot-home-window-tabs:has([role=tab]:last-of-type[aria-selected=true])',
    control: '[role=tab]:last-of-type', close: '.aihot-home-window-tabs [role=tab]:first-of-type',
    scroll: true
  },
  'daily-bilibili': card('daily-bilibili', '#fo-sidebar-recommend-btn'),
  'card-github': card('card-github', '#gh-sidebar-stars-btn'),
  settings: {
    open: '#mac-dock button[aria-label="设置"]', panel: '#settings-dialog[open]',
    control: '.nav-tab-btn', close: '#settings-close'
  },
  stickers: {
    open: '.bp-container .is-section-stickers', panel: '.bp-stickers-stage #card-stickers',
    control: 'button.win-col-name', close: '.bp-container .is-section-prompts'
  }
};

// Runs in the isolated document. No host clock, CDP polling or network wait in the timer.
async function transition(spec, opening) {
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const visible = el => el && el.getClientRects().length && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const wait = async (test, label) => {
    const deadline = performance.now() + 5000;
    do {
      const failure = document.querySelector('.lw-window-error-boundary .lw-error-details');
      if (visible(failure)) throw Error('render: ' + failure.textContent.trim().slice(0, 160));
      const result = test();
      if (result) return result;
      await frame();
    } while (performance.now() < deadline);
    throw Error('timeout: ' + label);
  };
  const panel = () => document.querySelector(spec.panel);
  const selector = opening ? spec.open : spec.close;
  const trigger = await wait(() => {
    const el = document.querySelector(selector);
    return visible(el) && !el.disabled && el;
  }, selector);
  if (spec.scroll) {
    trigger.scrollIntoView({ block: 'center', behavior: 'instant' });
    await frame();
  }
  if (opening && visible(panel())) throw Error('already open: ' + spec.panel);
  const start = performance.now();
  trigger.click();
  await frame();
  if (!opening) {
    await wait(() => !visible(panel()) && (!spec.scroll || trigger.getAttribute('aria-selected') === 'true'), 'close ' + spec.panel);
    await frame();
    return;
  }
  await wait(() => {
    const el = panel()?.querySelector(spec.control);
    if (!visible(el) || el.matches(':disabled,[aria-disabled=true]') || el.closest('[inert]')) return false;
    const r = el.getBoundingClientRect();
    if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return false;
    el.focus({ preventScroll: true });
    return document.activeElement === el;
  }, 'focus ' + spec.panel + ' ' + spec.control);
  return Math.round((performance.now() - start) * 10) / 10;
}

async function prepare() {
  const instance = await launchIsolatedChromium({
    binary: process.env.OFFICE_CHROMIUM_BIN, rootDir: root,
    copyItems: ['generated', 'assets', 'newtab.html'], extraFiles: { 'seed.html': '<body>fixture</body>' }
  });
  try {
    const base = 'chrome-extension://' + instance.id + '/';
    const seed = await instance.openFreshPageSession(base + 'seed.html');
    await seed.wait('!!globalThis.chrome?.storage?.local');
    const ids = ['bookmarks', ...Object.keys(modules)];
    await seed.evaluate('chrome.storage.local.set(' + JSON.stringify({ logicweaver_installed_dock_modules: ids }) + ')');
    const version = await instance.command('Browser.getVersion', {}, false);
    return { instance, base, browser: version.product };
  } catch (error) {
    await instance.close({ removeTemp: true });
    throw error;
  }
}

async function timing(tab, cycle, runs) {
  const firstMs = await cycle();
  const samples = [];
  for (let i = 0; i < runs; i++) samples.push(await cycle());
  samples.sort((a, b) => a - b);
  const mid = Math.floor(runs / 2);
  const median = runs % 2 ? samples[mid] : (samples[mid - 1] + samples[mid]) / 2;
  return { runs, firstMs, reopenMedianMs: Math.round(median * 10) / 10,
    ...(runs >= 5 ? { reopenP95Ms: samples[Math.ceil(runs * 0.95) - 1] } : {}) };
}

export function registerWorkspaces(check, suite, id, runs, measure = timing) {
  let session;
  for (const key of id ? [id] : Object.keys(modules)) {
    check(suite + '.' + key, async () => {
      session ??= prepare();
      const { instance, base, browser } = await session;
      const tab = await instance.openFreshPageSession(base + 'newtab.html');
      try {
        const change = (spec, opening) => tab.evaluate(
          '(' + transition.toString() + ')(' + JSON.stringify(spec) + ',' + opening + ')');
        await tab.wait('document.readyState === "complete" && !!document.querySelector("#mac-dock [data-dock-tool=backpack]")');
        // Finish initial Dock binding and layout before the first click (outside timing).
        await tab.evaluate('new Promise(resolve => setTimeout(resolve, 350))');
        if (key === 'stickers') await change(modules.backpack, true);
        const cycle = async () => {
          const ms = await change(modules[key], true);
          await change(modules[key], false);
          // Avoid measuring a toggle while the preceding close transition is still running.
          await tab.evaluate('new Promise(resolve => setTimeout(resolve, 160))');
          return ms;
        };
        const errorsBefore = instance.exceptions.length;
        const metrics = await measure(tab, cycle, runs);
        const added = instance.exceptions.length - errorsBefore;
        if (added) throw Error('Uncaught exceptions during measurement: ' + added);
        return { browser, ...metrics };
      } finally { await tab.close(); }
    });
  }
  return async () => {
    const browser = await session?.catch(() => null);
    if (browser) await browser.instance.close({ removeTemp: true });
  };
}
