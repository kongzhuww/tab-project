import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(new URL('../../scripts/prepare-store.py', import.meta.url));
const identity = JSON.parse(
  await readFile(new URL('../../tools/zip-updater/identity.json', import.meta.url), 'utf8')
);
const validKey = identity.key;
const wrongKey = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey
  .export({ format: 'der', type: 'spki' })
  .toString('base64');

function findPython() {
  const candidates = process.platform === 'win32'
    ? [['python', []], ['python3', []], ['py', ['-3']]]
    : [['python3', []], ['python', []]];
  for (const [cmd, prefix] of candidates) {
    const res = spawnSync(cmd, [...prefix, '-B', '-c', 'import sys; print(sys.version_info[0])'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    });
    if (res.status === 0 && res.stdout.trim() === '3') {
      return { cmd, prefix };
    }
  }
  return null;
}

const python = findPython();

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function runPy(code, args = []) {
  return execFileSync(python.cmd, [...python.prefix, '-B', '-c', code, ...args], {
    encoding: 'utf8',
  });
}

function runPrepare(args) {
  return spawnSync(python.cmd, [...python.prefix, '-B', scriptPath, ...args], {
    encoding: 'utf8',
  });
}

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'tab-project-prepare-store-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function buildZip(zipPath, entries) {
  const code = `
import base64, json, sys, warnings, zipfile
zip_path = sys.argv[1]
entries = json.loads(sys.argv[2])
warnings.simplefilter("ignore", UserWarning)
with zipfile.ZipFile(zip_path, "w") as zf:
    for item in entries:
        info = zipfile.ZipInfo(item["name"], date_time=(2027, 1, 1, 0, 0, 0))
        info.filename = item["name"]
        info.compress_type = item.get("compress_type", zipfile.ZIP_DEFLATED)
        info.create_system = item.get("create_system", 3)
        info.external_attr = item.get("external_attr", 0o100644 << 16) & 0xFFFFFFFF
        if item.get("utf8"):
            info.flag_bits |= 0x800
        if item.get("encrypted"):
            info.flag_bits |= 0x1
        data = base64.b64decode(item.get("data_b64", ""))
        zf.writestr(info, data)
`;
  runPy(code, [zipPath, JSON.stringify(entries)]);
}

function inspectZip(zipPath) {
  const code = `
import base64, json, sys, zipfile
with zipfile.ZipFile(sys.argv[1], "r") as zf:
    out = []
    for info in zf.infolist():
        out.append({
            "name": info.filename,
            "external_attr": info.external_attr,
            "mode": info.external_attr >> 16,
            "flag_bits": info.flag_bits,
            "data_b64": base64.b64encode(zf.read(info)).decode("ascii"),
        })
print(json.dumps(out))
`;
  return JSON.parse(runPy(code, [zipPath]));
}

function b64(value) {
  return Buffer.from(value).toString('base64');
}

function baseManifest(extra = {}) {
  return {
    manifest_version: 3,
    name: '__MSG_extName__',
    version: '1.2.3',
    version_name: '1.2.3',
    permissions: ['storage'],
    ...extra,
  };
}

function portableEntries(manifest, files = ['html', 'js', 'css']) {
  const entries = [
    { name: 'manifest.json', external_attr: (0o100640 << 16) >>> 0, data_b64: b64(JSON.stringify(manifest)) },
    { name: 'assets/', compress_type: 0, external_attr: ((0o040755 << 16) | 0x10) >>> 0 },
    { name: 'assets/manifest.json', data_b64: b64('{"nested":true}') },
    { name: 'generated/background.js', external_attr: (0o100755 << 16) >>> 0, data_b64: b64('console.log("ok");\n') },
    { name: 'assets/图标.txt', utf8: true, data_b64: b64('synth') },
  ];
  for (const ext of files) {
    entries.push({ name: `portable-update.${ext}`, data_b64: b64(`updater-${ext}`) });
  }
  return entries;
}

