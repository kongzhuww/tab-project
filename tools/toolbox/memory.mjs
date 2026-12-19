// Page-level retention signals after closing a module, not per-component allocations.
const thresholds = { heapKiB: 1024, nodes: 120, listeners: 25, documents: 2, elements: 30, databases: 2, openRequests: 2 };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Count only live JS wrappers, not records. Release CDP handles before the next cycle.
async function databaseCounts(tab) {
  const objectGroup = 'toolbox-idb';
  try {
    const { result } = await tab.command('Runtime.evaluate', {
      expression: 'EventTarget.prototype', objectGroup
    });
    const { objects } = await tab.command('Runtime.queryObjects', {
      prototypeObjectId: result.objectId, objectGroup
    });
    const counts = await tab.command('Runtime.callFunctionOn', {
      objectId: objects.objectId, returnByValue: true,
      functionDeclaration: `function () {
        let databases = 0, openRequests = 0;
        for (const obj of this) {
          if (obj instanceof IDBDatabase) databases++;
          if (obj instanceof IDBOpenDBRequest) openRequests++;
        }
        return { databases, openRequests };
      }`
    });
    if (counts.exceptionDetails || !counts.result.value) throw Error('IDB wrapper count unavailable');
    return counts.result.value;
  } finally {
    await tab.command('Runtime.releaseObjectGroup', { objectGroup });
  }
}

async function sample(tab) {
  await delay(350);
  await tab.command('HeapProfiler.collectGarbage');
  await delay(60);
  const { metrics } = await tab.command('Performance.getMetrics');
  const { nodes, documents, jsEventListeners } = await tab.command('Memory.getDOMCounters');
  const heap = metrics.find(m => m.name === 'JSHeapUsedSize')?.value;
  const elements = await tab.evaluate('document.getElementsByTagName("*").length');
  const point = { heapKiB: Math.round(heap / 1024), nodes, documents, elements, listeners: jsEventListeners,
    ...await databaseCounts(tab) };
  if (!Object.values(point).every(Number.isFinite)) throw Error('Incomplete CDP memory counters');
  return point;
}

export function summarize(points) {
  const result = {};
  const suspects = [];
  for (const [key, limit] of Object.entries(thresholds)) {
    const [start, mid, end] = points.map(point => point[key]);
    result[key + '.start'] = start;
    result[key + '.mid'] = mid;
    result[key + '.end'] = end;
    result[key + '.delta'] = end - start;
    // A one-off retained view or growing cache is not proof of a leak.
    if (start < mid && mid < end && end - start >= limit) suspects.push(key);
  }
  return { ...result, review: suspects.join(',') };
}

export async function memory(tab, cycle, runs) {
  for (let i = 0; i < 3; i++) await cycle();
  const points = [await sample(tab)];
  for (let i = 1; i <= runs; i++) {
    await cycle();
    if (i === Math.floor(runs / 2) || i === runs) points.push(await sample(tab));
  }
  return { runs, ...summarize(points) };
}

// Space interactive cycles over wall time. No references to page nodes or event payloads
// survive a sample, and a slow cycle cannot trigger a burst of catch-up clicks.
export async function soak(tab, cycle, seconds) {
  for (let i = 0; i < 3; i++) await cycle();
  const first = await sample(tab);
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);
  const timeline = [{ elapsedMs: 0, cycles: 0, ...first }];
  const duration = seconds * 1000;
  const checkpoints = Math.min(60, Math.max(2, Math.floor(seconds / 10)));
  let cycles = 0;
  let slowestMs = 0;
  let nextCycle = 0;
  for (let i = 1; i <= checkpoints; i++) {
    const target = Math.round(duration * i / checkpoints);
    while (nextCycle < target && elapsed() < target) {
      await delay(Math.max(0, nextCycle - elapsed()));
      slowestMs = Math.max(slowestMs, await cycle());
      cycles++;
      nextCycle = elapsed() + 5000;
    }
    await delay(Math.max(0, target - elapsed()));
    const point = await sample(tab);
    timeline.push({ elapsedMs: elapsed(), cycles, ...point });
  }
  const middle = timeline[Math.round(checkpoints / 2)];
  const summary = summarize([first, middle, timeline.at(-1)]);
  return { seconds, cycles, slowestMs, ...summary, timeline };
}
