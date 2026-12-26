import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';

// 同一个隔离页面先验证真实 GitHub 看板，再验证真实书签看板；不使用第二套模拟切换器。
export async function runBoardSectionMotionChecks(page, { mouse, locate, screenshots }) {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  const panel = 'document.querySelector(".bookmark-board-content")';
  const count = () => page.evaluate('window.__switchLog.length');
  const idle = () => page.wait(`${panel} && ${panel}.getAnimations().length===0`);
  const select = id => page.evaluate(`(async()=>{
    const tab=Array.from(document.querySelectorAll('[data-board-section]')).find(el=>el.dataset.boardSection===${JSON.stringify(id)});
    if(!tab)throw new Error('Synthetic section unavailable');
    tab.click();await window.__tick();
    return {key:${panel}.dataset.boardDrop,selected:tab.getAttribute('aria-selected'),animations:${panel}.getAnimations().length};
  })()`);
  async function check(kind, keys) {
    const before = await count();
    let state = await select(keys[1]);
    assert.equal(state.key, keys[1], `${kind}: content identity changes immediately`);
    assert.equal(state.selected, 'true');
    let latest = await page.evaluate('window.__switchLog.at(-1)');
    assert.equal(latest.options.duration, 180);
    assert.equal(latest.frames[0].translate, '6px 0px');
    await page.evaluate('window.__previousSectionAnimation=window.__lastSectionAnimation;window.__lastSectionAnimation.pause();window.__lastSectionAnimation.currentTime=45');
    state = await select(keys[2]);
    assert.equal(state.key, keys[2], `${kind}: empty sections switch without waiting for exit`);
    assert.equal(await page.evaluate('window.__previousSectionAnimation.playState'), 'idle');
    assert.equal(state.animations, 1, `${kind}: rapid clicks keep only the newest animation`);
    await select(keys[0]);
    latest = await page.evaluate('window.__switchLog.at(-1)');
    assert.equal(latest.frames[0].translate, '-6px 0px');
    const same = await count();
    await select(keys[0]);
    assert.equal(await count(), same, `${kind}: reselecting the active section does not replay`);
    assert.equal(same, before + 3);
    await idle();

    if (kind === 'github') {
      await page.evaluate('window.__refreshRepos();window.__tick()');
    } else {
      await page.evaluate(`chrome.bookmarks.update(window.__bookmarkSections[0].nodes[0].id,{title:'Bookmark A refreshed'})`);
      await page.wait('document.querySelector(".home-collection-board").textContent.includes("Bookmark A refreshed")');
    }
    assert.equal(await count(), same, `${kind}: same-section data refresh does not animate`);

    await select(keys[1]);
    await page.evaluate('window.__lastSectionAnimation.pause();window.__lastSectionAnimation.currentTime=45');
    const at = await locate(0);
    await mouse('mousePressed', at.x, at.y);
    assert.equal(await page.evaluate(`${panel}.getAnimations().length`), 0, `${kind}: pointerdown immediately cancels the switch animation`);
    await mouse('mouseMoved', at.x + 14, at.y + 10);
    await page.wait('!!document.querySelector(".bookmark-drag-ghost")');
    await mouse('mouseReleased', at.x + 14, at.y + 10);
    await page.wait('!document.querySelector(".bookmark-drag-ghost")');

    await select(keys[0]);
    await page.evaluate('window.__lastSectionAnimation.pause()');
    await page.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await idle();
    const reduced = await count();
    state = await select(keys[2]);
    assert.equal(state.key, keys[2]);
    assert.equal(await count(), reduced, `${kind}: reduced motion does not start another animation`);
    await page.command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await page.wait('!matchMedia("(prefers-reduced-motion: reduce)").matches');
    await select(keys[0]);
    await idle();

    for (const theme of ['light', 'dark', 'lonetrail']) {
      await page.evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
      await select(keys[1]);
      await select(keys[0]);
      await idle();
      const style = await page.evaluate(`({opacity:getComputedStyle(${panel}).opacity,translate:getComputedStyle(${panel}).translate})`);
      assert.equal(style.opacity, '1');
      assert.equal(style.translate, 'none');
      if (screenshots) {
        const { data } = await page.command('Page.captureScreenshot', { format: 'png' });
        await writeFile(path.join(screenshots, `section-motion-${kind}-${theme}.png`), Buffer.from(data, 'base64'));
      }
    }
  }
  assert.equal(await count(), 0, 'first mount and drag-only updates do not animate content');
  await check('github', ['__gh_ungrouped__', 'section-a', 'section-b']);
  await select('section-a');
  await page.evaluate('window.__previousSectionAnimation=window.__lastSectionAnimation;window.__lastSectionAnimation.pause();window.__setBoardMode("bookmarks");window.__tick()');
  await page.wait(`${panel} && ${panel}.dataset.boardDrop===window.__bookmarkSections[0].id && !document.querySelector('[aria-busy="true"]')`);
  assert.equal(await page.evaluate('window.__previousSectionAnimation.playState'), 'idle', 'unmount cancels the old section animation');
  const ids = await page.evaluate('window.__bookmarkSections.map(x=>x.id)');
  await check('bookmarks', ids);
  console.log('BOARD SECTION MOTION PASS: real GitHub and BookmarkBoard, immediate selection, directional entry, rapid switches, empty state, no refresh replay, drag takeover, reduced motion, unmount, three themes');
}
