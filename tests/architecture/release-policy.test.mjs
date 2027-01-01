import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, createPublicKey, generateKeyPairSync } from 'node:crypto';
import vm from 'node:vm';

// Execute the actual workflow guard, not a separately maintained copy of its policy.
const workflow = await readFile(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
const block = workflow.match(/# BEGIN RELEASE GUARD\r?\n\s*node <<'NODE'\r?\n([\s\S]*?)\r?\n\s*NODE\r?\n\s*# END RELEASE GUARD/);
assert.ok(block, 'The production release guard must be present');
const guard = block[1].split(/\r?\n/).map(line => line.replace(/^ {10}/, '')).join('\n');
const { key: portableKey } = JSON.parse(await readFile(new URL('../../tools/zip-updater/identity.json', import.meta.url), 'utf8'));
const portableDer = Buffer.from(portableKey, 'base64');
const otherPortableDer = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).publicKey
  .export({ format: 'der', type: 'spki' });
const otherPortableKey = otherPortableDer.toString('base64');

const sha = 'a'.repeat(40);
const tagSha = 'b'.repeat(40);
const archive = 'tab-project-v1.0.9-extension.zip';
const legacyPortable = 'tab-project-v1.0.9-portable.zip';
const payload = Buffer.from('controlled archive fixture; unzip is mocked');
const digest = createHash('sha256').update(payload).digest('hex');
const requiredEntries = ['manifest.json', 'portable-update.html', 'portable-update.js', 'portable-update.css'];

function checksumLine(name = archive, prefix = './') {
  return digest + '  ' + prefix + name + '\n';
}

function fixture() {
  return {
    env: { VERSION: '1.0.9', GH_REPO: 'demo/extension', GH_TOKEN: 'test-only-not-a-real-token',
      SOURCE_SHA: sha, RELEASE_TAG: 'v1.0.9', GITHUB_REF_TYPE: 'tag', GITHUB_OUTPUT: 'test-output' },
    files: {
      [archive]: payload,
      'SHA256SUMS.txt': checksumLine(),
      'build-info.json': JSON.stringify({ version: '1.0.9', commit: sha, environment: 'github-actions' }),
    },
    manifests: {
      [archive]: { manifest_version: 3, version: '1.0.9', key: portableKey },
    },
    entries: {
      [archive]: [...requiredEntries],
    },
    routes: {
      '': { status: 200, data: { full_name: 'demo/extension' } },
      '/releases/tags/v1.0.9': { status: 404 },
      '/git/ref/tags/v1.0.9': { status: 200, data: { object: { type: 'commit', sha } } },
    },
    nonFile: null,
  };
}

async function run(state) {
  const calls = [];
  const outputs = [];
  const logs = [];
  const process = { env: state.env, exitCode: 0 };
  const fs = {
    readdirSync: path => { assert.equal(path, 'release-assets'); return Object.keys(state.files); },
    lstatSync: path => ({ isFile: () => path !== state.nonFile }),
    readFileSync: path => {
      const value = state.files[path.replace(/^release-assets\//, '')];
      if (value === undefined) throw new Error('Missing fixture asset');
      return value;
    },
    appendFileSync: (path, text) => { assert.equal(path, 'test-output'); outputs.push(text); },
  };
  const sandbox = {
    process, AbortSignal, Buffer,
    require(name) {
      if (name === 'node:fs') return fs;
      if (name === 'node:crypto') return { createHash, createPublicKey };
      if (name === 'node:child_process') return { execFileSync(command, args) {
        assert.equal(command, 'unzip');
        const list = Array.from(args);
        if (list[0] === '-Z1') {
          assert.equal(list.length, 2);
          const fileName = list[1].replace(/^release-assets\//, '');
          assert.equal(list[1], 'release-assets/' + fileName);
          assert.ok(Object.hasOwn(state.entries, fileName), 'Unexpected unzip target: ' + list[1]);
          return state.entries[fileName].join('\n') + '\n';
        }
        assert.equal(list.length, 3);
        assert.equal(list[0], '-p');
        assert.equal(list[2], 'manifest.json');
        const fileName = list[1].replace(/^release-assets\//, '');
        assert.equal(list[1], 'release-assets/' + fileName);
        assert.ok(Object.hasOwn(state.manifests, fileName), 'Unexpected unzip target: ' + list[1]);
        return JSON.stringify(state.manifests[fileName]);
      } };
      throw new Error('Unexpected import');
    },
    console: { log: text => logs.push(text), error: text => logs.push(text) },
    fetch: async (url, options) => {
      assert.equal(options.method ?? 'GET', 'GET', 'Guard must never make remote writes');
      assert.equal(options.redirect, 'error');
      assert.ok(url.startsWith('https://api.github.com/repos/demo/extension'));
      const path = url.slice('https://api.github.com/repos/demo/extension'.length);
      calls.push(path);
      const response = state.routes[path];
      if (response instanceof Error) throw response;
      assert.ok(response, 'Unexpected network request: ' + path);
      return { status: response.status, ok: response.status >= 200 && response.status < 300,
        json: async () => response.data };
    },
  };
  await vm.runInNewContext(guard, sandbox, { timeout: 1000 });
  return { exitCode: process.exitCode, calls, outputs, logs };
}

async function rejects(change, message) {
  const state = fixture();
  change(state);
  const result = await run(state);
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.outputs, [], 'Failure must not authorize the creation step');
  assert.ok(result.logs.some(line => line.includes(message)), result.logs.join('\n'));
  return result;
}

test('accept a new release only after assets, provenance and tag agree', async () => {
  const result = await run(fixture());
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.outputs, ['tag=v1.0.9\n']);
  assert.deepEqual(result.calls, ['', '/releases/tags/v1.0.9', '/git/ref/tags/v1.0.9']);
});

test('accept checksums without a ./ prefix', async () => {
  const state = fixture();
  state.files['SHA256SUMS.txt'] = checksumLine(archive, '');
  assert.equal((await run(state)).exitCode, 0);
});

test('peel an annotated tag to the built commit', async () => {
  const state = fixture();
  state.routes['/git/ref/tags/v1.0.9'].data.object = { type: 'tag', sha: tagSha };
  state.routes['/git/tags/' + tagSha] = { status: 200, data: { object: { type: 'commit', sha } } };
  assert.equal((await run(state)).exitCode, 0);
});

test('manual dispatch derives tag from version, not the branch name', async () => {
  const state = fixture();
  Object.assign(state.env, { GITHUB_REF_TYPE: 'branch', RELEASE_TAG: 'main' });
  assert.deepEqual((await run(state)).outputs, ['tag=v1.0.9\n']);
});

for (const preTag of ['v1.0.9-rc.1', 'v1.0.9-beta.1']) {
  test('accept SemVer prerelease tag ' + preTag + ' matching base manifest version', async () => {
    const preArchive = 'tab-project-' + preTag + '-extension.zip';
    const state = {
      ...fixture(),
      files: {
        [preArchive]: payload,
        'SHA256SUMS.txt': checksumLine(preArchive),
        'build-info.json': JSON.stringify({ version: '1.0.9', commit: sha, environment: 'github-actions' }),
      },
      manifests: {
        [preArchive]: { manifest_version: 3, version: '1.0.9', key: portableKey },
      },
      entries: {
        [preArchive]: [...requiredEntries],
      },
      routes: {
        '': { status: 200, data: { full_name: 'demo/extension' } },
        ['/releases/tags/' + preTag]: { status: 404 },
        ['/git/ref/tags/' + preTag]: { status: 200, data: { object: { type: 'commit', sha } } },
      },
    };
    state.env.RELEASE_TAG = preTag;
    const result = await run(state);
    assert.equal(result.exitCode, 0);
    assert.deepEqual(result.outputs, ['tag=' + preTag + '\n']);
  });
}

for (const badTag of ['v1.0.9-', 'v1.0.9-../evil', 'v1.0.9-rc..1', 'v1.0.8-rc.1']) {
  test('reject invalid or mismatched prerelease tag ' + badTag, async () => {
    await rejects(state => { state.env.RELEASE_TAG = badTag; }, 'tag and version differ');
  });
}

for (const kind of ['published', 'draft', 'prerelease']) {
  test('refuse existing ' + kind + ' release without editing or uploading', async () => {
    const result = await rejects(state => {
      state.routes['/releases/tags/v1.0.9'] = {
        status: 200, data: { id: 1, draft: kind === 'draft', prerelease: kind === 'prerelease' },
      };
    }, 'Release already exists');
    assert.deepEqual(result.calls, ['', '/releases/tags/v1.0.9']);
  });
}

for (const status of [401, 403, 429, 500]) {
  test('fail closed when release lookup returns HTTP ' + status, async () => {
    await rejects(state => { state.routes['/releases/tags/v1.0.9'] = { status }; }, 'HTTP ' + status);
  });
}

test('repository access failure is not interpreted as an absent release', async () => {
  const result = await rejects(state => { state.routes[''] = { status: 404 }; }, 'HTTP 404');
  assert.deepEqual(result.calls, ['']);
});

test('malformed successful lookup is not mistaken for a missing release', async () => {
  await rejects(state => { state.routes['/releases/tags/v1.0.9'] = { status: 200, data: null }; }, 'Malformed release API response');
});

test('network failure never authorizes creation', async () => {
  await rejects(state => { state.routes['/releases/tags/v1.0.9'] = new Error('Network unavailable'); }, 'Network unavailable');
});

for (const version of ['1.0.9-beta', '../1.0.9', '1.0', '']) {
  test('reject invalid version ' + JSON.stringify(version), async () => {
    const result = await rejects(state => { state.env.VERSION = version; }, 'Invalid release version');
    assert.deepEqual(result.calls, []);
  });
}

test('reject mismatched tag', async () => {
  await rejects(state => { state.env.RELEASE_TAG = 'v1.0.8'; }, 'tag and version differ');
});
test('reject extra assets', async () => {
  await rejects(state => { state.files['unexpected.zip'] = payload; }, 'Unexpected release asset set');
});
test('reject legacy dual-package portable zip asset', async () => {
  await rejects(state => { state.files[legacyPortable] = payload; }, 'Unexpected release asset set');
});
test('reject missing assets', async () => {
  await rejects(state => { delete state.files['build-info.json']; }, 'Unexpected release asset set');
});
test('reject missing extension archive', async () => {
  await rejects(state => { delete state.files[archive]; }, 'Unexpected release asset set');
});
test('reject a symlink or directory masquerading as an asset', async () => {
  await rejects(state => { state.nonFile = 'release-assets/' + archive; }, 'regular files');
});
test('reject corrupt archive', async () => {
  await rejects(state => { state.files[archive] = Buffer.from('tampered'); }, 'checksum mismatch');
});
test('reject checksum paths escaping the asset folder', async () => {
  await rejects(state => {
    state.files['SHA256SUMS.txt'] = digest + '  ../' + archive + '\n';
  }, 'checksum manifest');
});
test('reject checksum naming legacy portable archive', async () => {
  await rejects(state => {
    state.files['SHA256SUMS.txt'] = digest + '  ./' + legacyPortable + '\n';
  }, 'checksum manifest');
});
test('reject duplicate checksum entries for the same archive', async () => {
  await rejects(state => {
    state.files['SHA256SUMS.txt'] = digest + '  ./' + archive + '\n' + digest + '  ' + archive + '\n';
  }, 'checksum manifest');
});
test('reject extra checksum entries', async () => {
  await rejects(state => { state.files['SHA256SUMS.txt'] += digest + '  other.zip\n'; }, 'checksum manifest');
});
for (const field of ['version', 'commit', 'environment']) {
  test('reject mismatched provenance ' + field, async () => {
    await rejects(state => {
      const info = JSON.parse(state.files['build-info.json']);
      info[field] = 'incorrect';
      state.files['build-info.json'] = JSON.stringify(info);
    }, 'provenance mismatch');
  });
}
for (const requiredFile of requiredEntries) {
  test('reject release package missing ' + requiredFile, async () => {
    await rejects(state => {
      state.entries[archive] = state.entries[archive].filter(entry => entry !== requiredFile);
    }, 'missing or duplicate file: ' + requiredFile);
  });
  test('reject release package with duplicate ' + requiredFile, async () => {
    await rejects(state => {
      state.entries[archive].push(requiredFile);
    }, 'missing or duplicate file: ' + requiredFile);
  });
}
test('reject directory entry masquerading as updater page', async () => {
  await rejects(state => {
    state.entries[archive] = state.entries[archive].map(entry => entry === 'portable-update.html' ? 'portable-update.html/' : entry);
  }, 'missing or duplicate file: portable-update.html');
});
test('reject manifest version mismatch', async () => {
  await rejects(state => { state.manifests[archive].version = '1.0.8'; }, 'package version or format mismatch');
});
test('reject non-MV3 package', async () => {
  await rejects(state => { state.manifests[archive].manifest_version = 2; }, 'package version or format mismatch');
});
test('reject legacy package missing manifest key', async () => {
  await rejects(state => { delete state.manifests[archive].key; }, 'valid base64 manifest key');
});
for (const [label, badKey] of [
  ['empty', ''],
  ['null', null],
  ['number', 123],
  ['trailing-newline', portableKey + '\n'],
  ['invalid-chars', 'not-base64!'],
  ['unaligned-length', portableKey.slice(0, -1)],
]) {
  test('reject release package with invalid base64 key (' + label + ')', async () => {
    await rejects(state => { state.manifests[archive].key = badKey; }, 'valid base64 manifest key');
  });
}
test('reject release package with non-canonical base64 padding bits', async () => {
  // 'AQ==' encodes [0x01]; setting the unused low padding bits yields 'AR==', which decodes identically.
  await rejects(state => { state.manifests[archive].key = 'AR=='; }, 'canonical base64 manifest key');
});
test('reject release package with non-DER SPKI key bytes', async () => {
  await rejects(state => {
    state.manifests[archive].key = Buffer.from('not-a-der-spki-public-key').toString('base64');
  }, 'valid DER SPKI');
});
test('reject release package with trailing bytes after DER SPKI', async () => {
  await rejects(state => {
    state.manifests[archive].key = Buffer.concat([portableDer, Buffer.from([0x00])]).toString('base64');
  }, 'DER SPKI');
});
test('reject release package with a different valid DER SPKI key', async () => {
  await rejects(state => { state.manifests[archive].key = otherPortableKey; }, 'extension ID mismatch');
});
test('reject moved or stale tag', async () => {
  await rejects(state => { state.routes['/git/ref/tags/v1.0.9'].data.object.sha = tagSha; }, 'built commit');
});
test('reject missing tag instead of creating one automatically', async () => {
  await rejects(state => { state.routes['/git/ref/tags/v1.0.9'] = { status: 404 }; }, 'HTTP 404');
});
test('bound annotated tag traversal', async () => {
  await rejects(state => {
    state.routes['/git/ref/tags/v1.0.9'].data.object = { type: 'tag', sha: tagSha };
    state.routes['/git/tags/' + tagSha] = { status: 200, data: { object: { type: 'tag', sha: tagSha } } };
  }, 'built commit');
});

test('workflow preserves create-only publishing and least-privilege job separation', async () => {
  const publish = workflow.match(/\n  publish:([\s\S]*?)\n  edge-store:/)?.[1];
  assert.ok(publish);
  assert.doesNotMatch(publish, /--clobber|gh release (?:upload|edit|delete)/);
  const executable = publish.split(/\r?\n/).filter(line => !/^\s*#/.test(line)).join('\n');
  assert.doesNotMatch(executable, /actions\/checkout|npm (?:ci|install)|run: npm/);
  assert.match(publish, /gh release create "\$TAG"/);
  assert.match(publish, /"release-assets\/tab-project-\$\{TAG\}-extension\.zip"/);
  assert.doesNotMatch(publish, /tab-project-\$\{TAG\}-portable\.zip/);
  assert.match(publish, /--verify-tag --latest="\$PUBLISH_LATEST"/);
  assert.match(publish, /--prerelease/);
  assert.match(publish, /TAG: \$\{\{ steps\.guard\.outputs\.tag \}\}/);
  const build = workflow.match(/\n  build:([\s\S]*?)\n  publish:/)?.[1];
  assert.ok(build);
  assert.doesNotMatch(build, /zip -q -r "\$archive" \./);
  assert.doesNotMatch(build, /tab-project-\$\{tag\}-portable\.zip/);
  const buildIdx = build.indexOf('node scripts/build-portable.mjs "$EXTENSION_DIR" "$archive" "$tag"');
  const sumIdx = build.indexOf('sha256sum "./tab-project-${tag}-extension.zip" > SHA256SUMS.txt');
  assert.ok(buildIdx >= 0 && sumIdx > buildIdx,
    'single extension archive must be built with build-portable.mjs before sha256sum');
  assert.match(workflow, /group: extension-release-publish\s+cancel-in-progress: false/);
  assert.match(workflow, /needs: \[build, publish\]/);
  const edgeGate = workflow.match(/\n  edge-store:[\s\S]*?\n    if: ([^\n]+)/)?.[1] || '';
  const chromeGate = workflow.match(/\n  chrome-store:[\s\S]*?\n    if: ([^\n]+)/)?.[1] || '';
  assert.match(edgeGate, /!contains\(github\.ref_name, '-'\)/);
  assert.match(chromeGate, /!contains\(github\.ref_name, '-'\)/);
  assert.match(workflow, /run: npm test/);
  const edgeStore = await readFile(new URL('../../.github/workflows/edge-store.yml', import.meta.url), 'utf8');
  const chromeStore = await readFile(new URL('../../.github/workflows/chrome-store.yml', import.meta.url), 'utf8');
  for (const storeWorkflow of [edgeStore, chromeStore]) {
    assert.match(storeWorkflow, /--pattern "tab-project-\$\{RELEASE_TAG\}-extension\.zip" --pattern SHA256SUMS\.txt/);
    assert.match(storeWorkflow, /awk -v f="tab-project-\$\{RELEASE_TAG\}-extension\.zip" '\(\$2 == f \|\| \$2 == "\.\/" f\)/);
  }
  const ci = await readFile(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(ci, /run: npm test/);
});
