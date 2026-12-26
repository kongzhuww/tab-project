import assert from 'node:assert/strict';
import { launchIsolatedChromium } from '../../scripts/lib/isolated-chromium.mjs';
import { root } from './fixture.mjs';

export function browser(check) {
  check('github.retired-channel.isolated', async () => {
    const instance = await launchIsolatedChromium({
      binary: process.env.OFFICE_CHROMIUM_BIN, rootDir: root,
      copyItems: ['generated', 'assets', 'newtab.html'],
      extraFiles: { 'seed.html': '<!doctype html><body>fixture</body>' }
    });
    try {
      const base = 'chrome-extension://' + instance.id + '/';
      const seed = await instance.openFreshPageSession(base + 'seed.html');
      await seed.wait('!!globalThis.chrome?.storage?.local');
      await seed.evaluate("chrome.storage.local.set({logicweaver_installed_dock_modules:['bookmarks','card-github']})");
      const tab = await instance.openFreshPageSession(base + 'newtab.html');
      const dock = `document.querySelector('#mac-dock [data-dock-target="card-github"]')`;
      await tab.wait(dock);
      await tab.evaluate(`sessionStorage.setItem('lw-github-active-channel','repos'); ${dock}.click()`);
      await tab.wait(`document.querySelector('#gh-sidebar-stars-btn[aria-current="true"]') && document.querySelector('#gh-global-top-search-input')`);
      assert.ok(await tab.evaluate("!!document.querySelector('#gh-folder-add-btn')"));
      assert.equal(await tab.evaluate("!!document.querySelector('#gh-owned-folders,.gh-collection-switch-btn')"), false);
      await tab.evaluate("document.querySelector('#gh-sidebar-dashboard-btn').click()");
      await tab.wait("document.querySelector('.gh-dashboard .repo-picker-anchor')");
      assert.equal(await tab.evaluate("document.querySelector('.gh-dashboard').innerText.includes('我的仓库')"), false);
      await tab.evaluate("document.querySelector('#gh-sidebar-stars-btn').click()");
      await tab.wait("sessionStorage.getItem('lw-github-active-channel') === 'stars'");
      assert.equal(instance.exceptions.length, 0);
    } finally { await instance.close({ removeTemp: true }); }
  });

  check('backpack.ctrl-a.isolated', async () => {
    const instance = await launchIsolatedChromium({
      binary: process.env.OFFICE_CHROMIUM_BIN, rootDir: root,
      copyItems: ['generated', 'assets', 'newtab.html'],
      extraFiles: { 'seed.html': '<!doctype html><body>fixture</body>' }
    });
    try {
      const base = 'chrome-extension://' + instance.id + '/';
      const seed = await instance.openFreshPageSession(base + 'seed.html');
      await seed.wait('!!globalThis.chrome?.storage?.local');
      await seed.evaluate(`chrome.storage.local.set({
        logicweaver_installed_dock_modules: ['bookmarks','backpack','settings'],
        logicweaver_prompt_backpack_v1: ['Probe-1','Probe-2','Excluded'].map((title, i) =>
          ({ id: 'test-' + i, title, content: 'synthetic', category: 'default', updatedAt: 1000 + i }))
      })`);
      const tab = await instance.openFreshPageSession(base + 'newtab.html');
      const dock = `document.querySelector('#mac-dock button[data-dock-tool="backpack"]')`;
      await tab.wait(dock);
      await tab.evaluate(dock + '.click()');
      const input = `document.querySelector('.bp-container .win-search-box input')`;
      await tab.wait(input);
      await tab.evaluate(`(() => {
        const input = ${input};
        input.focus();
        input.value = 'Probe-';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      const rows = `[...document.querySelectorAll('.bp-container :is(.explorer-file-row,.explorer-doc-tile)')]`;
      const selected = rows + ".filter(el => el.classList.contains('selected')).length";
      await tab.wait(rows + '.length === 2');
      const ctrlA = async () => {
        for (const type of ['rawKeyDown', 'keyUp']) {
          await tab.command('Input.dispatchKeyEvent', { type, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: process.platform === 'darwin' ? 4 : 2,
            ...(process.platform === 'darwin' && type === 'rawKeyDown' ? { commands: ['selectAll'] } : {}) });
        }
      };
      await tab.evaluate(`(() => { const el = ${input}; el.focus(); el.setSelectionRange(0, 0); })()`);
      await ctrlA();
      assert.equal(await tab.evaluate(`(() => {
        const el = ${input};
        return el.value === 'Probe-' && el.selectionStart === 0 && el.selectionEnd === el.value.length;
      })()`), true, 'Ctrl+A did not select the query text');
      assert.equal(await tab.evaluate(selected), 0, 'search input triggered item selection');
      const point = await tab.evaluate(`(() => {
        const r = ${rows}[0].getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);
      for (const type of ['mousePressed', 'mouseReleased']) {
        await tab.command('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
      await tab.wait(selected + ' === 1', 3000);
      await ctrlA();
      await tab.wait(selected + ' === 2', 3000);
      return { seeded: 3, selected: await tab.evaluate(selected) };
    } finally {
      await instance.close({ removeTemp: true });
    }
  });
}
