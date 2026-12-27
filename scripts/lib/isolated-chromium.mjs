import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { createHash, generateKeyPairSync } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';

export async function launchIsolatedChromium({
  binary,
  extensionName = 'Isolated extension fixture',
  copyItems = [],
  extraFiles = {},
  serviceWorker = null,
  rootDir,
  windowSize = '1440,1000',
  permissions = ['storage', 'unlimitedStorage'],
  timeoutMs = 20000,
}) {
  if (!binary) {
    throw new Error('Set OFFICE_CHROMIUM_BIN to a Chromium executable; this test refuses to attach to an existing browser/profile.');
  }

  const temp = await mkdtemp(path.join(os.tmpdir(), 'tab-isolated-chromium-'));
  const extension = path.join(temp, 'extension');
  const profile = path.join(temp, 'profile');
  await mkdir(path.join(extension, 'generated'), { recursive: true });

  for (const item of copyItems) {
    await cp(path.join(rootDir, item), path.join(extension, item), { recursive: true });
  }
  for (const [relPath, content] of Object.entries(extraFiles)) {
    const dest = path.join(extension, relPath);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, content);
  }

  const publicKey = generateKeyPairSync('rsa', { modulusLength: 1024 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(publicKey).digest().subarray(0, 16)]
    .map((n) => String.fromCharCode(97 + (n >> 4), 97 + (n & 15)))
    .join('');

  await writeFile(
    path.join(extension, 'manifest.json'),
    JSON.stringify({
      manifest_version: 3,
      ...(serviceWorker ? { background: { service_worker: serviceWorker, type: 'module' } } : {}),
      name: extensionName,
      version: '1.0.0',
      key: publicKey.toString('base64'),
      permissions,
      content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'" },
    })
  );

  const child = spawn(
    binary,
    [
      '--headless=new',
      `--user-data-dir=${profile}`,
      '--remote-debugging-port=0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-component-update',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      `--window-size=${windowSize}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-8000);
  });

  let socket = null;
  let defaultSessionId = null;
  let sequence = 0;
  const pending = new Map();
  const exceptions = [];
  const network = [];
  const networkDetails = [];
  const targetCreatedWaiters = [];

  function command(method, params = {}, attach = true, overrideSessionId = defaultSessionId) {
    return new Promise((resolve, reject) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        reject(new Error(`CDP socket not open for ${method}`));
        return;
      }
      const reqId = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(reqId);
        reject(new Error(`CDP timed out: ${method}`));
      }, timeoutMs);
      pending.set(reqId, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      socket.send(
        JSON.stringify({
          id: reqId,
          method,
          params,
          ...(attach && overrideSessionId ? { sessionId: overrideSessionId } : {}),
        })
      );
    });
  }

  async function resolvePageTarget() {
    // Poll briefly or create a fresh page target explicitly so we never race initial target creation.
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const targets = await command('Target.getTargets', {}, false);
      const existing = (targets.targetInfos || []).find((item) => item.type === 'page');
      if (existing?.targetId) return existing.targetId;
      await new Promise((r) => setTimeout(r, 60));
    }
    const created = await command('Target.createTarget', { url: 'about:blank' }, false);
    if (!created?.targetId) {
      const targets = await command('Target.getTargets', {}, false).catch(() => ({ targetInfos: [] }));
      throw new Error(
        `Failed to obtain page target. Targets=${JSON.stringify(targets.targetInfos)} stderr=${stderr}`
      );
    }
    return created.targetId;
  }

  try {
    let port;
    let wsPath;
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      try {
        [port, wsPath] = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).trim().split('\n');
        if (port && wsPath) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 60));
    }
    if (!port) {
      throw new Error(`Isolated Chromium did not start within 15s. stderr=${stderr}`);
    }

    socket = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    socket.addEventListener('close', () => {
      for (const item of pending.values()) item.reject(new Error('Isolated browser closed'));
      pending.clear();
    });
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const item = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) item?.reject(new Error(message.error.message));
        else item?.resolve(message.result);
      } else if (message.method === 'Runtime.exceptionThrown') {
        exceptions.push(
          message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text
        );
      } else if (message.method === 'Network.requestWillBeSent') {
        network.push(message.params.request.url);
        const topFrame = message.params.initiator?.stack?.callFrames?.[0];
        networkDetails.push({
          url: message.params.request.url,
          encodedBytes: 0,
          requestId: message.params.requestId,
          sessionId: message.sessionId || defaultSessionId,
          resourceType: message.params.type || 'Other',
          initiatorType: message.params.initiator?.type || 'other',
          initiatorUrl: message.params.initiator?.url || topFrame?.url || '',
        });
      } else if (message.method === 'Network.loadingFinished') {
        const entry = networkDetails.find((n) => n.requestId === message.params.requestId);
        if (entry) entry.encodedBytes = Number(message.params.encodedDataLength || 0);
      } else if (message.method === 'Target.targetCreated') {
        while (targetCreatedWaiters.length) {
          targetCreatedWaiters.shift()(message.params.targetInfo);
        }
      }
    });

    await command('Target.setDiscoverTargets', { discover: true }, false);
    const initialTargetId = await resolvePageTarget();
    ({ sessionId: defaultSessionId } = await command(
      'Target.attachToTarget',
      { targetId: initialTargetId, flatten: true },
      false
    ));
    await command('Page.enable');
    await command('Runtime.enable');
    await command('Network.enable');

    async function evaluate(expression, sessionOverride = defaultSessionId) {
      const result = await command(
        'Runtime.evaluate',
        { expression, returnByValue: true, awaitPromise: true, userGesture: true },
        true,
        sessionOverride
      );
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      }
      return result.result.value;
    }

    async function wait(expression, waitTimeoutMs = timeoutMs, sessionOverride = defaultSessionId) {
      const end = Date.now() + waitTimeoutMs;
      while (Date.now() < end) {
        if (await evaluate(`Boolean(document.body) && (${expression})`, sessionOverride)) return;
        await new Promise((r) => setTimeout(r, 80));
      }
      throw new Error(
        `Condition timed out: ${expression}\n${await evaluate("document.body?.innerText.slice(0,3000) || 'No document body'", sessionOverride)}`
      );
    }

    async function openFreshPageSession(url) {
      const created = await command('Target.createTarget', { url: 'about:blank' }, false);
      const targetId = created.targetId;
      const { sessionId: pageSessionId } = await command(
        'Target.attachToTarget',
        { targetId, flatten: true },
        false
      );
      await command('Page.enable', {}, true, pageSessionId);
      await command('Runtime.enable', {}, true, pageSessionId);
      await command('Network.enable', {}, true, pageSessionId);
      await command('Performance.enable', {}, true, pageSessionId);
      await command('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] }, true, pageSessionId);
      const startNetworkCount = networkDetails.length;
      await command('Page.navigate', { url }, true, pageSessionId);
      return {
        targetId,
        sessionId: pageSessionId,
        evaluate: (expr) => evaluate(expr, pageSessionId),
        wait: (expr, ms) => wait(expr, ms, pageSessionId),
        command: (method, params = {}) => command(method, params, true, pageSessionId),
        getPageNetwork() {
          return networkDetails.slice(startNetworkCount).filter((n) => !n.sessionId || n.sessionId === pageSessionId);
        },
        async close() {
          await command('Target.closeTarget', { targetId }, false).catch(() => {});
        },
      };
    }

    async function getDiagnostics() {
      const version = await command('Browser.getVersion', {}, false).catch(() => ({}));
      const targets = await command('Target.getTargets', {}, false).catch(() => ({ targetInfos: [] }));
      return { version, targets: targets.targetInfos, stderr: stderr.slice(-2000) };
    }

    async function close({ removeTemp = false } = {}) {
      if (socket?.readyState === WebSocket.OPEN) {
        await command('Browser.close', {}, false).catch(() => {});
        socket.close();
      }
      child.kill('SIGTERM');
      for (const item of pending.values()) item.reject(new Error('Isolated browser test finished'));
      if (removeTemp) {
        await rm(temp, { recursive: true, force: true }).catch(() => {});
      }
    }

    return {
      id,
      temp,
      extension,
      profile,
      get sessionId() {
        return defaultSessionId;
      },
      exceptions,
      network,
      networkDetails,
      command,
      evaluate,
      wait,
      openFreshPageSession,
      getDiagnostics,
      close,
    };
  } catch (err) {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.close();
    }
    child.kill('SIGTERM');
    const enriched = new Error(
      `${err instanceof Error ? err.message : String(err)}\n[IsolatedChromium stderr]: ${stderr.slice(-1500)}`
    );
    throw enriched;
  }
}
