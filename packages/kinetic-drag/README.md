# kinetic-drag

Zero-dependency Pointer Events 2D grid FLIP drag-and-drop engine with hysteresis deadzone, swap cooldown, and folder-center drop geometry.

## Features

- **Pure Geometry Primitives**: `TILE_DRAG_THRESHOLD` (`5px`), `TILE_SWAP_COOLDOWN` (`180ms`), `inFolderDropCore` (25%–75% inner zone), `inTileSwapCore` (55% center radius), and `hysteresisShouldSwap` (`16px` deadzone).
- **FLIP Reorder Animations**: Uses Web Animations API (`Element.animate`) with automatic `prefers-reduced-motion` detection.
- **No HTML5 Drag Ghosts**: Built on Pointer Events with cloned ghost tracking, damped `requestAnimationFrame` interpolation, and click-suppression after drag end.
- **Framework-Agnostic & Configurable**: Customize selectors, dataset keys, cooldowns, and callbacks (`onReorder`, `onMoveToFolder`, `onStackItems`).

## Installation

```bash
npm install kinetic-drag
```

## Quick Start

```ts
import {
  createKineticDragEngine,
  inFolderDropCore,
  inTileSwapCore,
} from "kinetic-drag";

const drag = createKineticDragEngine({
  itemSelector: ".tile-item",
  folderSelector: ".tile-folder",
  containerSelector: ".tile-grid",
  itemIdDatasetKey: "tileId",
  folderIdDatasetKey: "folderId",
});
```

## License

MIT © 2026 kongzhuww
