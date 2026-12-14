export interface RevisionRecord<T = unknown> {
  readonly revision: number;
  readonly updatedAt: number;
  readonly value: T;
}

export interface RevisionGuard {
  current(scope: string): number;
  bump(scope: string): number;
  isCurrent(scope: string, expectedRevision: number): boolean;
  commitIfCurrent<T>(scope: string, expectedRevision: number, apply: () => T): { committed: boolean; revision: number; value?: T };
  reset(): void;
}

export function createRevisionGuard(initial = 0): RevisionGuard {
  const revisions = new Map<string, number>();

  return {
    current(scope: string): number {
      return revisions.get(scope) ?? initial;
    },
    bump(scope: string): number {
      const next = (revisions.get(scope) ?? initial) + 1;
      revisions.set(scope, next);
      return next;
    },
    isCurrent(scope: string, expectedRevision: number): boolean {
      return (revisions.get(scope) ?? initial) === expectedRevision;
    },
    commitIfCurrent<T>(scope: string, expectedRevision: number, apply: () => T) {
      const cur = revisions.get(scope) ?? initial;
      if (cur !== expectedRevision) {
        return { committed: false, revision: cur };
      }
      const value = apply();
      const next = cur + 1;
      revisions.set(scope, next);
      return { committed: true, revision: next, value };
    },
    reset(): void {
      revisions.clear();
    },
  };
}
