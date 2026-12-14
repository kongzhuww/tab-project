import { readExtensionStorage } from '../../core/storage-repo';
import { resourceIndex, type ResourceIndexEntry } from '../resource-index';
import { getModuleGeneration, validateResourceAccess } from './access-guard';
import {
  computeCanonicalResourceHash,
  extractBodyText,
  extractEntrySnippet,
  extractEntryTitle,
  findRecordById,
  moduleOwner,
  sanitizeUntrustedText,
  SOURCE_KEY_BY_MODULE,
  wrapUntrustedResourceExcerpt,
} from './content-integrity';
import {
  estimateResourceContextTokens,
  MAX_SELECTED_CONTEXT_ITEMS,
  MAX_TOTAL_CONTEXT_CHARS,
} from './context-budget';
import {
  ensureStorageRevisionWatcher,
  getCurrentAiAuthRevision,
  registerActiveRetrievalController,
  unregisterActiveRetrievalController,
} from './policy';
import type {
  AiRetrievalPolicy,
  AuthorizedResourceResult,
  DataDestination,
  RequestedResourceRef,
  ResolveAuthorizedResourcesResponse,
  ResolvedResourceIssue,
  ResourceProjection,
  StagedAiResourceContext,
} from './types';

function failedResolveResponse(blockedReason: string, authRevision = getCurrentAiAuthRevision()): ResolveAuthorizedResourcesResponse {
  return {
    authorized: false,
    authRevision,
    blockedReason,
    requiresConfirmation: false,
    results: [],
    issues: [],
    estimatedTokens: 0,
    totalChars: 0,
    truncated: false,
  };
}

/**
 * Resolves exact selected resources by (module, id) in caller order without any top-N cutoff.
 * Uses unified validateResourceAccess before read, after read, before excerpt build, and before return,
 * and recomputes canonical content hashes from authoritative records even when raw records lack stored hashes.
 */
