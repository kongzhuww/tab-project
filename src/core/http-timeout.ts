/**
 * Shared timeout & parent-signal chaining utilities.
 * Never swallows errors or injects retry policies — callers retain full error/retry semantics.
 */

export interface DeadlineSignalOptions {
  parent?: AbortSignal;
  timeoutMessage?: string;
  cancelMessage?: string;
  abortOnDispose?: boolean;
}

export interface DeadlineSignalHandle {
  readonly signal: AbortSignal;
  timedOut: () => boolean;
  wasExternallyAborted: () => boolean;
  clearTimer: () => void;
  dispose: () => void;
}

export function deadlineSignal(ms: number, options: DeadlineSignalOptions = {}): DeadlineSignalHandle {
  const controller = new AbortController();
  const {
    parent,
    timeoutMessage = "Request timed out",
    cancelMessage = "Request cancelled",
    abortOnDispose = false
  } = options;

  let timedOutFlag = false;
  let externallyAborted = Boolean(parent?.aborted);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const onParentAbort = () => {
    externallyAborted = true;
    controller.abort(parent?.reason ?? new DOMException(cancelMessage, "AbortError"));
  };

  if (parent?.aborted) {
    onParentAbort();
  } else {
    parent?.addEventListener("abort", onParentAbort, { once: true });
    if (Number.isFinite(ms) && ms >= 0) {
      timer = setTimeout(() => {
        timedOutFlag = true;
        controller.abort(new DOMException(timeoutMessage, "TimeoutError"));
      }, ms);
    }
  }

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const dispose = () => {
    clearTimer();
    parent?.removeEventListener("abort", onParentAbort);
    if (abortOnDispose && !controller.signal.aborted) {
      controller.abort();
    }
  };

  return {
    signal: controller.signal,
    timedOut: () => timedOutFlag,
    wasExternallyAborted: () => externallyAborted || Boolean(parent?.aborted),
    clearTimer,
    dispose
  };
}

export interface FetchWithTimeoutOptions extends RequestInit {
  timeoutMs?: number;
  timeoutMessage?: string;
}

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: FetchWithTimeoutOptions = {}
): Promise<Response> {
  const { timeoutMs = 15_000, timeoutMessage, signal: parent, ...rest } = init;
  const deadline = deadlineSignal(timeoutMs, { parent: parent ?? undefined, timeoutMessage });
  try {
    return await fetch(input, { ...rest, signal: deadline.signal });
  } finally {
    deadline.dispose();
  }
}

/** Run an async operation bounded by a disposable `deadlineSignal` (auto-clears timer on settle). */
export async function withDeadlineSignal<T>(
  ms: number,
  task: (signal: AbortSignal) => Promise<T>,
  options: DeadlineSignalOptions = {}
): Promise<T> {
  const deadline = deadlineSignal(ms, options);
  try {
    return await task(deadline.signal);
  } finally {
    deadline.dispose();
  }
}
