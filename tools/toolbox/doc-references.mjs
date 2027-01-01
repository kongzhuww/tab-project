import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { root } from './fixture.mjs';

// 只检查现行入口；实施经过和退役记录留在 Git，不作为当前文件契约。
export function guidanceDocuments() {
  return ['AGENTS.md', 'README.md', 'README.en.md', 'docs/MODULE_INDEX.md', 'docs/TESTING.md', 'src/sdk/README.md',
    ...readdirSync(join(root, 'docs/agent')).filter(name => name.endsWith('.md')).map(name => 'docs/agent/' + name)];
}

export function missingReferences(documents, exists) {
  const missing = [];
  for (const [doc, text] of Object.entries(documents)) {
    let fence;
    text.split(/\r?\n/).forEach((line, i) => {
      const marker = line.match(/^\s*(`{3,}|~{3,})/);
      if (marker) {
        if (!fence) fence = marker[1][0];
        else if (marker[1][0] === fence) fence = undefined;
        return;
      }
      if (fence) return;
      const targets = new Set();
      for (const [, raw] of line.matchAll(/\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g)) {
        if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(raw)) continue;
        let target;
        try { target = decodeURIComponent(raw.split(/[?#]/)[0]); }
        catch { missing.push(`${doc}:${i + 1} -> invalid link ${raw}`); continue; }
        if (target) targets.add(posix.normalize(posix.join(posix.dirname(doc), target)));
      }
      // 行内代码中的带扩展名仓库路径；命令、通配符、目录和 API 名不是文件引用。
      for (const [, target] of line.matchAll(/`((?:src|tools|tests|scripts|docs|native-host)\/[\w./-]+\.(?:vue|ts|mjs|js|css|md|html|json)|[\w.-]+\.(?:md|html|json))`/g)) {
        // generated/ 不在此清单：构建前不存在，产物由 chunks 专项验证。
        targets.add(posix.normalize(target));
      }
      for (const target of targets) {
        if (target.startsWith('generated/')) continue;
        if (target.startsWith('../') || posix.isAbsolute(target) || !exists(target)) missing.push(`${doc}:${i + 1} -> ${target}`);
      }
    });
  }
  return missing;
}

export function checkGuidanceReferences() {
  const docs = guidanceDocuments();
  const documents = Object.fromEntries(docs.map(doc => [doc, readFileSync(join(root, doc), 'utf8')]));
  return { documents: docs.length, missing: missingReferences(documents, path => existsSync(join(root, path))) };
}
