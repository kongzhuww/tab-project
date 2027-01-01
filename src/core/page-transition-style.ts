export const PAGE_TRANSITION_STYLES = ['fade', 'rise', 'slide', 'zoom'] as const;
export type PageTransitionStyle = typeof PAGE_TRANSITION_STYLES[number];

export function isPageTransitionStyle(value: unknown): value is PageTransitionStyle {
  return PAGE_TRANSITION_STYLES.some(style => style === value);
}
