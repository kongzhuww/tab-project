import { NOTIFICATION_HISTORY_KEY, HISTORY_LIMIT, safeArchive, safeSnapshot, type HistorySnapshot } from './history-contract';
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';

let queue: Promise<unknown> = Promise.resolve();

/**
 * 直接操作 chrome.storage.local 的通知历史原子读写器。
 * 无论是主屏界面还是 Background Service Worker，均可通过此函数操作，自带安全格式化与并发队列保护。
 */
export function notificationHistoryOperation(action: 'list' | 'append' | 'read-all' | 'read' | 'remove' | 'clear', payload?: unknown): Promise<HistorySnapshot> {
  const run = async () => {
    if (!hasExtensionLocalStorage()) {
      throw new Error('Chrome storage API unavailable');
    }
    const stored = await readExtensionStorage(NOTIFICATION_HISTORY_KEY);
    const snapshot = safeSnapshot(stored[NOTIFICATION_HISTORY_KEY]);

    if (action === 'list') {
      return snapshot;
    }

    if (action === 'append') {
      const item = safeArchive(payload);
      item.createdAt = Date.now();
      item.read = false;
      if (!snapshot.items.some(entry => entry.id === item.id)) {
        snapshot.items.unshift(item);
      }
      snapshot.items = snapshot.items.slice(0, HISTORY_LIMIT);
    } else if (action === 'read-all') {
      snapshot.items = snapshot.items.map(item => ({ ...item, read: true }));
    } else if (action === 'clear') {
      snapshot.items = [];
    } else if (action === 'read' || action === 'remove') {
      if (typeof payload !== 'string' || payload.length > 200) {
        throw new Error('Invalid notification id');
      }
      if (action === 'remove') {
        snapshot.items = snapshot.items.filter(item => item.id !== payload);
      } else {
        snapshot.items = snapshot.items.map(item => item.id === payload ? { ...item, read: true } : item);
      }
    } else {
      throw new Error('Invalid history operation');
    }

    snapshot.version++;
    await writeExtensionStorage({ [NOTIFICATION_HISTORY_KEY]: snapshot });
    return snapshot;
  };
  // UI pages and the background worker have separate module queues.
  const operation: Promise<HistorySnapshot> = queue.then(async () => {
    if (typeof navigator !== 'undefined' && navigator.locks) {
      return await navigator.locks.request('tab-project:notification-history', async () => await run());
    }
    return await run();
  });
  queue = operation.catch(() => {});
  return operation;
}
