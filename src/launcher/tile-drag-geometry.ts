export const TILE_DRAG_THRESHOLD = 5;
export const TILE_SWAP_COOLDOWN = 180;
export function inFolderDropCore(rect: DOMRect, x: number, y: number): boolean {
  const innerX = x - rect.left, innerY = y - rect.top;
  return innerX > rect.width * .12 && innerX < rect.width * .88 && innerY > rect.height * .08 && innerY < rect.height * .88;
}
export function inTileSwapCore(rect: DOMRect, x: number, y: number): boolean {
  return Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2)) <= Math.max(rect.width, rect.height) * .55;
}
