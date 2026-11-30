declare const chrome: any;

const attachedTabs = new Set<number>();
let detachListenerBound = false;

function bindDetachListener() {
  if (detachListenerBound || typeof chrome === "undefined" || !chrome.debugger?.onDetach) return;
  detachListenerBound = true;
  chrome.debugger.onDetach.addListener((source: { tabId?: number }) => {
    if (typeof source?.tabId === "number") {
      attachedTabs.delete(source.tabId);
    }
  });
}

export function isCdpAvailable(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.debugger?.attach || chrome.permissions?.request);
}

async function ensureDebuggerPermission(): Promise<boolean> {
  if (typeof chrome === "undefined") return false;
  if (chrome.debugger?.attach) {
    if (!chrome.permissions?.contains) return true;
    try {
      const has = await chrome.permissions.contains({ permissions: ["debugger"] });
      if (has) return true;
    } catch {}
  }
  if (chrome.permissions?.request) {
    try {
      const granted = await chrome.permissions.request({ permissions: ["debugger"] });
      return Boolean(granted && chrome.debugger?.attach);
    } catch {
      return false;
    }
  }
  return Boolean(chrome.debugger?.attach);
}

export async function ensureCdpAttached(tabId: number): Promise<boolean> {
  if (!tabId) return false;
  const permitted = await ensureDebuggerPermission();
  if (!permitted || !chrome.debugger?.attach) return false;
  bindDetachListener();
  if (attachedTabs.has(tabId)) return true;
  try {
    await chrome.debugger.attach({ tabId }, "1.3");
    attachedTabs.add(tabId);
    return true;
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (/already attached/i.test(msg)) {
      attachedTabs.add(tabId);
      return true;
    }
    return false;
  }
}

export async function detachCdp(tabId?: number): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.debugger?.detach) return;
  const targets = typeof tabId === "number" ? [tabId] : Array.from(attachedTabs);
  for (const id of targets) {
    attachedTabs.delete(id);
    try {
      await chrome.debugger.detach({ tabId: id });
    } catch {}
  }
}

export async function sendCdpCommand<T = any>(
  tabId: number,
  method: string,
  params?: Record<string, any>
): Promise<T> {
  const ok = await ensureCdpAttached(tabId);
  if (!ok) {
    throw new Error("无法附加浏览器调试器（可能当前页面已打开 DevTools 或受系统保护）");
  }
  try {
    return await chrome.debugger.sendCommand({ tabId }, method, params);
  } catch (err: any) {
    const msg = String(err?.message || err || "");
    if (/not attached|detached|target closed/i.test(msg)) {
      attachedTabs.delete(tabId);
      const reattached = await ensureCdpAttached(tabId);
      if (reattached) {
        return await chrome.debugger.sendCommand({ tabId }, method, params);
      }
    }
    throw err;
  }
}

export async function cdpClickAt(tabId: number, x: number, y: number): Promise<boolean> {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  try {
    await sendCdpCommand(tabId, "Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x,
      y,
      button: "none"
    });
    await sendCdpCommand(tabId, "Input.dispatchMouseEvent", {
      type: "mousePressed",
      x,
      y,
      button: "left",
      clickCount: 1
    });
    await sendCdpCommand(tabId, "Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x,
      y,
      button: "left",
      clickCount: 1
    });
    return true;
  } catch {
    return false;
  }
}

export async function cdpTypeText(tabId: number, text: string, submit = false): Promise<boolean> {
  try {
    if (text) {
      await sendCdpCommand(tabId, "Input.insertText", { text });
    }
    if (submit) {
      await sendCdpCommand(tabId, "Input.dispatchKeyEvent", {
        type: "keyDown",
        key: "Enter",
        code: "Enter",
        windowsVirtualKeyCode: 13,
        nativeVirtualKeyCode: 13
      });
      await sendCdpCommand(tabId, "Input.dispatchKeyEvent", {
        type: "keyUp",
        key: "Enter",
        code: "Enter",
        windowsVirtualKeyCode: 13,
        nativeVirtualKeyCode: 13
      });
    }
    return true;
  } catch {
    return false;
  }
}
