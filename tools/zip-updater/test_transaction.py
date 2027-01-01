"""Offline unit tests for tools/zip-updater/transaction.py using synthetic temp data."""

from __future__ import annotations

import base64
import json
import os
import stat
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import transaction as tx  # noqa: E402

IDENTITY = json.loads(tx.IDENTITY_PATH.read_text(encoding="utf-8"))
VALID_KEY: str = IDENTITY["key"]


def make_manifest(
    version: str = "1.0.0",
    version_name: str | None = None,
    *,
    manifest_version: int | bool = 3,
    name: str = tx.EXPECTED_NAME,
    key: str = VALID_KEY,
) -> dict:
    data: dict = {
        "manifest_version": manifest_version,
        "name": name,
        "version": version,
        "key": key,
    }
    if version_name is not None:
        data["version_name"] = version_name
    return data


def populate_install(
    root: Path,
    manifest: dict | None = None,
    *,
    marker: str = "v1",
    extra_files: dict[str, bytes] | None = None,
) -> Path:
    root.mkdir(parents=True, exist_ok=True)
    m = manifest if manifest is not None else make_manifest()
    (root / "manifest.json").write_text(json.dumps(m), encoding="utf-8")
    (root / "portable-update.html").write_text(f"<html>{marker}</html>", encoding="utf-8")
    (root / "newtab-bootstrap.html").write_text(f"<html>boot-{marker}</html>", encoding="utf-8")
    gen = root / "generated"
    gen.mkdir(exist_ok=True)
    (gen / "background.js").write_text(f"// bg-{marker}\n", encoding="utf-8")
    if extra_files:
        for rel, content in extra_files.items():
            target = root / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
    return root


def build_zip(
    zip_path: Path,
    manifest: dict | None = None,
    *,
    marker: str = "v2",
    extra_entries: list[tuple[str | zipfile.ZipInfo, bytes]] | None = None,
    omit: set[str] | None = None,
    compression: int = zipfile.ZIP_DEFLATED,
) -> Path:
    m = manifest if manifest is not None else make_manifest(version="1.0.1")
    skipped = omit or set()
    base_files = {
        "manifest.json": json.dumps(m).encode("utf-8"),
        "portable-update.html": f"<html>{marker}</html>".encode("utf-8"),
        "newtab-bootstrap.html": f"<html>boot-{marker}</html>".encode("utf-8"),
        "generated/background.js": f"// bg-{marker}\n".encode("utf-8"),
    }
    with zipfile.ZipFile(zip_path, "w", compression=compression) as zf:
        for rel, data in base_files.items():
            if rel not in skipped:
                zf.writestr(rel, data)
        if extra_entries:
            for name_or_info, data in extra_entries:
                zf.writestr(name_or_info, data)
    return zip_path


def create_junction_or_symlink(link: Path, target: Path) -> bool:
    """Create a symlink, or an NTFS junction on Windows when symlink privilege is absent."""
    try:
        os.symlink(target, link, target_is_directory=target.is_dir())
        return True
    except OSError:
        if os.name != "nt" or not target.is_dir():
            return False
    res = subprocess.run(
        ["cmd", "/c", "mklink", "/J", str(link), str(target)],
        capture_output=True,
        check=False,
    )
    return res.returncode == 0


def cleanup_link(link: Path) -> None:
    if not os.path.lexists(link):
        return
    if os.name == "nt":
        try:
            os.rmdir(link)
            return
        except OSError:
            pass
    os.unlink(link)


