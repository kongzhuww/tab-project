import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { ref, shallowRef, watch } from 'vue';
import { TILE_DRAG_THRESHOLD, TILE_SWAP_COOLDOWN, inFolderDropCore, inTileSwapCore } from '../../src/launcher/tile-drag-geometry.ts';

async function fixture() {
  const listeners = new Map(), frames = new Map(), unmounts = [], commits = [];
  let nextFrame = 0, enabled = true, hits = 0, publications = 0;
  let open = false, hit = null, pendingCommit = null;
  const a = { id:'a', parentId:'root', kind:'link' };
  const b = { id:'b', parentId:'root', kind:'link' };
  const c = { id:'c', parentId:'root', kind:'link' };
  const folder = { id:'folder', parentId:'root', kind:'folder' };
  const groups = { root:[a,b,c,folder], other:[], book:[] };
  const rect = {left:0,top:0,right:68,bottom:76,width:68,height:76};
  const element = { getBoundingClientRect:()=>rect, setPointerCapture(){}, releasePointerCapture(){}, closest(){return null;}, querySelectorAll(){return [];} };
  hit = {parentId:'root',item:a,element};
  const context = vm.createContext({
    ref, shallowRef, onBeforeUnmount:fn=>unmounts.push(fn),
    TILE_DRAG_THRESHOLD,TILE_SWAP_COOLDOWN,inFolderDropCore,inTileSwapCore,
    requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},
    cancelAnimationFrame:id=>frames.delete(id),
    window:{ addEventListener:(type,fn)=>listeners.set(type,fn), removeEventListener:type=>listeners.delete(type) },
    document:{hidden:false,addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)},
  });
  const original=await readFile(new URL('../../src/launcher/useLauncherPointerDrag.ts',import.meta.url),'utf8');
  const code=stripTypeScriptTypes(original).replace(/^import\s[^;]+?;\s*$/gm,'').replace(/^export /gm,'');
  vm.runInContext(code+'\nglobalThis.create=useLauncherPointerDrag;',context);
  const drag=context.create({
    enabled:()=>enabled,parentOf:item=>item.parentId,items:id=>groups[id]||[],isFolder:item=>item.kind==='folder',
    accepts:(_,id)=>id!=='blocked',hit:()=>{hits++;return hit;},hasOpenedContainer:()=>open,isOpenedContainer:id=>open&&id==='book',
    commit:async(...args)=>{commits.push(args);await pendingCommit;},
  });
  const stop=watch(drag.ghost,()=>publications++,{flush:'sync'});
  const ghostNode={style:{translate:''}};
  drag.setGhostElement(ghostNode);
  const point=(x=34,y=38,id=1)=>({pointerId:id,clientX:x,clientY:y,button:0,isPrimary:true,currentTarget:element,preventDefault(){}});
  const flush=()=>{const batch=[...frames.values()];frames.clear();for(const fn of batch)fn();};
  const start=(item=a)=>drag.start(item,point());
  const move=(x,y)=>listeners.get('pointermove')?.(point(x,y));
  const finish=(x,y)=>listeners.get('pointerup')?.(point(x,y));
  return {drag,a,b,c,folder,element,groups,ghostNode,start,move,finish,flush,frames,listeners,commits,
    setHit:value=>{hit=value;},setOpen:value=>{open=value;},setEnabled:value=>{enabled=value;},setPending:value=>{pendingCommit=value;},
    hits:()=>hits,publications:()=>publications,
    dispose(){unmounts.forEach(fn=>fn());stop();},
  };
}

test('repo tile high-frequency motion publishes one ghost and performs one hit test per frame',async()=>{
  const f=await fixture();f.start();
  for(let i=0;i<100;i++)f.move(44+i*.01,38);
  const first=f.drag.ghost.value;
  assert.equal(f.publications(),1);
  assert.equal(f.hits(),0);
  assert.equal(f.frames.size,1);
  f.flush();
  assert.equal(f.hits(),1);
  assert.ok(Math.abs(parseFloat(f.ghostNode.style.translate)-10.99)<0.001);
  f.move(49,40);f.flush();
  assert.equal(f.drag.ghost.value,first,'pointer coordinates never replace the reactive ghost descriptor');
  assert.equal(f.publications(),1);
  assert.equal(f.ghostNode.style.translate,'15px 2px');
  const rebound={style:{translate:''}};
  f.drag.setGhostElement(rebound);
  assert.equal(rebound.style.translate,'15px 2px','a Vue ref refresh preserves the latest pointer position');
  assert.equal(Object.keys(f.drag.previews.value).length,0);
  f.dispose();
});