test('store workflows checkout prepare-store.py and run it after checksum validation before credentials', async () => {
  const cases = [
    {
      file: '../../.github/workflows/chrome-store.yml',
      publishScript: 'scripts/chrome-store-publish.mjs',
      uploadStep: '- name: Upload package and submit to Chrome Web Store',
    },
    {
      file: '../../.github/workflows/edge-store.yml',
      publishScript: 'scripts/edge-store-publish.mjs',
      uploadStep: '- name: Upload package and submit for certification',
    },
  ];
  for (const item of cases) {
    const text = await readFile(new URL(item.file, import.meta.url), 'utf8');
    const checkoutBlock = text.match(/sparse-checkout:\s*\|\r?\n([\s\S]*?)sparse-checkout-cone-mode:\s*false/)?.[1] || '';
    assert.match(checkoutBlock, new RegExp(item.publishScript.replace('.', '\\.')));
    assert.match(checkoutBlock, /scripts\/prepare-store\.py/);

    const shaIdx = text.indexOf('sha256sum --check -');
    const prepareIdx = text.indexOf('- name: Prepare store package without portable updater');
    const uploadIdx = text.indexOf(item.uploadStep);
    assert.ok(shaIdx >= 0 && prepareIdx > shaIdx && uploadIdx > prepareIdx,
      `${item.file} must run prepare-store.py after sha256 check and before credentials`);

    const prepareBlock = text.slice(prepareIdx, uploadIdx);
    assert.match(prepareBlock, /python3 -B scripts\/prepare-store\.py "release-assets\/tab-project-\$\{RELEASE_TAG\}-extension\.zip"/);
    assert.doesNotMatch(prepareBlock, /secrets\./);
  }
});

test('derives store ZIP in place without key or portable updater while preserving contents and modes', (t) => {
  if (!python) return t.skip('Python 3 unavailable; skipping prepare-store.py runtime test');
  withTempDir(dir => {
    const zipPath = join(dir, 'tab-project-v1.2.3-extension.zip');
    const manifest = baseManifest({ key: validKey });
    buildZip(zipPath, portableEntries(manifest));

    const res = runPrepare([zipPath]);
    assert.equal(res.status, 0, res.stderr);
    assert.deepEqual(readdirSync(dir), ['tab-project-v1.2.3-extension.zip'], 'must not extract files or leave temp files');

    const entries = inspectZip(zipPath);
    const byName = new Map(entries.map(e => [e.name, e]));
    assert.equal(byName.has('portable-update.html'), false);
    assert.equal(byName.has('portable-update.js'), false);
    assert.equal(byName.has('portable-update.css'), false);

    const outManifest = JSON.parse(Buffer.from(byName.get('manifest.json').data_b64, 'base64').toString('utf8'));
    assert.equal(Object.hasOwn(outManifest, 'key'), false);
    assert.deepEqual(outManifest, baseManifest());
    assert.equal(byName.get('manifest.json').mode, 0o100640);

    assert.equal(byName.get('generated/background.js').mode, 0o100755);
    assert.equal(Buffer.from(byName.get('generated/background.js').data_b64, 'base64').toString('utf8'), 'console.log("ok");\n');
    assert.equal(byName.get('assets/').mode, 0o040755);
    assert.equal(Buffer.from(byName.get('assets/manifest.json').data_b64, 'base64').toString('utf8'), '{"nested":true}');
    assert.ok((byName.get('assets/图标.txt').flag_bits & 0x800) !== 0);
  });
});

test('supports explicit output path without mutating input ZIP', (t) => {
  if (!python) return t.skip('Python 3 unavailable; skipping prepare-store.py runtime test');
  withTempDir(dir => {
    const input = join(dir, 'in.zip');
    const output = join(dir, 'out.zip');
    buildZip(input, portableEntries(baseManifest({ key: validKey })));
    const before = sha256File(input);

    const res = runPrepare([input, output]);
    assert.equal(res.status, 0, res.stderr);
    assert.equal(sha256File(input), before);

    const names = inspectZip(output).map(e => e.name);
    assert.ok(!names.includes('portable-update.html'));
    assert.ok(!names.includes('portable-update.js'));
    assert.ok(!names.includes('portable-update.css'));
  });
});

