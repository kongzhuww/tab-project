import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownAstEngine, registerFastMarkdownRenderer } from '../dist/index.js';

test('parses headings and task list items', () => {
  const html = markdownAstEngine.renderMarkdown('# Top Heading\n\n- [x] Finished\n- [ ] Pending');
  assert.ok(html.includes('<h1 class="obs-h1">Top Heading</h1>'));
  assert.ok(html.includes('class="obs-task-item checked"'));
  assert.ok(html.includes('Finished'));
  assert.ok(html.includes('Pending'));
});

test('compiles inline and block LaTeX to W3C MathML Core', () => {
  const inlineMathML = markdownAstEngine.latexToMathML('\\alpha + \\beta = \\gamma', false);
  assert.ok(inlineMathML.includes('display="inline"'));
  assert.ok(inlineMathML.includes('<mi>α</mi>'));
  assert.ok(inlineMathML.includes('<mi>γ</mi>'));

  const blockMathML = markdownAstEngine.latexToMathML('\\frac{a}{b}', true);
  assert.ok(blockMathML.includes('display="block"'));
  assert.ok(blockMathML.includes('<mfrac>'));
});

test('extracts wikilinks and unicode tags', () => {
  assert.deepEqual(
    markdownAstEngine.extractWikilinks('See [[Guide]] and [[Docs#Intro|Intro]]'),
    ['Guide', 'Docs']
  );
  const tags = markdownAstEngine.extractTags('Notes #dev and #知识库/笔记');
  assert.ok(tags.includes('#dev'));
  assert.ok(tags.includes('#知识库/笔记'));
});

test('renders tables and splits YAML frontmatter', () => {
  const tableHtml = markdownAstEngine.renderMarkdown('| A | B |\n| :--- | :---: |\n| 1 | 2 |');
  assert.ok(tableHtml.includes('<th style="text-align:left">A</th>'));
  assert.ok(tableHtml.includes('<td style="text-align:center">2</td>'));

  const { frontmatter, body } = markdownAstEngine.splitFrontmatter('---\ntitle: Test\n---\n# Body');
  assert.ok(frontmatter.includes('title: Test'));
  assert.strictEqual(body.trim(), '# Body');
});

test('supports optional fast renderer with fallback', () => {
  registerFastMarkdownRenderer((src) => (src.includes('$$') ? null : `<fast>${src}</fast>`));
  assert.strictEqual(markdownAstEngine.renderMarkdown('Plain'), '<fast>Plain</fast>');
  assert.ok(markdownAstEngine.renderMarkdown('$$ \\alpha $$').includes('<mi>α</mi>'));
  registerFastMarkdownRenderer(null);
});
