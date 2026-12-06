import { sendRuntimeMessage } from '../core/runtime-protocol';

declare const chrome: any;

const homeUrl = chrome.runtime.getURL('newtab.html');
const searchUrl = chrome.runtime.getURL('newtab-search.html');
let finished = false;

function navigate(target: string): void {
  if (finished) return;
  finished = true;
  location.replace(target);
}

// Select the configured new-tab view quickly without waiting on cold Service Worker wakeup when Quick Search is off.
const fallbackTimer = setTimeout(() => navigate(homeUrl), 1500);

async function bootstrapRoute(): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local?.get) {
      const stored = await chrome.storage.local.get(['enableQuickSearch', 'singleNewTab']);
      if ((stored?.enableQuickSearch ?? stored?.singleNewTab) !== true) {
        clearTimeout(fallbackTimer);
        navigate(homeUrl);
        return;
      }
    }
  } catch {
    // Fall through to background routing check.
  }

  try {
    const response = await sendRuntimeMessage({ type: 'routeNewTab' });
    clearTimeout(fallbackTimer);
    navigate(response?.action === 'open-search' ? searchUrl : homeUrl);
  } catch {
    clearTimeout(fallbackTimer);
    navigate(homeUrl);
  }
}

void bootstrapRoute();
