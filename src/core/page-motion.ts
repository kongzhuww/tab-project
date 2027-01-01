import type { ObjectDirective } from 'vue';
import { createMotionController } from '../sdk/motion';
import { readExtensionStorage, watchLocalStorageKeys } from './storage-repo';
import { isPageTransitionStyle, type PageTransitionStyle } from './page-transition-style';

const keys = ['pageTransitionEnabled', 'pageTransitionStyle'];
const frames: Record<PageTransitionStyle, Keyframe[]> = {
  fade: [{ opacity: 0.34 }, { opacity: 1 }],
  rise: [{ opacity: 0.5, translate: '0 12px' }, { opacity: 1, translate: '0 0' }],
  slide: [{ opacity: 0.5, translate: '20px 0' }, { opacity: 1, translate: '0 0' }],
  zoom: [{ opacity: 0.5, scale: '0.98' }, { opacity: 1, scale: '1' }],
};

// One controller and storage subscription per document, released with the last surface.
let motion: ReturnType<typeof createMotionController> | undefined;
let enabled = false;
let style: PageTransitionStyle = 'fade';
let surfaces = 0;
let unsubscribe: (() => void) | undefined;

function start() {
  if (typeof window.matchMedia !== 'function') return;
  const owner = motion = createMotionController();
  const changed = new Set<string>();
  function apply(key: string, value: unknown) {
    if (key === 'pageTransitionEnabled') enabled = value !== false;
    else style = isPageTransitionStyle(value) ? value : 'fade';
  }
  unsubscribe = watchLocalStorageKeys(keys, changes => {
    owner.clear();
    for (const key of keys) {
      if (!changes[key]) continue;
      changed.add(key);
      apply(key, changes[key].newValue);
    }
  });
  void readExtensionStorage(keys).then(saved => {
    if (motion !== owner) return;
    for (const key of keys) if (!changed.has(key)) apply(key, saved[key]);
  }).catch(() => { /* A failed read must not override an opt-out. */ });
}

export function previewPageTransition(element: HTMLElement, selection: string): void {
  if (!motion || document.hidden || typeof element.animate !== 'function') return;
  const stop = () => motion?.stop(element);
  // Finish before pointer capture, dragging or hit testing within the incoming view.
  element.addEventListener('pointerdown', stop, true);
  motion.play(element, frames[isPageTransitionStyle(selection) ? selection : 'fade'], {
    onStop: () => element.removeEventListener('pointerdown', stop, true),
  });
}

// The existing host still owns visibility. Never delay navigation, clone DOM or remount views.
export const vPageMotion: ObjectDirective<HTMLElement, boolean | string> = {
  mounted(element, binding) {
    if (++surfaces === 1) start();
    if (enabled && binding.modifiers.appear && binding.value) previewPageTransition(element, style);
  },
  updated(element, { value, oldValue }) {
    if (value === oldValue) return;
    if (enabled && value) previewPageTransition(element, style);
    else motion?.stop(element);
  },
  beforeUnmount(element) {
    motion?.stop(element);
    if (--surfaces) return;
    unsubscribe?.();
    unsubscribe = undefined;
    motion?.dispose();
    motion = undefined;
    enabled = false;
    style = 'fade';
  },
};
