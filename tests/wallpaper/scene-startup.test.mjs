import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from 'esbuild';

const read = path => readFileSync(path, 'utf8');
const compile = path => transformSync(read(path), { loader:'ts', format:'cjs' }).code;

test('only decoded, visible covers qualify and the largest usable one wins', async () => {
  const module = {};
  let sample;
  const bitmap = async file => {
    if (!file.pixel) throw Error('corrupt');
    sample = file.pixel;
    return { width:file.size, height:10, close() {} };
  };
  class Canvas {
    getContext() { return { drawImage() {}, getImageData: () => ({ data:sample }) }; }
  }
  runInNewContext(compile('src/wallpaper/scene.ts'), { module, createImageBitmap:bitmap, OffscreenCanvas:Canvas });
  const { isScene, sceneImage } = module.exports;
  assert.ok(isScene('Scene', 'index.html') && isScene('', 'path/scene.json') && isScene('', 'a.PKG'));
  assert.ok(!isScene('web','index.html'));
  const files = [[255,255,255,255],[0,0,0,0],null].map(pixel => ({ path:'preview.png', file:{size:90,pixel} }));
  await assert.rejects(sceneImage(files), /UNSUPPORTED_WE_SCENE/);
  const good = { size:48, pixel:[0,60,90,255] };
  files.push({ path:'custom.gif', file:good }, { path:'background.png', file:{...good,size:20} });
  assert.equal(await sceneImage(files,'custom.gif'), good);
});

test('first paint skips reduced motion, dismisses on input and has a bounded deadline', () => {
  assert.doesNotMatch(read('src/styles/base.css'), /\.(?:endfield-loader|rhinelab-stage|rhine-scaler)\s*\{[^}]*pointer-events:auto/);
  for (const action of ['click','keydown','timeout','reduce']) {
    const events = {};
    const classes = new Set();
    const classList = { toggle:(k,v)=>v && classes.add(k), remove:k=>classes.delete(k) };
    const window = { matchMedia:()=>({matches:action==='reduce'}), addEventListener:(k,f)=>events[k]=f,
      removeEventListener:()=>{}, setTimeout:(f,ms)=>{ assert.ok(ms<=650); events.timeout=f; } };
    runInNewContext(compile('src/intro/page-init.ts'), { window, clearTimeout(){}, location:{hash:''},
      document:{documentElement:{classList,dataset:{}},body:{classList}}, localStorage:{getItem:()=> '1'}, sessionStorage:{getItem:()=>null} });
    assert.equal(classes.has('is-starting'), action!=='reduce');
    if (action!=='reduce') events[action]();
    assert.ok(!classes.has('is-starting'));
  }
});

test('startup and preview hold a separate confirmation frame before exit and allow immediate skip', async () => {
  const module = {};
  const timers = new Map();
  const root = { classList: { add() {}, remove() {} }, dataset: {} };
  runInNewContext(compile('src/intro/controller.ts'), {
    module, require: () => ({ reactive: value => value, readonly: value => value }),
    localStorage: { getItem: key => key === 'showStartupAnimation' ? '1' : null },
    window: {}, document: { documentElement: root, body: root, getElementById: () => root },
    performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    setTimeout(fn, ms) { timers.set(ms, fn); return ms; }, clearTimeout: ms => timers.delete(ms),
  });
  const { introState, introController, startIntroSequence } = module.exports;
  startIntroSequence();
  for (const style of [null, 'rhinelab', 'endfield', 'astra']) {
    if (style) await introController.playIntro({ style, force: true });
    assert.equal(introState.style, style ?? 'endfield');
    const [init, load, ready, exit] = style ? [500, 1200, 2000, 2600] : [250, 600, 1000, 1250];
    assert.deepEqual([...timers.keys()], [init, load, ready, exit]);
    timers.get(init)();
    timers.get(load)();
    assert.equal(introState.confirmed, false);
    timers.get(ready)();
    assert.equal(introState.confirmed, true);
    assert.equal(introState.finished, false);
    assert.equal(introState.renderedProgress, 100);
    timers.get(exit)();
    assert.equal(introState.finished, true);
    assert.equal(exit + introState.timing.exit, style ? 3000 : 1500);
  }
  await introController.playIntro({ style: 'rhinelab' });
  introController.skip();
  assert.equal(timers.size, 0);
  assert.equal(introState.forced, true);
});

