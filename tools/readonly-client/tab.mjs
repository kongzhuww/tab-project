#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createNativeReadClient } from './native-client.mjs';

function readJson(input) {
  return JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
}

export function parseTabArgs(args) {
  if (args[0] === 'batch') {
    const [, source, file] = args;
    let calls;
    if (source === '--file' && args.length === 3 && file) calls = readJson(file);
    else if (args.length === 2 && source !== '--file') {
      calls = source === '-' ? readJson(0) : JSON.parse(source.replace(/^\uFEFF/, ''));
    } else throw new Error('expected batch JSON, --file PATH or -');
    if (!Array.isArray(calls)) throw new Error('batch requires an array');
    return { calls };
  }
  const words = args[0] === 'read' ? args.slice(1) : [...args];
  const method = words.shift();
  if (!method) throw new Error('method is required');
  let view, budget;
  let params = {};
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
    } else if (name === 'params' || name === 'params-file') {
      const object = name === 'params-file' ? readJson(value) : JSON.parse(value);
      if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error('params must be an object');
      params = { ...params, ...object };
    } else params[name] = numeric.has(name) ? Number(value) : boolean.has(name) ? (value === 'true' ? true : value === 'false' ? false : value) : value;
  }
  return { method, params, ...(view ? { view } : {}), ...(budget ? { budget } : {}) };
}

const failure = (code, message) => ({ ok: false, error: { code, message } });

async function validateBatch(request) {
  const { validReadOnlyRequest } = await import('../../native-host/tab-project-native-host.mjs');
  const { methods, budget } = readJson(new URL('../../src/readonly/methods.json', import.meta.url));
  if (Buffer.byteLength(JSON.stringify(request)) > 48 * 1024) return failure('BAD_INPUT', 'Request exceeds 48 KiB');
  if (!request.calls.length || request.calls.length > 10) return failure('BAD_INPUT', 'Expected 1-10 calls');
  for (const [index, call] of request.calls.entries()) {
    const invalid = message => failure('BAD_INPUT', `calls[${index}]: ${message}`);
    if (!validReadOnlyRequest(call) || !call.method) return invalid('Invalid method, keys, params, view or budget');
    const meta = methods[call.method];
    const params = call.params ?? {};
    const required = call.method === 'help' ? ['method'] : meta?.required ?? [];
    for (const key of required) if (params[key] == null) return invalid('Missing params.' + key);
    if (call.method === 'help' && (Object.keys(params).length !== 1 || typeof params.method !== 'string' ||
        !Object.hasOwn(methods, params.method))) return invalid('Expected a known params.method');
    if (call.method === 'diagnostics' && Object.keys(params).length) return invalid('Unexpected params');
    if (call.method === 'capabilities' && Object.keys(params).some(k => k !== 'namespace' || typeof params[k] !== 'string')) {
      return invalid('Expected optional namespace only');
    }
    for (const [key, value] of Object.entries(call.budget ?? {})) {
      if (!Object.hasOwn(budget, key)) return invalid('Unknown budget option');
      const { min, max } = budget[key];
      if (!Number.isSafeInteger(value) || value < min || value > max) return invalid(`budget.${key} must be ${min}-${max}`);
      const option = key === 'maxItems' ? 'limit' : key === 'maxRequests' ? key : null;
      if (option && !meta?.optional?.includes(option)) return invalid('Unsupported budget.' + key);
    }
    if (call.budget?.maxItems !== undefined && ((params.cursor || params.offset) && params.limit === undefined ||
        params.limit !== undefined && (!Number.isSafeInteger(params.limit) || params.limit > call.budget.maxItems))) {
      return invalid('Check params.limit against budget.maxItems');
    }
  }
  return { ok: true };
}

async function doctor(client) {
  const { PROTOCOL_VERSION, READONLY_CONTRACT_ID } = await import('../../native-host/tab-project-native-host.mjs');
  const result = await client.request({ method: 'diagnostics' });
  if (!result.ok) return result;
  if (result.protocol !== PROTOCOL_VERSION || result.contractId !== READONLY_CONTRACT_ID ||
      result.hostContractId !== READONLY_CONTRACT_ID || result.methodsCompatible !== true) {
    return failure('VERSION_MISMATCH', 'Check CLI, Host and extension contracts');
  }
  const { hostVersion, extensionVersion, codeVersion, protocol, contractId } = result;
  return { ok: true, node: process.version, ipc: true, hostVersion, extensionVersion, codeVersion, protocol, contractId };
}

export async function runTab(args, createClient = createNativeReadClient) {
  const check = args[0] === 'doctor';
  const validate = args[0] === 'batch' && args.includes('--validate');
  let request;
  try {
    if (check) {
      if (args.length > 2 || (args.length === 2 && args[1] !== '--verbose')) return failure('BAD_INPUT', 'Use doctor [--verbose]');
    } else {
      const words = [...args];
      if (validate) words.splice(words.indexOf('--validate'), 1);
      request = parseTabArgs(words);
    }
  } catch (error) {
    if (error.code) return failure('INPUT_READ_ERROR', 'Cannot read input: ' + error.code);
    if (error instanceof SyntaxError) return failure('INVALID_JSON', 'Expected UTF-8 JSON');
    return failure('BAD_INPUT', error.constructor === Error ? error.message : 'Invalid arguments');
  }
  if (validate) return validateBatch(request);
  const client = createClient();
  try {
    return check ? await doctor(client) : await client.request(request);
  } finally { client.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) console.log(`tab-read [read] namespace.method [--name value] [--params JSON | --params-file PATH] [--view summary|titles|status|full] [--budget JSON]
tab-read batch [--validate] (JSON | --file PATH | -)
tab-read doctor [--verbose]
Files and stdin (-): UTF-8 JSON; batch expects an array.`);
  else {
    const result = await runTab(args).catch(() => failure('CLI_ERROR', 'CLI failed; check local installation'));
    const quiet = args[0] === 'doctor' ? args.length === 1 : args[0] === 'batch' && args.includes('--validate');
    console.log(result.ok && quiet ? 'OK' : JSON.stringify(result));
    process.exitCode = result.ok ? 0 : 1;
  }
}
