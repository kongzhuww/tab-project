/**
 * kinetic-drag — Zero-dependency 2D grid Pointer Events FLIP drag engine & tile hit geometry.
 */

export const TILE_DRAG_THRESHOLD = 5;
export const TILE_SWAP_COOLDOWN = 180;
export const DEFAULT_HYSTERESIS_PX = 16;

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/** Returns true when pointer (x, y) lies inside the inner 25%–75% core of a folder tile. */
export function inFolderDropCore(rect: RectLike, x: number, y: number): boolean {
  const innerX = x - rect.left;
  const innerY = y - rect.top;
  return (
    innerX > rect.width * 0.25 &&
    innerX < rect.width * 0.75 &&
    innerY > rect.height * 0.25 &&
    innerY < rect.height * 0.75
  );
}

/** Returns true when pointer (x, y) is within 55% radius of a tile center for swap ordering. */
export function inTileSwapCore(rect: RectLike, x: number, y: number): boolean {
  return (
    Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2)) <=
    Math.max(rect.width, rect.height) * 0.55
  );
}

/** Hysteresis guard to prevent rapid back-and-forth flicker between adjacent grid tiles. */
export function hysteresisShouldSwap(
  bestCandidateDistance: number,
  currentTileDistance: number,
  hysteresisPx = DEFAULT_HYSTERESIS_PX
): boolean {
  return bestCandidateDistance < currentTileDistance - hysteresisPx;
}

export interface KineticDragOptions {
  /** Selector matching draggable item tiles (default: '.kd-item'). */
  itemSelector?: string;
  /** Selector matching folder tiles (default: '.kd-folder'). */
  folderSelector?: string;
  /** Selector matching grid drop containers (default: '.kd-container'). */
  containerSelector?: string;
  /** Selector matching empty placeholder nodes ignored by FLIP (default: '.kd-empty'). */
  emptySelector?: string;
  /** Class applied to floating cloned ghost element (default: 'kd-ghost'). */
  ghostClass?: string;
  /** Class applied to original element while dragging (default: 'kd-placeholder'). */
  placeholderClass?: string;
  /** Class applied to document.body while drag is active (default: 'kd-active'). */
  activeBodyClass?: string;
  /** Class applied to folder tile hovered for drop (default: 'kd-folder-drop-active'). */
  folderDropClass?: string;
  /** Class applied to item tile hovered for center merge (default: 'kd-merge-target'). */
  mergeTargetClass?: string;
  /** Data attribute holding item id (default: 'kdId'). */
  itemIdDatasetKey?: string;
  /** Data attribute holding folder id/name (default: 'kdFolder'). */
  folderIdDatasetKey?: string;
  /** Minimum pixel distance advantage before swapping adjacent items (default: 16). */
  hysteresisPx?: number;
  /** Minimum ms between consecutive swap animations (default: 70). */
  swapCooldownMs?: number;
  /** FLIP animation duration in ms (default: 115). */
  flipDurationMs?: number;
  /** Click suppression duration after drag ends in ms (default: 450). */
  clickSuppressMs?: number;
  /** Center ratio threshold for merging two items into a folder (default: 0.24). */
  centerMergeRatio?: number;
  /** Linear interpolation damping factor in paint loop (default: 0.92). */
  damping?: number;
}

export interface KineticDragSession {
  card: HTMLElement;
  isFolder: boolean;
  itemId: string | number | null;
  groupName: string | null;
  sourceList: HTMLElement | null;
  sourceNext: Node | null;
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  started: boolean;
  reducedMotion: boolean;
  ghost: HTMLElement | null;
  reference: Node | null;
  targetContainer: HTMLElement | null;
  folderTarget: string | null;
  folderDropElement: HTMLElement | null;
  mergeTarget: HTMLElement | null;
  raf: number;
  previewRaf: number;
  _lastSwapTime?: number;
  cleanup?: () => void;
}

export type DragEntityDesc = { kind: "folder" | "link"; id?: string | number | null; group?: string | null };

export interface KineticDragCallbacks {
  onMoveToFolder?: (itemId: string | number, folderName: string) => Promise<void> | void;
  onStackItems?: (sourceId: string | number, targetId: string | number) => Promise<void> | void;
  onReorder?: (
    source: DragEntityDesc,
    target: DragEntityDesc,
    position: "before" | "after"
  ) => Promise<void> | void;
}

type ResolvedOptions = Required<KineticDragOptions>;

