/**
 * CSS `!important` budget regression guard.
 * Parses SFC/template AST via `vue/compiler-sfc` and CSS declarations via its PostCSS pipeline.
 * Baseline (`css-important-baseline.json`) is manual-only; unlisted files default to 0.
 * Preview snapshot: node --input-type=module -e "import { collectImportantSnapshot } from './tests/architecture/css-important-budget.test.mjs'; console.log(JSON.stringify(await collectImportantSnapshot(), null, 2));"
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseSfc, compileStyle } from 'vue/compiler-sfc';
import { listModuleFiles } from '../helpers/scan-source.mjs';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(testDir, '../..');
const baselinePath = path.resolve(testDir, 'css-important-baseline.json');

export function findImportantLines(css, startLine = 1, filename = 'inline.css') {
  if (!css.trim()) return [];
  const lines = [];
  const { errors } = compileStyle({
    source: css,
    filename,
    id: 'data-v-important-scan',
    postcssPlugins: [{
      postcssPlugin: 'collect-important',
      Once(root) {
        root.walkDecls((d) => { if (d.important) lines.push(startLine + (d.source?.start?.line ?? 1) - 1); });
      },
    }],
  });
  if (errors.length > 0) {
    throw new Error(`Failed to parse CSS in ${filename}: ${errors.map((e) => e.message ?? String(e)).join('; ')}`);
  }
  return lines;
}

function collectStaticTemplateStyles(node, out) {
  if (node?.type === 1) {
    for (const prop of node.props ?? []) {
      if (prop.type === 6 && prop.name.toLowerCase() === 'style' && prop.value?.content) {
        out.push({ startLine: prop.value.loc.start.line, content: prop.value.content });
      }
    }
  }
  for (const child of node?.children ?? []) collectStaticTemplateStyles(child, out);
}

export function scanFileImportantLines(filePath, content) {
  if (filePath.endsWith('.css')) return findImportantLines(content, 1, filePath);
  if (!filePath.endsWith('.vue')) return [];
  const { descriptor, errors } = parseSfc(content, { filename: filePath, pad: false });
  if (errors.length > 0) {
    throw new Error(`Failed to parse Vue SFC ${filePath}: ${errors.map((e) => e.message ?? String(e)).join('; ')}`);
  }
  const segments = descriptor.styles.map((s) => ({ startLine: s.loc.start.line, content: s.content }));
  collectStaticTemplateStyles(descriptor.template?.ast, segments);
  return segments.flatMap((s) => findImportantLines(s.content, s.startLine, filePath)).sort((a, b) => a - b);
}

export function findBudgetViolations(fileLinesMap, baseline) {
  return Object.keys(fileLinesMap).sort().flatMap((file) => {
    const lines = fileLinesMap[file];
    const isNew = !Object.prototype.hasOwnProperty.call(baseline, file);
    const allowed = isNew ? 0 : baseline[file];
    return lines.length > allowed ? [{ file, actual: lines.length, allowed, delta: lines.length - allowed, isNew, lines }] : [];
  });
}

function formatViolations(violations) {
  return [
    `CSS !important budget exceeded in ${violations.length} file(s):`,
    ...violations.map((v) => {
      const origin = v.isNew ? ' (new/unlisted file, default budget 0)' : '';
      const list = v.lines.length <= 12 ? v.lines.join(', ') : `${v.lines.slice(0, 12).join(', ')}, ... (+${v.lines.length - 12} more)`;
      return `  - ${v.file}: ${v.actual} > ${v.allowed} (+${v.delta})${origin} [lines: ${list}]`;
    }),
  ].join('\n');
}

export async function collectImportantSnapshot() {
  const snapshot = {};
  for (const relPath of await listModuleFiles('src', ['.css', '.vue'])) {
    const lines = scanFileImportantLines(relPath, await readFile(path.resolve(projectRoot, relPath), 'utf8'));
    if (lines.length > 0) snapshot[relPath] = lines.length;
  }
  return snapshot;
}

test('CSS !important budget warns on increases', async t => {
  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  assert.ok(baseline && typeof baseline === 'object' && !Array.isArray(baseline), 'baseline must be a plain JSON object');
  for (const [file, count] of Object.entries(baseline)) {
    assert.ok(Number.isInteger(count) && count > 0, `Baseline "${file}" must be a positive integer, got ${count}`);
  }
  const files = await listModuleFiles('src', ['.css', '.vue']);
  assert.ok(files.length > 0, 'expected .css/.vue files under src/');
  const fileLinesMap = {};
  for (const relPath of files) {
    fileLinesMap[relPath] = scanFileImportantLines(relPath, await readFile(path.resolve(projectRoot, relPath), 'utf8'));
  }
  const violations = findBudgetViolations(fileLinesMap, baseline);
  for (const v of violations) t.diagnostic(`WARN CSS !important ${v.file}: ${v.actual} > ${v.allowed} (+${v.delta})`);
});

test('!important scanner excludes CSS comments and strings while catching real declarations', () => {
  const css = `.a {
  /* color: red !important; */
  /* multiline
     display: none !important; */
  content: "literal !important";
  content: 'single !important';
  content: "escaped \\" !important";
  content: 'escaped \\' !important';
  background-image: url(https://example.com/a.png); color: red !important;
  display: block !IMPORTANT;
  visibility: visible !  important;
}`;
  assert.deepEqual(findImportantLines(css), [9, 10, 11]);
});

test('Vue scanner extracts <style> blocks and static style attributes without false positives', () => {
  const vue = `<!-- <style>.ignored { color: red !important; }</style> -->
<template>
  <!-- <div style="color: red !important;"></div> -->
  <div :style="{ color: 'red !important' }"></div>
  <div data-style="color: red !important;"></div>
  <div class="a" style="display: none !important;"></div>
</template>
<script setup>
const sample = '<style>.fake { color: red !important; }</style>';
</script>
<style scoped>
.ok { /* color: blue !important; */ color: green; }
.real { color: red !important; }
</style>`;
  assert.deepEqual(scanFileImportantLines('src/example/Demo.vue', vue), [6, 13]);
});

test('scanner throws explicit errors on invalid CSS or Vue SFC', () => {
  assert.throws(() => findImportantLines('.broken { color: red !important;', 1, 'src/bad.css'), /Failed to parse CSS in src\/bad\.css/);
  assert.throws(() => scanFileImportantLines('src/bad.vue', '<template><div></template>'), /Failed to parse Vue SFC src\/bad\.vue/);
});

test('budget comparison reports increased or unlisted files and passes on decreases', () => {
  const violations = findBudgetViolations(
    { 'src/existing/grow.css': [4, 9, 15], 'src/existing/shrink.css': [2], 'src/existing/same.css': [1], 'src/new/unlisted.vue': [12], 'src/new/clean.vue': [] },
    { 'src/existing/grow.css': 2, 'src/existing/shrink.css': 3, 'src/existing/same.css': 1 }
  );
  assert.deepEqual(violations, [
    { file: 'src/existing/grow.css', actual: 3, allowed: 2, delta: 1, isNew: false, lines: [4, 9, 15] },
    { file: 'src/new/unlisted.vue', actual: 1, allowed: 0, delta: 1, isNew: true, lines: [12] },
  ]);
  const msg = formatViolations(violations);
  assert.match(msg, /src\/existing\/grow\.css: 3 > 2 \(\+1\)/);
  assert.match(msg, /src\/new\/unlisted\.vue: 1 > 0 \(\+1\) \(new\/unlisted file, default budget 0\)/);
});
