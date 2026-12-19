import "./page-copy-policy.css";

const ALLOW_COPY_SELECTOR = [
  ".allow-copy",
  ".bili-mini-comments-body",
  ".bili-theater-comments-section",
  ".bili-sub-comments-body",
  ".bili-mini-desc-body",
  ".bili-srt-list",
  ".bili-sub-transcript-body",
  ".bili-sub-description-copy"
].join(", ");

function toElement(target: EventTarget | Node | null | undefined): Element | null {
  if (!target) return null;
  if (typeof Element !== "undefined" && target instanceof Element) return target;
  if (typeof Node !== "undefined" && target instanceof Node) return target.parentElement;
  return null;
}

function isEditing(target: EventTarget | Node | null | undefined): boolean {
  const element = toElement(target);
  if (!element) return false;
  return Boolean(element.closest("input, textarea")) ||
    (element instanceof HTMLElement && element.isContentEditable);
}

export function isCopyPolicyAllowedNode(target: EventTarget | Node | null | undefined): boolean {
  const element = toElement(target);
  if (!element) return false;
  if (isEditing(element)) return true;
  return Boolean(element.closest(ALLOW_COPY_SELECTOR));
}

function isSelectionCopyAllowed(): boolean {
  if (typeof window === "undefined") return false;
  const selection = window.getSelection?.();
  if (!selection || selection.isCollapsed || !selection.toString()) return false;
  return isCopyPolicyAllowedNode(selection.anchorNode) && isCopyPolicyAllowedNode(selection.focusNode);
}

/** UI preference, not DRM. Explicit copy buttons and cross-origin frames are unaffected. */
export function installPageCopyPolicy(): void {
  if (document.documentElement.classList.contains("lw-display-copy-disabled")) return;
  document.documentElement.classList.add("lw-display-copy-disabled");
  document.addEventListener("copy", event => {
    if (isCopyPolicyAllowedNode(event.target) || isSelectionCopyAllowed()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true });
  document.addEventListener("selectstart", event => {
    if (!isCopyPolicyAllowedNode(event.target)) event.preventDefault();
  });
}
