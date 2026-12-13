// Opt-in isolated Chromium acceptance. Never attaches to a running browser or reads an existing profile.
// Run after npm run check: OFFICE_CHROMIUM_BIN=/path/to/chromium npm run test:office:browser
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, cp, readFile, writeFile } from 'node:fs/promises';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const binary = process.env.OFFICE_CHROMIUM_BIN;
if (!binary) throw new Error('Set OFFICE_CHROMIUM_BIN to a Chromium executable; this test refuses to use an existing browser/profile.');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await mkdtemp(path.join(os.tmpdir(), 'tab-office-acceptance-'));
const extension = path.join(temp, 'extension'), profile = path.join(temp, 'profile');
await mkdir(path.join(extension, 'generated'), { recursive: true });
await cp(path.join(root, 'office.html'), path.join(extension, 'office.html'));
await cp(path.join(root, 'generated/office'), path.join(extension, 'generated/office'), { recursive: true });
await cp(path.join(root, 'generated/theme-init.js'), path.join(extension, 'generated/theme-init.js'));
const publicKey = generateKeyPairSync('rsa', { modulusLength: 1024 }).publicKey.export({ type: 'spki', format: 'der' });
const id = [...createHash('sha256').update(publicKey).digest().subarray(0, 16)].map(n => String.fromCharCode(97 + (n >> 4), 97 + (n & 15))).join('');
await writeFile(path.join(extension, 'manifest.json'), JSON.stringify({
  manifest_version: 3, name: 'Office isolated fixture', version: '1.0.0', key: publicKey.toString('base64'),
  permissions: ['storage', 'unlimitedStorage'], content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" }
}));
const child = spawn(binary, [
  '--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-sync', '--disable-component-update',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
  `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--window-size=1440,1000', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = ''; child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-6000); });
let socket, sessionId, sequence = 0;
const pending = new Map(), exceptions = [], network = [];
function command(method, params = {}, attach = true) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timed out: ${method}`)); }, 20000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject: error => { clearTimeout(timer); reject(error); } });
    socket.send(JSON.stringify({ id, method, params, ...(attach && sessionId ? { sessionId } : {}) }));
  });
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function wait(expression, timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await evaluate(`Boolean(document.body) && (${expression})`)) return;
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  throw new Error(`Condition timed out: ${expression}\n${await evaluate("document.body?.innerText.slice(0,3000) || 'No document body'")}`);
}
try {
  let port, wsPath;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try { [port, wsPath] = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).trim().split('\n'); break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  if (!port) throw new Error(`Isolated Chromium did not start: ${stderr}`);
  socket = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('close', () => { for (const item of pending.values()) item.reject(new Error('Isolated browser closed')); pending.clear(); });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const item = pending.get(message.id); pending.delete(message.id);
      if (message.error) item?.reject(new Error(message.error.message)); else item?.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    else if (message.method === 'Network.requestWillBeSent') network.push(message.params.request.url);
  });
  const targets = await command('Target.getTargets', {}, false);
  const page = targets.targetInfos.find(item => item.type === 'page');
  ({ sessionId } = await command('Target.attachToTarget', { targetId: page.targetId, flatten: true }, false));
  await command('Page.enable'); await command('Runtime.enable'); await command('Network.enable');
  await command('Page.navigate', { url: `chrome-extension://${id}/office.html` });
  await wait(`document.body.innerText.includes('实验性表格模块尚未启用')`);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('格式与限制说明')).click()`);
  await wait(`Boolean(document.querySelector('#office-help-panel'))`);
  await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('收起说明')).click()`);
  await wait(`!document.querySelector('#office-help-panel')`);
  await evaluate(`chrome.storage.local.set({logicweaver_installed_dock_modules:['office']})`);
  await wait(`document.body.innerText.includes('从一张表格开始')`);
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
  console.log(JSON.stringify({ ok: true, screenshot, details, narrowLayout, exceptions, externalRequests: network.filter(url => /^https?:/.test(url)) }, null, 2));
} catch (error) {
  console.error(error);
  console.error('Browser exceptions:', exceptions);
  if (socket?.readyState === WebSocket.OPEN && sessionId) {
    try {
      const shot = await command('Page.captureScreenshot', { format: 'png' });
      const failure = path.join(temp, 'office-failure.png');
      await writeFile(failure, Buffer.from(shot.data, 'base64'));
      console.error('Failure screenshot:', failure);
    } catch {}
  }
  process.exitCode = 1;
} finally {
  if (socket?.readyState === WebSocket.OPEN) { await command('Browser.close', {}, false).catch(() => {}); socket.close(); }
  child.kill('SIGTERM');
  for (const item of pending.values()) item.reject(new Error('Isolated browser test finished'));
}
