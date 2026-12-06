/** Pure configuration normalization helpers for Settings UI and session state. */

export function clampTransparencyPercent(raw: string, fallback: number): number {
  if (raw === "") return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(80, Math.round(num)));
}

export function resolveLegacyQuickSearchFlag(cfg: {
  enableQuickSearch?: unknown;
  singleNewTab?: unknown;
}): boolean | undefined {
  if (cfg.enableQuickSearch === undefined && cfg.singleNewTab === true) {
    return true;
  }
  return typeof cfg.enableQuickSearch === "boolean" ? cfg.enableQuickSearch : undefined;
}
