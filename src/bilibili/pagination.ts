export type BiliPaginationItem = number | "ellipsis-left" | "ellipsis-right";

/** Build compact Bilibili-style page button sequence matching classic desktop pagination. */
export function buildBiliPaginationItems(currentPage: number, totalPages: number): BiliPaginationItem[] {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const page = Math.min(total, Math.max(1, Math.floor(Number(currentPage) || 1)));

  if (total <= 9) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  if (page <= 5) {
    return [1, 2, 3, 4, 5, 6, 7, "ellipsis-right", total];
  }

  if (page >= total - 4) {
    return [1, "ellipsis-left", total - 6, total - 5, total - 4, total - 3, total - 2, total - 1, total];
  }

  return [1, "ellipsis-left", page - 2, page - 1, page, page + 1, page + 2, "ellipsis-right", total];
}

/** Parse and clamp a user-entered jump page number within [1, totalPages]. */
export function parseBiliJumpPage(raw: unknown, totalPages: number): number | null {
  const total = Math.max(1, Math.floor(Number(totalPages) || 1));
  const trimmed = String(raw ?? "").trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return null;
  return Math.min(total, parsed);
}
