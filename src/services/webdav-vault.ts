import { clearWebDavCryptoCache } from './webdav-crypto';
import { readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';

// New consent is required: the WebDAV account, not a separate secret, controls access.
const API_SYNC_KEY = 'webdavAccountApiSyncV1';
export async function apiSyncEnabled() {
  return (await readExtensionStorage(API_SYNC_KEY))[API_SYNC_KEY] === true;
}
export async function setApiSyncEnabled(enabled: boolean) {
  await writeExtensionStorage({ [API_SYNC_KEY]: enabled });
}

declare const chrome: any;
const KEY = 'webdavBackupPassphraseV1';
export const WEBDAV_ENCRYPTION_ENABLED_KEY = 'webdavEncryptionEnabledV1';
export const WEBDAV_CREDENTIALS_SYNC_ENABLED_KEY = 'webdavSyncCredentialsV1';

function areas() {
  if (typeof chrome === 'undefined' || !chrome.storage?.local || !chrome.storage?.session) throw new Error('需要在浏览器扩展中管理备份口令');
  return { local: chrome.storage.local, session: chrome.storage.session };
}

export const webdavVault = {
  async get(): Promise<string | null> {
    const { local, session } = areas();
    if (session.setAccessLevel) await session.setAccessLevel({ accessLevel:'TRUSTED_CONTEXTS' });
    const temporary = (await session.get(KEY))[KEY];
    if (typeof temporary === 'string' && temporary.length >= 8) return temporary;
    const remembered = (await local.get(KEY))[KEY];
    return typeof remembered === 'string' && remembered.length >= 8 ? remembered : null;
  },
  async isEncryptionEnabled(): Promise<boolean> {
    const { local } = areas();
    const stored = (await local.get(WEBDAV_ENCRYPTION_ENABLED_KEY))[WEBDAV_ENCRYPTION_ENABLED_KEY];
    if (typeof stored === 'boolean') return stored;
    return Boolean(await this.get());
  },
  async setEncryptionEnabled(enabled: boolean): Promise<void> {
    const { local } = areas();
    const flag = Boolean(enabled);
    if (!flag) {
      await local.set({
        [WEBDAV_ENCRYPTION_ENABLED_KEY]: false,
        [WEBDAV_CREDENTIALS_SYNC_ENABLED_KEY]: false
      });
    } else {
      await local.set({ [WEBDAV_ENCRYPTION_ENABLED_KEY]: true });
    }
    clearWebDavCryptoCache();
  },
  async isCredentialsSyncEnabled(): Promise<boolean> {
    if (!(await this.isEncryptionEnabled())) return false;
    const { local } = areas();
    return (await local.get(WEBDAV_CREDENTIALS_SYNC_ENABLED_KEY))[WEBDAV_CREDENTIALS_SYNC_ENABLED_KEY] === true;
  },
  async setCredentialsSyncEnabled(enabled: boolean): Promise<void> {
    const flag = Boolean(enabled);
    if (flag && !(await this.isEncryptionEnabled())) {
      throw new Error('必须先开启备份加密并设置口令，才能同步账号凭据');
    }
    const { local } = areas();
    await local.set({ [WEBDAV_CREDENTIALS_SYNC_ENABLED_KEY]: flag });
  },
  async remember(password: string, permanent: boolean): Promise<void> {
    if (password.length < 8) throw new Error('备份口令至少需要 8 个字符');
    const { local, session } = areas();
    if (session.setAccessLevel) await session.setAccessLevel({ accessLevel:'TRUSTED_CONTEXTS' });
    // Store before clearing the old copy; a storage failure never deletes the only copy.
    if (permanent) {
      await local.set({ [KEY]:password, [WEBDAV_ENCRYPTION_ENABLED_KEY]: true });
      await session.remove(KEY);
    } else {
      await session.set({ [KEY]:password });
      await local.set({ [WEBDAV_ENCRYPTION_ENABLED_KEY]: true });
      await local.remove(KEY);
    }
    clearWebDavCryptoCache();
  },
  async forget(): Promise<void> {
    const { local, session } = areas();
    await session.remove(KEY); await local.remove(KEY);
    clearWebDavCryptoCache();
  }
};
