
export interface ShelfPointerSample {
  pointerId: number;
  clientX: number;
  clientY: number;
}

/** One captured pointer drives the entire gesture; no native browser drag is involved. */
export function createShelfPointer(handlers: {
  pick: (key: string, point: ShelfPointerSample) => boolean;
  move: (point: ShelfPointerSample) => void;
  drop: (point: ShelfPointerSample) => void;
  cancel: () => void;
}) {
  let session: { key: string; start: ShelfPointerSample; dragging: boolean } | null = null;
  let released: { key: string; point: ShelfPointerSample; until: number } | null = null;

  return {
    begin(key: string, start: ShelfPointerSample): boolean {
      if (session) return false;
      session = { key, start, dragging: false };
      return true;
    },
    move(point: ShelfPointerSample): void {
      if (!session || session.start.pointerId !== point.pointerId) return;
      if (!session.dragging) {
        if (Math.hypot(point.clientX - session.start.clientX, point.clientY - session.start.clientY) < 5) return;
        if (!handlers.pick(session.key, point)) return;
        session.dragging = true;
      }
      handlers.move(point);
    },
    end(point: ShelfPointerSample, now: number): boolean {
      if (!session || session.start.pointerId !== point.pointerId) return false;
      const { key, dragging: wasDragging } = session;
      session = null;
      if (wasDragging) {
        released = {key, point, until: now + 350};
        handlers.drop(point);
      }
      return wasDragging;
    },
    cancel(pointerId?: number): void {
      if (!session || (pointerId !== undefined && session.start.pointerId !== pointerId)) return;
      const wasDragging = session.dragging;
      session = null;
      if (wasDragging) handlers.cancel();
    },
    consumesClick(now: number, key: string, point: Pick<ShelfPointerSample, "clientX" | "clientY">): boolean {
      if (!released) return false;
      const blocked = now <= released.until && key === released.key &&
        Math.hypot(point.clientX - released.point.clientX, point.clientY - released.point.clientY) <= 2;
      released = null;
      return blocked;
    },
  };
}