test('dynamic glass caps blur and gates displacement independently of the luminous mask', () => {
  const css = read('src/toolkit/glass-surface.css');
  assert.match(css, /radial-gradient[^;]+radial-gradient[^;]+;\s*mask:[^;]+;\s*mask-composite: exclude/);
  assert.ok(css.includes(':not([data-wallpaper-dynamic="1"][data-lg-save])'));
  const tokens = read('src/design/tokens/surfaces.css');
  assert.ok(tokens.includes('[data-lg-save] { --tp-lg-cap: 10px; }'));
  assert.ok(tokens.includes('blur(min(var(--tp-lg-cap, 36px), var(--tp-lg-blur))) saturate'));
});

const uint = n => new Uint8Array(new Uint32Array([n]).buffer);
function binaryModule(extra = {}) {
  const module = {};
  runInNewContext(compile('src/wallpaper/scene.ts'), { module, TextDecoder, File, ...extra });
  return module.exports;
}
function tex(bytes, compressed = false) {
  return new File(['TEXV0005\0TEXI0001\0', ...[0,0,2,1,2,1,0].map(uint),
    'TEXB0003\0', ...[1,0,1,2,1,+compressed,8,bytes.length].map(uint), bytes], 'test.tex');
}

test('mipmap zero keeps embedded PNG, JPEG and WebP bytes', async () => {
  for (const [type, signature] of [['png','\x89PNG'],['jpeg','\xff\xd8\xff'],['webp','RIFF1234WEBP']]) {
    const bytes = Buffer.from(signature,'latin1');
    const file = await binaryModule().texture(tex(bytes));
    assert.equal(file.type,'image/'+type);
    assert.deepEqual(Buffer.from(await file.arrayBuffer()),bytes);
  }
});

test('raw and overlapping LZ4 RGBA blocks preserve pixels and reject invalid offsets', async () => {
  const pixels = [1,2,3,255,1,2,3,255];
  class Canvas {
    getContext() { return { putImageData: image => assert.deepEqual([...image.data],pixels) }; }
    convertToBlob() { return new Blob(['png']); }
  }
  const {texture,unpackLz4} = binaryModule({OffscreenCanvas:Canvas,ImageData:class {constructor(data){this.data=data;}}});
  for (const file of [tex(Uint8Array.from(pixels)),tex(Uint8Array.of(64,1,2,3,255,4,0),true)])
    assert.equal((await texture(file)).type,'image/png');
  assert.throws(()=>unpackLz4([0,0,0],8));
  assert.throws(()=>unpackLz4([],2**31));
});

test('relative package offsets and scene graph beat larger overlay and preview', async () => {
  const entries = [['scene.json',JSON.stringify({objects:[{name:'Background',image:'models/a.json'}]})],
    ['models/a.json','{"material":"materials/a.json"}'],['materials/a.json','{"passes":[{"textures":["art"]}]}'],
    ['art.png','wall'],['large.png','overlay']];
  let offset = 0;
  const table = entries.flatMap(([name,data])=>{
    const parts = [uint(name.length),name,uint(offset),uint(data.length)];
    offset += data.length;
    return parts;
  });
  const {sceneImage,packageAssets} = binaryModule({
    createImageBitmap:async f=>({width:f.name==='art.png'?2560:4096,height:1440,close(){}}),
    OffscreenCanvas:class {getContext(){return {drawImage(){},getImageData:()=>({data:[1,2,3,255]})};}},
  });
  for (const version of ['PKGV0001','PKGV0002']) {
    const file = new File([uint(8),version,uint(entries.length),...table,...entries.map(e=>e[1])],'scene.pkg');
    const selected = await sceneImage([{path:file.name,file},{path:'preview.png',file:new File(['tiny'],'preview.png')}]);
    assert.equal(await selected.text(),'wall');
    assert.equal(selected.scene.source,'scene-pkg');
    assert.equal(selected.scene.width,2560);
    await assert.rejects(packageAssets(file.slice(0,15)));
  }
});

test('framing is clamped and mirrored for first paint',()=>{
  const module = {};
  let cache;
  runInNewContext(compile('src/theme/frame.ts'),{module,document:{documentElement:{style:{setProperty(){}}}},
    localStorage:{getItem:()=>cache,setItem:(k,v)=>{assert.equal(k,'sceneFrame');cache=v;}}});
  module.exports.applyFrame({fit:'contain',scale:400,x:-1,y:Infinity},true);
  assert.equal(JSON.stringify(module.exports.cachedFrame()),'{"fit":"contain","scale":200,"x":0,"y":50}');
  assert.equal(module.exports.normalizeFrame({fit:'bad',scale:1}).scale,50);
  assert.match(read('src/services/sync-schema.ts'),/"sceneFrame"/);
});

