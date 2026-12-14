import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  writeExtensionStorage,
} from '../../core/storage-repo';
import type { AiRetrievalPolicy, AiRetrievalScopes } from './types';

declare const chrome: any;

export const AI_RESOURCE_RETRIEVAL_CONSENT_KEY = 'aiCrossModuleRetrievalEnabled';
export const AI_RETRIEVAL_POLICY_KEY = 'aiCrossModuleRetrievalPolicyV1';
export const AI_SESSION_POLICY_KEY = 'aiCrossModuleRetrievalSessionPolicyV1';
export const AI_AUTH_REVISION_KEY = 'aiCrossModuleRetrievalAuthRevV1';

let currentAuthRevision = 1;
const activeRetrievalControllers = new Set<AbortController>();
const revocationListeners = new Set<(revision: number) => void>();
let storageWatcherInstalled = false;

function hasSessionStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome?.storage?.session?.get && chrome?.storage?.session?.set);
}

async function readSessionPolicy(): Promise<unknown> {
  if (!hasSessionStorage()) return undefined;
  try {
    const res = await chrome.storage.session.get(AI_SESSION_POLICY_KEY);
    return res?.[AI_SESSION_POLICY_KEY];
  } catch {
    return undefined;
  }
}

async function clearSessionPolicy(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome?.storage?.session?.remove) return;
  try {
    await chrome.storage.session.remove(AI_SESSION_POLICY_KEY);
  } catch {}
}

export function registerActiveRetrievalController(controller: AbortController): void {
  activeRetrievalControllers.add(controller);
}

export function unregisterActiveRetrievalController(controller: AbortController): void {
  activeRetrievalControllers.delete(controller);
}

export function abortActiveRetrievals(): void {
  for (const controller of [...activeRetrievalControllers]) {
    try {
      controller.abort(new DOMException('AI retrieval authorization revoked', 'AbortError'));
    } catch {}
  }
  activeRetrievalControllers.clear();
}

export function notifyRevoked(revision: number): void {
  abortActiveRetrievals();
  for (const cb of [...revocationListeners]) {
    try {
      cb(revision);
    } catch {}
  }
}

export function ensureStorageRevisionWatcher(): void {
  if (storageWatcherInstalled) return;
  if (typeof chrome === 'undefined' || !chrome?.storage?.onChanged?.addListener) return;
  storageWatcherInstalled = true;
  chrome.storage.onChanged.addListener((changes: Record<string, { newValue?: unknown }>, areaName: string) => {
    if (areaName === 'session') {
      const ch = changes?.[AI_SESSION_POLICY_KEY];
      if (!ch) return;
      const next = ch.newValue as Partial<AiRetrievalPolicy> | undefined;
      const nextRev = typeof next?.revision === 'number' ? next.revision : currentAuthRevision + 1;
      currentAuthRevision = Math.max(currentAuthRevision, nextRev);
      if (!next || next.enabled !== true) {
        notifyRevoked(currentAuthRevision);
      }
      return;
    }
    if (areaName !== 'local') return;
    if (changes?.[AI_AUTH_REVISION_KEY]) {
      const rev = Number(changes[AI_AUTH_REVISION_KEY].newValue || 0);
      if (Number.isFinite(rev) && rev > currentAuthRevision) {
        currentAuthRevision = rev;
      }
    }
    const consentChanged = changes?.[AI_RESOURCE_RETRIEVAL_CONSENT_KEY];
    const policyChanged = changes?.[AI_RETRIEVAL_POLICY_KEY];
    const nextPolicy = policyChanged?.newValue as Partial<AiRetrievalPolicy> | undefined;
    if (
      consentChanged?.newValue === false ||
      (nextPolicy && nextPolicy.enabled !== true && nextPolicy.grantScope !== 'session')
    ) {
      if (typeof nextPolicy?.revision === 'number') {
        currentAuthRevision = Math.max(currentAuthRevision, nextPolicy.revision);
      } else {
        currentAuthRevision += 1;
      }
      notifyRevoked(currentAuthRevision);
    }
  });
}

export function getCurrentAiAuthRevision(): number {
  return currentAuthRevision;
}

