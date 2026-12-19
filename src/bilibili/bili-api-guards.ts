import type { BiliSubtitleCue, BiliVideoData } from "../services/bilibili.service";
import { toHttpsUrl } from "../core/url-utils";

export const DEFAULT_FOLDER_READ_COOLDOWN_MS = 3000;

export interface BiliFavResourceRef {
  aid?: number | string;
  id?: number | string;
  type?: number;
  resourceType?: number;
}

export type BiliFavResourceInput = number | string | BiliFavResourceRef;

/**
 * B 站收藏夹列表里 type=24 为番剧/OGV 条目，写入收藏夹接口（resource/move、resource/deal）
 * 需要传 type=42，而非普通稿件的 type=2。
 */
export function resolveFavWriteResourceType(rawType?: number | string): number {
  const num = Number(rawType);
  if (num === 24 || num === 42) return 42;
  if (Number.isFinite(num) && num > 0) return Math.floor(num);
  return 2;
}

export function formatFavMoveResource(input: BiliFavResourceInput): string {
  if (typeof input === "string" && input.includes(":")) {
    const [rawRid, rawType] = input.split(":");
    return `${rawRid.trim()}:${resolveFavWriteResourceType(rawType)}`;
  }
  if (input && typeof input === "object") {
    const rid = String(input.aid || input.id || "").trim();
    const type = resolveFavWriteResourceType(input.resourceType ?? input.type);
    return `${rid}:${type}`;
  }
  return `${String(input ?? "").trim()}:2`;
}

export function parseFavDealResource(input: BiliFavResourceInput): { rid: string; type: string } {
  if (typeof input === "string" && input.includes(":")) {
    const [rawRid, rawType] = input.split(":");
    return {
      rid: rawRid.trim(),
      type: String(resolveFavWriteResourceType(rawType))
    };
  }
  if (input && typeof input === "object") {
    return {
      rid: String(input.aid || input.id || "").trim(),
      type: String(resolveFavWriteResourceType(input.resourceType ?? input.type))
    };
  }
  return {
    rid: String(input ?? "").trim(),
    type: "2"
  };
}

function normalizeHttpsUrl(raw: unknown): string {
  return toHttpsUrl(raw);
}

function extractBangumiEpId(link?: string): string | undefined {
  if (!link) return undefined;
  const match = link.match(/\/ep(\d+)/i);
  return match?.[1];
}

/**
 * 规范化 `x/v3/fav/resource/list` 返回条目：
 * 对 type=24 番剧，item.id 实际是 ep_id，真正的稿件 aid 在 ogv/ugc/aid 字段中，写接口须使用 aid:42。
 */
export function normalizeFavResourceItem(item: any): BiliVideoData {
  const rawType = Number(item?.type) || 2;
  const isBangumi = rawType === 24;
  const writeType = resolveFavWriteResourceType(rawType);
  const realAid = isBangumi
    ? (item?.ogv?.aid || item?.ugc?.aid || item?.aid || item?.id)
    : (item?.aid || item?.id);
  const epId = isBangumi ? item?.id : undefined;
  const rawLink = typeof item?.link === "string" ? item.link.trim() : "";
  const link = isBangumi
    ? (rawLink.startsWith("http") ? normalizeHttpsUrl(rawLink) : (epId ? `https://www.bilibili.com/bangumi/play/ep${epId}` : rawLink || undefined))
    : (rawLink ? normalizeHttpsUrl(rawLink) : undefined);

  const rawCid = item?.cid ?? item?.ugc?.first_cid ?? item?.first_cid;

  return {
    ...item,
    id: item?.id ?? realAid,
    aid: realAid,
    ...(rawCid ? { cid: rawCid } : {}),
    type: rawType,
    resourceType: writeType,
    epId,
    seasonId: item?.ogv?.season_id ?? item?.season_id,
    isBangumi,
    title: item?.title || "",
    cover: normalizeHttpsUrl(item?.cover || item?.pic || ""),
    duration: Number(item?.duration || 0),
    bvid: item?.bvid || item?.bv_id || "",
    ...(link ? { link } : {})
  };
}

/**
 * 规范化 `x/v2/history/toview` 稍后再看条目：
 * 结合 redirect_url（包含 `/bangumi/`）与 pgc_label 识别番剧，避免全部误标为普通视频 type=2。
 */
