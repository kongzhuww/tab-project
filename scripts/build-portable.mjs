// Build the public ZIP from an isolated release. Never change the store inputs.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

const [source, output, tag] = process.argv.slice(2);
if (!source || !output) throw Error('Usage: node scripts/build-portable.mjs EXTENSION_DIR OUTPUT.zip [vVERSION]');
const extra = file => readFileSync(new URL('../tools/zip-updater/' + file, import.meta.url));
const { key, id } = JSON.parse(extra('identity.json'));
const actual = createHash('sha256').update(Buffer.from(key, 'base64')).digest('hex').slice(0, 32)
  .replace(/./g, c => String.fromCharCode(97 + parseInt(c, 16)));
if (actual !== id) throw Error('Portable extension ID mismatch');
const files = Object.create(null);
function collect(dir, prefix = '') {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, item.name);
    const name = prefix + item.name;
    if (item.isDirectory()) collect(path, name + '/');
    else if (item.isFile()) files[name] = readFileSync(path);
    else throw Error('Unexpected non-regular release input');
  }
}
if (!lstatSync(source).isDirectory() || !lstatSync(join(source, 'generated/background.js')).isFile()
    || readdirSync(source).some(name => ['.git', 'src', 'node_modules', 'package.json', 'scripts'].includes(name))) {
  throw Error('Expected an isolated extension build');
}
collect(source);
const manifest = JSON.parse(files['manifest.json']);
if (manifest.manifest_version !== 3 || manifest.name !== '__MSG_extName__' || manifest.key || manifest.update_url)
  throw Error('Unexpected release identity');
if (tag) {
  if (!/^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(tag) || tag.slice(1).split('-')[0] !== manifest.version)
    throw Error('Release tag mismatch');
  manifest.version_name = tag.slice(1);
}
manifest.key = key;
files['manifest.json'] = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
for (const ext of ['html', 'js', 'css']) {
  const name = 'portable-update.' + ext;
  files[name] = extra(name);
}
const bytes = zipSync(files, { level: 6 });
writeFileSync(output, bytes, { flag: 'wx' });
console.log('SHA256: ' + createHash('sha256').update(bytes).digest('hex'));
console.log('Extension ZIP built for ID ' + actual);
