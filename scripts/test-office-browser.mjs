// Opt-in isolated Chromium acceptance. Never attaches to a running browser or reads an existing profile.
// Run after npm run check: OFFICE_CHROMIUM_BIN=/path/to/chromium npm run test:office:browser
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const workspace = process.argv.includes('--workspace');
const binary = process.env.OFFICE_CHROMIUM_BIN;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const copyItems = workspace
  ? ['generated', 'assets', 'newtab.html', 'newtab-search.html', 'sidepanel.html', 'options.html', 'github.html', 'bilibili.html', 'aihot.html', 'office.html']
  : ['generated/office', 'generated/theme-init.js', 'office.html'];

const browser = await launchIsolatedChromium({
  binary,
  extensionName: 'Office isolated fixture',
  copyItems,
  rootDir: root,
});

const { id, temp, command, evaluate, wait, exceptions, network } = browser;

try {
  await command('Page.navigate', { url: `chrome-extension://${id}/office.html` });
  await wait(`document.body.innerText.includes('实验性表格模块尚未启用')`);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('格式与限制说明')).click()`);
  await wait(`Boolean(document.querySelector('#office-help-panel'))`);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('收起说明')).click()`);
  await wait(`!document.querySelector('#office-help-panel')`);
  await evaluate(`chrome.storage.local.set({logicweaver_installed_dock_modules:['office']})`);
  await wait(`document.body.innerText.includes('从一张表格开始')`);
  assert.equal(network.some(url => url.includes('/chunks/univer-runtime-')), false, 'Do not load Univer until a workbook opens');
  await evaluate(`[...document.querySelectorAll('.office-tools button')].find(button=>button.textContent.trim()==='新建').click()`);
  await wait(`document.querySelectorAll('.office-canvas canvas').length>0 && document.querySelector('.office-status')?.textContent.includes('已保存到本机')`, 30000);
  async function editCell(column, text, commit = true) {
    const rect = await evaluate(`(() => { const rects = [...document.querySelectorAll('.office-canvas canvas')].map(c=>c.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).sort((a,b)=>b.width*b.height-a.width*a.height); return rects[0].toJSON(); })()`);
    const x = rect.x + 90 + column * 88, y = rect.y + 32;
    await command('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await command('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'F2', code: 'F2', windowsVirtualKeyCode: 113 });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'F2', code: 'F2', windowsVirtualKeyCode: 113 });
    const modifier = process.platform === 'darwin' ? 4 : 2;
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: modifier });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: modifier });
    await command('Input.insertText', { text });
    if (commit) {
      await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
      await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    }
  }
  assert.ok(network.some(url => url.includes('/chunks/univer-runtime-')), 'The first workbook must request the isolated runtime');
  await editCell(0, 'Office smoke test');
  await wait(`(async()=>{ const docs=(await chrome.storage.local.get('officeDocumentsV1')).officeDocumentsV1; return docs?.[0]?.data.sheets['sheet-1'].cellData?.[0]?.[0]?.v==='Office smoke test'; })()`);
  await editCell(1, '=SUM(2,3)');
  await wait(`(async()=>{ const docs=(await chrome.storage.local.get('officeDocumentsV1')).officeDocumentsV1; return docs?.[0]?.data.sheets['sheet-1'].cellData?.[0]?.[1]?.v===5; })()`);
  await command('Page.reload');
  await wait(`document.querySelectorAll('.office-canvas canvas').length>0 && !document.querySelector('.office-overlay')`, 30000);
  const screenshot = path.join(temp, 'office-ready.png');
  const shot = await command('Page.captureScreenshot', { format: 'png' });
  await writeFile(screenshot, Buffer.from(shot.data, 'base64'));
  const details = await evaluate(`({text:document.body.innerText.slice(0,2200),canvas:[...document.querySelectorAll('.office-canvas canvas')].map(c=>({width:c.width,height:c.height})),rect:document.querySelector('.office-canvas').getBoundingClientRect().toJSON()})`);
  // Capture the synthetic export in memory rather than touching the user's download location.
  await evaluate(`(() => {
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => { if (blob.type.includes('spreadsheetml')) window.fixtureBlob = blob; return create(blob); };
    HTMLAnchorElement.prototype.click = () => {};
    [...document.querySelectorAll('button')].find(b=>b.textContent.includes('导出 XLSX')).click();
  })()`);
  await wait(`window.fixtureBlob?.size > 0`);
  await evaluate(`(() => {
    const dt = new DataTransfer(); dt.items.add(new File([window.fixtureBlob], 'roundtrip.xlsx'));
    const input = document.querySelector('input[type=file]'); input.files = dt.files; input.dispatchEvent(new Event('change'));
  })()`);
  await wait(`document.body.innerText.includes('仅导入值为新文档')`);
  assert.equal(await evaluate(`chrome.storage.local.get('officeDocumentsV1').then(s=>s.officeDocumentsV1.length)`), 1);
  await evaluate(`[...document.querySelectorAll('.office-confirm button')].find(b=>b.textContent.trim()==='取消').click()`);
  await wait(`!document.querySelector('.office-confirm')`);
  assert.equal(await evaluate(`chrome.storage.local.get('officeDocumentsV1').then(s=>s.officeDocumentsV1.length)`), 1);
  await evaluate(`(() => {
    const dt = new DataTransfer(); dt.items.add(new File([window.fixtureBlob], 'roundtrip.xlsx'));
    const input = document.querySelector('input[type=file]'); input.files = dt.files; input.dispatchEvent(new Event('change'));
  })()`);
  await wait(`document.body.innerText.includes('仅导入值为新文档')`);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('仅导入值为新文档')).click()`);
  await wait(`chrome.storage.local.get('officeDocumentsV1').then(s=>{const cells=s.officeDocumentsV1.find(d=>d.name==='roundtrip')?.data.sheets['sheet-1'].cellData[0];return s.officeDocumentsV1.length===2 && cells?.[0]?.v==='Office smoke test' && cells?.[1]?.v===5 && !cells[1].f})`);
  await evaluate(`chrome.storage.local.set({theme:'dark'})`);
  await wait(`document.documentElement.dataset.theme==='dark'`);
  await command('Emulation.setDeviceMetricsOverride', { width: 580, height: 760, deviceScaleFactor: 1, mobile: false });
  await wait(`window.innerWidth===580 && document.querySelector('.office-canvas').getBoundingClientRect().height > 120`);
  const narrowLayout = await evaluate(`(() => {
    const app = document.querySelector('.office-app').getBoundingClientRect();
    const sidebar = document.querySelector('.office-sidebar').getBoundingClientRect();
    const stage = document.querySelector('.office-stage').getBoundingClientRect();
    const nameInput = document.querySelector('.office-name').getBoundingClientRect();
    return { appWidth: app.width, sidebarWidth: sidebar.width, stageHeight: stage.height, nameWidth: nameInput.width, scrollOverflow: document.documentElement.scrollWidth > window.innerWidth };
  })()`);
  assert.equal(narrowLayout.scrollOverflow, false, 'Narrow viewport must not overflow horizontally');
  assert.ok(narrowLayout.stageHeight > 120 && narrowLayout.nameWidth >= 100);
  await wait(`document.querySelector('.office-status')?.textContent.includes('已保存到本机')`);
  const docx = Buffer.from(zipSync({
    '[Content_Types].xml': strToU8('<Types/>'),
    'word/document.xml': strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Read-only fixture</w:t></w:r></w:p></w:body></w:document>')
  })).toString('base64');
  await evaluate(`(() => {
    const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob('${docx}'), c=>c.charCodeAt(0))], 'example.docx'));
    const input = document.querySelector('input[accept*=".docx"]'); input.files = dt.files; input.dispatchEvent(new Event('change'));
  })()`);
  await wait(`document.querySelector('.office-doc-preview')?.innerText.includes('Read-only fixture')`);
  await evaluate(`chrome.storage.local.set({logicweaver_installed_dock_modules:[]})`);
  await wait(`document.body.innerText.includes('实验性表格模块尚未启用') && !document.querySelector('.office-canvas canvas') && !document.querySelector('.office-doc-preview')`);
  await evaluate(`chrome.storage.local.set({logicweaver_installed_dock_modules:['office']})`);
  await wait(`document.querySelector('.office-canvas canvas') && document.querySelector('.office-status')?.textContent.includes('已保存到本机')`);
  assert.equal(await evaluate(`chrome.storage.local.get('officeDocumentsV1').then(s=>s.officeDocumentsV1.length)`), 2);
  assert.equal(exceptions.length, 0, exceptions.join('\n'));
  assert.equal(network.some(url => /^https?:/.test(url)), false, 'Office must not make external requests');
  const workspaceChecks = workspace ? await (await import('./workspace-browser-checks.mjs')).checkWorkspace({ command, evaluate, wait, id, network }) : undefined;
  assert.equal(exceptions.length, 0, exceptions.join('\n'));
  console.log(JSON.stringify({ ok: true, screenshot, details, narrowLayout, exceptions, workspaceChecks, officeExternalRequests: 0 }, null, 2));
} catch (error) {
  console.error(error);
  console.error('Browser exceptions:', exceptions);
  console.error('Browser diagnostics:', await browser.getDiagnostics().catch(() => ({})));
  try {
    const shot = await command('Page.captureScreenshot', { format: 'png' });
    const failure = path.join(temp, 'office-failure.png');
    await writeFile(failure, Buffer.from(shot.data, 'base64'));
    console.error('Failure screenshot:', failure);
  } catch {}
  process.exitCode = 1;
} finally {
  await browser.close();
}
