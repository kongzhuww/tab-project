/**
 * Shared image/media URL normalization helpers (no feature dependencies).
 */

/**
 * Upgrade protocol-relative (`//...`) and insecure `http://` URLs to `https://`.
 * Leaves `blob:`, `data:`, `chrome-extension:`, and relative asset paths untouched.
 */
export function toHttpsUrl(raw: unknown): string {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s) return "";
  if (s.startsWith("//")) return `https:${s}`;
  return s.replace(/^http:/i, "https:");
}
