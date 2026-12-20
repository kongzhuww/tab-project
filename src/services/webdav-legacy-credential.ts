/**
 * 加密 WebDAV 备份的历史 AI 凭据兼容层，仅读写本机存储，不发起网络请求。
 * 旧备份通过 multicaCredentialV1 等字段恢复凭据，修改键值会导致历史数据无法读回。
 */
declare const chrome: any;

const LEGACY_SESSION_KEY = 'multicaSessionV1';
const LEGACY_CREDENTIAL_KEY = 'multicaCredentialV1';

export interface LegacyAiCredential {
  token: string;
  workspaceId: string;
}

function localStorageArea(): any {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    throw new Error('需要在扩展中访问本机凭据存储');
  }
  return chrome.storage.local;
}

export function validateLegacyAiCredential(value: unknown): value is LegacyAiCredential {
  const item = value as Partial<LegacyAiCredential> | null;
  return Boolean(
    item &&
      typeof item.token === 'string' &&
      item.token.trim() &&
      typeof item.workspaceId === 'string' &&
      item.workspaceId.trim()
  );
}

async function withCredentialLock<T>(action: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? await locks.request('tab-project:multica-credentials', action) : await action();
}

export async function credentialForEncryptedBackup(): Promise<LegacyAiCredential | null> {
  const local = localStorageArea();
  const value = (await local.get(LEGACY_CREDENTIAL_KEY))[LEGACY_CREDENTIAL_KEY];
  if (value !== undefined) return validateLegacyAiCredential(value) ? value : null;
  const legacy = chrome.storage?.session;
  if (!legacy) return null;
  const previous = (await legacy.get(LEGACY_SESSION_KEY))[LEGACY_SESSION_KEY];
  return validateLegacyAiCredential(previous) ? previous : null;
}

export async function restoreEncryptedCredential(value: unknown): Promise<'restored' | 'kept'> {
  if (!validateLegacyAiCredential(value)) throw new Error('加密备份中的历史 AI 凭据格式无效');
  return withCredentialLock(async () => {
    const local = localStorageArea();
    const current = (await local.get(LEGACY_CREDENTIAL_KEY))[LEGACY_CREDENTIAL_KEY];
    const legacy = chrome.storage?.session ? (await chrome.storage.session.get(LEGACY_SESSION_KEY))[LEGACY_SESSION_KEY] : undefined;
    if (current !== undefined || legacy !== undefined) return 'kept';
    await local.set({ [LEGACY_CREDENTIAL_KEY]: { token: value.token, workspaceId: value.workspaceId } });
    return 'restored';
  });
}
