// Real Chromium bookmark IPC in a disposable profile. No network, personal profile or cloud data.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launchIsolatedChromium } from './lib/isolated-chromium.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const count = Number(process.argv[2] || 2000);
assert.ok(Number.isInteger(count) && count >= 10 && count <= 20000);
const bundle = await build({ entryPoints: ['src/services/webdav-bookmarks.ts'], absWorkingDir: rootDir,
  bundle: true, write: false, format: 'esm', platform: 'browser' });
const books = await build({ entryPoints: ['src/bookmarks/bookmark-books.ts'], absWorkingDir: rootDir,
  bundle: true, write: false, format: 'esm', platform: 'browser' });
const browser = await launchIsolatedChromium({
  binary: process.env.OFFICE_CHROMIUM_BIN, rootDir, timeoutMs: 120000, permissions: ['storage', 'bookmarks'],
  extraFiles: { 'bench.html': '<!doctype html><body></body>', 'sync.js': bundle.outputFiles[0].text, 'books.js': books.outputFiles[0].text }
});
const { command, evaluate, wait, id } = browser;
try {
  await command('Page.navigate', { url: `chrome-extension://${id}/bench.html` });
  await wait(`location.pathname === '/bench.html' && !!chrome.bookmarks`);
  const rows = await evaluate(`(async () => {
    const {syncBrowserBookmarks} = await import(chrome.runtime.getURL('sync.js'));
    const api = chrome.bookmarks;
    const root = 'bookmarks-bar', path = ['Bench'];
    const folder = { root, path, title:'Bench' };
    const links = Array.from({length:${count}}, (_,i)=>({root,path,title:'Item '+i,url:'https://example.test/'+i}));
    const data = {kind:'tab-project-browser-bookmarks-v1', ordered:true, entries:[folder,...links]};
    const io = {fetchAndDecodeFile:async()=>({ok:true, encrypted:true, data})};
    const rows=[];
    async function run(name) {
      const start = performance.now();
      const res = await syncBrowserBookmarks('https://dav.example.test/a.json','','offline-fixture','download',io,async()=>{await chrome.storage.local.get('flag')},true);
      const ms = Math.round((performance.now()-start)*10)/10;
      const group = (await api.getTree())[0].children[0].children.find(n=>n.title==='Bench');
      if (group.children.length !== links.length || group.children.some((n,i)=>n.url!==data.entries[i+1].url || n.title!==data.entries[i+1].title)) throw Error('Order mismatch: '+name);
      rows.push({name,ms,created:res.downloaded,moved:res.moved,archived:res.archived});
      return group;
    }
    const group = await run('fresh');
    await run('unchanged');
    await api.create({parentId:group.id,index:0,title:'Only here',url:'https://extra.test/'});
    await run('extra-at-start');
    data.entries = [folder,...links.slice(1),links[0]];
    await run('rotate-one');
    data.entries = [folder,...links.slice().reverse()];
    await run('reverse');
    return rows;
  })()`);
  console.table(rows);
  assert.equal(rows[1].created + rows[1].moved + rows[1].archived, 0);
  assert.equal(rows[2].archived, 1);
  assert.equal(rows[2].moved, 0);
  assert.equal(rows[3].moved, 1);
  const bookResult = await evaluate(`(async () => {
    const lib = await import(chrome.runtime.getURL('books.js'));
    const count = Math.min(300, ${count});
    const folders = Array.from({length:count}, (_,i)=>({id:'local'+i,title:'Book '+i,path:'书签栏 / Bench / Book '+i,
      items:Array.from({length:5},(_,j)=>({id:'site'+i+'-'+j,url:'https://example.test/'+i+'/'+j,title:'Site '+j}))}));
    const records = folders.map(f=>({...f,id:'sync-book:'+f.id,updatedAt:1,items:f.items.map(item=>({...item,id:'sync-item:'+item.id,note:'memo'}))}));
    lib.bookmarkBooksState.value={bookIds:records.map(b=>b.id),bookPaths:records.map(b=>b.path),notes:{},slots:{},images:{},books:Object.fromEntries(records.map(b=>[b.id,b]))};
    let writes=0;
    const orig=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k==='bookmarkBooksV1')writes++;return orig.call(this,k,v)};
    const start=performance.now();
    lib.syncBoardBooks(folders);
    const saved=(await chrome.storage.local.get('bookmarkBooksV1')).bookmarkBooksV1;
    if(!folders.every(f=>saved.books[f.id]?.items[4]?.note==='memo'))throw new Error('Book restore failed');
    return {books:count,links:count*5,writes,ms:Math.round((performance.now()-start)*10)/10};
  })()`);
  console.log(bookResult);
  assert.equal(bookResult.writes, 1);
} finally { await browser.close({ removeTemp:true }); }
