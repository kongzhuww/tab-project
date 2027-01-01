"""Offline safe upgrade transaction for the standalone portable extension directory."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import stat
import uuid
import zipfile
from pathlib import Path
from typing import Any

IDENTITY_PATH = Path(__file__).with_name("identity.json")
EXPECTED_EXTENSION_ID = "koeabjdaahcacpidhgpbdhbbkkbhahcl"
EXPECTED_NAME = "__MSG_extName__"
REQUIRED_FILES = (
    "portable-update.html",
    "generated/background.js",
    "newtab-bootstrap.html",
)
SOURCE_REPO_MARKERS_FOLDED = frozenset({
    ".git",
    "package.json",
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "tsconfig.json",
    "src",
    "node_modules",
    "vite.config.ts",
    "vite.config.js",
    "vite.config.mjs",
    "vite.ui.config.ts",
})

WINDOWS_RESERVED_NAMES = frozenset({
    "CON",
    "PRN",
    "AUX",
    "NUL",
    *(f"COM{i}" for i in range(1, 10)),
    *(f"LPT{i}" for i in range(1, 10)),
})
WINDOWS_INVALID_CHARS = frozenset('<>:"/\\|?*')
TAG_RE = re.compile(
    r"^v(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-rc\.(?:0|[1-9][0-9]*))?$"
)

MAX_MANIFEST_BYTES = 1 * 1024 * 1024
MAX_ARCHIVE_BYTES = 128 * 1024 * 1024
MAX_ENTRIES = 10_000
MAX_FILE_BYTES = 64 * 1024 * 1024
MAX_TOTAL_BYTES = 256 * 1024 * 1024
MAX_COMPRESSION_RATIO = 100
RATIO_CHECK_MIN_BYTES = 128 * 1024
COPY_CHUNK_BYTES = 64 * 1024
ALLOWED_ZIP_METHODS = frozenset({zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED})
FILE_ATTRIBUTE_REPARSE_POINT = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x0400)
FILE_ATTRIBUTE_DIRECTORY = 0x0010


class TransactionError(ValueError):
    """Raised when validation, extraction, upgrade, or rollback fails."""


def _abs_path(path: Path) -> Path:
    raw = os.fspath(path)
    if not isinstance(raw, str) or not raw or "\x00" in raw:
        raise TransactionError("Invalid path")
    # Use abspath instead of resolve so a symlink at root is detected, not followed.
    return Path(os.path.abspath(raw))


def _is_reparse_or_symlink(st: os.stat_result) -> bool:
    if stat.S_ISLNK(st.st_mode):
        return True
    attrs = getattr(st, "st_file_attributes", 0)
    return bool(attrs & FILE_ATTRIBUTE_REPARSE_POINT)


def _lstat_checked(path: Path, label: str) -> os.stat_result:
    try:
        st = os.lstat(path)
    except OSError as exc:
        raise TransactionError(f"Cannot inspect {label}: {path}") from exc
    if _is_reparse_or_symlink(st):
        raise TransactionError(f"Symlink or reparse point rejected for {label}: {path}")
    return st


def _chrome_id_from_der(der: bytes) -> str:
    digest = hashlib.sha256(der).hexdigest()[:32]
    return "".join(chr(ord("a") + int(ch, 16)) for ch in digest)


def _decode_and_verify_key(key: Any) -> bytes:
    if not isinstance(key, str) or not key:
        raise TransactionError("Missing or invalid extension public key")
    try:
        der = base64.b64decode(key.encode("ascii"), validate=True)
    except Exception as exc:
        raise TransactionError("Extension public key is not valid base64") from exc
    if not der or _chrome_id_from_der(der) != EXPECTED_EXTENSION_ID:
        raise TransactionError("Extension public key does not match expected Chrome ID")
    return der


def _load_expected_key() -> str:
    st = _lstat_checked(IDENTITY_PATH, "identity.json")
    if not stat.S_ISREG(st.st_mode) or st.st_size > MAX_MANIFEST_BYTES:
        raise TransactionError("identity.json must be a regular file within size limit")
    try:
        data = json.loads(IDENTITY_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        raise TransactionError("Failed to parse identity.json") from exc
    if not isinstance(data, dict):
        raise TransactionError("identity.json must be a JSON object")
    if "id" in data and data["id"] != EXPECTED_EXTENSION_ID:
        raise TransactionError("identity.json id does not match expected Chrome ID")
    key = data.get("key")
    _decode_and_verify_key(key)
    return key


def _validate_segment(segment: str) -> None:
    if not segment or segment in (".", ".."):
        raise TransactionError(f"Abnormal path segment: {segment!r}")
    if any(ord(ch) < 32 or ch in WINDOWS_INVALID_CHARS for ch in segment):
        raise TransactionError(f"Invalid character in path segment: {segment!r}")
    if segment.endswith((" ", ".")):
        raise TransactionError(f"Trailing space or dot rejected in path segment: {segment!r}")
    stem = segment.split(".", 1)[0].upper()
    if stem in WINDOWS_RESERVED_NAMES:
        raise TransactionError(f"Reserved device name rejected: {segment!r}")


def _validate_root_location(root: Path) -> Path:
    root_path = _abs_path(root)
    if root_path.parent == root_path or not root_path.name:
        raise TransactionError(f"Filesystem root is not a valid install directory: {root_path}")
    _validate_segment(root_path.name)
    return root_path


def _manifest_version(manifest: dict[str, Any]) -> str:
    if "version_name" in manifest:
        raw = manifest["version_name"]
        if not isinstance(raw, str) or not raw or raw != raw.strip():
            raise TransactionError("manifest.json has invalid version_name")
        return raw
    raw = manifest.get("version")
    if not isinstance(raw, str) or not raw or raw != raw.strip():
        raise TransactionError("manifest.json has invalid version")
    return raw


def _validate_manifest(manifest: Any, expected_key: str) -> dict[str, Any]:
    if not isinstance(manifest, dict):
        raise TransactionError("manifest.json must be a JSON object")
    mv = manifest.get("manifest_version")
    if isinstance(mv, bool) or mv != 3:
        raise TransactionError("manifest.json must declare manifest_version 3")
    if manifest.get("name") != EXPECTED_NAME:
        raise TransactionError(f"manifest.json name must be {EXPECTED_NAME}")
    key = manifest.get("key")
    if not isinstance(key, str) or key != expected_key:
        raise TransactionError("manifest.json key does not match identity.json")
    _decode_and_verify_key(key)
    version = manifest.get("version")
    if not isinstance(version, str) or not version or version != version.strip():
        raise TransactionError("manifest.json missing valid version")
    _manifest_version(manifest)
    return manifest


def _validate_tree(root_path: Path) -> set[str]:
    st = _lstat_checked(root_path, "directory")
    if not stat.S_ISDIR(st.st_mode):
        raise TransactionError(f"Expected directory: {root_path}")

    seen_folded: set[str] = set()
    exact_files: set[str] = set()
    stack: list[tuple[Path, str, int]] = [(root_path, "", 0)]

    while stack:
        current, rel_prefix, depth = stack.pop()
        try:
            with os.scandir(current) as it:
                entries = list(it)
        except OSError as exc:
            raise TransactionError(f"Cannot scan directory: {current}") from exc

        for entry in entries:
            name = entry.name
            _validate_segment(name)
            if depth == 0 and name.casefold() in SOURCE_REPO_MARKERS_FOLDED:
                raise TransactionError(f"Source repository marker rejected: {name}")
            entry_path = Path(entry.path)
            entry_st = _lstat_checked(entry_path, "entry")
            rel_posix = f"{rel_prefix}/{name}" if rel_prefix else name
            folded = rel_posix.casefold()
            if folded in seen_folded:
                raise TransactionError(f"Case-insensitive duplicate path: {rel_posix}")
            seen_folded.add(folded)
            if stat.S_ISDIR(entry_st.st_mode):
                stack.append((entry_path, rel_posix, depth + 1))
            elif stat.S_ISREG(entry_st.st_mode):
                exact_files.add(rel_posix)
            else:
                raise TransactionError(f"Special file rejected: {rel_posix}")

    return exact_files


def _read_manifest_file(path: Path) -> Any:
    st = _lstat_checked(path, "manifest.json")
    if not stat.S_ISREG(st.st_mode) or st.st_size > MAX_MANIFEST_BYTES:
        raise TransactionError("manifest.json must be a regular file within size limit")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        raise TransactionError("Failed to parse manifest.json") from exc


def validate_install(root: Path) -> dict[str, Any]:
    """Validate a standalone portable extension directory and return its manifest."""
    root_path = _validate_root_location(root)
    expected_key = _load_expected_key()
    exact_files = _validate_tree(root_path)
    if "manifest.json" not in exact_files:
        raise TransactionError("Missing manifest.json")
    for rel in REQUIRED_FILES:
        if rel not in exact_files:
            raise TransactionError(f"Missing required file: {rel}")
    manifest = _read_manifest_file(root_path / "manifest.json")
    return _validate_manifest(manifest, expected_key)


def _validate_tag(tag: Any) -> str:
    if not isinstance(tag, str) or not TAG_RE.fullmatch(tag):
        raise TransactionError(f"Invalid release tag format: {tag!r}")
    return tag


def _check_ratio(uncompressed: int, compressed: int, context: str) -> None:
    if uncompressed > 0 and compressed <= 0:
        raise TransactionError(f"Suspicious zero compressed size in {context}")
    if uncompressed > RATIO_CHECK_MIN_BYTES and uncompressed > compressed * MAX_COMPRESSION_RATIO:
        raise TransactionError(f"Compression ratio limit exceeded in {context}")


def _normalize_zip_entry(info: zipfile.ZipInfo) -> tuple[list[str], str, bool]:
    # orig_filename preserves raw backslashes and NUL bytes before ZipFile normalizes filename.
    raw_name = info.orig_filename
    if not isinstance(raw_name, str) or not raw_name:
        raise TransactionError("Empty archive entry name")
    if "\\" in raw_name or raw_name.startswith("/") or ":" in raw_name:
        raise TransactionError(f"Unsafe archive entry path: {raw_name!r}")
    if any(ord(ch) < 32 for ch in raw_name):
        raise TransactionError(f"Control character in archive entry path: {raw_name!r}")

    is_dir = raw_name.endswith("/")
    trimmed = raw_name[:-1] if is_dir else raw_name
    if not trimmed or trimmed.endswith("/"):
        raise TransactionError(f"Abnormal archive entry path: {raw_name!r}")

    parts = trimmed.split("/")
    for part in parts:
        _validate_segment(part)

    mode = info.external_attr >> 16
    ftype = stat.S_IFMT(mode)
    dos_attrs = info.external_attr & 0xFFFF
    if dos_attrs & FILE_ATTRIBUTE_REPARSE_POINT:
        raise TransactionError(f"Reparse point entry rejected in archive: {raw_name!r}")
    if is_dir:
        if ftype != 0 and ftype != stat.S_IFDIR:
            raise TransactionError(f"Special directory entry rejected: {raw_name!r}")
        if info.file_size != 0:
            raise TransactionError(f"Directory entry must be empty: {raw_name!r}")
    else:
        if ftype != 0 and ftype != stat.S_IFREG:
            raise TransactionError(f"Special file or symlink rejected in archive: {raw_name!r}")
        if dos_attrs & FILE_ATTRIBUTE_DIRECTORY:
            raise TransactionError(f"Ambiguous directory flag on file entry: {raw_name!r}")

    if info.flag_bits & 0x1:
        raise TransactionError(f"Encrypted archive entry rejected: {raw_name!r}")
    if info.compress_type not in ALLOWED_ZIP_METHODS:
        raise TransactionError(f"Unsupported zip compression method: {info.compress_type}")

    return parts, "/".join(parts), is_dir


def _inspect_archive_entries(zf: zipfile.ZipFile) -> list[tuple[zipfile.ZipInfo, list[str], str, bool]]:
    infos = zf.infolist()
    if not infos:
        raise TransactionError("Archive is empty")
    if len(infos) > MAX_ENTRIES:
        raise TransactionError("Archive exceeds maximum entry count")

    validated: list[tuple[zipfile.ZipInfo, list[str], str, bool]] = []
    seen_files: set[str] = set()
    seen_explicit_dirs: set[str] = set()
    dir_casing: dict[str, str] = {}
    total_declared = 0
    total_compressed = 0

    for info in infos:
        parts, rel_posix, is_dir = _normalize_zip_entry(info)
        if parts[0].casefold() in SOURCE_REPO_MARKERS_FOLDED:
            raise TransactionError(f"Source repository marker rejected in archive: {rel_posix}")

        for idx in range(1, len(parts)):
            parent = "/".join(parts[:idx])
            parent_folded = parent.casefold()
            if parent_folded in seen_files:
                raise TransactionError(f"File/directory collision in archive: {parent}")
            prev = dir_casing.get(parent_folded)
            if prev is not None and prev != parent:
                raise TransactionError(f"Case-insensitive duplicate directory in archive: {parent}")
            dir_casing[parent_folded] = parent

        folded = rel_posix.casefold()
        if is_dir:
            if folded in seen_files or folded in seen_explicit_dirs:
                raise TransactionError(f"Duplicate or conflicting directory in archive: {rel_posix}")
            prev = dir_casing.get(folded)
            if prev is not None and prev != rel_posix:
                raise TransactionError(f"Case-insensitive duplicate directory in archive: {rel_posix}")
            dir_casing[folded] = rel_posix
            seen_explicit_dirs.add(folded)
        else:
            if folded in seen_files or folded in dir_casing:
                raise TransactionError(f"Duplicate or conflicting file in archive: {rel_posix}")
            seen_files.add(folded)
            if info.file_size < 0 or info.compress_size < 0:
                raise TransactionError(f"Negative size in archive entry: {rel_posix}")
            if info.file_size > MAX_FILE_BYTES:
                raise TransactionError(f"Archive entry exceeds file size limit: {rel_posix}")
            _check_ratio(info.file_size, info.compress_size, rel_posix)
            total_declared += info.file_size
            total_compressed += info.compress_size
            if total_declared > MAX_TOTAL_BYTES:
                raise TransactionError("Archive exceeds total uncompressed size limit")

        validated.append((info, parts, rel_posix, is_dir))

    _check_ratio(total_declared, total_compressed, "archive")
    return validated


def _extract_archive_to_staging(
    archive_path: Path,
    staging_dir: Path,
    expected_key: str,
    tag: str,
) -> None:
    st = _lstat_checked(archive_path, "archive")
    if not stat.S_ISREG(st.st_mode):
        raise TransactionError("Archive must be a regular file")
    if st.st_size > MAX_ARCHIVE_BYTES:
        raise TransactionError("Archive exceeds compressed size limit")

    try:
        zf_ctx = zipfile.ZipFile(archive_path, "r")
    except (zipfile.BadZipFile, OSError, ValueError) as exc:
        raise TransactionError(f"Invalid zip archive: {archive_path}") from exc

    with zf_ctx as zf:
        entries = _inspect_archive_entries(zf)
        manifest_entry = next(
            (item for item in entries if not item[3] and item[2] == "manifest.json"),
            None,
        )
        if manifest_entry is None:
            raise TransactionError("Archive missing manifest.json")
        m_info = manifest_entry[0]
        if m_info.file_size > MAX_MANIFEST_BYTES:
            raise TransactionError("Archive manifest.json exceeds size limit")
        with zf.open(m_info, "r") as src:
            raw_manifest = src.read(MAX_MANIFEST_BYTES + 1)
        if len(raw_manifest) > MAX_MANIFEST_BYTES or len(raw_manifest) != m_info.file_size:
            raise TransactionError("Archive manifest.json size mismatch")
        try:
            manifest = json.loads(raw_manifest.decode("utf-8"))
        except Exception as exc:
            raise TransactionError("Archive manifest.json is not valid UTF-8 JSON") from exc
        _validate_manifest(manifest, expected_key)
        expected_tag = f"v{_manifest_version(manifest)}"
        if tag != expected_tag:
            raise TransactionError(f"Tag mismatch: expected {expected_tag}, got {tag}")

        staging_abs = _abs_path(staging_dir)
        total_written = 0
        total_compressed = 0

        for info, parts, rel_posix, is_dir in entries:
            target = staging_abs.joinpath(*parts)
            try:
                target.relative_to(staging_abs)
            except ValueError as exc:
                raise TransactionError(f"Zip slip blocked: {rel_posix}") from exc

            if is_dir:
                target.mkdir(mode=0o755, parents=True, exist_ok=True)
                continue

            target.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
            entry_written = 0
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_BINARY", 0)
            try:
                fd = os.open(target, flags, 0o644)
            except OSError as exc:
                raise TransactionError(f"Failed to create staged file: {rel_posix}") from exc
            try:
                with os.fdopen(fd, "wb") as dst, zf.open(info, "r") as src:
                    while True:
                        chunk = src.read(COPY_CHUNK_BYTES)
                        if not chunk:
                            break
                        entry_written += len(chunk)
                        total_written += len(chunk)
                        if entry_written > MAX_FILE_BYTES:
                            raise TransactionError(f"Extracted file exceeded limit: {rel_posix}")
                        if total_written > MAX_TOTAL_BYTES:
                            raise TransactionError("Total extracted size exceeded limit")
                        _check_ratio(entry_written, info.compress_size, rel_posix)
                        dst.write(chunk)
            except (zipfile.BadZipFile, OSError, EOFError) as exc:
                raise TransactionError(f"Failed to extract archive entry: {rel_posix}") from exc

            if entry_written != info.file_size:
                raise TransactionError(f"Extracted size mismatch for {rel_posix}")
            total_compressed += info.compress_size
            _check_ratio(total_written, total_compressed, "archive")


def _safe_remove_tree(path: Path) -> None:
    st = _lstat_checked(path, "temporary directory")
    if not stat.S_ISDIR(st.st_mode):
        raise TransactionError(f"Refusing to remove non-directory: {path}")

    dirs_postorder: list[Path] = []
    stack: list[Path] = [path]
    while stack:
        current = stack.pop()
        dirs_postorder.append(current)
        with os.scandir(current) as it:
            for entry in it:
                entry_path = Path(entry.path)
                entry_st = _lstat_checked(entry_path, "temporary entry")
                if stat.S_ISDIR(entry_st.st_mode):
                    stack.append(entry_path)
                elif stat.S_ISREG(entry_st.st_mode):
                    os.unlink(entry_path)
                else:
                    raise TransactionError(f"Refusing to remove special file: {entry_path}")

    for dir_path in reversed(dirs_postorder):
        os.rmdir(dir_path)


def _backup_paths(root_path: Path) -> tuple[Path, Path]:
    parent = root_path.parent
    return (
        parent / f".{root_path.name}.zip-updater-backup",
        parent / f".{root_path.name}.zip-updater-backup-old",
    )


def install(root: Path, archive: Path, tag: str) -> None:
    """Upgrade root in place from archive matching tag using adjacent staging and backup."""
    validated_tag = _validate_tag(tag)
    root_path = _validate_root_location(root)
    archive_path = _abs_path(archive)
    expected_key = _load_expected_key()

    # Validate the target installation before creating staging artifacts.
    validate_install(root_path)

    backup_dir, prev_backup_dir = _backup_paths(root_path)
    if os.path.lexists(prev_backup_dir):
        raise TransactionError(f"Unexpected previous backup exists: {prev_backup_dir}")
    has_existing_backup = os.path.lexists(backup_dir)
    if has_existing_backup:
        validate_install(backup_dir)

    staging_dir = root_path.parent / f".{root_path.name}.zip-updater-staging-{uuid.uuid4().hex}"
    staging_dir.mkdir(mode=0o755, exist_ok=False)

    moved_old_backup = False
    moved_root = False
    moved_new = False

    try:
        _extract_archive_to_staging(archive_path, staging_dir, expected_key, validated_tag)
        staged_manifest = validate_install(staging_dir)
        expected_tag = f"v{_manifest_version(staged_manifest)}"
        if validated_tag != expected_tag:
            raise TransactionError(f"Tag mismatch: expected {expected_tag}, got {validated_tag}")

        if has_existing_backup:
            os.rename(backup_dir, prev_backup_dir)
            moved_old_backup = True
        os.rename(root_path, backup_dir)
        moved_root = True
        os.rename(staging_dir, root_path)
        moved_new = True
        validate_install(root_path)
    except Exception:
        if moved_new and moved_root:
            os.rename(root_path, staging_dir)
            moved_new = False
        if moved_root:
            os.rename(backup_dir, root_path)
            moved_root = False
        if moved_old_backup:
            os.rename(prev_backup_dir, backup_dir)
            moved_old_backup = False
        raise
    finally:
        if not moved_new and os.path.lexists(staging_dir):
            _safe_remove_tree(staging_dir)

    if moved_old_backup and os.path.lexists(prev_backup_dir):
        _safe_remove_tree(prev_backup_dir)


def rollback(root: Path) -> None:
    """Manually swap root back to the previous validated backup."""
    root_path = _validate_root_location(root)
    backup_dir, _ = _backup_paths(root_path)
    if not os.path.lexists(backup_dir):
        raise TransactionError("No backup available for rollback")

    validate_install(root_path)
    validate_install(backup_dir)

    swap_dir = root_path.parent / f".{root_path.name}.zip-updater-rollback-{uuid.uuid4().hex}"
    moved_root = False
    moved_backup = False
    try:
        os.rename(root_path, swap_dir)
        moved_root = True
        os.rename(backup_dir, root_path)
        moved_backup = True
        os.rename(swap_dir, backup_dir)
    except Exception:
        if moved_backup:
            os.rename(root_path, backup_dir)
        if moved_root:
            os.rename(swap_dir, root_path)
        raise
