export function getMoveMenuPosition(anchor: HTMLElement, panel: HTMLElement) {
  const row = anchor.getBoundingClientRect();
  const parent = anchor.closest('.folder-submenu, .move-tree-panel, .folder-menu, .lw-context-menu, .win-popover-menu');
  const edge = parent?.getBoundingClientRect() ?? row;
  const margin = 8;
  const gap = 4;
  const right = edge.right + gap;
  const left = right + panel.offsetWidth <= window.innerWidth - margin
    ? right
    : edge.left - gap - panel.offsetWidth;

  return {
    left: Math.max(margin, Math.min(left, window.innerWidth - panel.offsetWidth - margin)),
    top: Math.max(margin, Math.min(row.top - 6, window.innerHeight - panel.offsetHeight - margin)),
  };
}
