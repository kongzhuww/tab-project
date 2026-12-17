/** Installed-font presets shared by clock and context menus. No remote fonts. */
interface FontPreset { id:string; label:string; english:string; font:string; sample:string; menuRecommended:boolean; menuFont?:string; menuLabel?:string; menuEnglish?:string }
const presets: readonly FontPreset[] = [
  {
    "id": "system",
    "label": "系统字体",
    "english": "System",
    "sample": "15:50:10",
    "font": "var(--tp-font-body, system-ui, sans-serif)",
    "menuRecommended": true
  },
  {
    "id": "mono",
    "label": "极简等宽",
    "font": "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace",
    "sample": "15:50:10",
    "english": "Minimal Mono",
    "menuRecommended": false
  },
  {
    "id": "sans",
    "label": "现代无衬线",
    "font": "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif",
    "sample": "15:50:10",
    "english": "Modern Sans",
    "menuFont": "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', \"Microsoft YaHei UI\", \"Microsoft YaHei\", \"Noto Sans CJK SC\", sans-serif",
    "menuRecommended": true
  },
  {
    "id": "din",
    "label": "经典几何",
    "font": "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif",
    "sample": "15:50:10",
    "english": "Classic Geometric",
    "menuRecommended": false
  },
  {
    "id": "digital",
    "label": "数码管等宽",
    "font": "'Courier New', Courier, monospace",
    "sample": "15:50:10",
    "english": "Digital Mono",
    "menuRecommended": false
  },
  {
    "id": "impact",
    "label": "硬派力量",
    "font": "Impact, 'Arial Black', 'Trebuchet MS', sans-serif",
    "sample": "15:50:10",
    "english": "Bold Display",
    "menuRecommended": false
  },
  {
    "id": "serif",
    "label": "典雅衬线",
    "font": "'Playfair Display', Georgia, 'Times New Roman', serif",
    "sample": "15:50:10",
    "english": "Elegant Serif",
    "menuFont": "Georgia,\"Songti SC\",\"Noto Serif CJK SC\",SimSun,serif",
    "menuLabel": "宋体风格",
    "menuEnglish": "Song-style Serif",
    "menuRecommended": true
  },
  {
    "id": "rounded",
    "label": "圆润亲和",
    "font": "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif",
    "sample": "15:50:10",
    "english": "Soft Rounded",
    "menuRecommended": false
  }
];
export const DEFAULT_CLOCK_FONT_ID = "sans";
export const clockFonts = [...presets.filter(p => p.id !== "system"), ...presets.filter(p => p.id === "system")];
export function widgetFontFamily(id: string): string {
  const preset = presets.find(item => item.id === id) ?? presets[0];
  return preset.font.replace(/,\s*(monospace|sans-serif|serif)$/i, ', "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", $1');
}
const menuFonts = [...presets.filter(p => p.menuRecommended), ...presets.filter(p => !p.menuRecommended)];
export function normalizeMenuFont(value: string | null): string { return menuFonts.find(p=>p.id===value)?.id || "system"; }
export function menuFontFamily(id:string): string {
  const p=menuFonts.find(x=>x.id===id) ?? menuFonts[0];
  return p.menuFont || (p.menuRecommended ? p.font : p.font.replace(/,\s*(monospace|sans-serif|serif)$/i, ', "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", $1'));
}
export function menuFontOptions(chinese:boolean) { return menuFonts.map(p => ({ value: p.id, label: (chinese ? p.menuLabel || p.label : p.menuEnglish || p.english) + (p.menuRecommended ? "" : chinese ? "（不推荐）" : " (Not recommended)") })); }
