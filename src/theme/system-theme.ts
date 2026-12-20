/** Normalize legacy and unknown appearance themes without affecting startup animations. */
export type SystemTheme = 'light' | 'dark' | 'lonetrail' | 'astra-lunar' | 'astra-starfield';

export function normalizeSystemTheme(value: unknown): SystemTheme {
  if (value === 'astra-lunar' || value === 'astra-starfield') return value;
  if (value === 'lonetrail') return 'lonetrail';
  return value === 'dark' || value === 'endfield' ? 'dark' : 'light';
}

let switchingTo: SystemTheme | undefined;

export function switchTheme(value: unknown) {
  const theme = normalizeSystemTheme(value);
  const root = document.documentElement;
  if ((switchingTo ?? root.dataset.theme) === theme) return;
  switchingTo = theme;
  const apply = () => {
    if (switchingTo !== theme) return;
    root.dataset.theme = theme;
    switchingTo = undefined;
  };
  if (!document.startViewTransition || document.hidden || root.dataset.wallpaperDynamic === "1" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const transition = document.startViewTransition(apply);
  (transition as ViewTransition & { types?: Set<string> }).types?.add("tp-theme");
  void transition.ready.catch(() => {});
}
