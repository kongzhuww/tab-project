import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const MASCOT_PATH = fileURLToPath(new URL('../../src/ai-workspace/ClawdMascot.vue', import.meta.url));
const MASCOT_DIR = fileURLToPath(new URL('../../src/ai-workspace', import.meta.url));
const DIALOG_PATH = fileURLToPath(new URL('../../src/ai-workspace/AiWorkspaceDialog.vue', import.meta.url));

let compiled;
let seq = 0;

async function compileMascot() {
  if (compiled) return compiled;
  const sfc = await readFile(MASCOT_PATH, 'utf8');
  const script = sfc.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, 'ClawdMascot.vue must have <script setup lang="ts">');
  const res = await build({
    stdin: { contents: `${script}\nexport const __t = { rootEl, stripEl, hitEl, activeAnimKey, stage, onPointerDown, onPointerMove, endPress };`, resolveDir: MASCOT_DIR, loader: 'ts', sourcefile: 'ClawdMascot.setup.ts' },
    bundle: true, format: 'esm', platform: 'node', write: false,
    plugins: [{
      name: 'mock-vue',
      setup(b) {
        b.onResolve({ filter: /^vue$/ }, () => ({ path: 'vue', namespace: 'm' }));
        b.onLoad({ filter: /^vue$/, namespace: 'm' }, () => ({
          contents: 'export const ref=(v)=>({value:v});export const watch=(s,c)=>globalThis.__mh.w.push({s,c,p:s()});export const onMounted=(f)=>globalThis.__mh.m.push(f);export const onBeforeUnmount=(f)=>globalThis.__mh.u.push(f);',
        }));
      },
    }],
  });
  return (compiled = res.outputFiles[0].text.replace(/\bdefineProps(?:<[\s\S]*?>)?\(\)/g, 'globalThis.__mp'));
}

async function mount(t, { props: init = {}, docHidden = false, reduced = false } = {}) {
  const code = await compileMascot();
  const listeners = new Set();
  const timers = new Map();
  const anims = [];
  let now = 1_000_000, tid = 0;
  const props = { isRunning: false, isThinking: false, hasError: false, hidden: false, ...init };
  const hooks = { m: [], u: [], w: [] };
  const orig = [globalThis.document, globalThis.window, Date.now, globalThis.setTimeout, globalThis.clearTimeout];
  const doc = {
    hidden: docHidden,
    addEventListener: (e, f) => e === 'visibilitychange' && listeners.add(f),
    removeEventListener: (e, f) => e === 'visibilitychange' && listeners.delete(f),
  };
  Object.assign(globalThis, { document: doc, window: { matchMedia: () => ({ matches: reduced }) }, __mp: props, __mh: hooks, setTimeout: (f) => (timers.set(++tid, f), tid), clearTimeout: (id) => timers.delete(id) });
  Date.now = () => now;
  t.after(() => {
    [globalThis.document, globalThis.window, Date.now, globalThis.setTimeout, globalThis.clearTimeout] = orig;
    delete globalThis.__mp;
    delete globalThis.__mh;
  });
  const { __t: s } = await import(`data:text/javascript;base64,${Buffer.from(`${code}\n//${++seq}`).toString('base64')}`);
  const strip = {
    style: { transform: '' },
    animate: () => {
      let resolve;
      const a = { cancelled: false, finished: new Promise((r) => (resolve = r)), cancel() { this.cancelled = true; }, resolve };
      return (anims.push(a), a);
    },
  };
  s.rootEl.value = { style: { setProperty() {} } };
  s.stripEl.value = strip;
  s.hitEl.value = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, width: 50 }) };
  hooks.m.forEach((f) => f());
  return {
    s, strip, timers, listeners,
    active: () => anims.filter((a) => !a.cancelled).length,
    advance: (ms) => { now += ms; },
    setDocHidden(v) { doc.hidden = v; [...listeners].forEach((f) => f()); },
    update(patch) {
      Object.assign(props, patch);
      for (const w of hooks.w) {
        const n = w.s();
        if (Array.isArray(n) ? n.some((v, i) => !Object.is(v, w.p[i])) : !Object.is(n, w.p)) {
          const p = w.p; w.p = n; w.c(n, p);
        }
      }
    },
    unmount: () => hooks.u.forEach((f) => f()),
  };
}

