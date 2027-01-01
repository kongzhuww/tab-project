"""Standalone per-user Native Messaging host installer for Chrome and Edge."""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import importlib.util
import json
import ntpath
import os
from pathlib import Path
import posixpath
import re
import shlex
import shutil
import stat
import sys
import tempfile
from typing import Any, Mapping, Protocol

HOST_NAME = "com.tabproject.zip_updater"
HOST_DESCRIPTION = "TabProject standalone ZIP updater host"
SUPPORTED_BROWSERS = ("chrome", "edge")
SUPPORTED_PLATFORMS = ("win32", "darwin")
COPIED_FILES = ("updater.py", "transaction.py", "identity.json")
EXTENSION_ID_RE = re.compile(r"^[a-p]{32}$")
_DARWIN_SYSTEM_LINKS = frozenset({"/var", "/tmp", "/etc"})

_WINDOWS_REGISTRY_KEYS = {
    "chrome": rf"Software\Google\Chrome\NativeMessagingHosts\{HOST_NAME}",
    "edge": rf"Software\Microsoft\Edge\NativeMessagingHosts\{HOST_NAME}",
}
_MACOS_BROWSER_DIRS = {
    "chrome": ("Google", "Chrome", "NativeMessagingHosts"),
    "edge": ("Microsoft Edge", "NativeMessagingHosts"),
}


class HostRegistrationError(RuntimeError):
    """Raised when validation, ownership, or registration fails safely."""


class RegistryAdapter(Protocol):
    """Abstracts HKCU Native Messaging registration for offline testing."""

    def get_default(self, key_path: str) -> str | None: ...

    def set_default(self, key_path: str, value: str) -> None: ...

    def delete_key(self, key_path: str) -> None: ...


class WinregAdapter:
    """Windows current-user registry adapter (HKCU only, no elevation)."""

    def get_default(self, key_path: str) -> str | None:
        import winreg

        try:
            with winreg.OpenKey(
                winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_READ
            ) as key:
                value, value_type = winreg.QueryValueEx(key, "")
        except FileNotFoundError:
            return None
        if value_type != winreg.REG_SZ or not isinstance(value, str):
            raise HostRegistrationError(
                f"注册表项 {key_path} 默认值类型异常，拒绝修改"
            )
        return value

    def set_default(self, key_path: str, value: str) -> None:
        import winreg

        with winreg.CreateKeyEx(
            winreg.HKEY_CURRENT_USER, key_path, 0, winreg.KEY_SET_VALUE
        ) as key:
            winreg.SetValueEx(key, "", 0, winreg.REG_SZ, value)

    def delete_key(self, key_path: str) -> None:
        import winreg

        try:
            winreg.DeleteKey(winreg.HKEY_CURRENT_USER, key_path)
        except FileNotFoundError:
            return


@dataclass(frozen=True)
class InstallPaths:
    platform_name: str
    browser: str
    host_dir: Path
    manifest_path: Path
    launcher_path: Path
    registry_key: str | None

    @property
    def managed_files(self) -> frozenset[str]:
        files = {*COPIED_FILES, "binding.json", self.launcher_path.name}
        if self.platform_name == "win32":
            files.add(self.manifest_path.name)
        return frozenset(files)


def _normalize_platform(platform_name: str | None) -> str:
    value = sys.platform if platform_name is None else platform_name
    if value not in SUPPORTED_PLATFORMS:
        raise HostRegistrationError(f"不支持的平台: {value}")
    return value


def _normalize_browser(browser: str) -> str:
    if browser not in SUPPORTED_BROWSERS:
        raise HostRegistrationError(f"不支持的浏览器: {browser}")
    return browser


def _check_no_control_chars(value: str, label: str) -> None:
    if not value or any(ch in value for ch in ("\x00", "\r", "\n")):
        raise HostRegistrationError(f"{label} 含非法控制字符或为空")


