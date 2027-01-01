import { inspect } from 'node:util';
import path from 'node:path';

// 不改变测试执行、失败退出码或断言；仅收敛默认回执。
export default async function* reporter(events) {
  yield* quietReporter(events, process.env.TAB_TEST_COUNTS === '1');
}

export async function* quietReporter(events, includeCounts = false) {
  const logs = new Map(), failedFiles = new Set();
  const diagnosticCounts = {};
  const warnings = new Set();
  let summary, failures = 0;
  const logLimit = 8192;
  for await (const { type, data } of events) {
    if (type === 'test:stdout' || type === 'test:stderr') {
      const file = data.entryFile || (data.file ? path.resolve(data.file) : '<unknown>');
      const message = String(data.message || '');
      if (failedFiles.has(file)) yield message;
      else logs.set(file, (logs.get(file) || '') + message.slice(0, Math.max(0, logLimit - (logs.get(file)?.length || 0))));
    } else if (type === 'test:fail') {
      if (data.todo || data.skip) continue;
      failures++;
      const file = data.file || '<unknown>';
      const key = data.entryFile || (data.file ? path.resolve(data.file) : '<unknown>');
      yield `FAIL ${data.name}\n  ${file}${data.line ? `:${data.line}:${data.column || 1}` : ''}\n`;
      if (includeCounts) {
        const entry = path.relative(process.cwd(), key).split(path.sep).join('/');
        if (entry.startsWith('tests/') && entry.endsWith('.test.mjs')) yield 'FAILED_FILE ' + JSON.stringify(entry) + '\n';
      }
      const error = data.details?.error;
      if (error) {
        const detail = inspect(error, { colors: false, depth: 4, maxArrayLength: 10, maxStringLength: 400 })
          .replace(/data:(?:text|application)\/[^,\s()]*,[^\s)]+/g, value => `[in-memory test bundle]${value.match(/:\d+:\d+$/)?.[0] || ''}`);
        const detailLimit = 1500;
        yield detail.slice(0, detailLimit) + (detail.length > detailLimit ? '\n[error details truncated; rerun with --verbose for full output]' : '') + '\n';
      }
      if (!failedFiles.has(key)) {
        const output = logs.get(key);
        if (output) yield `--- captured output (up to ${logLimit} chars) ---\n${output}${output.endsWith('\n') ? '' : '\n'}--- end output ---\n`;
        logs.delete(key);
        failedFiles.add(key);
      }
    } else if (type === 'test:summary' && !data.file && !data.entryFile) {
      summary = data;
    } else if (type === 'test:diagnostic' && data.message?.startsWith('WARN ')) {
      warnings.add(data.message.replace(/[\r\n]+/g, ' '));
    } else if (type === 'test:diagnostic' && data.nesting === 0) {
      // Node 22 与较新版本的全局统计字段有差异，保留根级计数兜底。
      const match = /^(tests|pass|fail|cancelled|skipped|todo) (\d+)$/.exec(data.message || '');
      if (match) diagnosticCounts[match[1]] = Number(match[2]);
      else if (data.level === 'error') yield `ERROR ${data.message}\n`;
    }
  }
  for (const warning of warnings) yield warning + '\n';
  const counts = summary?.counts || {};
  const total = diagnosticCounts.tests ?? counts.tests;
  const failed = diagnosticCounts.fail ?? counts.failed ?? failures;
  const cancelled = diagnosticCounts.cancelled ?? counts.cancelled ?? 0;
  const skipped = diagnosticCounts.skipped ?? counts.skipped ?? 0;
  const todo = diagnosticCounts.todo ?? counts.todo ?? 0;
  const notes = `${skipped ? `; skipped ${skipped}` : ''}${todo ? `; todo ${todo}` : ''}`;
  if (failed || cancelled || summary?.success === false) yield `FAIL (${failed} failed, ${cancelled} cancelled; ${total ?? '?'} tests${notes})\n`;
  else if (total === 0) yield `NO TESTS (0 matched${notes})\n`;
  else if (total === undefined) yield 'ERROR test run ended without a summary\n';
  else if (skipped + todo >= total) yield `NO TESTS RUN (${total} tests${notes})\n`;
  else if (includeCounts || !warnings.size) yield includeCounts ? `OK (${total} tests${notes})\n` : 'OK\n';
}