export function onAiRetrievalRevoked(listener: (revision: number) => void): () => void {
  ensureStorageRevisionWatcher();
  revocationListeners.add(listener);
  return () => {
    revocationListeners.delete(listener);
  };
}

export function defaultAiRetrievalPolicy(enabled = false): AiRetrievalPolicy {
  return {
    enabled,
    grantScope: 'persistent',
    revision: currentAuthRevision,
    scopes: {
      title: enabled,
      snippet: enabled,
      body: enabled,
      office: false,
      sendToRemoteProvider: enabled,
    },
  };
}

function normalizePolicy(raw: unknown, fallbackEnabled = false): AiRetrievalPolicy {
  if (!raw || typeof raw !== 'object') {
    return defaultAiRetrievalPolicy(fallbackEnabled);
  }
  const rec = raw as Partial<AiRetrievalPolicy>;
  const enabled = rec.enabled === true;
  const scopes = rec.scopes && typeof rec.scopes === 'object' ? rec.scopes : ({} as Partial<AiRetrievalScopes>);
  return {
    enabled,
    grantScope: rec.grantScope === 'session' ? 'session' : 'persistent',
    revision: typeof rec.revision === 'number' && Number.isFinite(rec.revision) ? rec.revision : currentAuthRevision,
    scopes: {
      title: enabled && scopes.title !== false,
      snippet: enabled && scopes.snippet !== false,
      body: enabled && scopes.body !== false,
      office: enabled && scopes.office === true,
      sendToRemoteProvider: enabled && scopes.sendToRemoteProvider !== false,
    },
  };
}

export async function getAiRetrievalPolicy(): Promise<AiRetrievalPolicy> {
  ensureStorageRevisionWatcher();
  try {
    const [sessionRaw, stored] = await Promise.all([
      readSessionPolicy(),
      readExtensionStorage([
        AI_RESOURCE_RETRIEVAL_CONSENT_KEY,
        AI_RETRIEVAL_POLICY_KEY,
        AI_AUTH_REVISION_KEY,
      ]),
    ]);
    const localRev = Number(stored?.[AI_AUTH_REVISION_KEY] || 0);
    if (Number.isFinite(localRev) && localRev > currentAuthRevision) {
      currentAuthRevision = localRev;
    }

    if (sessionRaw && typeof sessionRaw === 'object') {
      const sessionPolicy = normalizePolicy(sessionRaw, false);
      if (sessionPolicy.grantScope === 'session') {
        currentAuthRevision = Math.max(currentAuthRevision, sessionPolicy.revision);
        return { ...sessionPolicy, revision: currentAuthRevision };
      }
    }

    const legacyEnabled = stored?.[AI_RESOURCE_RETRIEVAL_CONSENT_KEY] === true;
    if (stored?.[AI_RETRIEVAL_POLICY_KEY]) {
      const rawPolicy = stored[AI_RETRIEVAL_POLICY_KEY] as Partial<AiRetrievalPolicy>;
      if (rawPolicy.grantScope === 'session') {
        return {
          ...defaultAiRetrievalPolicy(false),
          grantScope: 'session',
          revision: currentAuthRevision,
        };
      }
      const policy = normalizePolicy(rawPolicy, legacyEnabled);
      currentAuthRevision = Math.max(currentAuthRevision, policy.revision);
      if (stored[AI_RESOURCE_RETRIEVAL_CONSENT_KEY] === false) {
        return { ...policy, enabled: false, revision: currentAuthRevision };
      }
      return { ...policy, revision: currentAuthRevision };
    }
    return { ...defaultAiRetrievalPolicy(legacyEnabled), revision: currentAuthRevision };
  } catch {
    return defaultAiRetrievalPolicy(false);
  }
}

export async function isAiResourceRetrievalAllowed(): Promise<boolean> {
  const policy = await getAiRetrievalPolicy();
  return policy.enabled;
}

