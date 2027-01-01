import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  estimateResourceContextTokens,
  onAiRetrievalRevoked,
  resolveAuthorizedResourcesByIds,
  searchAuthorizedResources,
  validatePreSendRetrievalContext,
  type AuthorizedResourceResult,
  type DataDestination,
  type StagedAiResourceContext,
} from "../services/ai-resource-retrieval";

const BLOCKING_ISSUE_REASONS = new Set(["missing", "stale", "unauthorized", "disabled", "unverified"]);

function candidateKey(item: AuthorizedResourceResult): string {
  return `${item.module}:${item.id}`;
}

function formatModifiedConfirmationSignature(items: ReadonlyArray<AuthorizedResourceResult>): string {
  return items.map((r) => `${r.module}:${r.id}:${r.updatedAt}:${r.contentHash || ""}`).join("|");
}

export interface UseResourceRetrievalOptions {
  getDraftText: () => string;
  isModuleEnabled: (owner: string) => boolean;
}

export interface ResolveRetrievalSendInput {
  query: string;
  authRevision: number;
  destination: DataDestination;
  isRemoteProvider: boolean;
  snapshotMatches: () => boolean;
}

export type ResolveRetrievalSendResult =
  | { ok: true; contextBlock: string }
  | { ok: false; notice?: string };