export function normalizeToViewItem(item: any): BiliVideoData {
  const redirectUrl = typeof item?.redirect_url === "string" ? item.redirect_url.trim() : "";
  const uri = typeof item?.uri === "string" ? item.uri.trim() : "";
  const isBangumi = Boolean(
    item?.pgc_label ||
    redirectUrl.includes("/bangumi/") ||
    Number(item?.type) === 24
  );
  const rawType = isBangumi ? 24 : (Number(item?.type) || 2);
  const epId = isBangumi ? (item?.ep_id || extractBangumiEpId(redirectUrl) || extractBangumiEpId(uri)) : undefined;
  const aid = item?.aid || item?.id;
  const link = redirectUrl || uri || (isBangumi && epId ? `https://www.bilibili.com/bangumi/play/ep${epId}` : undefined);

  return {
    id: aid,
    aid,
    type: rawType,
    resourceType: resolveFavWriteResourceType(rawType),
    epId,
    seasonId: item?.season_id,
    isBangumi,
    title: item?.title || "",
    cover: normalizeHttpsUrl(item?.pic || item?.cover || ""),
    duration: Number(item?.duration || 0),
    upper: item?.owner ? { mid: item.owner.mid, name: item.owner.name, face: item.owner.face } : undefined,
    cnt_info: {
      play: item?.stat?.view || 0,
      danmaku: item?.stat?.danmaku || 0,
      collect: item?.stat?.favorite || 0
    },
    bvid: item?.bvid || "",
    fav_time: item?.add_at || item?.progress,
    ...(link ? { link: normalizeHttpsUrl(link) } : {})
  };
}

/**
 * 写后读取冷却追踪器：避免收藏夹增删改后因 B 站主从同步延迟立即重拉导致旧数据闪回。
 */
export class FolderCooldownTracker {
  private readonly mutatedAt = new Map<string, number>();

  public markMutated(folderIds: Array<string | number | null | undefined>, now = Date.now()): void {
    for (const raw of folderIds) {
      const key = String(raw ?? "").trim();
      if (!key || key === "undefined" || key === "null") continue;
      this.mutatedAt.set(key, now);
    }
  }

  public getRemainingMs(
    folderId: string | number,
    cooldownMs = DEFAULT_FOLDER_READ_COOLDOWN_MS,
    now = Date.now()
  ): number {
    const key = String(folderId ?? "").trim();
    if (!key) return 0;
    const ts = this.mutatedAt.get(key);
    if (!ts) return 0;
    const remaining = cooldownMs - (now - ts);
    if (remaining <= 0) {
      this.mutatedAt.delete(key);
      return 0;
    }
    return remaining;
  }

  public async waitIfNeeded(
    folderId: string | number,
    cooldownMs = DEFAULT_FOLDER_READ_COOLDOWN_MS
  ): Promise<number> {
    const remaining = this.getRemainingMs(folderId, cooldownMs);
    if (remaining > 0) {
      await new Promise((resolve) => setTimeout(resolve, remaining));
    }
    return remaining;
  }

  public reset(): void {
    this.mutatedAt.clear();
  }
}

/**
 * 校对字幕时间跨度与视频真实时长（秒），防止旧接口/缓存错挂其他视频或分P字幕。
 */
export function validateSubtitleCuesTimeline(
  cues: readonly BiliSubtitleCue[],
  expectedDurationSec: number
): { valid: boolean; reason?: string } {
  if (!cues.length) return { valid: true };

  let minFrom = Infinity;
  let maxTo = -Infinity;
  let validCount = 0;

  for (const cue of cues) {
    const from = Number(cue.from);
    const to = Number(cue.to);
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    validCount++;
    if (from < minFrom) minFrom = from;
    const end = Math.max(from, to);
    if (end > maxTo) maxTo = end;
  }

  if (!validCount) {
    return { valid: false, reason: "字幕时间戳格式异常，已拦截" };
  }
  if (minFrom < -5) {
    return { valid: false, reason: "字幕时间轴包含异常负时间戳，已拦截" };
  }

  if (Number.isFinite(expectedDurationSec) && expectedDurationSec > 0) {
    if (minFrom > expectedDurationSec + 5) {
      return { valid: false, reason: "字幕起始时间超出视频总时长，疑似错配其他视频字幕，已拦截" };
    }
    const softTolerance = Math.max(15, expectedDurationSec * 0.15);
    const hardTolerance = Math.max(30, expectedDurationSec * 0.25);
    let overflowCount = 0;
    for (const cue of cues) {
      const end = Math.max(Number(cue.from), Number(cue.to));
      if (Number.isFinite(end) && end > expectedDurationSec + softTolerance) {
        overflowCount++;
      }
    }
    if (maxTo > expectedDurationSec + softTolerance && (overflowCount / validCount > 0.05 || maxTo > expectedDurationSec + hardTolerance)) {
      return { valid: false, reason: "字幕时间跨度超出视频实际时长，疑似错配其他视频字幕，已拦截" };
    }
  }

  return { valid: true };
}