const DEFAULT_OPTIONS: ResolvedOptions = {
  itemSelector: ".kd-item",
  folderSelector: ".kd-folder",
  containerSelector: ".kd-container",
  emptySelector: ".kd-empty",
  ghostClass: "kd-ghost",
  placeholderClass: "kd-placeholder",
  activeBodyClass: "kd-active",
  folderDropClass: "kd-folder-drop-active",
  mergeTargetClass: "kd-merge-target",
  itemIdDatasetKey: "kdId",
  folderIdDatasetKey: "kdFolder",
  hysteresisPx: DEFAULT_HYSTERESIS_PX,
  swapCooldownMs: 70,
  flipDurationMs: 115,
  clickSuppressMs: 450,
  centerMergeRatio: 0.24,
  damping: 0.92,
};

export class KineticDragEngine {
  private readonly opts: ResolvedOptions;
  private currentSession: KineticDragSession | null = null;
  private suppressClickUntil = 0;

  constructor(options?: KineticDragOptions) {
    this.opts = { ...DEFAULT_OPTIONS, ...options };
  }

  public setCurrentSession(session: KineticDragSession | null): void {
    this.currentSession = session;
  }

  public getCurrentSession(): KineticDragSession | null {
    return this.currentSession;
  }

  public shouldSuppressClick(nowMs = Date.now()): boolean {
    return nowMs < this.suppressClickUntil;
  }

  private matchesAny(el: Element, selector: string): boolean {
    return Boolean(selector && el.matches?.(selector));
  }

  public animateFlip(container: HTMLElement | null, mutator: () => void): void {
    if (!container || !mutator) return;
    const items = [...container.children].filter(
      (el): el is HTMLElement =>
        el.nodeType === 1 &&
        !el.classList.contains(this.opts.ghostClass) &&
        !el.classList.contains(this.opts.placeholderClass) &&
        !this.matchesAny(el, this.opts.emptySelector)
    );

    const before = new Map<HTMLElement, DOMRect>(items.map((el) => [el, el.getBoundingClientRect()]));
    mutator();

    const reduceMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (reduceMotion) return;

    items.forEach((el) => {
      if (!el.isConnected) return;
      const first = before.get(el);
      if (!first) return;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      el.getAnimations?.()
        .filter((a: Animation) => a.id === "kd-flip")
        .forEach((a: Animation) => a.cancel());

      if (typeof el.animate === "function") {
        const animation = el.animate(
          [{ transform: `translate3d(${dx}px,${dy}px,0)` }, { transform: "translate3d(0,0,0)" }],
          { duration: this.opts.flipDurationMs, easing: "cubic-bezier(.16,.94,.2,1)" }
        );
        animation.id = "kd-flip";
      }
    });
  }

  public placePreview(session: KineticDragSession, clientX: number, clientY: number): void {
    if (!session?.started || this.currentSession !== session) return;

    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (session._lastSwapTime && now - session._lastSwapTime < this.opts.swapCooldownMs) return;

    const pointed = document.elementsFromPoint(clientX, clientY);
    const container = (pointed.find((node) => this.matchesAny(node, this.opts.containerSelector)) ||
      session.card.parentElement) as HTMLElement | null;

    if (!container) return;
    this.clearFolderDrop(session);

    const allCards = [...container.children].filter(
      (el): el is HTMLElement =>
        el.nodeType === 1 &&
        el !== session.card &&
        !el.classList.contains(this.opts.ghostClass) &&
        !this.matchesAny(el, this.opts.emptySelector) &&
        (this.matchesAny(el, this.opts.itemSelector) || this.matchesAny(el, this.opts.folderSelector))
    );

    if (!allCards.length) {
      if (session.card.parentElement !== container) {
        this.animateFlip(container, () => container.appendChild(session.card));
        session.reference = null;
        session.targetContainer = container;
        session._lastSwapTime = now;
      }
      return;
    }

    let bestCard: HTMLElement | null = null;
    let bestDist = Infinity;
    let bestRect: DOMRect | null = null;

    for (const card of allCards) {
      const r = card.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestCard = card;
        bestRect = r;
      }
    }

    if (!bestCard || !bestRect) return;

