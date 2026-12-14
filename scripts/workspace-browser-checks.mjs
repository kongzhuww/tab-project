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
  await wait(`document.querySelector('#vue-file-center-root')`);
  await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'k',bubbles:true,cancelable:true}))`);
  await wait(`document.querySelector('.lw-cmd-input')`);
  await evaluate(`(() => {const input=document.querySelector('.lw-cmd-input');input.value='文件中心';input.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await wait(`document.querySelector('.lw-cmd-list-wrap')?.innerText.includes('搜索全部资料')`);
  const click = (selector,title) => evaluate(`[...document.querySelectorAll('${selector}')].find(b=>b.innerText.includes('${title}')).click()`);
  await click('.lw-cmd-item','搜索全部资料');
  await wait(`document.querySelector('.fc .list')?.innerText.includes('Fixture prompt')`);
  await click('.fc .row','Fixture article'); await click('.fc button','添加引用');
  await click('.fc .row','Fixture prompt'); await click('.fc button','确认引用');
  await wait(`document.querySelector('.fc .link')?.innerText.includes('被引用')`);
  await wait(`chrome.storage.local.get('workspaceWindowLayoutV1').then(s=>s.workspaceWindowLayoutV1?.activeWindow==='file-center')`);
  await evaluate(`document.body.dataset.beforeReload='1'`);
  await command('Page.reload');
  await wait(`!document.body.dataset.beforeReload && document.querySelector('.fc .list')?.innerText.includes('Fixture article')`);
  const standaloneChecks = {};
  for (const [page, readyExpr, forbiddenChunk] of [
    ['options', `document.body.innerText.includes('保存')`, '/generated/options-ui.js'],
    ['github', `Boolean(document.querySelector('#card-github')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/github-ui.js'],
    ['bilibili', `Boolean(document.querySelector('#daily-bilibili')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/bilibili-ui.js'],
    ['aihot', `Boolean(document.querySelector('#vue-aihot-root')) && Boolean(document.querySelector('#mac-dock'))`, '/generated/aihot-ui.js'],
  ]) {
    const startIdx = network.length;
    await navigate(page);
    await wait(readyExpr);
    const pageUrls = network.slice(startIdx);
    assert.equal(pageUrls.some(u => u.endsWith('/generated/vue-ui.js')), false, `${page} must not load main vue-ui.js`);
    assert.equal(pageUrls.some(u => u.endsWith(forbiddenChunk)), true, `${page} must load ${forbiddenChunk}`);
    standaloneChecks[page] = true;
  }
  return { syntheticAudio: 'ended', palette: true, backlink: true, layout: true, standaloneShells: standaloneChecks };
}