test('repo tile live reorder does not persist until release and retains preview while saving',async()=>{
  const f=await fixture();f.start();
  f.setHit({parentId:'root',item:f.b,element:f.element});
  f.move(44,38);f.flush();
  assert.deepEqual(Array.from(f.drag.previews.value.root,x=>x.id),['b','a','c','folder']);
  assert.equal(f.commits.length,0);
  let resolve;f.setPending(new Promise(r=>{resolve=r;}));
  const done=f.finish(44,38);
  assert.equal(f.drag.ghost.value,null);
  assert.deepEqual(Array.from(f.drag.previews.value.root,x=>x.id),['b','a','c','folder']);
  assert.equal(f.commits.length,1);
  assert.equal(f.commits[0][1],'root');
  assert.equal(f.commits[0][2],'c');
  resolve();await done;
  assert.equal(Object.keys(f.drag.previews.value).length,0);
  assert.equal(f.listeners.size,0);
  f.dispose();
});

test('repo tile release before the first scheduled frame still commits the real target once',async()=>{
  const f=await fixture();f.start();
  f.setHit({parentId:'root',item:f.b,element:f.element});
  f.move(44,38);
  assert.equal(f.hits(),0);
  await f.finish(44,38);f.flush();
  assert.equal(f.hits(),1);
  assert.equal(f.commits.length,1);
  assert.equal(f.commits[0][2],'c');
  assert.equal(f.frames.size,0);
  f.dispose();
});

test('repo tile release synchronously rechecks outside or invalid targets and cancels queued frames',async()=>{
  for(const target of [null,'blocked']){
    const f=await fixture();f.start();
    f.setHit({parentId:'root',item:f.b,element:f.element});
    f.move(44,38);f.flush();
    f.move(46,38);
    f.setHit(target?{parentId:target,container:true,element:f.element}:null);
    await f.finish(600,600);f.flush();
    assert.equal(f.commits.length,0);
    assert.equal(f.drag.ghost.value,null);
    assert.equal(f.frames.size,0);
    assert.equal(f.listeners.size,0);
    f.dispose();
  }
});

test('repo tile cross-folder targets preserve the opened-dialog policy and commit only on release',async()=>{
  const f=await fixture();f.start();f.setOpen(true);
  f.setHit({parentId:'other',openedDialog:true,element:f.element});
  f.move(44,38);f.flush();
  assert.equal(f.drag.overFolder.value,'other');
  assert.equal(f.commits.length,0);
  await f.finish(44,38);
  assert.equal(f.commits.length,1);
  assert.equal(f.commits[0][1],'other');
  f.dispose();
});

test('repo tile book slot highlight stays referentially stable and drop keeps its exact slot',async()=>{
  const f=await fixture();f.start();
  f.setHit({parentId:'book',openedDialog:true,bookSlot:3,element:f.element});
  f.move(44,38);f.flush();
  const slot=f.drag.overBookSlot.value;
  f.move(45,38);f.flush();
  assert.equal(f.drag.overBookSlot.value,slot,'same book slot must not cause another parent update');
  await f.finish(45,38);
  assert.equal(f.commits[0][4],3);
  f.dispose();
});

test('repo tile click threshold, unrelated pointers, cancellation and disabled writes stay safe',async()=>{
  const f=await fixture();f.start();f.move(35,38);f.flush();
  assert.equal(f.drag.ghost.value,null);
  assert.equal(f.hits(),0);
  f.listeners.get('pointermove')({pointerId:2,clientX:80,clientY:40});
  assert.equal(f.frames.size,0);
  f.move(44,38);
  f.setEnabled(false);f.flush();
  assert.equal(f.drag.ghost.value,null);
  assert.equal(f.listeners.size,0);
  assert.equal(f.commits.length,0);
  f.dispose();
});

test('repo tile unmount and Escape discard scheduled motion without a late hit test',async()=>{
  for(const method of ['escape','unmount']){
    const f=await fixture();f.start();f.move(44,38);
    if(method==='escape') f.listeners.get('keydown')({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});
    else f.dispose();
    f.flush();
    assert.equal(f.hits(),0);
    assert.equal(f.drag.ghost.value,null);
    assert.equal(f.listeners.size,0);
    assert.equal(f.frames.size,0);
    if(method==='escape')f.dispose();
  }
});