    // 1. Drop item onto an existing folder tile
    if (!session.isFolder && this.matchesAny(bestCard, this.opts.folderSelector)) {
      const inBounds =
        clientX >= bestRect.left &&
        clientX <= bestRect.right &&
        clientY >= bestRect.top &&
        clientY <= bestRect.bottom;
      if (inBounds) {
        this.clearMergeTargets();
        session.mergeTarget = null;
        if (session.folderDropElement !== bestCard) {
          session.folderDropElement?.classList.remove(this.opts.folderDropClass);
          session.folderDropElement = bestCard;
          session.folderTarget = bestCard.dataset[this.opts.folderIdDatasetKey] || null;
          bestCard.classList.add(this.opts.folderDropClass);
        }
        return;
      }
    }

    // 2. Center merge between two item tiles
    if (
      !session.isFolder &&
      !session.folderTarget &&
      this.matchesAny(bestCard, this.opts.itemSelector) &&
      bestDist < Math.min(bestRect.width, bestRect.height) * this.opts.centerMergeRatio
    ) {
      bestCard.classList.add(this.opts.mergeTargetClass);
      session.mergeTarget = bestCard;
      return;
    }
    this.clearMergeTargets();
    session.mergeTarget = null;

    // 3. Cross-container insert
    if (session.card.parentElement !== container) {
      const isTargetAfter = clientX > bestRect.left + bestRect.width * 0.5;
      const reference = isTargetAfter ? bestCard.nextElementSibling : bestCard;
      session._lastSwapTime = now;
      this.animateFlip(container, () => {
        if (reference) container.insertBefore(session.card, reference);
        else container.appendChild(session.card);
      });
      session.reference = reference;
      session.targetContainer = container;
      return;
    }

    // 4. Same-container hysteresis deadzone reorder
    const pRect = session.card.getBoundingClientRect();
    const pDist = Math.hypot(
      clientX - (pRect.left + pRect.width / 2),
      clientY - (pRect.top + pRect.height / 2)
    );
    if (!hysteresisShouldSwap(bestDist, pDist, this.opts.hysteresisPx)) return;

    const isTargetAfter = Boolean(
      session.card.compareDocumentPosition(bestCard) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    const reference = isTargetAfter ? bestCard.nextElementSibling : bestCard;
    const alreadyPlaced = reference
      ? session.card.nextElementSibling === reference
      : session.card === container.lastElementChild;
    if (alreadyPlaced) return;

    session._lastSwapTime = now;
    this.animateFlip(container, () => {
      if (reference) container.insertBefore(session.card, reference);
      else container.appendChild(session.card);
    });
    session.reference = reference;
    session.targetContainer = container;
  }

  private clearMergeTargets(): void {
    if (typeof document === "undefined") return;
    document
      .querySelectorAll(`.${this.opts.mergeTargetClass}`)
      .forEach((el) => el.classList.remove(this.opts.mergeTargetClass));
  }

  public clearFolderDrop(session?: KineticDragSession | null): void {
    session?.folderDropElement?.classList.remove(this.opts.folderDropClass);
    if (typeof document !== "undefined") {
      document
        .querySelectorAll(`.${this.opts.folderDropClass}`)
        .forEach((el) => el.classList.remove(this.opts.folderDropClass));
    }
    if (session) {
      session.folderDropElement = null;
      session.folderTarget = null;
    }
  }

  public beginDrag(session: KineticDragSession): void {
    if (session.started || this.currentSession !== session) return;
    session.started = true;
    session.reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const rect = session.card.getBoundingClientRect();
    session.offsetX = session.startX - rect.left;
    session.offsetY = session.startY - rect.top;
    session.x = rect.left;
    session.y = rect.top;
    session.targetX = rect.left;
    session.targetY = rect.top;

    const ghost = session.card.cloneNode(true) as HTMLElement;
    session.ghost = ghost;
    ghost.className = `${session.card.className} ${this.opts.ghostClass}`.trim();
    ghost.removeAttribute("tabindex");
    ghost.removeAttribute("title");
    ghost.setAttribute("aria-hidden", "true");
    ghost.querySelectorAll("button,input,a,[tabindex]").forEach((node) => node.setAttribute("tabindex", "-1"));
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;

    session.card.classList.add(this.opts.placeholderClass);
    document.body.appendChild(ghost);
    document.body.classList.add(this.opts.activeBodyClass);
    this.paintLoop(session);
  }

  private paintLoop(session: KineticDragSession): void {
    if (this.currentSession !== session || !session.started || !session.ghost) return;
    const factor = session.reducedMotion ? 1 : this.opts.damping;
    session.x += (session.targetX - session.x) * factor;
    session.y += (session.targetY - session.y) * factor;
    session.ghost.style.transform = `translate3d(${session.x}px,${session.y}px,0) scale(1.02)`;
    session.raf = requestAnimationFrame(() => this.paintLoop(session));
  }

