# markdown-mathml-ast

Zero-dependency, zero-DOM TypeScript Markdown compiler with a built-in recursive-descent LaTeX-to-W3C **MathML Core** engine.

Works identically in Browsers, Web Workers, Node.js, Deno, and Edge runtimes—no KaTeX/MathJax font bundles or CSS required.

## Features

- **Native MathML Core**: Recursive-descent LaTeX compiler (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`, `\frac`, `\sqrt`, Greek symbols, accents like `\dot q`, `\vec`, `\text`, subscripts/superscripts).
- **Rich Markdown**: Headings, nested/ordered/task lists, alignment-aware tables, code blocks, blockquotes, and Obsidian-style callouts (`> [!NOTE]`).
- **Knowledge Graph Helpers**: Extract `[[WikiLink]]` references (`extractWikilinks`), Unicode `#tags` (`extractTags`), and YAML frontmatter (`splitFrontmatter`).
- **Fast-Path Hook**: Optional `registerFastMarkdownRenderer()` for integrating a WASM/C parser with automatic fallback when math or wikilinks are present.

## Installation

```bash
npm install markdown-mathml-ast
```

## Usage

```ts
import { markdownAstEngine } from "markdown-mathml-ast";

const html = markdownAstEngine.renderMarkdown(`
# Control Law

$$\\tau_{\\rm cmd} = K_p(q_d - q) + K_d(\\dot{q}_d - \\dot{q})$$

- [x] Zero DOM dependencies
- [ ] Ship to production
`);

const links = markdownAstEngine.extractWikilinks("See [[Architecture#Core|Core]]");
// -> ["Architecture"]
```

## License

MIT © 2026 kongzhuww