class TestTransaction(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp = Path(self._tmp.name)
        self._links_to_clean: list[Path] = []

    def tearDown(self) -> None:
        for link in reversed(self._links_to_clean):
            cleanup_link(link)
        self._tmp.cleanup()

    def _link(self, link: Path, target: Path) -> bool:
        ok = create_junction_or_symlink(link, target)
        if ok:
            self._links_to_clean.append(link)
        return ok

    def test_validate_install_valid_with_and_without_version_name(self) -> None:
        p1 = populate_install(self.tmp / "ext1", make_manifest("1.0.40"))
        self.assertEqual(tx.validate_install(p1)["version"], "1.0.40")

        p2 = populate_install(self.tmp / "ext2", make_manifest("1.0.40", "1.0.40-rc.1"))
        self.assertEqual(tx.validate_install(p2)["version_name"], "1.0.40-rc.1")

    def test_validate_install_rejects_bad_manifest_and_missing_files(self) -> None:
        bad_key = base64.b64encode(b"not-the-right-key-der").decode("ascii")
        no_key = make_manifest()
        del no_key["key"]
        cases = [
            ("mv2", make_manifest(manifest_version=2)),
            ("mv_bool", make_manifest(manifest_version=True)),
            ("bad_name", make_manifest(name="WrongName")),
            ("no_key", no_key),
            ("wrong_key", make_manifest(key=bad_key)),
            ("bad_b64", make_manifest(key="!!!")),
            ("empty_vname", make_manifest(version="1.0.0", version_name="")),
        ]
        for label, manifest in cases:
            with self.subTest(label=label):
                p = populate_install(self.tmp / label, manifest)
                with self.assertRaises(tx.TransactionError):
                    tx.validate_install(p)

        for rel in ("manifest.json", *tx.REQUIRED_FILES):
            with self.subTest(missing=rel):
                p = populate_install(self.tmp / f"miss_{rel.replace('/', '_')}")
                (p / rel).unlink()
                with self.assertRaises(tx.TransactionError):
                    tx.validate_install(p)

    def test_validate_install_rejects_source_repo_markers(self) -> None:
        for marker in (".git", "package.json", "src", "node_modules"):
            with self.subTest(marker=marker):
                p = populate_install(self.tmp / f"repo_{marker.strip('.')}")
                target = p / marker
                if marker in (".git", "src", "node_modules"):
                    target.mkdir()
                else:
                    target.write_text("{}", encoding="utf-8")
                with self.assertRaises(tx.TransactionError):
                    tx.validate_install(p)

    def test_validate_install_rejects_symlink_or_reparse_point(self) -> None:
        real = populate_install(self.tmp / "real")
        other = self.tmp / "other_dir"
        other.mkdir()

        root_link = self.tmp / "root_link"
        if not self._link(root_link, real):
            self.skipTest("Platform does not allow creating symlinks or junctions")
        with self.assertRaises(tx.TransactionError):
            tx.validate_install(root_link)

        inside_link = real / "sub_link"
        if not self._link(inside_link, other):
            self.skipTest("Platform does not allow creating symlinks or junctions")
        with self.assertRaises(tx.TransactionError):
            tx.validate_install(real)

    def test_install_consecutive_updates_and_rollback(self) -> None:
        sibling = self.tmp / "keep-user-data.txt"
        sibling.write_text("untouched", encoding="utf-8")
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="v1.0.0")

        z1 = build_zip(
            self.tmp / "v1.0.1-rc.1.zip",
            make_manifest("1.0.1", "1.0.1-rc.1"),
            marker="v1.0.1-rc.1",
        )
        tx.install(root, z1, "v1.0.1-rc.1")
        self.assertEqual(tx.validate_install(root)["version_name"], "1.0.1-rc.1")
        self.assertIn("v1.0.1-rc.1", (root / "portable-update.html").read_text(encoding="utf-8"))

        z2 = build_zip(
            self.tmp / "v1.0.2.zip",
            make_manifest("1.0.2"),
            marker="v1.0.2",
        )
        tx.install(root, z2, "v1.0.2")
        self.assertEqual(tx.validate_install(root)["version"], "1.0.2")
        self.assertNotIn("version_name", tx.validate_install(root))

        # No stale staging or rotated backup directory should remain.
        names = {p.name for p in self.tmp.iterdir()}
        self.assertFalse(any("staging" in n for n in names))
        self.assertNotIn(".portable.zip-updater-backup-old", names)
        self.assertEqual(sibling.read_text(encoding="utf-8"), "untouched")

        # Manual rollback restores v1.0.1-rc.1 (the immediate previous version).
        tx.rollback(root)
        self.assertEqual(tx.validate_install(root)["version_name"], "1.0.1-rc.1")
        self.assertIn("v1.0.1-rc.1", (root / "portable-update.html").read_text(encoding="utf-8"))

        # Subsequent upgrade after manual rollback succeeds.
        z3 = build_zip(self.tmp / "v1.0.3.zip", make_manifest("1.0.3"), marker="v1.0.3")
        tx.install(root, z3, "v1.0.3")
        self.assertEqual(tx.validate_install(root)["version"], "1.0.3")

    def test_install_rejects_bad_tags_and_version_mismatch(self) -> None:
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="orig")
        z = build_zip(self.tmp / "rc.zip", make_manifest("1.0.1", "1.0.1-rc.1"), marker="new")

        for bad_tag in ("1.0.1-rc.1", "v1.0", "v1.0.1-beta.1", "v01.0.1", "v1.0.1-rc.01", "v1.0.1"):
            with self.subTest(tag=bad_tag):
                with self.assertRaises(tx.TransactionError):
                    tx.install(root, z, bad_tag)
        unkeyed_manifest = make_manifest("1.0.2")
        del unkeyed_manifest["key"]
        unkeyed_zip = build_zip(self.tmp / "unkeyed-extension.zip", unkeyed_manifest, marker="unkeyed")
        with self.assertRaises(tx.TransactionError):
            tx.install(root, unkeyed_zip, "v1.0.2")
        self.assertIn("orig", (root / "portable-update.html").read_text(encoding="utf-8"))

    def test_install_rejects_unsafe_zip_entries(self) -> None:
        def make_symlink_info(name: str) -> zipfile.ZipInfo:
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = (stat.S_IFLNK | 0o777) << 16
            return info

        def make_fifo_info(name: str) -> zipfile.ZipInfo:
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = (stat.S_IFIFO | 0o644) << 16
            return info

        def make_reparse_info(name: str) -> zipfile.ZipInfo:
            info = zipfile.ZipInfo(name)
            info.external_attr = tx.FILE_ATTRIBUTE_REPARSE_POINT
            return info

        bad_cases: list[tuple[str, list[tuple[str | zipfile.ZipInfo, bytes]]]] = [
            ("zip_slip", [("../evil.txt", b"x")]),
            ("dotdot_mid", [("assets/../evil.txt", b"x")]),
            ("abs_path", [("/etc/evil.txt", b"x")]),
            ("drive_letter", [("C:/evil.txt", b"x")]),
            ("ads_colon", [("note.txt:stream", b"x")]),
            ("reserved_name", [("CON.txt", b"x")]),
            ("trailing_dot", [("weird.", b"x")]),
            ("dup_case_file", [("assets/a.txt", b"1"), ("assets/A.txt", b"2")]),
            ("dup_case_dir", [("Assets/a.txt", b"1"), ("assets/b.txt", b"2")]),
            ("file_dir_collision", [("foo", b"1"), ("foo/bar.txt", b"2")]),
            ("repo_marker_in_zip", [("package.json", b"{}")]),
            ("unix_symlink", [(make_symlink_info("assets/link"), b"../target")]),
            ("unix_fifo", [(make_fifo_info("assets/pipe"), b"")]),
            ("dos_reparse", [(make_reparse_info("assets/rp.txt"), b"x")]),
        ]

        for label, extras in bad_cases:
            with self.subTest(case=label):
                case_dir = self.tmp / f"unsafe_{label}"
                root = populate_install(case_dir / "portable", make_manifest("1.0.0"), marker="orig")
                z = build_zip(case_dir / f"{label}.zip", make_manifest("1.0.1"), extra_entries=extras)
                with self.assertRaises(tx.TransactionError):
                    tx.install(root, z, "v1.0.1")
                self.assertIn("orig", (root / "portable-update.html").read_text(encoding="utf-8"))
                self.assertFalse(any("staging" in p.name for p in case_dir.iterdir()))

        # Patch raw zip bytes to embed a literal backslash in the archive entry name.
        bs_dir = self.tmp / "unsafe_backslash"
        bs_root = populate_install(bs_dir / "portable", make_manifest("1.0.0"), marker="orig")
        bs_zip = build_zip(
            bs_dir / "backslash.zip",
            make_manifest("1.0.1"),
            extra_entries=[("assets/evil.txt", b"x")],
        )
        bs_zip.write_bytes(bs_zip.read_bytes().replace(b"assets/evil.txt", b"assets\\evil.txt"))
        with self.assertRaises(tx.TransactionError):
            tx.install(bs_root, bs_zip, "v1.0.1")
        self.assertIn("orig", (bs_root / "portable-update.html").read_text(encoding="utf-8"))
        self.assertFalse(any("staging" in p.name for p in bs_dir.iterdir()))

    def test_install_rejects_zip_bomb_and_forged_header(self) -> None:
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="orig")

        bomb = build_zip(
            self.tmp / "bomb.zip",
            make_manifest("1.0.1"),
            extra_entries=[("assets/big.bin", b"\x00" * (256 * 1024))],
        )
        with self.assertRaises(tx.TransactionError):
            tx.install(root, bomb, "v1.0.1")

        # Patch compressed file's declared size to simulate a forged header.
        forged_path = self.tmp / "forged.zip"
        build_zip(
            forged_path,
            make_manifest("1.0.1"),
            extra_entries=[("assets/data.bin", b"A" * 1024)],
        )
        raw = bytearray(forged_path.read_bytes())
        # Replace uncompressed size 1024 (0x400) with 10 in local and central headers.
        old_size = (1024).to_bytes(4, "little")
        new_size = (10).to_bytes(4, "little")
        raw = raw.replace(old_size, new_size)
        forged_path.write_bytes(raw)
        with self.assertRaises(tx.TransactionError):
            tx.install(root, forged_path, "v1.0.1")

        self.assertIn("orig", (root / "portable-update.html").read_text(encoding="utf-8"))

    def test_install_rejects_encrypted_entry(self) -> None:
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="orig")
        z = build_zip(self.tmp / "enc.zip", make_manifest("1.0.1"))
        # Set general-purpose bit 0 (encrypted flag) in central directory entry.
        data = bytearray(z.read_bytes())
        cd_idx = data.index(b"PK\x01\x02")
        data[cd_idx + 8] |= 0x01
        z.write_bytes(data)
        with self.assertRaises(tx.TransactionError):
            tx.install(root, z, "v1.0.1")
        self.assertIn("orig", (root / "portable-update.html").read_text(encoding="utf-8"))

    def test_install_failure_recovery_restores_root_and_previous_backup(self) -> None:
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="v1.0.0")
        z1 = build_zip(self.tmp / "v1.0.1.zip", make_manifest("1.0.1"), marker="v1.0.1")
        tx.install(root, z1, "v1.0.1")

        z2 = build_zip(self.tmp / "v1.0.2.zip", make_manifest("1.0.2"), marker="v1.0.2")
        real_rename = os.rename
        calls = {"count": 0}

        def fail_on_third_rename(src: os.PathLike, dst: os.PathLike) -> None:
            calls["count"] += 1
            if calls["count"] == 3:
                raise OSError("simulated swap failure")
            real_rename(src, dst)

        with mock.patch("os.rename", side_effect=fail_on_third_rename):
            with self.assertRaises(OSError):
                tx.install(root, z2, "v1.0.2")

        # Root remains v1.0.1 and backup remains v1.0.0.
        self.assertEqual(tx.validate_install(root)["version"], "1.0.1")
        backup_dir = self.tmp / ".portable.zip-updater-backup"
        self.assertEqual(tx.validate_install(backup_dir)["version"], "1.0.0")
        self.assertFalse(any("staging" in p.name for p in self.tmp.iterdir()))

        # Post-swap validation failure also restores root and previous backup.
        real_validate = tx.validate_install
        val_calls = {"count": 0}

        def fail_last_validate(path: Path) -> dict:
            val_calls["count"] += 1
            if val_calls["count"] == 4:
                raise tx.TransactionError("simulated post-swap failure")
            return real_validate(path)

        with mock.patch.object(tx, "validate_install", side_effect=fail_last_validate):
            with self.assertRaises(tx.TransactionError):
                tx.install(root, z2, "v1.0.2")

        self.assertEqual(tx.validate_install(root)["version"], "1.0.1")
        self.assertEqual(tx.validate_install(backup_dir)["version"], "1.0.0")

    def test_rollback_errors_and_safety(self) -> None:
        root = populate_install(self.tmp / "portable", make_manifest("1.0.0"), marker="v1.0.0")
        with self.assertRaises(tx.TransactionError):
            tx.rollback(root)

        z1 = build_zip(self.tmp / "v1.0.1.zip", make_manifest("1.0.1"), marker="v1.0.1")
        tx.install(root, z1, "v1.0.1")

        # Simulated failure during rollback restores root and backup.
        real_rename = os.rename
        calls = {"count": 0}

        def fail_second(src: os.PathLike, dst: os.PathLike) -> None:
            calls["count"] += 1
            if calls["count"] == 2:
                raise OSError("simulated rollback failure")
            real_rename(src, dst)

        with mock.patch("os.rename", side_effect=fail_second):
            with self.assertRaises(OSError):
                tx.rollback(root)

        self.assertEqual(tx.validate_install(root)["version"], "1.0.1")
        self.assertEqual(tx.validate_install(self.tmp / ".portable.zip-updater-backup")["version"], "1.0.0")

        # Corrupted backup is rejected without touching root.
        (self.tmp / ".portable.zip-updater-backup" / "portable-update.html").unlink()
        with self.assertRaises(tx.TransactionError):
            tx.rollback(root)
        self.assertEqual(tx.validate_install(root)["version"], "1.0.1")


if __name__ == "__main__":
    unittest.main()
