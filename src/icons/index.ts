import {
  ICON_META,
  ICON_SPRITE_ID,
  ICON_SYMBOLS,
  type IconCategory,
  type IconMeta,
  type IconName,
} from "./sprite-generated";

export { ICON_META, ICON_SPRITE_ID, ICON_SYMBOLS };
export type { IconCategory, IconMeta, IconName };

const LEGACY_EMOJI_TO_ICON: Record<string, IconName> = {
  "☀️": "sun",
  "☀": "sun",
  "🌤️": "cloud-sun",
  "🌤": "cloud-sun",
  "⛅": "cloud-sun",
  "☁️": "cloud",
  "☁": "cloud",
  "🌧️": "cloud-rain",
  "🌧": "cloud-rain",
  "🌦️": "cloud-rain",
  "⛈️": "cloud-lightning",
  "⛈": "cloud-lightning",
  "❄️": "snowflake",
  "❄": "snowflake",
  "🌫️": "cloud",
  "🌫": "cloud",
  "☂️": "umbrella",
  "☂": "umbrella",
  "🌙": "moon",
  "🔍": "search",
  "⭐": "star",
  "🌟": "star",
  "📁": "folder",
  "📥": "inbox",
  "📅": "calendar",
  "📆": "calendar",
  "🔔": "bell",
  "⚙": "settings",
  "⚙️": "settings",
  "⚡": "zap",
  "🔥": "flame",
  "🏆": "trophy",
  "📰": "newspaper",
  "✨": "sparkles",
  "✏️": "edit",
  "✏": "edit",
  "🗑️": "trash",
  "🗑": "trash",
};

export function isIconName(value: unknown): value is IconName {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ICON_SYMBOLS, value);
}

export function resolveIconName(value: unknown, fallback?: IconName): IconName | null {
  if (isIconName(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (isIconName(trimmed)) return trimmed;
    if (Object.prototype.hasOwnProperty.call(LEGACY_EMOJI_TO_ICON, trimmed)) {
      return LEGACY_EMOJI_TO_ICON[trimmed];
    }
  }
  return fallback ?? null;
}

export function ensureIconSprite(doc: Document | undefined = typeof document !== "undefined" ? document : undefined): void {
  if (!doc) return;
  if (doc.getElementById(ICON_SPRITE_ID)) return;
  const target = doc.body || doc.documentElement;
  if (!target) return;

  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = ICON_SPRITE_ID;
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.style.width = "0";
  svg.style.height = "0";
  svg.style.overflow = "hidden";
  svg.style.pointerEvents = "none";

  const defs = doc.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = Object.values(ICON_SYMBOLS).join("");
  svg.appendChild(defs);
  target.prepend(svg);
}

export function renderIconUseSvg(
  name: IconName,
  options?: { size?: number | string; className?: string }
): string {
  const size = options?.size ?? 16;
  const cls = options?.className ? ` class="${options.className}"` : "";
  return `<svg width="${size}" height="${size}" aria-hidden="true"${cls}><use href="#lw-icon-${name}" /></svg>`;
}
