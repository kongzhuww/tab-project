"""Derive a store-ready extension ZIP from a release archive without extraction."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import posixpath
import shutil
import stat
import sys
import tempfile
import zipfile
from pathlib import Path

PORTABLE_ID = "koeabjdaahcacpidhgpbdhbbkkbhahcl"
PORTABLE_FILES = frozenset(
    {
        "portable-update.html",
        "portable-update.js",
        "portable-update.css",
    }
)
MAX_MANIFEST_BYTES = 4 * 1024 * 1024


def _reject(message: str) -> None:
    raise ValueError(message)


def _normalize_entry_name(name: str) -> str:
    if not name or "\x00" in name or "\\" in name:
        _reject(f"Unsafe ZIP entry path: {name!r}")
    if name.startswith("/"):
        _reject(f"Absolute ZIP entry path: {name!r}")
    trimmed = name[2:] if name.startswith("./") else name
    is_dir = trimmed.endswith("/")
    body = trimmed[:-1] if is_dir else trimmed
    if not body:
        if is_dir and name == "./":
            return "./"
        _reject(f"Invalid ZIP entry path: {name!r}")
    parts = body.split("/")
    if ":" in parts[0]:
        _reject(f"Drive-prefixed ZIP entry path: {name!r}")
    if any(part in ("", ".", "..") for part in parts):
        _reject(f"Unsafe ZIP entry path segment: {name!r}")
    return posixpath.join(*parts) + ("/" if is_dir else "")


def _extension_id_from_key(key: object) -> str:
    if not isinstance(key, str) or not key or len(key) % 4 != 0:
        _reject("Manifest key must be a non-empty canonical base64 string")
    try:
        raw = base64.b64decode(key, validate=True)
    except (ValueError, TypeError):
        _reject("Manifest key is not valid base64")
    if not raw or base64.b64encode(raw).decode("ascii") != key:
        _reject("Manifest key must use canonical base64 encoding")
    digest = hashlib.sha256(raw).hexdigest()[:32]
    return "".join(chr(ord("a") + int(ch, 16)) for ch in digest)


def _parse_manifest_strict(raw: bytes) -> dict[str, object]:
    def no_duplicate_keys(pairs: list[tuple[str, object]]) -> dict[str, object]:
        obj: dict[str, object] = {}
        for k, v in pairs:
            if k in obj:
                _reject(f"Duplicate key in manifest.json: {k!r}")
            obj[k] = v
        return obj

    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        _reject("manifest.json must be valid UTF-8")
    try:
        manifest = json.loads(text, object_pairs_hook=no_duplicate_keys)
    except json.JSONDecodeError as exc:
        _reject(f"Invalid manifest.json: {exc.msg}")
    if not isinstance(manifest, dict):
        _reject("manifest.json must be a JSON object")
    mv = manifest.get("manifest_version")
    if type(mv) is not int or mv != 3:
        _reject("manifest.json must declare manifest_version 3")
    return manifest


def _clone_zip_info(info: zipfile.ZipInfo) -> zipfile.ZipInfo:
    cloned = zipfile.ZipInfo(filename=info.filename, date_time=info.date_time)
    cloned.compress_type = info.compress_type
    cloned.comment = info.comment
    cloned.create_system = info.create_system
    cloned.create_version = info.create_version
    cloned.extract_version = info.extract_version
    cloned.internal_attr = info.internal_attr
    cloned.external_attr = info.external_attr
    # Preserve UTF-8 filename bit (0x800); zipfile manages data-descriptor bits.
    cloned.flag_bits = info.flag_bits & 0x800
    return cloned


def _validate_entries(zf: zipfile.ZipFile) -> tuple[zipfile.ZipInfo, dict[str, str]]:
    seen_raw: set[str] = set()
    seen_canonical: set[str] = set()
    seen_special_lower: set[str] = set()
    special_lower = {name.lower() for name in PORTABLE_FILES} | {"manifest.json"}
    manifest_info: zipfile.ZipInfo | None = None
    canonical_map: dict[str, str] = {}

    for info in zf.infolist():
        raw_name = info.orig_filename
        if info.flag_bits & 0x1:
            _reject(f"Encrypted ZIP entry is not allowed: {raw_name!r}")
        mode = stat.S_IFMT(info.external_attr >> 16)
        if mode == stat.S_IFLNK:
            _reject(f"Symlink ZIP entry is not allowed: {raw_name!r}")
        if raw_name in seen_raw:
            _reject(f"Duplicate ZIP entry: {raw_name!r}")
        seen_raw.add(raw_name)

        canonical = _normalize_entry_name(raw_name)
        if canonical in seen_canonical:
            _reject(f"Duplicate normalized ZIP entry: {canonical!r}")
        seen_canonical.add(canonical)
        canonical_map[info.filename] = canonical

        stripped = canonical.rstrip("/")
        lower = stripped.lower()
        if lower in special_lower:
            if lower in seen_special_lower:
                _reject(f"Duplicate case-variant entry: {canonical!r}")
            seen_special_lower.add(lower)
            if canonical != lower:
                _reject(f"Invalid special entry path or casing: {raw_name!r}")
            if info.is_dir():
                _reject(f"Special entry must be a regular file: {raw_name!r}")

        if canonical == "manifest.json":
            if info.file_size > MAX_MANIFEST_BYTES:
                _reject("manifest.json exceeds maximum allowed size")
            manifest_info = info

    if manifest_info is None:
        _reject("ZIP is missing manifest.json")
    return manifest_info, canonical_map


def _read_manifest(zf: zipfile.ZipFile, info: zipfile.ZipInfo) -> bytes:
    with zf.open(info, "r") as handle:
        data = handle.read(MAX_MANIFEST_BYTES + 1)
    if len(data) > MAX_MANIFEST_BYTES:
        _reject("manifest.json exceeds maximum allowed size")
    return data


def _make_temp_zip(target: Path) -> Path:
    fd, tmp_name = tempfile.mkstemp(
        dir=str(target.parent), prefix=".prepare-store-", suffix=".zip"
    )
    os.close(fd)
    return Path(tmp_name)


def _commit_temp_zip(tmp_path: Path, target: Path, mode: int) -> None:
    os.chmod(tmp_path, mode)
    os.replace(tmp_path, target)


def prepare_store_zip(input_path: Path, output_path: Path | None = None) -> str:
    if not input_path.exists():
        _reject(f"Input ZIP not found: {input_path}")
    st = os.lstat(input_path)
    if not stat.S_ISREG(st.st_mode):
        _reject(f"Input ZIP must be a regular file: {input_path}")

    target = input_path if output_path is None else output_path
    same_file = input_path.resolve() == target.resolve()
    file_mode = stat.S_IMODE(st.st_mode)
    tmp_path: Path | None = None
    mode = "legacy"

    try:
        with zipfile.ZipFile(input_path, "r") as src:
            manifest_info, canonical_map = _validate_entries(src)
            manifest = _parse_manifest_strict(_read_manifest(src, manifest_info))

            present_portable = {
                canonical
                for canonical in canonical_map.values()
                if canonical in PORTABLE_FILES
            }
            has_key = "key" in manifest

            if not has_key and not present_portable:
                if not same_file:
                    tmp_path = _make_temp_zip(target)
                    shutil.copy2(input_path, tmp_path)
            else:
                if not has_key or present_portable != PORTABLE_FILES:
                    missing = sorted(PORTABLE_FILES - present_portable)
                    detail = []
                    if not has_key:
                        detail.append("missing manifest key")
                    if missing:
                        detail.append("missing " + ", ".join(missing))
                    _reject("Incomplete portable package: " + "; ".join(detail))

                actual_id = _extension_id_from_key(manifest["key"])
                if actual_id != PORTABLE_ID:
                    _reject(f"Unexpected portable extension ID: {actual_id}")

                store_manifest = dict(manifest)
                del store_manifest["key"]
                manifest_bytes = (
                    json.dumps(store_manifest, ensure_ascii=False, indent=2) + "\n"
                ).encode("utf-8")

                tmp_path = _make_temp_zip(target)
                with zipfile.ZipFile(tmp_path, "w", allowZip64=True) as dst:
                    for info in src.infolist():
                        canonical = canonical_map[info.filename]
                        if canonical in PORTABLE_FILES:
                            continue
                        cloned = _clone_zip_info(info)
                        if canonical == "manifest.json":
                            dst.writestr(
                                cloned, manifest_bytes, compress_type=info.compress_type
                            )
                        elif info.is_dir():
                            dst.writestr(
                                cloned, b"", compress_type=zipfile.ZIP_STORED
                            )
                        else:
                            with src.open(info, "r") as rf, dst.open(cloned, "w") as wf:
                                shutil.copyfileobj(rf, wf, length=65536)
                mode = "derived"

        # Close src before replacing target so Windows allows atomic in-place replace.
        if tmp_path is not None:
            _commit_temp_zip(tmp_path, target, file_mode)
            tmp_path = None
        return mode
    finally:
        if tmp_path is not None:
            try:
                tmp_path.unlink(missing_ok=True)
            except OSError:
                pass


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    if len(args) not in (1, 2):
        print(
            "Usage: prepare-store.py <extension.zip> [output.zip]", file=sys.stderr
        )
        return 2
    input_path = Path(args[0])
    output_path = Path(args[1]) if len(args) == 2 else None
    try:
        mode = prepare_store_zip(input_path, output_path)
    except (ValueError, OSError, zipfile.BadZipFile, RuntimeError) as exc:
        print(f"prepare-store error: {exc}", file=sys.stderr)
        return 1
    if mode == "legacy":
        print("Legacy store package verified (no key, no portable updater).")
    else:
        print("Derived store package without key or portable updater files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
