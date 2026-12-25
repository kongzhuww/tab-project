import type { IndexFreshness, ResourceModuleId } from '../resource-index';

export type ResourceProjection = 'identity' | 'metadata' | 'snippet' | 'excerpt';
export type DataDestination = 'local-device' | 'remote-provider' | 'unknown';

export interface AiRetrievalScopes {
  readonly title: boolean;
  readonly snippet: boolean;
  readonly body: boolean;
  readonly office: boolean;
  readonly sendToRemoteProvider: boolean;
}

export interface AiRetrievalPolicy {
  readonly enabled: boolean;
  readonly grantScope: 'session' | 'persistent';
  readonly revision: number;
  readonly scopes: AiRetrievalScopes;
}

export interface AuthorizedResourceResult {
  readonly module: ResourceModuleId;
  readonly id: string;
  readonly title?: string;
  readonly updatedAt: number;
  readonly snippet?: string;
  readonly tags?: readonly string[];
  readonly contentHash?: string;
  readonly untrustedExcerpt?: string;
}

export interface AuthorizedResourceSearchResponse {
  readonly authorized: boolean;
  readonly authRevision: number;
  readonly freshness?: IndexFreshness;
  readonly blockedReason?: string;
  readonly results: readonly AuthorizedResourceResult[];
}

export interface StagedAiResourceContext {
  readonly authRevision: number;
  readonly query: string;
  readonly items: readonly AuthorizedResourceResult[];
  readonly estimatedTokens: number;
}

export interface RequestedResourceRef {
  readonly module: ResourceModuleId;
  readonly id: string;
  readonly expectedUpdatedAt?: number;
  readonly expectedContentHash?: string;
}

export interface ResolvedResourceIssue {
  readonly module: ResourceModuleId;
  readonly id: string;
  readonly reason: 'missing' | 'disabled' | 'unauthorized' | 'changed' | 'unverified' | 'stale' | 'truncated';
  readonly detail: string;
}

export interface ResolveAuthorizedResourcesResponse {
  readonly authorized: boolean;
  readonly authRevision: number;
  readonly freshness?: IndexFreshness;
  readonly blockedReason?: string;
  readonly requiresConfirmation: boolean;
  readonly results: readonly AuthorizedResourceResult[];
  readonly issues: readonly ResolvedResourceIssue[];
  readonly estimatedTokens: number;
  readonly totalChars: number;
  readonly truncated: boolean;
}

export interface ResourceAccessValidationInput {
  readonly signal?: AbortSignal;
  readonly module?: ResourceModuleId;
  readonly destination?: DataDestination;
  readonly isRemoteProvider?: boolean;
  readonly expectedAuthRevision?: number | null;
  readonly expectedModuleGeneration?: number;
  readonly operation?: 'search' | 'resolve' | 'send';
  readonly isModuleEnabled?: (owner: string) => boolean;
  readonly isRetrievalAuthorized?: () => Promise<boolean> | boolean;
  readonly getPolicy?: () => Promise<AiRetrievalPolicy> | AiRetrievalPolicy;
}

export interface ResourceAccessValidationResult {
  readonly allowed: boolean;
  readonly policy: AiRetrievalPolicy;
  readonly authRevision: number;
  readonly reason?: string;
  readonly blockedByModuleDisabled?: boolean;
  readonly reasonCode?: 'RETRIEVAL_DISABLED' | 'AUTH_CHANGED' | 'CANCELLED' | 'MODULE_DISABLED' | 'MODULE_CHANGED' | 'OFFICE_SCOPE_REQUIRED' | 'REMOTE_SEND_DISABLED';
}
