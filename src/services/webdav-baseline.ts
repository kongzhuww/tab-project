import { extractSyncPayload, readSyncSettings } from './sync.service';
import { SENSITIVE_SYNC_KEYS, SYNC_CONNECTION_GROUPS, canonicalJson, stripCredentialSettings } from './sync-schema';
import { pruneTombstones, type TombstoneMap } from './sync-three-way';
import { credentialForEncryptedBackup } from './webdav-legacy-credential';
import { webdavVault } from './webdav-vault';
import type { VerifiedWallpaperBlobEntry } from './webdav-blobs';
import type { WebDavConfig } from './webdav.service';
declare const chrome: any;
const BASELINE_KEY = 'webdavAutoBaselineV1';
const BASE_STATE_V2_KEY = 'webdavSyncBaseV2';
export const AUTO_ENABLED_KEY = 'webdavAutoEnabledV1';
export const AUTO_INTERVAL_MINUTES_KEY = 'webdavAutoIntervalMinutesV1';
export const AUTO_SESSION_KEY = 'webdavAutoAttemptedV1';
export const AUTO_SYNC_INTERVAL_OPTIONS = [15, 30, 60] as const;
export type AutoSyncIntervalMinutes = typeof AUTO_SYNC_INTERVAL_OPTIONS[number];
export const DEFAULT_AUTO_SYNC_INTERVAL_MINUTES: AutoSyncIntervalMinutes = 30;
export interface SyncBaseline { configHash: string; localHash: string; etag: string; fileUrl: string }
export interface SyncBaseStateV2 {
  configHash: string;
  fileUrl: string;
  etag?: string;
  manifestRevision?: number;
  baseSettings: Record<string, unknown>;
  sensitiveHashes?: Record<string, string>;
  tombstones: TombstoneMap;
  shardHashes?: Record<string, string>;
  wallpaperDescriptors?: Record<string, VerifiedWallpaperBlobEntry>;
  updatedAt: number;
}
async function digest(value: unknown): Promise<string> {
  const data = new TextEncoder().encode(canonicalJson(value));
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(bytes, byte => byte.toString(16).padStart(2,'0')).join('');
}
export async function configFingerprint(config: WebDavConfig): Promise<string> { return digest({url:config.url,username:config.username,filename:config.filename || ''}); }
export async function snapshotFingerprint(
  settings: Record<string, unknown>,
  credential: unknown,
  options: { includeCredentials?: boolean } = {}
): Promise<string> {
  const raw = extractSyncPayload(settings).sanitized;
  const scoped = options.includeCredentials === false ? stripCredentialSettings(raw) : raw;
  const scopedCred = options.includeCredentials === false ? null : (credential || null);
  return digest({ settings: scoped, multicaCredential: scopedCred });
}
export async function currentSnapshot(options: { includeCredentials?: boolean } = {}): Promise<{ settings: Record<string, unknown>; credential: Awaited<ReturnType<typeof credentialForEncryptedBackup>>; hash: string }> {
  const includeCredentials = options.includeCredentials ?? await webdavVault.isCredentialsSyncEnabled().catch(() => false);
  const rawSettings = await readSyncSettings();
  const settings = includeCredentials ? rawSettings : stripCredentialSettings(rawSettings);
  const credential = includeCredentials ? await credentialForEncryptedBackup() : null;
  return { settings, credential, hash: await snapshotFingerprint(settings, credential, { includeCredentials }) };
}
function area() { if (typeof chrome === 'undefined' || !chrome.storage?.local) throw new Error('本地存储不可用'); return chrome.storage.local; }
export async function readBaseline(config: WebDavConfig): Promise<SyncBaseline | null> {
  const value = (await area().get(BASELINE_KEY))[BASELINE_KEY];
  if (!value || typeof value !== 'object' || typeof value.etag !== 'string' || !value.etag || typeof value.fileUrl !== 'string' || !value.fileUrl || !/^[a-f0-9]{64}$/.test(value.localHash || '') || value.configHash !== await configFingerprint(config)) return null;
  return value as SyncBaseline;
}
export async function writeBaseline(config: WebDavConfig, localHash: string, etag: string, fileUrl: string): Promise<void> {
  if (!/^[a-f0-9]{64}$/.test(localHash) || !etag || !fileUrl) throw new Error('同步基准无效');
  await area().set({ [BASELINE_KEY]:{ configHash:await configFingerprint(config), localHash, etag, fileUrl } });
}
function sanitizeWallpaperDescriptors(raw: unknown): Record<string, VerifiedWallpaperBlobEntry> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, VerifiedWallpaperBlobEntry> = {};
  for (const [k, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (entry && typeof entry === 'object' && typeof (entry as { hash?: unknown }).hash === 'string' && typeof (entry as { descriptor?: unknown }).descriptor === 'string') {
      out[k] = {
        hash: (entry as { hash: string }).hash,
        descriptor: (entry as { descriptor: string }).descriptor
      };
    }
  }
  return Object.keys(out).length ? out : undefined;
}
export async function readSyncBase(config: WebDavConfig): Promise<SyncBaseStateV2 | null> {
  try {
    const raw = (await area().get(BASE_STATE_V2_KEY))[BASE_STATE_V2_KEY];
    if (!raw || typeof raw !== 'object' || typeof raw.fileUrl !== 'string' || !raw.fileUrl) return null;
    if (raw.configHash !== await configFingerprint(config)) return null;
    if (!raw.baseSettings || typeof raw.baseSettings !== 'object' || Array.isArray(raw.baseSettings)) return null;
    const wallpaperDescriptors = sanitizeWallpaperDescriptors(raw.wallpaperDescriptors);
    return {
      configHash: raw.configHash,
      fileUrl: raw.fileUrl,
      etag: typeof raw.etag === 'string' ? raw.etag : undefined,
      manifestRevision: typeof raw.manifestRevision === 'number' ? raw.manifestRevision : undefined,
      baseSettings: raw.baseSettings as Record<string, unknown>,
      sensitiveHashes: raw.sensitiveHashes && typeof raw.sensitiveHashes === 'object' ? raw.sensitiveHashes as Record<string, string> : undefined,
      tombstones: pruneTombstones(raw.tombstones as TombstoneMap | undefined),
      shardHashes: raw.shardHashes && typeof raw.shardHashes === 'object' ? raw.shardHashes as Record<string, string> : undefined,
      ...(wallpaperDescriptors ? { wallpaperDescriptors } : {}),
      updatedAt: Number(raw.updatedAt) || Date.now()
    };
  } catch {
    return null;
  }
}
export async function writeSyncBase(
  config: WebDavConfig,
  settings: Record<string, unknown>,
  options: {
    fileUrl: string;
    etag?: string;
    manifestRevision?: number;
    tombstones?: TombstoneMap;
    shardHashes?: Record<string, string>;
    wallpaperDescriptors?: Record<string, VerifiedWallpaperBlobEntry>;
  }
): Promise<void> {
  if (!options.fileUrl) throw new Error('同步基准路径无效');
  const sanitized = extractSyncPayload(settings).sanitized;
  const safeBase: Record<string, unknown> = {};
  const sensitiveHashes: Record<string, string> = {};
  for (const [k, v] of Object.entries(sanitized)) {
    if (SENSITIVE_SYNC_KEYS.has(k)) {
      sensitiveHashes[k] = await digest(v);
    } else {
      safeBase[k] = v;
    }
  }
  const wallpaperDescriptors = sanitizeWallpaperDescriptors(options.wallpaperDescriptors);
  const state: SyncBaseStateV2 = {
    configHash: await configFingerprint(config),
    fileUrl: options.fileUrl,
    ...(options.etag ? { etag: options.etag } : {}),
    ...(options.manifestRevision !== undefined ? { manifestRevision: options.manifestRevision } : {}),
    baseSettings: safeBase,
    ...(Object.keys(sensitiveHashes).length ? { sensitiveHashes } : {}),
    tombstones: pruneTombstones(options.tombstones),
    ...(options.shardHashes ? { shardHashes: { ...options.shardHashes } } : {}),
    ...(wallpaperDescriptors ? { wallpaperDescriptors } : {}),
    updatedAt: Date.now()
  };
  await area().set({ [BASE_STATE_V2_KEY]: state });
}
export async function updateSyncBaseWallpaperDescriptors(
  config: WebDavConfig,
  wallpaperDescriptors?: Record<string, VerifiedWallpaperBlobEntry>
): Promise<void> {
  try {
    const raw = (await area().get(BASE_STATE_V2_KEY))[BASE_STATE_V2_KEY];
    if (!raw || typeof raw !== 'object' || raw.configHash !== await configFingerprint(config)) return;
    const cleaned = sanitizeWallpaperDescriptors(wallpaperDescriptors);
    const next = { ...(raw as Record<string, unknown>) };
    if (cleaned) next.wallpaperDescriptors = cleaned;
    else delete next.wallpaperDescriptors;
    await area().set({ [BASE_STATE_V2_KEY]: next });
  } catch { /* best-effort cache update */ }
}
export async function autoSyncEnabled(): Promise<boolean> { return (await area().get(AUTO_ENABLED_KEY))[AUTO_ENABLED_KEY] === true; }
export async function setAutoSyncEnabled(enabled: boolean): Promise<void> {
  await area().set({ [AUTO_ENABLED_KEY]:enabled });
  if (typeof chrome !== 'undefined' && chrome.storage?.session) await chrome.storage.session.remove(AUTO_SESSION_KEY);
}
export function normalizeAutoSyncIntervalMinutes(value: unknown): AutoSyncIntervalMinutes {
  const num = Number(value);
  return (AUTO_SYNC_INTERVAL_OPTIONS as readonly number[]).includes(num)
    ? (num as AutoSyncIntervalMinutes)
    : DEFAULT_AUTO_SYNC_INTERVAL_MINUTES;
}
export async function getAutoSyncIntervalMinutes(): Promise<AutoSyncIntervalMinutes> {
  return normalizeAutoSyncIntervalMinutes((await area().get(AUTO_INTERVAL_MINUTES_KEY))[AUTO_INTERVAL_MINUTES_KEY]);
}
export async function setAutoSyncIntervalMinutes(minutes: AutoSyncIntervalMinutes): Promise<void> {
  await area().set({ [AUTO_INTERVAL_MINUTES_KEY]: normalizeAutoSyncIntervalMinutes(minutes) });
}
export function connectionConflict(local: Record<string, unknown>, remote: Record<string, unknown>, localCredential: unknown, remoteCredential: unknown): boolean {
  for (const keys of SYNC_CONNECTION_GROUPS) {
    if (keys.some(key => local[key] !== undefined && local[key] !== null && local[key] !== '')) {
      if (canonicalJson(keys.map(key => local[key] ?? null)) !== canonicalJson(keys.map(key => remote[key] ?? null))) return true;
    }
  }
  return Boolean(localCredential && canonicalJson(localCredential) !== canonicalJson(remoteCredential || null));
}
/** Conservative: missing/emptied cloud content requires human confirmation. */
export function hasPotentialDataLoss(local: unknown, remote: unknown): boolean {
  if (remote === undefined || remote === null || remote === '') return false;
  if (local === undefined || local === null || local === '') return true;
  if (Array.isArray(remote)) {
    if (!Array.isArray(local)) return true;
    const values = new Set(local.map((item) => canonicalJson(item)));
    return remote.some(item => !values.has(canonicalJson(item)));
  }
  if (typeof remote === 'object') {
    if (!local || typeof local !== 'object' || Array.isArray(local)) return true;
    const l = local as Record<string, unknown>, r = remote as Record<string, unknown>;
    return Object.keys(r).some(key => hasPotentialDataLoss(l[key], r[key]));
  }
  return false;
}
export type AutoDecision = 'unchanged' | 'upload' | 'download' | 'conflict';
export function decideAutoSync(base: SyncBaseline, localHash: string, remoteEtag: string): AutoDecision {
  const localChanged = localHash !== base.localHash, remoteChanged = remoteEtag !== base.etag;
  return localChanged ? remoteChanged ? 'conflict' : 'upload' : remoteChanged ? 'download' : 'unchanged';
}
