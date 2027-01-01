"""One-shot Native Messaging host. Only the local operator can choose a path or roll back."""
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import sys
import tempfile
import time
from contextlib import contextmanager
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

HERE = Path(__file__).resolve().parent
if __name__ == '__main__':
    sys.path.insert(0, str(HERE))  # launcher uses python -I
import transaction

ORIGIN = 'chrome-extension://' + json.loads((HERE / 'identity.json').read_text('utf-8'))['id'] + '/'
REPO = 'kongzhuww/tab-project'
MAX_ZIP = 128 * 1024 * 1024


def version(value):
    parsed = re.fullmatch(r'(\d{1,5})\.(\d{1,5})\.(\d{1,5})(?:-rc\.(\d{1,6}))?', value, re.ASCII)
    if not parsed:
        raise ValueError('Unsupported version')
    major, minor, patch, rc = parsed.groups()
    return int(major), int(minor), int(patch), rc is None, int(rc or 0)


class AssetRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urlsplit(newurl)
        if url.scheme != 'https' or url.netloc not in ('release-assets.githubusercontent.com', 'objects.githubusercontent.com'):
            raise ValueError('Unexpected redirect')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def download(tag, target):
    # Trust the official GitHub release, not a URL, checksum or archive supplied by a browser page.
    client = build_opener(AssetRedirect())
    request = Request(f'https://api.github.com/repos/{REPO}/releases/tags/{tag}',
                      headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'tab-project-zip-updater'})
    with client.open(request, timeout=15) as response:
        if response.geturl() != request.full_url:
            raise ValueError('Unexpected metadata redirect')
        release = json.loads(response.read(1024 * 1024))
    if release['tag_name'] != tag or release['draft'] is not False or release['prerelease'] != ('-' in tag):
        raise ValueError('Inconsistent release')
    name = f'tab-project-{tag}-extension.zip'
    assets = release['assets']
    # Reject legacy dual-package releases where -extension.zip lacks the fixed manifest key.
    if any(a['name'] == f'tab-project-{tag}-portable.zip' for a in assets):
        raise ValueError('Legacy dual-package release rejected')
    asset, = [a for a in assets if a['name'] == name]
    size, digest = asset['size'], asset['digest']
    if not 0 < size <= MAX_ZIP or not re.fullmatch('sha256:[0-9a-f]{64}', digest):
        raise ValueError('No usable GitHub asset digest')
    url = f'https://github.com/{REPO}/releases/download/{tag}/{name}'
    if asset['browser_download_url'] != url:
        raise ValueError('Unexpected asset URL')
    sha, remaining = hashlib.sha256(), size
    deadline = time.monotonic() + 120
    with client.open(url, timeout=20) as response, target.open('xb') as output:
        while block := response.read(128 * 1024):
            remaining -= len(block)
            if remaining < 0 or time.monotonic() > deadline:
                raise ValueError('Transfer exceeded limits')
            output.write(block)
            sha.update(block)
    if remaining or digest != 'sha256:' + sha.hexdigest():
        raise ValueError('Asset verification failed')


@contextmanager
def exclusive(root):
    # Share the lock across browsers bound to the same installation. OS releases it on exit.
    if root.parent.resolve(strict=True) != root.parent or root.parent == root:
        raise ValueError('Invalid installation path')
    with (root.parent / '.tab-project-portable.lock').open('a+b') as lock:
        if os.name == 'nt':
            import msvcrt
            lock.seek(0)
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def update(message, root):
    if not isinstance(message, dict) or set(message) != {'action', 'tag'} or message['action'] != 'update':
        raise ValueError('Invalid action')
    tag = message['tag']
    if not isinstance(tag, str) or not tag.startswith('v'):
        raise ValueError('Invalid tag')
    wanted = version(tag[1:])
    with exclusive(root):
        manifest = transaction.validate_install(root)
        if wanted <= version(manifest.get('version_name') or manifest['version']):
            raise ValueError('Not a newer release')
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / 'release.zip'
            download(tag, archive)
            transaction.install(root, archive, tag)
    return {'ok': True, 'version': tag[1:]}


def serve(origin, reader, writer):
    if origin != ORIGIN:
        return 1
    try:
        size, = struct.unpack('=I', reader.read(4))
        if not 0 < size <= 1024:
            raise ValueError('Invalid length')
        payload = reader.read(size)
        if len(payload) != size:
            raise ValueError('Incomplete request')
        root = Path(json.loads((HERE / 'binding.json').read_text('utf-8'))['root'])
        if not root.is_absolute():
            raise ValueError('Invalid binding')
        result = update(json.loads(payload), root)
    except Exception:
        # Do not leak local paths, HTTP headers or signed asset URLs into the extension.
        result = {'ok': False, 'error': '更新未确认。请核对版本、助手绑定、网络和目录占用，必要时手动恢复。'}
    data = json.dumps(result).encode()
    writer.write(struct.pack('=I', len(data)) + data)
    writer.flush()
    return 0


if __name__ == '__main__':
    if len(sys.argv) == 5 and sys.argv[1] == '--local':
        # Operator-only: use the digest printed on the build machine, never a page-supplied path.
        directory, source, digest = Path(sys.argv[2]).absolute(), Path(sys.argv[3]), sys.argv[4]
        match = re.fullmatch(r'tab-project-(v[0-9.rc-]+)-extension\.zip', source.name)
        if not match or not re.fullmatch('[a-f0-9]{64}', digest):
            sys.exit('Expected tab-project-vVERSION-extension.zip and the build SHA256')
        tag = match[1]
        with exclusive(directory), tempfile.TemporaryDirectory() as tmp:
            installed = transaction.validate_install(directory)
            if version(tag[1:]) < version(installed.get('version_name') or installed['version']):
                sys.exit('Use --rollback to restore the previous release')
            with source.open('rb') as stream:
                data = stream.read(MAX_ZIP + 1)
            if len(data) > MAX_ZIP or hashlib.sha256(data).hexdigest() != digest:
                sys.exit('Local ZIP size or SHA256 mismatch')
            archive = Path(tmp) / 'verified.zip'
            archive.write_bytes(data)
            transaction.install(directory, archive, tag)
        print('Updated. Reload the unpacked extension.')
    elif len(sys.argv) == 3 and sys.argv[1] == '--rollback':
        directory = Path(sys.argv[2]).absolute()
        with exclusive(directory):
            transaction.rollback(directory)
    else:
        if os.name == 'nt':
            import msvcrt
            for stream in (sys.stdin, sys.stdout):
                msvcrt.setmode(stream.fileno(), os.O_BINARY)
        sys.exit(serve(sys.argv[1] if len(sys.argv) > 1 else '', sys.stdin.buffer, sys.stdout.buffer))