test('keeps legacy store ZIP without key or updater intact', (t) => {
  if (!python) return t.skip('Python 3 unavailable; skipping prepare-store.py runtime test');
  withTempDir(dir => {
    const zipPath = join(dir, 'legacy.zip');
    const copyPath = join(dir, 'legacy-out.zip');
    buildZip(zipPath, portableEntries(baseManifest(), []));
    const before = sha256File(zipPath);

    assert.equal(runPrepare([zipPath]).status, 0);
    assert.equal(sha256File(zipPath), before);

    assert.equal(runPrepare([zipPath, copyPath]).status, 0);
    assert.equal(sha256File(copyPath), before);
  });
});

const rejectCases = [
  ['wrong extension ID', () => portableEntries(baseManifest({ key: wrongKey }))],
  ['non-canonical base64 key', () => portableEntries(baseManifest({ key: 'AR==' }))],
  ['empty key', () => portableEntries(baseManifest({ key: '' }))],
  ['null key', () => portableEntries(baseManifest({ key: null }))],
  ['key without updater files', () => portableEntries(baseManifest({ key: validKey }), [])],
  ['key with partial updater files', () => portableEntries(baseManifest({ key: validKey }), ['html', 'js'])],
  ['all updater files without key', () => portableEntries(baseManifest(), ['html', 'js', 'css'])],
  ['single updater file without key', () => portableEntries(baseManifest(), ['js'])],
  ['non-MV3 manifest', () => portableEntries({ ...baseManifest({ key: validKey }), manifest_version: 2 })],
  ['duplicate manifest.json entry', () => [
    ...portableEntries(baseManifest({ key: validKey })),
    { name: 'manifest.json', data_b64: b64(JSON.stringify(baseManifest({ key: validKey }))) },
  ]],
  ['duplicate key inside manifest.json', () => [
    {
      name: 'manifest.json',
      data_b64: b64(`{"manifest_version":3,"version":"1.2.3","key":${JSON.stringify(wrongKey)},"key":${JSON.stringify(validKey)}}`),
    },
    { name: 'portable-update.html', data_b64: b64('h') },
    { name: 'portable-update.js', data_b64: b64('j') },
    { name: 'portable-update.css', data_b64: b64('c') },
  ]],
  ['path traversal entry', () => [
    ...portableEntries(baseManifest({ key: validKey })),
    { name: '../escape.txt', data_b64: b64('x') },
  ]],
  ['backslash entry', () => [
    ...portableEntries(baseManifest({ key: validKey })),
    { name: 'dir\\escape.txt', data_b64: b64('x') },
  ]],
  ['absolute path entry', () => [
    ...portableEntries(baseManifest({ key: validKey })),
    { name: '/abs.txt', data_b64: b64('x') },
  ]],
  ['symlink entry', () => [
    ...portableEntries(baseManifest({ key: validKey })),
    { name: 'link', external_attr: (0o120777 << 16) >>> 0, data_b64: b64('target') },
  ]],
  ['case-variant portable file', () => [
    ...portableEntries(baseManifest({ key: validKey }), ['html', 'css']),
    { name: 'Portable-Update.js', data_b64: b64('j') },
  ]],
  ['directory named as portable file', () => [
    ...portableEntries(baseManifest({ key: validKey }), ['js', 'css']),
    { name: 'portable-update.html/', compress_type: 0, external_attr: ((0o040755 << 16) | 0x10) >>> 0 },
  ]],
];

for (const [label, makeEntries] of rejectCases) {
  test(`rejects invalid archive: ${label}`, (t) => {
    if (!python) return t.skip('Python 3 unavailable; skipping prepare-store.py runtime test');
    withTempDir(dir => {
      const zipPath = join(dir, 'bad.zip');
      buildZip(zipPath, makeEntries());
      const before = sha256File(zipPath);

      const res = runPrepare([zipPath]);
      assert.notEqual(res.status, 0, `expected failure for ${label}`);
      assert.equal(sha256File(zipPath), before, 'failed run must not modify input ZIP');
      assert.deepEqual(readdirSync(dir), ['bad.zip'], 'failed run must not leave temp files');
    });
  });
}