  public finishDrag(
    session: KineticDragSession | null,
    commit = true,
    immediate = false,
    callbacks?: KineticDragCallbacks
  ): void {
    if (!session || this.currentSession !== session) return;
    session.cleanup?.();
    if (typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(session.raf);
      if (session.previewRaf) cancelAnimationFrame(session.previewRaf);
    }
    const card = session.card;
    try {
      card.releasePointerCapture?.(session.pointerId);
    } catch {}
    card.draggable = false;
    if (!session.started) {
      this.currentSession = null;
      return;
    }

    this.suppressClickUntil = Date.now() + this.opts.clickSuppressMs;
    this.clearFolderDrop(session);
    this.clearMergeTargets();

    if (!commit && session.sourceList?.isConnected) {
      this.animateFlip(session.sourceList, () => {
        if (session.sourceNext?.isConnected) session.sourceList?.insertBefore(session.card, session.sourceNext);
        else session.sourceList?.appendChild(session.card);
      });
    }

    const landingRect = card.getBoundingClientRect();
    const complete = async () => {
      session.ghost?.remove();
      card.classList.remove(this.opts.placeholderClass);
      if (typeof document !== "undefined") {
        document.body.classList.remove(this.opts.activeBodyClass);
      }
      this.currentSession = null;
      if (!commit) return;

      if (!session.isFolder && session.folderTarget) {
        if (callbacks?.onMoveToFolder && session.itemId !== null && session.itemId !== undefined) {
          await callbacks.onMoveToFolder(session.itemId, session.folderTarget);
        }
        return;
      }

      if (session.mergeTarget) {
        const targetId = session.mergeTarget.dataset[this.opts.itemIdDatasetKey];
        if (targetId && session.itemId !== null && session.itemId !== undefined && callbacks?.onStackItems) {
          await callbacks.onStackItems(session.itemId, targetId);
        }
        return;
      }

      const parent = card.parentElement;
      if (!parent) return;
      const siblings = [...parent.children].filter(
        (c): c is HTMLElement =>
          this.matchesAny(c, this.opts.itemSelector) || this.matchesAny(c, this.opts.folderSelector)
      );
      const currentIndex = siblings.indexOf(card);
      if (currentIndex < 0) return;

      const nextCard = siblings[currentIndex + 1];
      const prevCard = siblings[currentIndex - 1];
      const sourceDesc: DragEntityDesc = session.isFolder
        ? { kind: "folder", group: session.groupName }
        : { kind: "link", id: session.itemId };

      if (nextCard && callbacks?.onReorder) {
        const nextDesc: DragEntityDesc = this.matchesAny(nextCard, this.opts.folderSelector)
          ? { kind: "folder", group: nextCard.dataset[this.opts.folderIdDatasetKey] }
          : { kind: "link", id: nextCard.dataset[this.opts.itemIdDatasetKey] };
        await callbacks.onReorder(sourceDesc, nextDesc, "before");
      } else if (prevCard && callbacks?.onReorder) {
        const prevDesc: DragEntityDesc = this.matchesAny(prevCard, this.opts.folderSelector)
          ? { kind: "folder", group: prevCard.dataset[this.opts.folderIdDatasetKey] }
          : { kind: "link", id: prevCard.dataset[this.opts.itemIdDatasetKey] };
        await callbacks.onReorder(sourceDesc, prevDesc, "after");
      }
    };

    const reduceMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (immediate || !session.ghost?.isConnected || reduceMotion || typeof session.ghost.animate !== "function") {
      void complete();
      return;
    }

    const landing = session.ghost.animate(
      [
        { transform: `translate3d(${session.x}px,${session.y}px,0) scale(1.02)` },
        { transform: `translate3d(${landingRect.left}px,${landingRect.top}px,0) scale(1)` },
      ],
      { duration: 105, easing: "cubic-bezier(.14,.96,.2,1)" }
    );
    landing.addEventListener("finish", () => void complete(), { once: true });
    landing.addEventListener("cancel", () => void complete(), { once: true });
  }
}

export function createKineticDragEngine(options?: KineticDragOptions): KineticDragEngine {
  return new KineticDragEngine(options);
}

export const kineticDragEngine = new KineticDragEngine();
