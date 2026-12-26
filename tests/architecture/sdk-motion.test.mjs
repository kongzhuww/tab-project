import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { effectScope, nextTick, ref, shallowRef, watch } from 'vue';

async function fixture() {
  const listeners=new Set(),unmounts=[],animations=[];
  const preference={matches:false,addEventListener:(_,fn)=>listeners.add(fn),removeEventListener:(_,fn)=>listeners.delete(fn)};
  const context=vm.createContext({window:{matchMedia:()=>preference},shallowRef,watch,onBeforeUnmount:fn=>unmounts.push(fn)});
  for(const file of ['src/sdk/motion.ts','src/sdk/ui/useContentSwitchMotion.ts']){
    const original=await readFile(new URL('../../'+file,import.meta.url),'utf8');
    const code=stripTypeScriptTypes(original).replace(/^import\s[^;]+?;\s*$/gm,'').replace(/^export /gm,'');
    vm.runInContext(code,context);
  }
  vm.runInContext('globalThis.api={createMotionController,useContentSwitchMotion,MOTION};',context);
  const element=()=>({
    isConnected:true,getBoundingClientRect:()=>({left:100,top:50}),
    animate(frames,options){
      const animation={frames,options,cancelled:false,onfinish:null,oncancel:null,cancel(){this.cancelled=true;this.oncancel?.();}};
      animations.push(animation);return animation;
    },
  });
  return {...context.api,element,listeners,animations,preference,changePreference(value){preference.matches=value;for(const fn of listeners)fn();},unmount(){unmounts.forEach(fn=>fn());}};
}

test('SDK motion unifies short timings and animates only opacity / translation for section entries',async()=>{
  const f=await fixture(),motion=f.createMotionController(),panel=f.element();
  assert.deepEqual([f.MOTION.menuMs,f.MOTION.controlMs,f.MOTION.enterMs,f.MOTION.exitMs],[80,120,180,120]);
  motion.enter(panel,1);
  const animation=f.animations[0];
  assert.equal(animation.options.duration,180);
  assert.equal(animation.frames[0].translate,'6px 0px');
  assert.deepEqual(Object.keys(animation.frames[0]),['opacity','translate']);
  motion.enter(panel,-1);
  assert.equal(animation.cancelled,true);
  assert.equal(f.animations[1].frames[0].translate,'-6px 0px');
  motion.dispose();
  assert.equal(f.listeners.size,0);
});

test('SDK replacement and stale completions cannot clear a newer animation or another element',async()=>{
  const f=await fixture(),motion=f.createMotionController(),a=f.element(),b=f.element();
  let cleanups=0;
  const old=motion.play(a,[{opacity:0},{opacity:1}],{onStop:()=>cleanups++});
  const stale=old.onfinish;
  const current=motion.enter(a);
  const other=motion.enter(b);
  stale();
  assert.equal(current.cancelled,false);
  assert.equal(other.cancelled,false);
  assert.equal(cleanups,1);
  current.onfinish();
  assert.equal(current.cancelled,true);
  assert.equal(other.cancelled,false);
  motion.dispose();
  assert.equal(other.cancelled,true);
});

test('SDK motion respects live reduced-motion settings, disconnected nodes, disposal and skipped cleanup',async()=>{
  const f=await fixture(),motion=f.createMotionController(),panel=f.element();
  const a=motion.enter(panel);
  f.changePreference(true);
  assert.equal(a.cancelled,true);
  assert.equal(motion.enter(panel),null);
  f.changePreference(false);
  panel.isConnected=false;
  let cleanups=0;
  assert.equal(motion.play(panel,[],{onStop:()=>cleanups++}),null);
  panel.isConnected=true;
  assert.equal(motion.settle(panel,{left:100.1,top:50.1},{onStop:()=>cleanups++}),null);
  motion.dispose();
  assert.equal(motion.enter(panel),null);
  assert.equal(cleanups,2);
  assert.equal(f.listeners.size,0);
});

test('Vue content switch skips mount / same-section refresh, replaces rapid switches and stops on drag',async()=>{
  const f=await fixture(),scope=effectScope(),key=ref('a'),dragging=ref(false),refresh=ref(0);
  const hook=scope.run(()=>f.useContentSwitchMotion(()=>key.value,{suspended:()=>dragging.value,direction:(next,prev)=>next>prev?1:-1}));
  hook.panelRef.value=f.element();
  await nextTick();
  refresh.value++;await nextTick();
  key.value='a';await nextTick();
  assert.equal(f.animations.length,0);
  key.value='b';await nextTick();
  assert.equal(f.animations.length,1);
  key.value='c';await nextTick();
  assert.equal(f.animations[0].cancelled,true);
  assert.equal(f.animations.length,2);
  dragging.value=true;
  assert.equal(f.animations[1].cancelled,true);
  key.value='a';await nextTick();
  assert.equal(f.animations.length,2,'switching during drag starts no content animation');
  dragging.value=false;await nextTick();
  assert.equal(f.animations.length,2,'ending drag does not replay an entrance');
  key.value='b';await nextTick();
  hook.stop();
  assert.equal(f.animations[2].cancelled,true);
  f.unmount();scope.stop();
  assert.equal(f.listeners.size,0);
});

test('Vue content switch ignores empty initial identity and cleans pending post-render work on unmount',async()=>{
  const f=await fixture(),scope=effectScope(),key=ref('');
  const hook=scope.run(()=>f.useContentSwitchMotion(()=>key.value));
  hook.panelRef.value=f.element();
  key.value='a';await nextTick();
  assert.equal(f.animations.length,0);
  key.value='b';await nextTick();
  assert.equal(f.animations.length,1);
  key.value='';await nextTick();
  assert.equal(f.animations[0].cancelled,true,'clearing the identity cancels the previous animation without entering an empty view');
  assert.equal(f.animations.length,1);
  key.value='c';await nextTick();
  assert.equal(f.animations.length,1,'loading a new initial identity does not replay');
  key.value='d';
  f.unmount();scope.stop();await nextTick();
  assert.equal(f.animations.length,1);
  assert.equal(f.listeners.size,0);
});
