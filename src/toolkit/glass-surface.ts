export type GlassSurfaceRole = "surface" | "menu" | "drawer" | "modal";

export interface GlassSurfaceOptions {
  /** 表面角色预设：通用卡片 / 浮层菜单 / 侧边抽屉 / 模态窗 */
  role?: GlassSurfaceRole;
  /** 是否处于激活态（直接显示毛玻璃） */
  active?: boolean;
  /** 是否在鼠标悬停时自动激活毛玻璃 */
  hover?: boolean;
  /** 是否使用低透明度（高不透明度）毛玻璃背景 */
  dense?: boolean;
  /** 模糊半径（px），兼容旧调用，液态玻璃由全局设置控制 */
  blur?: number;
  /** 饱和度百分比，兼容旧调用，液态玻璃由全局设置控制 */
  saturate?: number;
  /** 圆角（px 或 CSS 长度），默认 18 */
  radius?: number | string;
}

export interface GlassSurfaceBindings {
  class: string[];
  style: Record<string, string>;
}

export interface HoverGlassController {
  readonly active: boolean;
  onEnter: () => void;
  onLeave: () => void;
  dispose: () => void;
}

function formatCssLength(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "number" ? `${value}px` : value;
}

/**
 * 生成可复用的毛玻璃表面 class 与 CSS 变量绑定，适用于 Vue 模板 `v-bind` 或 `:class`/`:style`。
 */
export function getGlassSurfaceProps(options: GlassSurfaceOptions = {}): GlassSurfaceBindings {
  const classes = ["lw-glass-surface"];
  if (options.role && options.role !== "surface") {
    classes.push(`lw-glass-${options.role}`);
  }
  if (options.hover) classes.push("lw-glass-hover");
  if (options.active) classes.push("is-glass-active");
  if (options.dense) classes.push("lw-glass-dense");

  const style: Record<string, string> = {};
  if (options.blur !== undefined) {
    style["--lw-glass-blur"] = `${options.blur}px`;
  }
  if (options.saturate !== undefined) {
    style["--lw-glass-saturate"] = `${options.saturate}%`;
  }
  const radius = formatCssLength(options.radius);
  if (radius !== undefined) {
    style["--lw-glass-radius"] = radius;
  }

  return { class: classes, style };
}

/**
 * 命令式为任意 DOM 元素挂载毛玻璃表面效果，返回清理函数。
 */
export function applyGlassSurface(
  element: HTMLElement,
  options: GlassSurfaceOptions = {},
): () => void {
  const { class: classes, style } = getGlassSurfaceProps(options);
  for (const cls of classes) {
    element.classList.add(cls);
  }
  const prevValues: Array<[string, string]> = [];
  for (const [prop, value] of Object.entries(style)) {
    prevValues.push([prop, element.style.getPropertyValue(prop)]);
    element.style.setProperty(prop, value);
  }

  return () => {
    for (const cls of classes) {
      element.classList.remove(cls);
    }
    for (const [prop, prev] of prevValues) {
      if (prev) {
        element.style.setProperty(prop, prev);
      } else {
        element.style.removeProperty(prop);
      }
    }
  };
}

/**
 * 创建带防抖延迟收起的悬停毛玻璃状态控制器（框架无关，适用于 Vue 或原生 DOM）。
 */
export function useHoverGlass(
  onChange?: (active: boolean) => void,
  leaveDelayMs = 140,
): HoverGlassController {
  let active = false;
  let leaveTimer: ReturnType<typeof setTimeout> | null = null;

  function setActive(next: boolean): void {
    if (active === next) return;
    active = next;
    onChange?.(next);
  }

  function clearTimer(): void {
    if (leaveTimer !== null) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
  }

  function onEnter(): void {
    clearTimer();
    setActive(true);
  }

  function onLeave(): void {
    clearTimer();
    if (leaveDelayMs <= 0) {
      setActive(false);
      return;
    }
    leaveTimer = setTimeout(() => {
      leaveTimer = null;
      setActive(false);
    }, leaveDelayMs);
  }

  function dispose(): void {
    clearTimer();
  }

  return {
    get active() {
      return active;
    },
    onEnter,
    onLeave,
    dispose,
  };
}