def _norm_key(path: Path, platform_name: str) -> str:
    raw = os.path.normpath(os.path.abspath(str(path)))
    return raw.lower() if platform_name == "win32" else raw


def _paths_equal(a: Path, b: Path, platform_name: str) -> bool:
    return _norm_key(a, platform_name) == _norm_key(b, platform_name)


def _is_same_or_within(candidate: Path, container: Path, platform_name: str) -> bool:
    cand = _norm_key(candidate, platform_name)
    cont = _norm_key(container, platform_name)
    sep = os.sep
    if cand == cont:
        return True
    prefix = cont if cont.endswith(sep) else cont + sep
    return cand.startswith(prefix)


def _is_link_or_reparse(path: Path) -> bool:
    try:
        st = os.lstat(path)
    except OSError:
        return False
    if stat.S_ISLNK(st.st_mode):
        return True
    attrs = getattr(st, "st_file_attributes", 0)
    reparse_flag = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x0400)
    return bool(attrs & reparse_flag)


def _ensure_no_symlink_chain(path: Path, label: str, platform_name: str) -> None:
    current = path
    while True:
        if _is_link_or_reparse(current):
            as_posix = current.as_posix()
            if not (platform_name == "darwin" and as_posix in _DARWIN_SYSTEM_LINKS):
                raise HostRegistrationError(f"{label} 不允许为符号链接或重解析点: {current}")
        parent = current.parent
        if parent == current:
            break
        current = parent


def _ensure_regular_file(path: Path, label: str) -> None:
    if _is_link_or_reparse(path):
        raise HostRegistrationError(f"{label} 不允许为符号链接: {path}")
    if not path.is_file():
        raise HostRegistrationError(f"缺少必需文件 {label}: {path}")


def _resolve_install_paths(
    browser: str,
    platform_name: str,
    env: Mapping[str, str] | None = None,
) -> InstallPaths:
    env_map = os.environ if env is None else env
    if platform_name == "win32":
        local_app_data = env_map.get("LOCALAPPDATA", "")
        _check_no_control_chars(local_app_data, "LOCALAPPDATA")
        base = Path(local_app_data)
        if not base.is_absolute():
            raise HostRegistrationError("LOCALAPPDATA 必须为绝对路径")
        host_dir = base / "TabProject" / "ZipUpdaterHost" / browser
        return InstallPaths(
            platform_name=platform_name,
            browser=browser,
            host_dir=host_dir,
            manifest_path=host_dir / f"{HOST_NAME}.json",
            launcher_path=host_dir / "launch.cmd",
            registry_key=_WINDOWS_REGISTRY_KEYS[browser],
        )

    home_raw = env_map.get("HOME") or ""
    if not home_raw:
        home_raw = str(Path.home())
    _check_no_control_chars(home_raw, "HOME")
    home = Path(home_raw)
    if not home.is_absolute():
        raise HostRegistrationError("HOME 必须为绝对路径")
    app_support = home / "Library" / "Application Support"
    host_dir = app_support / "TabProject" / "ZipUpdaterHost" / browser
    manifest_dir = app_support.joinpath(*_MACOS_BROWSER_DIRS[browser])
    return InstallPaths(
        platform_name=platform_name,
        browser=browser,
        host_dir=host_dir,
        manifest_path=manifest_dir / f"{HOST_NAME}.json",
        launcher_path=host_dir / "launch.sh",
        registry_key=None,
    )