export function useResourceRetrieval(options: UseResourceRetrievalOptions) {
  const retrievedCandidates = ref<AuthorizedResourceResult[]>([]);
  const selectedCandidateKeys = ref<string[]>([]);
  const retrievedAuthRevision = ref(0);
  const retrievalSearching = ref(false);
  const retrievalPanelOpen = ref(false);
  const retrievalNotice = ref("");
  const confirmedModifiedSignature = ref("");
  const draftMutationVersion = ref(0);

  const selectedRetrievalItems = computed(() =>
    selectedCandidateKeys.value
      .map((key) => retrievedCandidates.value.find((item) => candidateKey(item) === key))
      .filter((item): item is AuthorizedResourceResult => Boolean(item))
  );
  const estimatedRetrievalTokens = computed(() => estimateResourceContextTokens(selectedRetrievalItems.value));

  // 检索反馈只属于发起检索的草稿；切换后忽略晚到的旧结果。
  let retrievalRequest = 0;

  function resetRetrievalNotice(): void {
    retrievalRequest++;
    retrievalSearching.value = false;
    retrievalNotice.value = "";
  }

  function clearStagedRetrieval(): void {
    resetRetrievalNotice();
    retrievedCandidates.value = [];
    selectedCandidateKeys.value = [];
    retrievedAuthRevision.value = 0;
    retrievalPanelOpen.value = false;
    confirmedModifiedSignature.value = "";
    draftMutationVersion.value += 1;
  }

  let stopRevocationWatch: (() => void) | null = null;
  onMounted(() => {
    stopRevocationWatch = onAiRetrievalRevoked(() => {
      const hadContext = retrievedCandidates.value.length > 0;
      clearStagedRetrieval();
      if (hadContext) retrievalNotice.value = "跨模块资料授权已撤销，待发送资料上下文已自动清空。";
    });
  });

  onBeforeUnmount(() => {
    stopRevocationWatch?.();
    stopRevocationWatch = null;
  });

  async function searchStagedResources(rawQuery?: string): Promise<void> {
    const q = (rawQuery ?? options.getDraftText().replace(/^@资料\s*/i, "")).trim();
    const request = ++retrievalRequest;
    retrievalNotice.value = "";
    retrievalSearching.value = true;
    try {
      const res = await searchAuthorizedResources({
        query: q,
        projection: "snippet",
        includeExcerpt: false,
        limit: 8,
        isModuleEnabled: options.isModuleEnabled,
      });
      if (request !== retrievalRequest) return;
      if (!res.authorized) {
        clearStagedRetrieval();
        retrievalNotice.value = res.blockedReason || "尚未开启 AI 跨模块资料检索授权（请在设置 → MCP 工具中开启）。";
        return;
      }
      retrievedCandidates.value = [...res.results];
      selectedCandidateKeys.value = res.results.slice(0, 3).map(candidateKey);
      retrievedAuthRevision.value = res.authRevision;
      confirmedModifiedSignature.value = "";
      draftMutationVersion.value += 1;
      retrievalPanelOpen.value = true;
      if (!res.results.length) {
        retrievalNotice.value = res.blockedReason || "未找到匹配的本地资料。";
      }
    } finally {
      if (request === retrievalRequest) retrievalSearching.value = false;
    }
  }

  function toggleCandidate(item: AuthorizedResourceResult): void {
    const key = candidateKey(item);
    confirmedModifiedSignature.value = "";
    draftMutationVersion.value += 1;
    if (selectedCandidateKeys.value.includes(key)) {
      selectedCandidateKeys.value = selectedCandidateKeys.value.filter((k) => k !== key);
    } else {
      selectedCandidateKeys.value = [...selectedCandidateKeys.value, key];
    }
  }

  async function resolveContextForSend(input: ResolveRetrievalSendInput): Promise<ResolveRetrievalSendResult> {
    const selectedSnapshotItems = [...selectedRetrievalItems.value];
    if (selectedSnapshotItems.length === 0) {
      return { ok: true, contextBlock: "" };
    }

    const staged: StagedAiResourceContext = {
      authRevision: input.authRevision,
      query: input.query,
      items: selectedSnapshotItems,
      estimatedTokens: estimatedRetrievalTokens.value,
    };
    const gate = await validatePreSendRetrievalContext(staged, {
      destination: input.destination,
      isRemoteProvider: input.isRemoteProvider,
      isModuleEnabled: options.isModuleEnabled,
    });
    if (!input.snapshotMatches()) {
      clearStagedRetrieval();
      return { ok: false, notice: "发送目标、草稿或资料选择已变更，已取消本次附带资料发送。" };
    }
    if (!gate.allowed) {
      clearStagedRetrieval();
      return { ok: false, notice: gate.reason || "资料授权校验未通过，已取消发送资料上下文。" };
    }

    const resolvedExcerpts = await resolveAuthorizedResourcesByIds(
      selectedSnapshotItems.map((item) => ({
        module: item.module,
        id: item.id,
        expectedUpdatedAt: item.updatedAt,
        expectedContentHash: item.contentHash,
      })),
      {
        expectedAuthRevision: staged.authRevision,
        destination: input.destination,
        isRemoteProvider: input.isRemoteProvider,
        projection: "excerpt",
        isModuleEnabled: options.isModuleEnabled,
      }
    );
    if (!input.snapshotMatches()) {
      clearStagedRetrieval();
      return { ok: false, notice: "检索期间发送目标、模型或草稿已变更，已取消发送。" };
    }
    if (!resolvedExcerpts.authorized) {
      clearStagedRetrieval();
      return { ok: false, notice: resolvedExcerpts.blockedReason || "资料授权已撤销，已取消发送。" };
    }
    const blockingIssues = resolvedExcerpts.issues.filter((issue) => BLOCKING_ISSUE_REASONS.has(issue.reason));
    if (blockingIssues.length > 0) {
      return {
        ok: false,
        notice: `以下所选资料不可发送：${blockingIssues.map((i) => i.detail).join("；")}。请刷新选择或取消勾选后重试。`,
      };
    }
    if (resolvedExcerpts.requiresConfirmation) {
      const sig = formatModifiedConfirmationSignature(resolvedExcerpts.results);
      if (confirmedModifiedSignature.value !== sig) {
        confirmedModifiedSignature.value = sig;
        // Refresh staged candidate versions so user sees exact final budget and can confirm cleanly.
        retrievedCandidates.value = [...resolvedExcerpts.results];
        retrievalNotice.value = `部分资料内容已更新（最终预计约 ${resolvedExcerpts.estimatedTokens} tokens），请核对后再次点击发送确认。`;
        return { ok: false };
      }
    }
    const postCheck = await validatePreSendRetrievalContext(
      {
        authRevision: resolvedExcerpts.authRevision,
        query: input.query,
        items: resolvedExcerpts.results,
        estimatedTokens: resolvedExcerpts.estimatedTokens,
      },
      {
        destination: input.destination,
        isRemoteProvider: input.isRemoteProvider,
        isModuleEnabled: options.isModuleEnabled,
      }
    );
    if (!input.snapshotMatches()) {
      clearStagedRetrieval();
      return { ok: false, notice: "最终发送前上下文状态已变更，已取消发送。" };
    }
    if (!postCheck.allowed) {
      clearStagedRetrieval();
      return { ok: false, notice: postCheck.reason || "发送前授权复核失败，已取消发送。" };
    }
    if (resolvedExcerpts.truncated) {
      retrievalNotice.value = `已按上限截断超额正文（最终附带约 ${resolvedExcerpts.estimatedTokens} tokens）。`;
    }
    const chosenBlocks = resolvedExcerpts.results
      .map((item) => item.untrustedExcerpt)
      .filter((block): block is string => Boolean(block));
    return {
      ok: true,
      contextBlock: chosenBlocks.length > 0 ? `${chosenBlocks.join("\n\n")}\n\n` : "",
    };
  }

  return {
    retrievedCandidates,
    selectedCandidateKeys,
    retrievedAuthRevision,
    retrievalSearching,
    retrievalPanelOpen,
    retrievalNotice,
    draftMutationVersion,
    selectedRetrievalItems,
    estimatedRetrievalTokens,
    candidateKey,
    resetRetrievalNotice,
    clearStagedRetrieval,
    searchStagedResources,
    toggleCandidate,
    resolveContextForSend,
  };
}