export async function resolveAuthorizedResourcesByIds(
  items: readonly RequestedResourceRef[],
  options: {
    readonly expectedAuthRevision?: number;
    readonly destination?: DataDestination;
    readonly isRemoteProvider?: boolean;
    readonly projection?: ResourceProjection;
    readonly allowStaleCache?: boolean;
    readonly maxItems?: number;
    readonly maxTotalChars?: number;
    readonly isModuleEnabled: (owner: string) => boolean;
    readonly isRetrievalAuthorized?: () => Promise<boolean> | boolean;
    readonly getPolicy?: () => Promise<AiRetrievalPolicy> | AiRetrievalPolicy;
    readonly readStorage?: (key: string) => Promise<unknown>;
    readonly readImages?: (
      signal: AbortSignal
    ) => Promise<readonly { module: string; id: string; title: string; updatedAt: number; contentHash?: string; snippet?: string }[]>;
    readonly signal?: AbortSignal;
  }
): Promise<ResolveAuthorizedResourcesResponse> {
  ensureStorageRevisionWatcher();
  const localController = new AbortController();
  registerActiveRetrievalController(localController);

  const forwardAbort = () => localController.abort(options.signal?.reason);
  if (options.signal?.aborted) {
    unregisterActiveRetrievalController(localController);
    return failedResolveResponse('检索已取消');
  }
  options.signal?.addEventListener('abort', forwardAbort, { once: true });

  let baselineRevision: number | null =
    typeof options.expectedAuthRevision === 'number' && options.expectedAuthRevision > 0
      ? options.expectedAuthRevision
      : null;
  const moduleGenBaseline = new Map<string, number>();

  const gate = async (mod?: RequestedResourceRef['module']) => {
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
      operation: options.isRemoteProvider !== undefined || options.destination !== undefined ? 'send' : 'resolve',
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
      return failedResolveResponse(preAuth.reason || '未开启 AI 跨模块资料检索授权', preAuth.authRevision);
    }

    const projection: ResourceProjection = options.projection ?? 'excerpt';
    const maxItems = Math.max(1, Math.min(MAX_SELECTED_CONTEXT_ITEMS, Math.round(options.maxItems ?? MAX_SELECTED_CONTEXT_ITEMS)));
    const maxTotalChars = Math.max(400, Math.round(options.maxTotalChars ?? MAX_TOTAL_CONTEXT_CHARS));
    const read = options.readStorage ?? (async (key: string) => (await readExtensionStorage([key]))[key]);
    const issues: ResolvedResourceIssue[] = [];
    let results: AuthorizedResourceResult[] = [];
    const cachedSources = new Map<string, { ok: boolean; value: unknown }>();
    let cachedImageMap: Map<string, ResourceIndexEntry> | null = null;
    let totalChars = 0;
    let truncated = false;
    let requiresConfirmation = false;
    let hasStale = false;

    for (const req of items) {
      const preItemAuth = await gate(req.module);
      if (!preItemAuth.allowed) {
        if (preItemAuth.blockedByModuleDisabled) {
          const disabledOwner = moduleOwner(req.module);
          results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
          issues.push({ module: req.module, id: req.id, reason: 'disabled', detail: preItemAuth.reason || '所属模块已停用' });
          continue;
        }
        if (req.module === 'office' && !preItemAuth.policy.scopes.office) {
          issues.push({ module: req.module, id: req.id, reason: 'unauthorized', detail: preItemAuth.reason || '未开启 Office 读取权限' });
          continue;
        }
        return failedResolveResponse(preItemAuth.reason || '资料授权校验失败', preItemAuth.authRevision);
      }

      if (results.length >= maxItems) {
        truncated = true;
        issues.push({
          module: req.module,
          id: req.id,
          reason: 'truncated',
          detail: `超出单次最多附带 ${maxItems} 份资料上限，已跳过后续资料`,
        });
        continue;
      }

      let rawTitle = '';
      let rawSnippet = '';
      let rawBody = '';
      let updatedAt = 0;
      let contentHash = '';
      let tags: string[] = [];

      if (req.module === 'image') {
        if (!cachedImageMap) {
          cachedImageMap = new Map();
          if (options.readImages) {
            try {
              const imgs = await options.readImages(localController.signal);
              for (const img of imgs) {
                cachedImageMap.set(img.id, {
                  module: 'image',
                  id: img.id,
                  title: img.title || '图片',
                  updatedAt: Number(img.updatedAt || 0),
                  snippet: img.snippet || '',
                  tags: ['图片'],
                  contentHash: img.contentHash || '',
                  hasVerifiedHash: Boolean(img.contentHash),
                  byteSize: 0,
                  lastAccessedAt: 0,
                });
              }
            } catch {
              hasStale = true;
            }
          } else {
            const collected = await resourceIndex.defaultCollect(options.isModuleEnabled, localController.signal);
            if (collected.freshness !== 'fresh') hasStale = true;
            for (const entry of collected.entries) {
              if (entry.module === 'image') cachedImageMap.set(entry.id, entry);
            }
          }
        }
        const postImageAuth = await gate(req.module);
        if (!postImageAuth.allowed) {
          if (postImageAuth.blockedByModuleDisabled) {
            const disabledOwner = moduleOwner(req.module);
            results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
            issues.push({ module: req.module, id: req.id, reason: 'disabled', detail: postImageAuth.reason || '所属模块已停用' });
            continue;
          }
          return failedResolveResponse(postImageAuth.reason || '资料授权已撤销', postImageAuth.authRevision);
        }
        const foundImg = cachedImageMap.get(req.id);
        if (!foundImg) {
          issues.push({ module: req.module, id: req.id, reason: 'missing', detail: '所选图片已不存在或已被删除' });
          continue;
        }
        rawTitle = foundImg.title;
        rawSnippet = foundImg.snippet || '';
        updatedAt = foundImg.updatedAt;
        contentHash = foundImg.contentHash;
        tags = [...foundImg.tags];
      } else {
        const sourceMeta = SOURCE_KEY_BY_MODULE[req.module];
        if (!sourceMeta) {
          issues.push({ module: req.module, id: req.id, reason: 'unauthorized', detail: `未知资料来源 ${req.module}` });
          continue;
        }
        if (!cachedSources.has(sourceMeta.key)) {
          try {
            const val = await read(sourceMeta.key);
            cachedSources.set(sourceMeta.key, { ok: true, value: val });
          } catch {
            cachedSources.set(sourceMeta.key, { ok: false, value: null });
          }
        }

        // Re-check AI auth AND module enablement right after async storage read!
        const postReadAuth = await gate(req.module);
        if (!postReadAuth.allowed) {
          if (postReadAuth.blockedByModuleDisabled) {
            const disabledOwner = moduleOwner(req.module);
            results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
            issues.push({ module: req.module, id: req.id, reason: 'disabled', detail: postReadAuth.reason || '所属模块已停用' });
            continue;
          }
          return failedResolveResponse(postReadAuth.reason || '资料授权已撤销', postReadAuth.authRevision);
        }

        const sourceState = cachedSources.get(sourceMeta.key)!;
        if (!sourceState.ok) {
          hasStale = true;
          issues.push({ module: req.module, id: req.id, reason: 'stale', detail: '源数据读取失败，已拒绝使用陈旧摘要' });
          continue;
        }
        const rec = findRecordById(req.module, sourceState.value, req.id);
        if (!rec) {
          issues.push({ module: req.module, id: req.id, reason: 'missing', detail: '所选资料已不存在或已被删除' });
          continue;
        }

        rawTitle = extractEntryTitle(req.module, rec);
        rawSnippet = extractEntrySnippet(req.module, rec);
        rawBody = extractBodyText(req.module, rec);
        updatedAt = Number(rec.updatedAt || rec.createdAt || 0);
        // Recompute canonical SHA-256 directly from authoritative record (even when raw record lacks stored hash).
        contentHash = await computeCanonicalResourceHash(req.module, rec);
        if (!contentHash && typeof rec.contentHash === 'string') {
          contentHash = rec.contentHash;
        }
        if (Array.isArray(rec.tags)) tags = rec.tags.map((t: unknown) => String(t || '')).filter(Boolean);
      }

      // Check again right before building excerpt in case hashing yielded microtasks during module toggle / revocation.
      const preExcerptAuth = await gate(req.module);
      if (!preExcerptAuth.allowed) {
        if (preExcerptAuth.blockedByModuleDisabled) {
          const disabledOwner = moduleOwner(req.module);
          results = results.filter((r) => moduleOwner(r.module) !== disabledOwner);
          issues.push({ module: req.module, id: req.id, reason: 'disabled', detail: preExcerptAuth.reason || '所属模块已停用' });
          continue;
        }
        return failedResolveResponse(preExcerptAuth.reason || '资料授权已撤销', preExcerptAuth.authRevision);
      }

      if (req.expectedContentHash) {
        if (!contentHash) {
          requiresConfirmation = true;
          issues.push({
            module: req.module,
            id: req.id,
            reason: 'unverified',
            detail: `无法重新计算资料《${rawTitle || req.id}》的内容哈希，请刷新核对后确认发送`,
          });
        } else if (contentHash !== req.expectedContentHash) {
          requiresConfirmation = true;
          issues.push({
            module: req.module,
            id: req.id,
            reason: 'changed',
            detail: `资料《${rawTitle || req.id}》正文内容自选择后已被修改，需要确认后发送`,
          });
        }
      } else if (typeof req.expectedUpdatedAt === 'number' && req.expectedUpdatedAt > 0 && updatedAt > 0 && updatedAt !== req.expectedUpdatedAt) {
        requiresConfirmation = true;
        issues.push({
          module: req.module,
          id: req.id,
          reason: 'changed',
          detail: `资料《${rawTitle || req.id}》自选择后已被修改，需要确认后发送`,
        });
      }

      const wantSnippet =
        (projection === 'snippet' || projection === 'excerpt') && preExcerptAuth.policy.scopes.snippet;
      const wantExcerpt = projection === 'excerpt' && preExcerptAuth.policy.scopes.body && req.module !== 'image';

      const safeTitle = preExcerptAuth.policy.scopes.title ? sanitizeUntrustedText(rawTitle, 120) : undefined;
      const safeSnippet = wantSnippet && rawSnippet ? sanitizeUntrustedText(rawSnippet, 160) : undefined;
      let untrustedExcerpt =
        wantExcerpt && rawBody.trim()
          ? wrapUntrustedResourceExcerpt(
              {
                module: req.module,
                id: req.id,
                title: safeTitle || '[未授权标题]',
              },
              rawBody
            )
          : undefined;

      const entryCost =
        (safeTitle?.length ?? 0) + (safeSnippet?.length ?? 0) + (untrustedExcerpt?.length ?? 0) + 32;
      if (totalChars + entryCost > maxTotalChars) {
        const remaining = maxTotalChars - totalChars - ((safeTitle?.length ?? 0) + (safeSnippet?.length ?? 0) + 64);
        if (untrustedExcerpt && remaining >= 120) {
          untrustedExcerpt = wrapUntrustedResourceExcerpt(
            {
              module: req.module,
              id: req.id,
              title: safeTitle || '[未授权标题]',
            },
            sanitizeUntrustedText(rawBody, remaining)
          );
          truncated = true;
          issues.push({
            module: req.module,
            id: req.id,
            reason: 'truncated',
            detail: `资料《${safeTitle || req.id}》正文因总上下文预算限制已截断`,
          });
        } else {
          truncated = true;
          issues.push({
            module: req.module,
            id: req.id,
            reason: 'truncated',
            detail: `资料《${safeTitle || req.id}》因达到总上下文字符上限 (${maxTotalChars}) 已被跳过`,
          });
          continue;
        }
      }

      totalChars +=
        (safeTitle?.length ?? 0) + (safeSnippet?.length ?? 0) + (untrustedExcerpt?.length ?? 0) + 32;

      results.push({
        module: req.module,
        id: req.id,
        updatedAt,
        ...(projection !== 'identity'
          ? {
              ...(safeTitle ? { title: safeTitle } : {}),
              tags: tags.map((t) => sanitizeUntrustedText(t, 40)),
              ...(contentHash ? { contentHash } : {}),
            }
          : {}),
        ...(safeSnippet ? { snippet: safeSnippet } : {}),
        ...(untrustedExcerpt ? { untrustedExcerpt } : {}),
      });
    }

    const finalAuth = await gate();
    if (!finalAuth.allowed) {
      return failedResolveResponse(finalAuth.reason || '发送前授权校验失败', finalAuth.authRevision);
    }

    // Final per-module safety pass across assembled results before returning.
    const surviving: AuthorizedResourceResult[] = [];
    for (const r of results) {
      const checkMod = await gate(r.module);
      if (checkMod.allowed) {
        surviving.push(r);
      } else {
        issues.push({
          module: r.module,
          id: r.id,
          reason: checkMod.blockedByModuleDisabled ? 'disabled' : 'unauthorized',
          detail: checkMod.reason || '模块已停用或未授权',
        });
      }
    }

    const finalTokens = surviving.length > 0 ? estimateResourceContextTokens(surviving) : 0;
    const finalTotalChars = surviving.reduce(
      (acc, r) => acc + (r.title?.length ?? 0) + (r.snippet?.length ?? 0) + (r.untrustedExcerpt?.length ?? 0) + 32,
      0
    );

    return {
      authorized: true,
      authRevision: finalAuth.authRevision,
      freshness: hasStale ? 'stale' : 'fresh',
      requiresConfirmation,
      results: Object.freeze(surviving),
      issues: Object.freeze(issues),
      estimatedTokens: finalTokens,
      totalChars: finalTotalChars,
      truncated,
    };
  } catch (err) {
    if (localController.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
      return failedResolveResponse('AI 跨模块资料检索已撤销或中止');
    }
    throw err;
  } finally {
    options.signal?.removeEventListener('abort', forwardAbort);
    unregisterActiveRetrievalController(localController);
  }
}

export async function validatePreSendRetrievalContext(
  staged: StagedAiResourceContext | null | undefined,
  options: {
    readonly destination?: DataDestination;
    readonly isRemoteProvider?: boolean;
    readonly isModuleEnabled?: (owner: string) => boolean;
    readonly isRetrievalAuthorized?: () => Promise<boolean> | boolean;
    readonly getPolicy?: () => Promise<AiRetrievalPolicy> | AiRetrievalPolicy;
  }
): Promise<{ allowed: boolean; reason?: string }> {
  if (!staged || staged.items.length === 0) return { allowed: true };
  for (const item of staged.items) {
    const check = await validateResourceAccess({
      module: item.module,
      destination: options.destination,
      isRemoteProvider: options.isRemoteProvider,
      expectedAuthRevision: staged.authRevision,
      operation: 'send',
      isModuleEnabled: options.isModuleEnabled,
      isRetrievalAuthorized: options.isRetrievalAuthorized,
      getPolicy: options.getPolicy,
    });
    if (!check.allowed) {
      return { allowed: false, reason: check.reason };
    }
  }
  return { allowed: true };
}