test('SDF neutral interior, opposite edges and clamped dispersion scales',()=>{
  const module = {}, nodes = [];
  const document = {documentElement:{hasAttribute:()=>true,toggleAttribute(){},style:{setProperty(){}}},
    createElement:()=>({getContext:()=>({putImageData(){}}),toDataURL:()=>''}),
    createElementNS:(_,tag)=>{
      const el={tag,style:{},append(){},addEventListener(){},setAttribute(k,v){this[k]=v;}};
      nodes.push(el);return el;
    },body:{append(){}}};
  runInNewContext(compile('src/theme/liquid-glass.ts'),{module,document,Image:class {decode(){return Promise.resolve();}},ImageData:class {}});
  const {applyGlass,lensMap} = module.exports;
  const data = lensMap();
  assert.equal(data[4*(64*128+64)],128);
  assert.ok(data[4*64*128]>128 && data[4*(64*128+127)]<128);
  applyGlass({refraction:true,highlight:200},false);
  const scales=()=>nodes.filter(n=>n.tag==='feDisplacementMap').map(n=>+n.scale);
  assert.equal(new Set(scales()).size,3);
  assert.equal(scales()[1],24);
  applyGlass({highlight:-1},false);
  assert.deepEqual(scales(),[0,0,0]);
});

test('Vue mount hands off the fallback timer, timeout removes orphan loader',()=>{
  for(const mounted of [false,true]){
    const events={};
    let timer,removed=false;
    const classList={toggle(){},remove(){}};
    const window={addEventListener:(k,f)=>events[k]=f,removeEventListener(){},setTimeout:f=>{timer=f;return 1;}};
    runInNewContext(compile('src/intro/page-init.ts'),{window,clearTimeout:()=>timer=null,location:{hash:''},
      document:{documentElement:{classList,dataset:{}},body:{classList},getElementById:()=>({remove:()=>removed=true})},
      localStorage:{getItem:()=> '1'},sessionStorage:{getItem:()=>null}});
    if(mounted) events['logicweaver:intro-mounted']();
    timer?.();
    assert.equal(removed,!mounted);
  }
});

test('framing releases video and scene URLs on replacement, stale completion and teardown', async () => {
  const source = read('src/settings/SceneFrame.vue');
  const setup = source.slice(source.indexOf('watch(()'), source.indexOf('function dimensions'));
  const url = { value: '' }, revoked = [];
  let change, dispose, finish;
  runInNewContext(transformSync(setup, {loader:'ts'}).code, {
    watch: (_, fn) => change = value => fn(value, null, cb => { dispose = cb; }),
    AbortController, url, resolution: {}, URL: { revokeObjectURL: u => revoked.push(u) },
    WallpaperService: {
      createActiveVideoPreviewUrl: async () => 'blob:video',
      createLibraryPreviewUrl: key => key || new Promise(resolve => { finish = resolve; })
    }
  });
  await change({type:'video'});
  assert.equal(url.value, 'blob:video');
  dispose();
  const pending = change({type:'db'});
  dispose();
  await change({type:'db', storageKey:'blob:scene'});
  finish('blob:late');
  await pending;
  assert.equal(url.value, 'blob:scene');
  dispose();
  assert.deepEqual(revoked, ['blob:video','blob:late','blob:scene']);
  assert.match(source, /<video[^>]+autoplay muted loop playsinline/);
  assert.match(read('src/styles/hero.css'), /video,\s*\.hero-background-media img\.scene-frame-image\s*\{[^}]*--scene-position[^}]*--scene-scale/);
});

test('Orbital surfaces exclude both optics and yield their stage to imported wallpapers', () => {
  const css = read('src/toolkit/glass-surface.css');
  for (const flag of ['data-lg-rim','data-lg-refract'])
    assert.ok(css.includes('[' + flag + ']:not([data-theme^="astra-"])'));
  const stage = read('src/theme/packs/astra/stage.css');
  assert.match(stage, /:not\(:has\(#hero-background-media/);
  assert.match(stage, /prefers-reduced-motion: no-preference/);
  const stageMarkup = read('src/theme/packs/astra/OrbitalStage.vue');
  for (const [, name] of stage.matchAll(/stage\/([\w-]+)\.svg/g)) {
    assert.ok(stageMarkup.includes('class="' + name + '"'));
    assert.match(read('src/theme/packs/astra/stage/' + name + '.svg'), /<svg/);
  }
});
