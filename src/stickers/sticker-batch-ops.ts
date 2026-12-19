import type {
  BatchOperationSummary,
  OperationResult,
  StickerBoardAction,
  StickerCardItem
} from "./sticker-board-store";

export interface StickerDispatchGuard {
  isActive: () => boolean;
  isBusy: () => boolean;
  onNotice?: (message: string, bad?: boolean) => void;
}

/**
 * 统一执行图库控制器动作并返回明确成功/失败结果，避免异常或守卫拦截被上层误判为成功。
 */
export async function dispatchStickerAction<T = any>(
  controller: { dispatch: (action: StickerBoardAction, payload?: any) => Promise<T> },
  guard: StickerDispatchGuard,
  action: StickerBoardAction,
  payload?: unknown,
  options: { silent?: boolean } = {}
): Promise<OperationResult<T>> {
  if (!guard.isActive()) {
    return { ok: false, reason: "页面已关闭或处于后台，操作已中止" };
  }
  if (guard.isBusy()) {
    if (!options.silent) guard.onNotice?.("操作尚未结束，请稍候。");
    return { ok: false, reason: "操作尚未结束，请稍候。" };
  }
  try {
    const data = await controller.dispatch(action, payload);
    return { ok: true, data };
  } catch (error: any) {
    const reason = error?.message || "操作未完成，请核对后再试。";
    if (!options.silent) {
      guard.onNotice?.(reason, true);
    }
    return { ok: false, reason };
  }
}

export interface StickerBatchOutcome extends BatchOperationSummary {
  notice: string;
  bad: boolean;
}

/**
 * 批量移动表情：优先走单次图库刷新批处理；降级或异常时严格保留失败项选中态并精准汇报数量。
 */
export async function executeStickerBatchMove(
  dispatchFn: (
    action: StickerBoardAction,
    payload?: unknown,
    options?: { silent?: boolean }
  ) => Promise<OperationResult<any>>,
  items: readonly StickerCardItem[],
  targetPath: string
): Promise<StickerBatchOutcome> {
  if (items.length === 0) {
    return { succeededIds: [], failedIds: [], notice: "", bad: false };
  }

  if (items.length === 1) {
    const res = await dispatchFn("assign-item", { item: items[0], path: targetPath }, { silent: true });
    if (res.ok) {
      return { succeededIds: [items[0].id], failedIds: [], notice: "", bad: false };
    }
    return {
      succeededIds: [],
      failedIds: [items[0].id],
      aborted: res.reason.includes("中止"),
      notice: res.reason,
      bad: true
    };
  }

  const batchRes = await dispatchFn(
    "assign-items-batch",
    { items, path: targetPath },
    { silent: true }
  );

  if (!batchRes.ok) {
    return {
      succeededIds: [],
      failedIds: items.map((i) => i.id),
      aborted: batchRes.reason.includes("中止"),
      notice: batchRes.reason,
      bad: true
    };
  }

  const summary = batchRes.data as BatchOperationSummary | undefined;
  if (!summary || !Array.isArray(summary.succeededIds)) {
    return {
      succeededIds: [],
      failedIds: items.map((i) => i.id),
      notice: "移动未完成：未收到有效执行结果",
      bad: true
    };
  }
  const succeededIds = summary.succeededIds;
  const failedIds = Array.isArray(summary.failedIds) ? summary.failedIds : [];

  if (failedIds.length > 0) {
    return {
      succeededIds,
      failedIds,
      notice:
        succeededIds.length > 0
          ? `已移动 ${succeededIds.length} 项，${failedIds.length} 项移动失败`
          : `移动失败（${failedIds.length} 项未完成）`,
      bad: true
    };
  }

  return {
    succeededIds,
    failedIds: [],
    notice: `已移动 ${succeededIds.length} 个项目`,
    bad: false
  };
}

/**
 * 批量删除表情：单次图库刷新，部分失败时保留失败项选中态并明确提示失败数量。
 */
export async function executeStickerBatchDelete(
  dispatchFn: (
    action: StickerBoardAction,
    payload?: unknown,
    options?: { silent?: boolean }
  ) => Promise<OperationResult<any>>,
  items: readonly StickerCardItem[]
): Promise<StickerBatchOutcome> {
  if (items.length === 0) {
    return { succeededIds: [], failedIds: [], notice: "", bad: false };
  }

  if (items.length === 1) {
    const res = await dispatchFn("delete-item", items[0], { silent: true });
    if (res.ok) {
      return { succeededIds: [items[0].id], failedIds: [], notice: "", bad: false };
    }
    return {
      succeededIds: [],
      failedIds: [items[0].id],
      aborted: res.reason.includes("中止"),
      notice: res.reason,
      bad: true
    };
  }

  const batchRes = await dispatchFn("delete-items-batch", { items }, { silent: true });
  if (!batchRes.ok) {
    return {
      succeededIds: [],
      failedIds: items.map((i) => i.id),
      aborted: batchRes.reason.includes("中止"),
      notice: batchRes.reason,
      bad: true
    };
  }

  const summary = batchRes.data as BatchOperationSummary | undefined;
  if (!summary || !Array.isArray(summary.succeededIds)) {
    return {
      succeededIds: [],
      failedIds: items.map((i) => i.id),
      notice: "删除未完成：未收到有效执行结果",
      bad: true
    };
  }
  const succeededIds = summary.succeededIds;
  const failedIds = Array.isArray(summary.failedIds) ? summary.failedIds : [];

  if (failedIds.length > 0) {
    return {
      succeededIds,
      failedIds,
      notice:
        succeededIds.length > 0
          ? `已删除 ${succeededIds.length} 项，${failedIds.length} 项删除失败`
          : `删除失败（${failedIds.length} 项未完成）`,
      bad: true
    };
  }

  return {
    succeededIds,
    failedIds: [],
    notice: `已删除 ${succeededIds.length} 个项目`,
    bad: false
  };
}
