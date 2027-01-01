import hashlib
import io
import json
import struct
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import updater
from test_transaction import populate_install, build_zip, make_manifest


class TestUpdater(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        home = Path(tmp.name).resolve()
        self.root = populate_install(home / 'portable')
        (home / 'binding.json').write_text(json.dumps({'root': str(self.root)}), 'utf-8')
        self.archive = build_zip(home / 'asset.zip').read_bytes()
        self.name = 'tab-project-v1.0.1-extension.zip'
        self.url = f'https://github.com/kongzhuww/tab-project/releases/download/v1.0.1/{self.name}'
        self.asset = {'name': self.name, 'browser_download_url': self.url, 'size': len(self.archive),
                      'digest': 'sha256:' + hashlib.sha256(self.archive).hexdigest()}
        self.extra_assets = []
        self.message = {'action': 'update', 'tag': 'v1.0.1'}
        self.urls = []
        for mock in (patch.object(updater, 'HERE', home), patch.object(updater, 'build_opener', return_value=self)):
            mock.start()
            self.addCleanup(mock.stop)

    def open(self, req, timeout):
        if isinstance(req, str):
            self.assertEqual(req, self.url)
            self.urls.append(req)
            return io.BytesIO(self.archive)
        self.assertEqual(req.full_url, 'https://api.github.com/repos/kongzhuww/tab-project/releases/tags/v1.0.1')
        self.urls.append(req.full_url)
        response = io.BytesIO(json.dumps({'tag_name': 'v1.0.1', 'draft': False, 'prerelease': False,
                                          'assets': [self.asset, *self.extra_assets]}).encode())
        response.geturl = lambda: req.full_url
        return response

    def send(self, msg, origin=updater.ORIGIN):
        data = json.dumps(msg).encode()
        output = io.BytesIO()
        status = updater.serve(origin, io.BytesIO(struct.pack('=I', len(data)) + data), output)
        reply = output.getvalue()
        if status:
            self.assertEqual(reply, b'')
            return None
        self.assertEqual(struct.unpack('=I', reply[:4])[0], len(reply) - 4)
        return json.loads(reply[4:])

    def test_bound_update_and_no_replay(self):
        self.assertEqual(self.send(self.message), {'ok': True, 'version': '1.0.1'})
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.1')
        self.assertFalse(self.send(self.message)['ok'])
        self.assertEqual(len(self.urls), 2)
        updater.transaction.rollback(self.root)
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

    def test_rejects_untrusted_messages_before_download(self):
        self.assertIsNone(self.send(self.message, 'chrome-extension://' + 'a' * 32 + '/'))
        for extra in [{'root': 'other'}, {'url': self.url}, {'action': 'rollback'}, {'tag': 'v0.1.0'},
                      {'tag': 'v1.0.2/..'}, {'tag': 'v1.0.0-rc.1'}]:
            self.assertFalse(self.send(self.message | extra)['ok'])
        self.assertEqual(self.urls, [])

    def test_rejects_wrong_asset_and_digest_before_replacement(self):
        original = self.asset.copy()
        for extra in [{'digest': None}, {'digest': 'sha256:' + 'a' * 64}, {'size': 1},
                      {'browser_download_url': 'https://example.org/release.zip'}]:
            self.asset = original | extra
            reply = self.send(self.message)
            self.assertFalse(reply['ok'])
            self.assertNotIn(str(self.root), reply['error'])
            self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

    def test_blocks_concurrent_write(self):
        with updater.exclusive(self.root):
            self.assertFalse(self.send(self.message)['ok'])
        self.assertEqual(self.urls, [])

    def test_rejects_legacy_portable_asset_and_unkeyed_archive(self):
        # Legacy dual-package release (has -portable.zip alongside -extension.zip) must be rejected before download.
        self.extra_assets = [{
            'name': 'tab-project-v1.0.1-portable.zip',
            'browser_download_url': 'https://github.com/kongzhuww/tab-project/releases/download/v1.0.1/tab-project-v1.0.1-portable.zip',
            'size': len(self.archive),
            'digest': 'sha256:' + hashlib.sha256(self.archive).hexdigest()
        }]
        self.assertFalse(self.send(self.message)['ok'])
        self.assertEqual(self.urls, [
            'https://api.github.com/repos/kongzhuww/tab-project/releases/tags/v1.0.1'
        ])
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

        # Only -portable.zip without -extension.zip must be rejected.
        self.urls.clear()
        self.asset = self.extra_assets[0]
        self.extra_assets = []
        self.assertFalse(self.send(self.message)['ok'])
        self.assertEqual(self.urls, [
            'https://api.github.com/repos/kongzhuww/tab-project/releases/tags/v1.0.1'
        ])
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

        # An -extension.zip lacking manifest.key must fail transaction verification without replacing root.
        unkeyed_manifest = make_manifest('1.0.1')
        del unkeyed_manifest['key']
        self.archive = build_zip(self.root.parent / 'unkeyed.zip', unkeyed_manifest).read_bytes()
        self.asset = {
            'name': self.name,
            'browser_download_url': self.url,
            'size': len(self.archive),
            'digest': 'sha256:' + hashlib.sha256(self.archive).hexdigest()
        }
        self.assertFalse(self.send(self.message)['ok'])
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

    def test_local_mode_accepts_extension_zip_and_rejects_portable_name(self):
        script = Path(updater.__file__).resolve()
        zip_path = self.root.parent / self.name
        zip_path.write_bytes(self.archive)
        digest = hashlib.sha256(self.archive).hexdigest()

        portable_path = self.root.parent / 'tab-project-v1.0.1-portable.zip'
        portable_path.write_bytes(self.archive)
        bad_name = subprocess.run(
            [sys.executable, '-I', '-B', str(script), '--local', str(self.root), str(portable_path), digest],
            capture_output=True, text=True, check=False
        )
        self.assertNotEqual(bad_name.returncode, 0)
        self.assertIn('tab-project-vVERSION-extension.zip', bad_name.stderr)
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')

        good = subprocess.run(
            [sys.executable, '-I', '-B', str(script), '--local', str(self.root), str(zip_path), digest],
            capture_output=True, text=True, check=False
        )
        self.assertEqual(good.returncode, 0, good.stderr)
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.1')

        updater.transaction.rollback(self.root)
        self.assertEqual(updater.transaction.validate_install(self.root)['version'], '1.0.0')