def _load_extension_id(source_dir: Path) -> str:
    identity_path = source_dir / "identity.json"
    _ensure_regular_file(identity_path, "identity.json")
    try:
        data = json.loads(identity_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise HostRegistrationError(f"无法读取 identity.json: {exc}") from exc
    if not isinstance(data, dict):
        raise HostRegistrationError("identity.json 顶层必须为对象")
    ext_id = data.get("id")
    if not isinstance(ext_id, str) or not EXTENSION_ID_RE.fullmatch(ext_id):
        raise HostRegistrationError("identity.json 中 id 格式无效")
    return ext_id


def _load_transaction_module(source_dir: Path) -> Any:
    tx_path = source_dir / "transaction.py"
    _ensure_regular_file(tx_path, "transaction.py")
    spec = importlib.util.spec_from_file_location("_zip_updater_transaction", tx_path)
    if spec is None or spec.loader is None:
        raise HostRegistrationError("无法加载同目录 transaction.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if not callable(getattr(module, "validate_install", None)):
        raise HostRegistrationError("transaction.py 缺少可调用的 validate_install")
    return module


def _validate_root_dir(
    root: str | Path,
    source_dir: Path,
    host_dir: Path,
    platform_name: str,
) -> Path:
    root_str = str(root)
    _check_no_control_chars(root_str, "root")
    root_path = Path(root_str)
    if not root_path.is_absolute():
        raise HostRegistrationError("root 必须为绝对路径")
    if ".." in root_path.parts:
        raise HostRegistrationError("root 不允许包含 .. 路径段")
    _ensure_no_symlink_chain(root_path, "root", platform_name)
    if not root_path.exists() or not root_path.is_dir():
        raise HostRegistrationError(f"root 目录不存在或不是目录: {root_path}")

    canonical_root = Path(os.path.realpath(root_path))
    canonical_source = Path(os.path.realpath(source_dir))
    canonical_host = Path(os.path.realpath(host_dir))
    if canonical_root == canonical_root.parent:
        raise HostRegistrationError("root 不允许为磁盘或文件系统根目录")
    if _is_same_or_within(canonical_host, canonical_root, platform_name):
        raise HostRegistrationError("root 不允许包含宿主安装目录")
    if _is_same_or_within(canonical_source, canonical_root, platform_name):
        raise HostRegistrationError("root 不允许包含源码目录")
    if _is_same_or_within(canonical_root, canonical_host, platform_name):
        raise HostRegistrationError("root 不允许位于宿主安装目录内")
    if _is_same_or_within(canonical_root, canonical_source, platform_name):
        raise HostRegistrationError("root 不允许位于源码目录内")
    return canonical_root


def _validate_python_exe(python_exe: str | Path, platform_name: str) -> str:
    raw = str(python_exe)
    _check_no_control_chars(raw, "python 解释器路径")
    if platform_name == "darwin":
        if not posixpath.isabs(raw):
            raise HostRegistrationError("python 解释器路径必须为绝对路径")
        return posixpath.normpath(raw)
    if not ntpath.isabs(raw):
        raise HostRegistrationError("python 解释器路径必须为绝对路径")
    if '"' in raw:
        raise HostRegistrationError("Windows 解释器路径不允许包含双引号")
    return ntpath.normpath(raw)


def _escape_cmd_quoted(value: str) -> str:
    # Double '%' because cmd.exe expands %VAR% even inside double quotes.
    return value.replace("%", "%%")


def _build_launcher_content(
    python_exe: str,
    updater_path: Path,
    platform_name: str,
) -> bytes:
    updater_str = str(updater_path)
    _check_no_control_chars(updater_str, "updater.py 路径")
    if platform_name == "win32":
        if '"' in updater_str:
            raise HostRegistrationError("Windows updater.py 路径不允许包含双引号")
        py_escaped = _escape_cmd_quoted(python_exe)
        upd_escaped = _escape_cmd_quoted(updater_str)
        # DisableDelayedExpansion keeps '!' literal; "@echo off" avoids corrupting
        # binary length-prefixed Native Messaging stdout frames.
        lines = [
            "@echo off",
            "setlocal DisableDelayedExpansion",
            f'"{py_escaped}" -I -B "{upd_escaped}" "%~1"',
            "exit /b %ERRORLEVEL%",
            "",
        ]
        return "\r\n".join(lines).encode("utf-8")

    quoted_py = shlex.quote(python_exe)
    quoted_upd = shlex.quote(updater_str)
    content = f'#!/bin/sh\nexec {quoted_py} -I -B {quoted_upd} "$@"\n'
    return content.encode("utf-8")


def _build_manifest_data(
    launcher_path: Path,
    extension_id: str,
) -> dict[str, Any]:
    return {
        "name": HOST_NAME,
        "description": HOST_DESCRIPTION,
        "path": str(launcher_path),
        "type": "stdio",
        "allowed_origins": [f"chrome-extension://{extension_id}/"],
    }


def _verify_manifest_ownership(
    paths: InstallPaths,
    expected_origin: str | None,
) -> None:
    manifest_path = paths.manifest_path
    if _is_link_or_reparse(manifest_path):
        raise HostRegistrationError(f"宿主清单不允许为符号链接: {manifest_path}")
    if not manifest_path.is_file():
        raise HostRegistrationError(f"宿主清单不是普通文件: {manifest_path}")
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise HostRegistrationError(f"现有宿主清单无法解析，拒绝覆盖或删除: {exc}") from exc
    if not isinstance(data, dict):
        raise HostRegistrationError("现有宿主清单格式无效，拒绝覆盖或删除")
    if data.get("name") != HOST_NAME or data.get("type") != "stdio":
        raise HostRegistrationError("现有宿主清单不属于此助手，拒绝覆盖或删除")
    existing_path = data.get("path")
    if not isinstance(existing_path, str) or not _paths_equal(
        Path(existing_path), paths.launcher_path, paths.platform_name
    ):
        raise HostRegistrationError("现有宿主清单指向其他路径，拒绝覆盖或删除")
    origins = data.get("allowed_origins")
    if not isinstance(origins, list) or len(origins) != 1 or not isinstance(origins[0], str):
        raise HostRegistrationError("现有宿主清单 allowed_origins 异常，拒绝覆盖或删除")
    if expected_origin is not None:
        if origins[0] != expected_origin:
            raise HostRegistrationError("现有宿主清单属于其他扩展 ID，拒绝覆盖或删除")
    else:
        match = re.fullmatch(r"chrome-extension://([a-p]{32})/", origins[0])
        if not match:
            raise HostRegistrationError("现有宿主清单 origin 格式异常，拒绝删除")


def _verify_registry_ownership(
    paths: InstallPaths,
    registry: RegistryAdapter,
) -> bool:
    if paths.registry_key is None:
        return False
    existing = registry.get_default(paths.registry_key)
    if existing is None:
        return False
    if not _paths_equal(Path(existing), paths.manifest_path, paths.platform_name):
        raise HostRegistrationError(
            "现有注册表项指向其他宿主清单，拒绝覆盖或删除"
        )
    return True


def _verify_host_dir_ownership(
    paths: InstallPaths,
    expected_origin: str | None,
) -> list[Path]:
    host_dir = paths.host_dir
    if not host_dir.exists() and not _is_link_or_reparse(host_dir):
        return []
    _ensure_no_symlink_chain(host_dir, "宿主安装目录", paths.platform_name)
    if not host_dir.is_dir():
        raise HostRegistrationError(f"宿主安装路径不是目录: {host_dir}")

    entries = list(host_dir.iterdir())
    if not entries:
        return []

    managed = paths.managed_files
    for entry in entries:
        if _is_link_or_reparse(entry):
            raise HostRegistrationError(f"宿主目录含符号链接，拒绝操作: {entry}")
        if not entry.is_file() or entry.name not in managed:
            raise HostRegistrationError(f"宿主目录含非本助手文件，拒绝覆盖或删除: {entry.name}")

    if not paths.manifest_path.exists():
        raise HostRegistrationError("宿主目录非空但缺少宿主清单，拒绝覆盖或删除")
    _verify_manifest_ownership(paths, expected_origin)
    return entries


def _atomic_write_bytes(target: Path, data: bytes, mode: int | None = None) -> None:
    if _is_link_or_reparse(target):
        raise HostRegistrationError(f"目标文件不允许为符号链接: {target}")
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{target.name}.", dir=target.parent)
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
        if mode is not None:
            os.chmod(tmp_path, mode)
        os.replace(tmp_path, target)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def _check_not_elevated() -> None:
    if sys.platform != "win32" and hasattr(os, "geteuid") and os.geteuid() == 0:
        raise HostRegistrationError("禁止以管理员/root 权限运行")


def install_host(
    browser: str,
    root: str | Path,
    *,
    source_dir: Path | None = None,
    platform_name: str | None = None,
    env: Mapping[str, str] | None = None,
    registry: RegistryAdapter | None = None,
    python_exe: str | Path | None = None,
) -> dict[str, Any]:
    """Validate inputs, copy host files into an isolated user dir, and register."""
    _check_not_elevated()
    plat = _normalize_platform(platform_name)
    browser_name = _normalize_browser(browser)
    src = Path(__file__).resolve().parent if source_dir is None else Path(source_dir)
    _ensure_no_symlink_chain(src, "源码目录", plat)
    if not src.is_dir():
        raise HostRegistrationError(f"源码目录不存在: {src}")

    for filename in COPIED_FILES:
        _ensure_regular_file(src / filename, filename)

    paths = _resolve_install_paths(browser_name, plat, env)
    _ensure_no_symlink_chain(paths.host_dir, "宿主安装目录", plat)
    _ensure_no_symlink_chain(paths.manifest_path, "宿主清单", plat)
    if _is_same_or_within(paths.host_dir, src, plat) or _is_same_or_within(
        src, paths.host_dir, plat
    ):
        raise HostRegistrationError("宿主安装目录必须与源码目录完全分离")

    root_path = _validate_root_dir(root, src, paths.host_dir, plat)
    extension_id = _load_extension_id(src)
    expected_origin = f"chrome-extension://{extension_id}/"
    py_exe = _validate_python_exe(
        sys.executable if python_exe is None else python_exe, plat
    )

    tx_module = _load_transaction_module(src)
    manifest = tx_module.validate_install(root_path)
    if not isinstance(manifest, dict):
        raise HostRegistrationError("transaction.validate_install 必须返回 manifest 字典")

    reg = WinregAdapter() if (plat == "win32" and registry is None) else registry
    had_host_dir = paths.host_dir.exists()
    existing_entries = _verify_host_dir_ownership(paths, expected_origin)
    had_manifest = paths.manifest_path.exists()
    if had_manifest:
        _verify_manifest_ownership(paths, expected_origin)
    had_registry = False
    if plat == "win32":
        assert reg is not None
        had_registry = _verify_registry_ownership(paths, reg)

    launcher_bytes = _build_launcher_content(
        py_exe, paths.host_dir / "updater.py", plat
    )
    binding_bytes = (
        json.dumps({"root": str(root_path)}, ensure_ascii=False, indent=2) + "\n"
    ).encode("utf-8")
    manifest_data = _build_manifest_data(paths.launcher_path, extension_id)
    manifest_bytes = (
        json.dumps(manifest_data, ensure_ascii=False, indent=2) + "\n"
    ).encode("utf-8")

    created_fresh = not had_host_dir and not existing_entries
    written_files: list[Path] = []
    try:
        paths.host_dir.mkdir(parents=True, exist_ok=True)
        for filename in COPIED_FILES:
            target = paths.host_dir / filename
            _atomic_write_bytes(target, (src / filename).read_bytes())
            written_files.append(target)

        binding_path = paths.host_dir / "binding.json"
        _atomic_write_bytes(binding_path, binding_bytes)
        written_files.append(binding_path)

        launcher_mode = stat.S_IRWXU if plat == "darwin" else None
        _atomic_write_bytes(paths.launcher_path, launcher_bytes, mode=launcher_mode)
        written_files.append(paths.launcher_path)

        _atomic_write_bytes(paths.manifest_path, manifest_bytes)
        written_files.append(paths.manifest_path)

        if plat == "win32":
            assert reg is not None and paths.registry_key is not None
            reg.set_default(paths.registry_key, str(paths.manifest_path))
    except Exception:
        if created_fresh:
            for path in reversed(written_files):
                try:
                    path.unlink(missing_ok=True)
                except OSError:
                    pass
            try:
                paths.host_dir.rmdir()
            except OSError:
                pass
        elif not had_manifest and plat == "darwin":
            try:
                paths.manifest_path.unlink(missing_ok=True)
            except OSError:
                pass
        raise

    return {
        "status": "updated" if (existing_entries or had_manifest or had_registry) else "installed",
        "browser": browser_name,
        "host_name": HOST_NAME,
        "host_dir": str(paths.host_dir),
        "manifest_path": str(paths.manifest_path),
        "launcher_path": str(paths.launcher_path),
        "registry_key": paths.registry_key,
        "root": str(root_path),
        "extension_id": extension_id,
        "manifest_version": manifest.get("version"),
    }


def uninstall_host(
    browser: str,
    *,
    source_dir: Path | None = None,
    platform_name: str | None = None,
    env: Mapping[str, str] | None = None,
    registry: RegistryAdapter | None = None,
) -> dict[str, Any]:
    """Remove only host files and registrations owned by this helper."""
    _check_not_elevated()
    plat = _normalize_platform(platform_name)
    browser_name = _normalize_browser(browser)
    src = Path(__file__).resolve().parent if source_dir is None else Path(source_dir)
    expected_origin: str | None = None
    if (src / "identity.json").exists() or _is_link_or_reparse(src / "identity.json"):
        expected_origin = f"chrome-extension://{_load_extension_id(src)}/"

    paths = _resolve_install_paths(browser_name, plat, env)
    reg = WinregAdapter() if (plat == "win32" and registry is None) else registry

    # Verify ownership across every target before deleting anything.
    has_registry = False
    if plat == "win32":
        assert reg is not None
        has_registry = _verify_registry_ownership(paths, reg)

    has_manifest = paths.manifest_path.exists() or _is_link_or_reparse(paths.manifest_path)
    if has_manifest:
        _verify_manifest_ownership(paths, expected_origin)

    host_entries = _verify_host_dir_ownership(paths, expected_origin)
    host_dir_exists = paths.host_dir.exists()

    if not has_registry and not has_manifest and not host_dir_exists:
        return {
            "status": "not_installed",
            "browser": browser_name,
            "host_name": HOST_NAME,
        }

    if plat == "win32" and has_registry:
        assert reg is not None and paths.registry_key is not None
        reg.delete_key(paths.registry_key)

    if has_manifest:
        paths.manifest_path.unlink(missing_ok=True)

    for entry in host_entries:
        entry.unlink(missing_ok=True)

    if host_dir_exists:
        try:
            paths.host_dir.rmdir()
        except OSError as exc:
            raise HostRegistrationError(f"无法移除宿主目录（可能仍有残留文件）: {exc}") from exc

    return {
        "status": "uninstalled",
        "browser": browser_name,
        "host_name": HOST_NAME,
        "host_dir": str(paths.host_dir),
        "manifest_path": str(paths.manifest_path),
        "registry_key": paths.registry_key,
    }


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Install or uninstall the standalone TabProject ZIP updater Native Messaging host."
    )
    sub = parser.add_subparsers(dest="command", required=True)

    install_cmd = sub.add_parser("install", help="Install host for a browser.")
    install_cmd.add_argument("--browser", choices=SUPPORTED_BROWSERS, required=True)
    install_cmd.add_argument("--root", required=True, help="Absolute path to installed portable extension.")

    uninstall_cmd = sub.add_parser("uninstall", help="Uninstall host for a browser.")
    uninstall_cmd.add_argument("--browser", choices=SUPPORTED_BROWSERS, required=True)
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = _build_parser()
    args = parser.parse_args(argv)
    try:
        if args.command == "install":
            result = install_host(args.browser, args.root)
        else:
            result = uninstall_host(args.browser)
    except HostRegistrationError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