test('visibility pause/resume does not stack and requires both flags visible', async (t) => {
  const h = await mount(t);
  assert.equal(h.active(), 1);
  assert.equal(h.timers.size, 1);
  h.setDocHidden(true);
  assert.equal(h.active(), 0);
  assert.equal(h.timers.size, 0);
  h.setDocHidden(false);
  h.setDocHidden(true);
  h.setDocHidden(false);
  assert.equal(h.active(), 1);
  assert.equal(h.timers.size, 1);
  h.update({ hidden: true });
  h.setDocHidden(true);
  h.setDocHidden(false);
  assert.equal(h.active(), 0);
  h.setDocHidden(true);
  h.update({ hidden: false });
  assert.equal(h.active(), 0);
  h.setDocHidden(false);
  assert.equal(h.active(), 1);
});

test('hidden mount skips start; resume recomputes state, clears drag, ignores late finish, unmounts cleanly', async (t) => {
  const h = await mount(t, { props: { hidden: true, isRunning: true } });
  assert.equal(h.active(), 0);
  assert.equal(h.timers.size, 0);
  h.update({ hidden: false });
  assert.equal(h.s.activeAnimKey.value, 'typing');
  h.update({ hidden: true });
  h.update({ isRunning: false, hasError: false });
  h.advance(1000);
  h.update({ hidden: false });
  assert.equal(h.s.activeAnimKey.value, 'happy');
  h.update({ hidden: true });
  h.advance(35_000);
  h.update({ hidden: false });
  assert.equal(h.s.activeAnimKey.value, 'sleeping');

  h.s.onPointerDown({ button: 0, pointerId: 1, clientX: 10, clientY: 10 });
  h.s.onPointerMove({ pointerId: 1, clientX: 30, clientY: 10 });
  assert.equal(h.s.activeAnimKey.value, 'drag');
  h.setDocHidden(true);
  assert.equal(h.s.stage.press, null);
  assert.equal(h.s.stage.reaction, null);
  h.setDocHidden(false);
  assert.equal(h.s.activeAnimKey.value, 'idle');

  h.s.onPointerDown({ button: 0, pointerId: 2, clientX: 5, clientY: 5 });
  h.s.endPress({ pointerId: 2, clientX: 5, clientY: 5 }, true);
  const poke = h.s.stage.animation;
  h.setDocHidden(true);
  poke.resolve();
  await Promise.resolve();
  assert.equal(h.active(), 0);
  assert.equal(h.timers.size, 0);
  h.unmount();
  assert.equal(h.listeners.size, 0);
  assert.equal(h.active(), 0);
});

test('reduced motion across hide/resume and AiWorkspaceDialog workspaceVisible wiring', async (t) => {
  const h = await mount(t, { reduced: true });
  assert.equal(h.active(), 0);
  assert.match(h.strip.style.transform, /translate\(/);
  h.update({ hidden: true });
  assert.equal(h.timers.size, 0);
  h.update({ hidden: false });
  assert.equal(h.active(), 0);
  assert.equal(h.timers.size, 1);
  const dialog = await readFile(DIALOG_PATH, 'utf8');
  assert.match(dialog, /<CipherRippleCanvas\s+v-if="workspaceVisible\s*&&/);
  assert.match(dialog, /<ClawdMascot[^>]*:hidden="!workspaceVisible\s*\|\|\s*Boolean\(activePanel\)[^"]*byokPendingApproval[^"]*nativePermission[^"]*nativeQueue\.hasItems\.value/);
});
