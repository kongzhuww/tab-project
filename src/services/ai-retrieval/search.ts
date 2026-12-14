import { readExtensionStorage } from '../../core/storage-repo';
import { queryResourceIndex, resourceIndex, type ResourceModuleId } from '../resource-index';
import { getModuleGeneration, isModulePermittedByPolicy, validateResourceAccess } from './access-guard';
import {
  extractBodyText,
  findRecordById,
  moduleOwner,
  sanitizeUntrustedText,
  SOURCE_KEY_BY_MODULE,
  wrapUntrustedResourceExcerpt,
} from './content-integrity';
import { MAX_RESULTS_LIMIT } from './context-budget';
import {
  ensureStorageRevisionWatcher,
  getCurrentAiAuthRevision,
  registerActiveRetrievalController,
  unregisterActiveRetrievalController,
} from './policy';
import type {
  AiRetrievalPolicy,
  AuthorizedResourceResult,
  AuthorizedResourceSearchResponse,
  DataDestination,
  ResourceProjection,
} from './types';

export async function searchAuthorizedResources(options: {
  readonly query: string;
  readonly modules?: readonly ResourceModuleId[];
  readonly limit?: number;
  readonly includeExcerpt?: boolean;
  readonly projection?: ResourceProjection;
  readonly allowStaleCache?: boolean;
  readonly destination?: DataDestination;
  readonly isRemoteProvider?: boolean;
  readonly isModuleEnabled: (owner: string) => boolean;
  readonly isRetrievalAuthorized?: () => Promise<boolean> | boolean;
  readonly getPolicy?: () => Promise<AiRetrievalPolicy> | AiRetrievalPolicy;
  readonly readStorage?: (key: string) => Promise<unknown>;
  readonly readImages?: (signal: AbortSignal) => Promise<readonly { module: string; id: string; title: string; updatedAt: number }[]>;
  readonly signal?: AbortSignal;
}): Promise<AuthorizedResourceSearchResponse> {
  ensureStorageRevisionWatcher();
  const localController = new AbortController();
  registerActiveRetrievalController(localController);

  const forwardAbort = () => localController.abort(options.signal?.reason);
  if (options.signal?.aborted) {
    unregisterActiveRetrievalController(localController);
    return {
      authorized: false,
      authRevision: getCurrentAiAuthRevision(),
      blockedReason: '检索已取消',
      results: [],
    };
  }
  options.signal?.addEventListener('abort', forwardAbort, { once: true });

  let baselineRevision: number | null = null;
  const moduleGenBaseline = new Map<string, number>();

  const gate = async (mod?: ResourceModuleId) => {
    const owner = mod ? moduleOwner(mod) : '';
    if (owner && !moduleGenBaseline.has(owner)) {
      moduleGenBaseline.set(owner, getModuleGeneration(owner));
    }
    const res = await validateResourceAccess({
      signal: localController.signal,
      module: mod,
      destination: options.destination,
      isRemoteProvider: options.isRemoteProvider,
      expectedAuthRevision: baselineRevision,
      expectedModuleGeneration: owner ? moduleGenBaseline.get(owner) : undefined,
      operation: 'search',
      isModuleEnabled: options.isModuleEnabled,
      isRetrievalAuthorized: options.isRetrievalAuthorized,
      getPolicy: options.getPolicy,
    });
    if (baselineRevision === null && res.allowed) {
      baselineRevision = res.authRevision;
    }
    return res;
  };

  try {
    const preAuth = await gate();
    if (!preAuth.allowed) {
      return {
        authorized: false,
        authRevision: preAuth.authRevision,
        blockedReason: preAuth.reason,
        results: [],
      };
    }

    const requestedModules = options.modules?.length ? options.modules : null;
    const allowedModulesList = (requestedModules ?? (['article', 'prompt', 'book', 'office', 'image'] as const)).filter(
      (mod) => isModulePermittedByPolicy(mod, preAuth.policy, options.isModuleEnabled)
    );
    if (requestedModules && allowedModulesList.length === 0) {
      return {
        authorized: true,
        authRevision: preAuth.authRevision,
        freshness: 'fresh',
        blockedReason: '所选资料模块未开启或未获 AI 读取授权',
        results: [],
      };
    }

    const projection: ResourceProjection =
      options.projection ?? (options.includeExcerpt ? 'excerpt' : 'snippet');

    const effectiveEnabled = (owner: string) => {
      if (owner === 'office' && !preAuth.policy.scopes.office) return false;
      return options.isModuleEnabled(owner);
    };

    const read = options.readStorage ?? (async (key: string) => (await readExtensionStorage([key]))[key]);
    const collected =
      options.readStorage || options.readImages
        ? await resourceIndex.collect({
            enabled: effectiveEnabled,
            modules: allowedModulesList,
            read,
            readImages: options.readImages ?? (async () => []),
            signal: localController.signal,
          })
        : await resourceIndex.defaultCollect(effectiveEnabled, localController.signal);

    const postIndexAuth = await gate();
    if (!postIndexAuth.allowed) {
      return {
        authorized: false,
        authRevision: postIndexAuth.authRevision,
        blockedReason: postIndexAuth.reason,
        results: [],
      };
    }

    if (!options.allowStaleCache && collected.freshness !== 'fresh') {
      return {
        authorized: true,
        authRevision: postIndexAuth.authRevision,
        freshness: collected.freshness,
        blockedReason: '资料索引不可用或已过期，已拒绝自动使用陈旧缓存',
        results: [],
      };
    }

    const allowedModules = options.modules?.length ? new Set(options.modules) : null;
    const matched = queryResourceIndex(collected.entries, { query: options.query }).filter((entry) => {
      if (allowedModules && !allowedModules.has(entry.module)) return false;
      return isModulePermittedByPolicy(entry.module, postIndexAuth.policy, options.isModuleEnabled);
    });

    const limit = Math.max(1, Math.min(MAX_RESULTS_LIMIT, Math.round(options.limit ?? 8)));
    const sliced = matched.slice(0, limit);

    const cachedSources = new Map<string, unknown>();
    let results: AuthorizedResourceResult[] = [];

    for (const entry of sliced) {
      const stepAuth = await gate(entry.module);
      if (!stepAuth.allowed) {
        if (stepAuth.blockedByModuleDisabled) {
          const disabledOwner = moduleOwner(entry.module);
          results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
          continue;
        }
        return {
          authorized: false,
          authRevision: stepAuth.authRevision,
          blockedReason: stepAuth.reason,
          results: [],
        };
      }

      const wantExcerpt =
        (projection === 'excerpt' || options.includeExcerpt === true) && stepAuth.policy.scopes.body;
      const wantSnippet =
        (projection === 'snippet' || projection === 'excerpt') && stepAuth.policy.scopes.snippet;

      let untrustedExcerpt: string | undefined;

      if (wantExcerpt && entry.module !== 'image') {
        const sourceMeta = SOURCE_KEY_BY_MODULE[entry.module];
        if (sourceMeta) {
          if (!cachedSources.has(sourceMeta.key)) {
            try {
              cachedSources.set(sourceMeta.key, await read(sourceMeta.key));
            } catch {
              cachedSources.set(sourceMeta.key, null);
            }
          }

          const postReadAuth = await gate(entry.module);
          if (!postReadAuth.allowed) {
            if (postReadAuth.blockedByModuleDisabled) {
              const disabledOwner = moduleOwner(entry.module);
              results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
              continue;
            }
            return {
              authorized: false,
              authRevision: postReadAuth.authRevision,
              blockedReason: postReadAuth.reason,
              results: [],
            };
          }

          const rec = findRecordById(entry.module, cachedSources.get(sourceMeta.key), entry.id);
          if (rec) {
            const body = extractBodyText(entry.module, rec);
            if (body.trim()) {
              untrustedExcerpt = wrapUntrustedResourceExcerpt(
                {
                  module: entry.module,
                  id: entry.id,
                  title: postReadAuth.policy.scopes.title ? entry.title : '[未授权标题]',
                },
                body
              );
            }
          }
        }
      }

      results.push({
        module: entry.module,
        id: entry.id,
        updatedAt: entry.updatedAt,
        ...(projection !== 'identity'
          ? {
              ...(stepAuth.policy.scopes.title ? { title: sanitizeUntrustedText(entry.title, 120) } : {}),
              tags: entry.tags.map((t) => sanitizeUntrustedText(t, 40)),
              contentHash: entry.contentHash,
            }
          : {}),
        ...(wantSnippet && entry.snippet ? { snippet: sanitizeUntrustedText(entry.snippet, 160) } : {}),
        ...(untrustedExcerpt ? { untrustedExcerpt } : {}),
      });
    }

    const finalAuth = await gate();
    if (!finalAuth.allowed) {
      return {
        authorized: false,
        authRevision: finalAuth.authRevision,
        blockedReason: finalAuth.reason,
        results: [],
      };
    }

    // Re-filter against final module states in case an owner was disabled while iterating items.
    results = results.filter((r) => isModulePermittedByPolicy(r.module, finalAuth.policy, options.isModuleEnabled));

    return {
      authorized: true,
      authRevision: finalAuth.authRevision,
      freshness: collected.freshness,
      results: Object.freeze(results),
    };
  } catch (err) {
    if (localController.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
      return {
        authorized: false,
        authRevision: getCurrentAiAuthRevision(),
        blockedReason: 'AI 跨模块资料检索已撤销或中止',
        results: [],
      };
    }
    throw err;
  } finally {
    options.signal?.removeEventListener('abort', forwardAbort);
    unregisterActiveRetrievalController(localController);
  }
}
