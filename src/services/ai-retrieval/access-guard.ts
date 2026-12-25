import type { ResourceModuleId } from '../resource-index';
import { moduleOwner } from './content-integrity';
import {
  defaultAiRetrievalPolicy,
  ensureStorageRevisionWatcher,
  getAiRetrievalPolicy,
  getCurrentAiAuthRevision,
} from './policy';
import type {
  AiRetrievalPolicy,
  DataDestination,
  ResourceAccessValidationInput,
  ResourceAccessValidationResult,
} from './types';

declare const chrome: any;

const moduleGenerations = new Map<string, number>();
let moduleWatcherInstalled = false;

function ensureModuleGenerationWatcher(): void {
  if (moduleWatcherInstalled) return;
  moduleWatcherInstalled = true;
  if (typeof chrome !== 'undefined' && chrome?.storage?.onChanged?.addListener) {
    chrome.storage.onChanged.addListener((changes: Record<string, unknown>, areaName: string) => {
      if (areaName === 'local' && changes?.logicweaver_installed_dock_modules) {
        for (const owner of moduleGenerations.keys()) {
          moduleGenerations.set(owner, (moduleGenerations.get(owner) ?? 0) + 1);
        }
        moduleGenerations.set('*', (moduleGenerations.get('*') ?? 0) + 1);
      }
    });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('tab-project:module-state-changed', (evt: Event) => {
      const id = String((evt as CustomEvent<{ id?: string }>).detail?.id || '*');
      notifyModuleStateChanged(id);
    });
  }
}

export function getModuleGeneration(owner?: string): number {
  ensureModuleGenerationWatcher();
  if (!owner) return moduleGenerations.get('*') ?? 0;
  return (moduleGenerations.get(owner) ?? 0) + (moduleGenerations.get('*') ?? 0);
}

export function notifyModuleStateChanged(owner: string): number {
  const next = (moduleGenerations.get(owner) ?? 0) + 1;
  moduleGenerations.set(owner, next);
  return next;
}

/**
 * Resolves explicit data boundary for a provider or agent target.
 * Only verified strict loopback endpoints (localhost / 127.0.0.1 / [::1]) count as 'local-device';
 * remote Ollama endpoints, cloud providers, and unverified native CLI models default fail-closed.
 */
export function resolveProviderDataDestination(input: {
  readonly baseUrl?: string;
  readonly isNative?: boolean;
}): DataDestination {
  if (input.isNative) {
    // Local CLI agents (Pi/Claude/Codex/ACP) typically route prompts to remote cloud APIs unless proven loopback.
    if (!input.baseUrl) return 'unknown';
  }
  const raw = String(input.baseUrl || '').trim();
  if (!raw) return 'unknown';
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return 'local-device';
    }
    return 'remote-provider';
  } catch {
    return 'unknown';
  }
}

export function isModulePermittedByPolicy(
  module: ResourceModuleId,
  policy: AiRetrievalPolicy,
  isModuleEnabled: (owner: string) => boolean
): boolean {
  const owner = moduleOwner(module);
  if (owner && !isModuleEnabled(owner)) return false;
  if (module === 'office' && !policy.scopes.office) return false;
  return true;
}

/**
 * Single authoritative gate checking AI authorization, authRevision continuity,
 * live module enablement + module generation, and DataDestination boundaries.
 */
export async function validateResourceAccess(
  input: ResourceAccessValidationInput
): Promise<ResourceAccessValidationResult> {
  ensureStorageRevisionWatcher();
  ensureModuleGenerationWatcher();

  if (input.signal?.aborted) {
    return {
      allowed: false,
      reasonCode: 'CANCELLED',
      policy: defaultAiRetrievalPolicy(false),
      authRevision: getCurrentAiAuthRevision(),
      reason: 'AI 跨模块资料检索授权已撤销或中止',
    };
  }

  const rawPolicy = input.getPolicy ? await input.getPolicy() : await getAiRetrievalPolicy();
  if (input.signal?.aborted) {
    return {
      allowed: false,
      reasonCode: 'CANCELLED',
      policy: defaultAiRetrievalPolicy(false),
      authRevision: getCurrentAiAuthRevision(),
      reason: 'AI 跨模块资料检索授权已撤销或中止',
    };
  }

  const effectivePolicy =
    input.isRetrievalAuthorized && !input.getPolicy && !rawPolicy.enabled
      ? defaultAiRetrievalPolicy(true)
      : rawPolicy;
  const customAllowed = input.isRetrievalAuthorized
    ? await input.isRetrievalAuthorized()
    : effectivePolicy.enabled;
  const liveRevision = Math.max(getCurrentAiAuthRevision(), effectivePolicy.revision);

  if (!customAllowed) {
    return {
      allowed: false,
      policy: effectivePolicy,
      authRevision: liveRevision,
      reasonCode: 'RETRIEVAL_DISABLED',
      reason: '尚未开启或已撤销 AI 跨模块资料检索授权',
    };
  }

  if (
    typeof input.expectedAuthRevision === 'number' &&
    input.expectedAuthRevision > 0 &&
    liveRevision !== input.expectedAuthRevision
  ) {
    return {
      allowed: false,
      policy: effectivePolicy,
      authRevision: liveRevision,
      reasonCode: 'AUTH_CHANGED',
      reason: 'AI 跨模块资料检索授权版本已变更',
    };
  }

  if (input.module) {
    const owner = moduleOwner(input.module);
    if (owner && input.isModuleEnabled && !input.isModuleEnabled(owner)) {
      return {
        allowed: false,
        policy: effectivePolicy,
        authRevision: liveRevision,
        blockedByModuleDisabled: true,
        reasonCode: 'MODULE_DISABLED',
        reason: `所属组件（${input.module}）已停用，已拒绝读取或发送其资料`,
      };
    }
    if (
      typeof input.expectedModuleGeneration === 'number' &&
      getModuleGeneration(owner) !== input.expectedModuleGeneration
    ) {
      return {
        allowed: false,
        policy: effectivePolicy,
        authRevision: liveRevision,
        blockedByModuleDisabled: true,
        reasonCode: 'MODULE_CHANGED',
        reason: `所属组件（${input.module}）启用状态已变更，请重新检索`,
      };
    }
    if (input.module === 'office' && !effectivePolicy.scopes.office) {
      return {
        allowed: false,
        policy: effectivePolicy,
        authRevision: liveRevision,
        reasonCode: 'OFFICE_SCOPE_REQUIRED',
        reason: '未开启 Office 资料读取权限，已阻止读取表格',
      };
    }
  }

  if (input.destination !== undefined || input.isRemoteProvider !== undefined || input.operation === 'send') {
    const destination: DataDestination =
      input.destination ?? (input.isRemoteProvider === false ? 'local-device' : 'remote-provider');
    if (destination !== 'local-device' && !effectivePolicy.scopes.sendToRemoteProvider) {
      return {
        allowed: false,
        policy: effectivePolicy,
        authRevision: liveRevision,
        reasonCode: 'REMOTE_SEND_DISABLED',
        reason:
          destination === 'unknown'
            ? '无法确认当前 AI 终点仅为本机运行，当前策略禁止向外发送本地资料。'
            : '当前策略禁止将本地资料发送至远程 AI 服务商。',
      };
    }
  }

  return {
    allowed: true,
    policy: effectivePolicy,
    authRevision: liveRevision,
  };
}
