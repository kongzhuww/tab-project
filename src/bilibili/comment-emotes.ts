export interface CommentEmote {
  text: string;
  url: string;
  textOnly: boolean;
  failed: boolean;
  isLarge?: boolean;
}
export interface CommentEmotePackage {
  text: string;
  iconUrl?: string;
  emote: CommentEmote[];
}

export function parseCommentEmotePackages(packages: any[]): CommentEmotePackage[] {
  return packages
    .filter(pack => Array.isArray(pack?.emote) && pack.emote.length)
    .map(pack => {
      const text = String(pack.text || 'B站表情');
      const iconRaw = typeof pack.url === 'string' && pack.url ? pack.url : pack.emote?.[0]?.url;
      const iconUrl = typeof iconRaw === 'string' && iconRaw ? iconRaw.replace(/^http:/, 'https:') : undefined;
      return {
        text,
        iconUrl,
        emote: pack.emote.map((item: any) => ({
          text: String(item?.text || ''),
          url: String(item?.url || '').replace(/^http:/, 'https:'),
          textOnly: text.includes('颜文字'),
          failed: false,
          isLarge: Number(item?.meta?.size || pack?.type || 1) >= 2 && !text.includes('颜文字'),
        })).filter((item: CommentEmote) => item.text),
      };
    }).filter(pack => pack.emote.length);
}
