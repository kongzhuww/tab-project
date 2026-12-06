/**
 * Pure hierarchy parsing and formatting helpers for GitHub Stars Board.
 * Supports both half-width `/` and full-width `／` subfolder separators.
 */
export function parseFolderHierarchy(
  name: string
): { parentPrefix: string; childName: string } | null {
  if (!name) return null;
  const match = name.match(/^(.+)[/／]([^/／]+)$/);
  if (!match) return null;
  const parentPrefix = match[1].trim();
  const childName = match[2].trim();
  if (!parentPrefix || !childName) return null;
  return { parentPrefix, childName };
}

export function formatStarDate(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}
