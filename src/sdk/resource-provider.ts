import type { ResourceModuleId } from '../services/resource-index';

export interface ResourceProviderMetadata {
  readonly module: ResourceModuleId;
  readonly id: string;
  readonly title: string;
  readonly updatedAt: number;
  readonly snippet?: string;
  readonly tags?: readonly string[];
  readonly contentHash?: string;
  readonly hasVerifiedHash?: boolean;
  readonly byteSize?: number;
}

export interface ResourceProviderContent {
  readonly module: ResourceModuleId;
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

export interface ResourceProvider {
  readonly id: ResourceModuleId;
  readonly label: string;
  readonly ownerModule: string;
  readonly storageKeys: readonly string[];
  isEnabled?: (enabledFn: (owner: string) => boolean) => boolean;
  getRevision(read: (key: string) => Promise<unknown>): Promise<string>;
  listMetadata(ctx: {
    read: (key: string) => Promise<unknown>;
    signal: AbortSignal;
    includeSnippet: boolean;
  }): Promise<readonly ResourceProviderMetadata[]>;
  readContent?(ctx: {
    id: string;
    read: (key: string) => Promise<unknown>;
    signal: AbortSignal;
  }): Promise<ResourceProviderContent | null>;
  open?(id: string): Promise<void> | void;
  subscribeChanges?(handler: () => void): () => void;
}

const providers = new Map<ResourceModuleId, ResourceProvider>();

export function registerResourceProvider(provider: ResourceProvider): () => void {
  providers.set(provider.id, Object.freeze({ ...provider, storageKeys: Object.freeze([...provider.storageKeys]) }));
  return () => {
    if (providers.get(provider.id)?.id === provider.id) {
      providers.delete(provider.id);
    }
  };
}

export function getResourceProvider(id: ResourceModuleId): ResourceProvider | undefined {
  return providers.get(id);
}

export function listResourceProviders(): readonly ResourceProvider[] {
  return Object.freeze([...providers.values()]);
}
