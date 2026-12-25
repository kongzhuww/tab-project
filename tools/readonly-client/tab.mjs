#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { createNativeReadClient } from './native-client.mjs';

export function parseTabArgs(args) {
  if (args[0] === 'batch') return { calls: JSON.parse(args[1] || '[]') };
  const words = args[0] === 'read' ? args.slice(1) : [...args];
  const method = words.shift();
  if (!method) throw new Error('method is required');
  let view, budget;
  const params = {};
  const numeric = new Set(['page','limit','number','offset','maxChars','maxCues','part','maxRequests','maxPagesPerFolder','maxResults','timeoutMs']);
  const boolean = new Set(['unreadOnly','participating']);
  while (words.length) {
    const key = words.shift();
    if (!key.startsWith('--') || !words.length) throw new Error('options require --name value');
    const value = words.shift(), name = key.slice(2);
    if (name === 'view') view = value;
    else if (name === 'budget') {
      budget = JSON.parse(value);
      if (!budget || typeof budget !== 'object' || Array.isArray(budget)) throw new Error('budget must be an object');
    } else if (name === 'params') {
      const object = JSON.parse(value);
      if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error('params must be an object');
      Object.assign(params, object);
    } else params[name] = numeric.has(name) ? Number(value) : boolean.has(name) ? (value === 'true' ? true : value === 'false' ? false : value) : value;
  }
  return { method, params, ...(view ? { view } : {}), ...(budget ? { budget } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--help')) console.log('tab-read [read] namespace.method [--name value] [--view summary|titles|status|full] [--budget JSON]\ntab-read batch "[{...},{...}]"');
  else {
    const client = createNativeReadClient();
    try {
      const result = await client.request(parseTabArgs(process.argv.slice(2)));
      console.log(JSON.stringify(result));
      process.exitCode = result.ok ? 0 : 1;
    } catch { console.error('Invalid arguments; use --help.'); process.exitCode = 1; }
    finally { client.close(); }
  }
}
