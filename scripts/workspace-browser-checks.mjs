// Runs only in the minimal MV3 browser created by test-office-browser.mjs.
import assert from 'node:assert/strict';

export async function checkWorkspace({ command, evaluate, wait, id, network = [] }) {
  await command('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  const navigate = page => command('Page.navigate', { url: `chrome-extension://${id}/${page}.html` });
  const size = (width, height) => command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await evaluate(`(async () => {
    const mods = ['music','siren','daily-bilibili','file-center','backpack','office'];
    localStorage.setItem('lw_sidepanel_active_tab_v1','music');
    localStorage.setItem('logicweaver_installed_dock_modules',JSON.stringify(mods));
    await chrome.storage.local.set({logicweaver_installed_dock_modules:mods,lw_sidepanel_active_tab_v1:'music',
      logicweaver_prompt_backpack_v1:[{id:'fixture-p',title:'Fixture prompt',content:'text',updatedAt:1,createdAt:1,category:'fixture',tags:[]}],
      logicweaver_saved_articles_v1:[{id:'fixture-a',title:'Fixture article',content:'text',updatedAt:2,createdAt:1,category:'fixture',tags:[]}]});
    await chrome.storage.session.set({lw_sidepanel_active_tab_v1:'music'});
  })()`);
  await size(380,820);
  await navigate('sidepanel');
  await wait(`document.querySelector('.sp-vis-canvas')?.width > 0`);
  assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'), false);
  assert.equal(await evaluate(`Boolean(document.querySelector('[title*=getDisplayMedia],[title*=getUserMedia]'))`), false);
  await evaluate(`[...document.querySelectorAll('.sp-vis-pill')].find(b => b.innerText.includes('波形'))?.click()`);
  await wait(`[...document.querySelectorAll('.sp-vis-pill')].find(b => b.innerText.includes('波形'))?.classList.contains('active')`);
  await evaluate(`document.querySelector('.sp-edge-switch-btn.is-prev').click()`);
  await size(1440,1000);
  await navigate('newtab');
  await wait(`document.querySelector('#mac-dock [data-dock-tool="backpack"]')`);
  assert.equal(await evaluate(`Boolean(document.querySelector('[data-dock-tool="file-center"],[data-dock-tool="office"],[data-dock-tool="diagnostics"]'))`), false);
  await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'k',bubbles:true,cancelable:true}))`);
  await wait(`document.querySelector('.lw-cmd-input')`);
  await evaluate(`(() => {const input=document.querySelector('.lw-cmd-input');input.value='文件中心';input.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  assert.equal(await evaluate(`Boolean(document.querySelector('.lw-cmd-list-wrap')?.innerText.includes('搜索全部资料'))`), false);
  await evaluate(`document.querySelector('.lw-cmd-input').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
  await evaluate(`document.querySelector('#mac-dock [data-dock-tool="backpack"]').click()`);
  await wait(`chrome.storage.local.get('workspaceWindowLayoutV1').then(s=>s.workspaceWindowLayoutV1?.activeWindow==='backpack')`);
  await evaluate(`document.body.dataset.beforeReload='1'`);
  await command('Page.reload');
  await wait(`!document.body.dataset.beforeReload && document.querySelector('.lw-backpack-window')`);
  const standaloneChecks = {};
  for (const [page, readyExpr, forbiddenChunk] of [
    ['options', `document.body.innerText.includes('保存')`, '/generated/options-ui.js'],
    ['github', `Boolean(document.querySelector('#card-github')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/github-ui.js'],
    ['bilibili', `Boolean(document.querySelector('#daily-bilibili')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/bilibili-ui.js'],
    ['aihot', `Boolean(document.querySelector('#vue-aihot-root')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/aihot-ui.js'],
    ['newtab-search', `Boolean(document.querySelector('#search-input')) && Boolean(document.querySelector('.clock'))`, '/generated/search-ui.js'],
  ]) {
    const startIdx = network.length;
    await navigate(page);
    await wait(readyExpr);
    const pageUrls = network.slice(startIdx);
    assert.equal(pageUrls.some(u => u.endsWith('/generated/vue-ui.js')), false, `${page} must not load main vue-ui.js`);
    assert.equal(pageUrls.some(u => u.endsWith(forbiddenChunk)), true, `${page} must load ${forbiddenChunk}`);
    standaloneChecks[page] = true;
  }
  await evaluate(`(() => {
    const input = document.querySelector('#search-input');
    input.focus();
    input.value = 'Isolated';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await wait(`Boolean(document.querySelector('#search-suggestions:not([hidden]) .search-suggestion'))`);
  const searchStyleCheck = await evaluate(`(() => {
    const clock = getComputedStyle(document.querySelector('.clock'));
    const search = document.querySelector('#search');
    const box = getComputedStyle(search);
    const list = getComputedStyle(document.querySelector('#search-suggestions'));
    const row = document.querySelector('.search-suggestion');
    const rowStyle = getComputedStyle(row);
    const badge = document.querySelector('.search-suggestion-badge');
    const badgeStyle = badge ? getComputedStyle(badge) : null;
    return {
      clockPx: parseFloat(clock.fontSize),
      searchDisplay: box.display,
      searchHeight: search.getBoundingClientRect().height,
      listPosition: list.position,
      rowDisplay: rowStyle.display,
      rowHeight: row.getBoundingClientRect().height,
      badgeDisplay: badgeStyle?.display ?? '',
    };
  })()`);
  assert.ok(searchStyleCheck.clockPx >= 48, `Expected clock >= 48px, got ${searchStyleCheck.clockPx}`);
  assert.equal(searchStyleCheck.searchDisplay, 'flex');
  assert.ok(searchStyleCheck.searchHeight >= 46, `Expected search bar >= 46px, got ${searchStyleCheck.searchHeight}`);
  assert.equal(searchStyleCheck.listPosition, 'absolute');
  assert.equal(searchStyleCheck.rowDisplay, 'flex');
  assert.ok(searchStyleCheck.rowHeight >= 44, `Expected suggestion row >= 44px, got ${searchStyleCheck.rowHeight}`);
  assert.ok(['flex', 'inline-flex'].includes(searchStyleCheck.badgeDisplay), `Expected flex badge, got ${searchStyleCheck.badgeDisplay}`);
  return { syntheticAudio: 'ended', palette: true, archivedToolsHidden: true, layout: true, standaloneShells: standaloneChecks, searchStyleCheck };
}