export async function setAiRetrievalPolicy(
  partial: Partial<Omit<AiRetrievalPolicy, 'revision'>> & { scopes?: Partial<AiRetrievalScopes> }
): Promise<AiRetrievalPolicy> {
  ensureStorageRevisionWatcher();
  const prev = await getAiRetrievalPolicy();
  const nextRevision = Math.max(currentAuthRevision, prev.revision) + 1;
  currentAuthRevision = nextRevision;
  const enabled = typeof partial.enabled === 'boolean' ? partial.enabled : prev.enabled;
  const grantScope: 'session' | 'persistent' = partial.grantScope ?? prev.grantScope;
  const next: AiRetrievalPolicy = {
    enabled,
    grantScope,
    revision: nextRevision,
    scopes: {
      title: enabled && (partial.scopes?.title ?? (prev.enabled ? prev.scopes.title : true)),
      snippet: enabled && (partial.scopes?.snippet ?? (prev.enabled ? prev.scopes.snippet : true)),
      body: enabled && (partial.scopes?.body ?? (prev.enabled ? prev.scopes.body : true)),
      office: enabled && (partial.scopes?.office ?? prev.scopes.office ?? false),
      sendToRemoteProvider:
        enabled && (partial.scopes?.sendToRemoteProvider ?? (prev.enabled ? prev.scopes.sendToRemoteProvider : true)),
    },
  };

  const narrowed =
    !enabled ||
    (prev.scopes.office && !next.scopes.office) ||
    (prev.scopes.body && !next.scopes.body) ||
    (prev.scopes.snippet && !next.scopes.snippet) ||
    (prev.scopes.title && !next.scopes.title) ||
    (prev.scopes.sendToRemoteProvider && !next.scopes.sendToRemoteProvider);

  if (narrowed) {
    notifyRevoked(nextRevision);
  }

  if (grantScope === 'session') {
    if (!hasSessionStorage()) {
      throw new Error('Session storage unavailable for session-scoped AI retrieval grant');
    }
    await chrome.storage.session.set({ [AI_SESSION_POLICY_KEY]: next });
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({
        [AI_RESOURCE_RETRIEVAL_CONSENT_KEY]: false,
        [AI_RETRIEVAL_POLICY_KEY]: {
          ...defaultAiRetrievalPolicy(false),
          grantScope: 'session',
          revision: nextRevision,
        },
        [AI_AUTH_REVISION_KEY]: nextRevision,
      });
    }
  } else {
    await clearSessionPolicy();
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({
        [AI_RESOURCE_RETRIEVAL_CONSENT_KEY]: next.enabled,
        [AI_RETRIEVAL_POLICY_KEY]: next,
        [AI_AUTH_REVISION_KEY]: nextRevision,
      });
    }
  }
  return next;
}

export async function setAiResourceRetrievalAllowed(enabled: boolean): Promise<void> {
  if (!enabled) {
    await revokeAiResourceRetrieval();
    return;
  }
  await setAiRetrievalPolicy({
    enabled: true,
    scopes: {
      title: true,
      snippet: true,
      body: true,
      office: false,
      sendToRemoteProvider: true,
    },
  });
}

export async function revokeAiResourceRetrieval(): Promise<AiRetrievalPolicy> {
  ensureStorageRevisionWatcher();
  let storedRev = currentAuthRevision;
  try {
    const stored = await readExtensionStorage([AI_AUTH_REVISION_KEY]);
    const localRev = Number(stored?.[AI_AUTH_REVISION_KEY] || 0);
    if (Number.isFinite(localRev) && localRev > storedRev) {
      storedRev = localRev;
    }
  } catch {}
  const nextRevision = Math.max(currentAuthRevision, storedRev) + 1;
  currentAuthRevision = nextRevision;
  notifyRevoked(nextRevision);
  const revoked: AiRetrievalPolicy = {
    enabled: false,
    grantScope: 'persistent',
    revision: nextRevision,
    scopes: {
      title: false,
      snippet: false,
      body: false,
      office: false,
      sendToRemoteProvider: false,
    },
  };
  await clearSessionPolicy();
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({
      [AI_RESOURCE_RETRIEVAL_CONSENT_KEY]: false,
      [AI_RETRIEVAL_POLICY_KEY]: revoked,
      [AI_AUTH_REVISION_KEY]: nextRevision,
    });
  }
  return revoked;
}
