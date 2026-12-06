/**
 * LogicWeaver 通用前端工具库（UI 动效、视觉表面、交互辅助等可复用方法）
 */
export {
  getGlassSurfaceProps,
  applyGlassSurface,
  useHoverGlass,
  type GlassSurfaceRole,
  type GlassSurfaceOptions,
  type GlassSurfaceBindings,
  type HoverGlassController,
} from "./glass-surface";

export {
  canScrollVertically,
  canScrollHorizontally,
  computeScrollStep,
  decideNestedWheelTarget,
  attachNestedWheelScroll,
  type NestedScrollPriority,
  type ScrollMetrics,
  type NestedWheelScrollOptions,
} from "./nested-wheel-scroll";
