/**
 * 系统主题唯一清单与元信息。
 * 新增主题只需在此登记，类型校验、归一化与设置页选项统一由此派生。
 */
export interface ThemeManifestEntry<Id extends string = string> {
  readonly id: Id;
  readonly icon: string;
  readonly nameKey: string;
  readonly descKey?: string;
  readonly desc?: string;
  readonly family: "standard" | "astra";
  readonly hasStage: boolean;
}

export const THEME_MANIFEST = [
  { id: "light", icon: "☀️", nameKey: "theme.light", descKey: "theme.lightDesc", family: "standard", hasStage: false },
  { id: "dark", icon: "🌙", nameKey: "theme.dark", descKey: "theme.darkDesc", family: "standard", hasStage: false },
  { id: "astra-lunar", icon: "01", nameKey: "theme.lunar", desc: "RL-01 // TRIMOUNT", family: "astra", hasStage: true },
  { id: "astra-starfield", icon: "02", nameKey: "theme.starfield", desc: "RL-02 // AD ASTRA", family: "astra", hasStage: true },
  { id: "lonetrail", icon: "📄", nameKey: "theme.lonetrail", descKey: "theme.lonetrailDesc", family: "standard", hasStage: false },
] as const satisfies readonly ThemeManifestEntry[];

export type SystemTheme = (typeof THEME_MANIFEST)[number]["id"];

const THEME_ID_SET = new Set<string>(THEME_MANIFEST.map((entry) => entry.id));

const LEGACY_THEME_ALIASES: Readonly<Record<string, SystemTheme>> = {
  endfield: "dark",
};

export function isSystemTheme(value: unknown): value is SystemTheme {
  return typeof value === "string" && THEME_ID_SET.has(value);
}

export function normalizeSystemTheme(value: unknown): SystemTheme {
  if (isSystemTheme(value)) return value;
  if (typeof value === "string" && value in LEGACY_THEME_ALIASES) {
    return LEGACY_THEME_ALIASES[value];
  }
  return "light";
}

export function getThemeManifest(theme: unknown): (typeof THEME_MANIFEST)[number] {
  const id = normalizeSystemTheme(theme);
  return THEME_MANIFEST.find((entry) => entry.id === id) ?? THEME_MANIFEST[0];
}

export function isAstraTheme(theme: unknown): boolean {
  return getThemeManifest(theme).family === "astra";
}
