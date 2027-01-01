"""Offline unit tests for register_host.py using temp dirs and fake registries."""

from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import stat
import subprocess
import sys
import tempfile
import textwrap
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import register_host  # noqa: E402

TEST_EXT_ID = "koeabjdaahcacpidhgpbdhbbkkbhahcl"
OTHER_EXT_ID = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"


class FakeRegistry:
    """In-memory HKCU registry stub."""

    def __init__(self) -> None:
        self.values: dict[str, str] = {}

    def get_default(self, key_path: str) -> str | None:
        return self.values.get(key_path)

    def set_default(self, key_path: str, value: str) -> None:
        self.values[key_path] = value

    def delete_key(self, key_path: str) -> None:
        self.values.pop(key_path, None)


def _write_fake_source(source_dir: Path, ext_id: str = TEST_EXT_ID) -> None:
    source_dir.mkdir(parents=True, exist_ok=True)
    (source_dir / "identity.json").write_text(
        json.dumps({"key": "synthetic", "id": ext_id}, indent=2),
        encoding="utf-8",
    )
    (source_dir / "updater.py").write_text(
        textwrap.dedent(
            """\
            import json
            import sys
            from pathlib import Path

            if __name__ == "__main__":
                binding = json.loads((Path(__file__).resolve().parent / "binding.json").read_text(encoding="utf-8"))
                payload = sys.stdin.buffer.read()
                reply = json.dumps({
                    "argv": sys.argv[1:],
                    "isolated": bool(sys.flags.isolated),
                    "dont_write_bytecode": bool(sys.flags.dont_write_bytecode),
                    "binding_root": binding["root"],
                    "stdin_hex": payload.hex(),
                }).encode("utf-8")
                sys.stdout.buffer.write(reply)
                sys.stdout.buffer.flush()
            """
        ),
        encoding="utf-8",
    )
    (source_dir / "transaction.py").write_text(
        textwrap.dedent(
            """\
            import json
            from pathlib import Path

            def validate_install(root: Path) -> dict:
                if not isinstance(root, Path):
                    raise TypeError("root must be Path")
                manifest_path = root / "manifest.json"
                if not manifest_path.is_file():
                    raise ValueError("missing manifest.json")
                data = json.loads(manifest_path.read_text(encoding="utf-8"))
                if data.get("manifest_version") != 3:
                    raise ValueError("invalid manifest_version")
                return data
            """
        ),
        encoding="utf-8",
    )


def _write_fake_extension(root_dir: Path, version: str = "1.2.3") -> None:
    root_dir.mkdir(parents=True, exist_ok=True)
    (root_dir / "manifest.json").write_text(
        json.dumps({"manifest_version": 3, "name": "Synthetic", "version": version}),
        encoding="utf-8",
    )


def _try_make_symlink_or_junction(link: Path, target: Path, is_dir: bool) -> bool:
    try:
        os.symlink(target, link, target_is_directory=is_dir)
        return True
    except OSError:
        if sys.platform == "win32" and is_dir:
            proc = subprocess.run(
                ["cmd.exe", "/c", "mklink", "/J", str(link), str(target)],
                capture_output=True,
                text=True,
            )
            return proc.returncode == 0
        return False


class RegisterHostTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.base = Path(self._tmp.name)
        self.src = self.base / "repo" / "tools" / "zip-updater"
        self.ext = self.base / "portable-ext"
        self.local_app_data = self.base / "local-app-data"
        self.home = self.base / "home"
        self.win_env = {"LOCALAPPDATA": str(self.local_app_data)}
        self.mac_env = {"HOME": str(self.home)}
        self.reg = FakeRegistry()
        _write_fake_source(self.src)
        _write_fake_extension(self.ext)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_windows_install_reinstall_and_uninstall_per_browser(self) -> None:
        res_chrome = register_host.install_host(
            "chrome",
            self.ext,
            source_dir=self.src,
            platform_name="win32",
            env=self.win_env,
            registry=self.reg,
            python_exe=sys.executable,
        )
        self.assertEqual(res_chrome["status"], "installed")
        self.assertEqual(res_chrome["browser"], "chrome")
        self.assertEqual(res_chrome["manifest_version"], "1.2.3")

        chrome_dir = Path(res_chrome["host_dir"])
        chrome_manifest = json.loads(
            Path(res_chrome["manifest_path"]).read_text(encoding="utf-8")
        )
        self.assertEqual(chrome_manifest["name"], "com.tabproject.zip_updater")
        self.assertEqual(chrome_manifest["type"], "stdio")
        self.assertEqual(
            chrome_manifest["allowed_origins"],
            [f"chrome-extension://{TEST_EXT_ID}/"],
        )
        self.assertEqual(chrome_manifest["path"], str(chrome_dir / "launch.cmd"))

        binding = json.loads((chrome_dir / "binding.json").read_text(encoding="utf-8"))
        self.assertEqual(binding, {"root": os.path.realpath(self.ext)})
        for name in ("updater.py", "transaction.py", "identity.json"):
            self.assertTrue((chrome_dir / name).is_file())
        self.assertEqual(
            self.reg.values[res_chrome["registry_key"]],
            str(chrome_dir / "com.tabproject.zip_updater.json"),
        )

        # Install Edge independently.
        res_edge = register_host.install_host(
            "edge",
            self.ext,
            source_dir=self.src,
            platform_name="win32",
            env=self.win_env,
            registry=self.reg,
            python_exe=sys.executable,
        )
        self.assertNotEqual(res_edge["host_dir"], res_chrome["host_dir"])
        self.assertNotEqual(res_edge["registry_key"], res_chrome["registry_key"])
        self.assertEqual(len(self.reg.values), 2)

        # Reinstall Chrome against a new valid root.
        ext2 = self.base / "portable-ext-v2"
        _write_fake_extension(ext2, version="2.0.0")
        res_update = register_host.install_host(
            "chrome",
            ext2,
            source_dir=self.src,
            platform_name="win32",
            env=self.win_env,
            registry=self.reg,
            python_exe=sys.executable,
        )
        self.assertEqual(res_update["status"], "updated")
        self.assertEqual(
            json.loads((chrome_dir / "binding.json").read_text(encoding="utf-8")),
            {"root": os.path.realpath(ext2)},
        )

        # Remove source dir to confirm installed host runs standalone.
        shutil.rmtree(self.src)
        if sys.platform == "win32":
            raw_input = b"\x04\x00\x00\x00{}\r\n\x00\xff"
            origin = f"chrome-extension://{TEST_EXT_ID}/"
            proc = subprocess.run(
                [str(chrome_dir / "launch.cmd"), origin],
                input=raw_input,
                capture_output=True,
                check=True,
            )
            parsed = json.loads(proc.stdout.decode("utf-8"))
            self.assertEqual(parsed["argv"], [origin])
            self.assertTrue(parsed["isolated"])
            self.assertTrue(parsed["dont_write_bytecode"])
            self.assertEqual(parsed["binding_root"], os.path.realpath(ext2))
            self.assertEqual(parsed["stdin_hex"], raw_input.hex())

        # Uninstall Chrome only; Edge and portable extension remain intact.
        un_chrome = register_host.uninstall_host(
            "chrome",
            source_dir=self.src,
            platform_name="win32",
            env=self.win_env,
            registry=self.reg,
        )
        self.assertEqual(un_chrome["status"], "uninstalled")
        self.assertFalse(chrome_dir.exists())
        self.assertNotIn(res_chrome["registry_key"], self.reg.values)
        self.assertIn(res_edge["registry_key"], self.reg.values)
        self.assertTrue(Path(res_edge["host_dir"]).is_dir())
        self.assertTrue(ext2.is_dir())

        # Second uninstall is a clean no-op.
        un_again = register_host.uninstall_host(
            "chrome",
            source_dir=self.src,
            platform_name="win32",
            env=self.win_env,
            registry=self.reg,
        )
        self.assertEqual(un_again["status"], "not_installed")

    @unittest.skipUnless(sys.platform == "win32", "Windows cmd.exe quoting check")
    def test_windows_launcher_safe_quoting_with_spaces_and_special_chars(self) -> None:
        ext_dir = self.base / "ext dir (x64)"
        _write_fake_extension(ext_dir)
        spaced_app_data = self.base / "Local Data (User)"
        res = register_host.install_host(
            "chrome",
            ext_dir,
            source_dir=self.src,
            platform_name="win32",
            env={"LOCALAPPDATA": str(spaced_app_data)},
            registry=self.reg,
            python_exe=sys.executable,
        )
        launcher = Path(res["launcher_path"])
        content = launcher.read_bytes().decode("utf-8")
        self.assertTrue(content.startswith("@echo off\r\n"))
        self.assertIn("setlocal DisableDelayedExpansion\r\n", content)
        self.assertIn(" -I -B ", content)
        self.assertNotIn("chcp", content.lower())

        # Origin with shell metacharacters must be forwarded literally without execution.
        marker = self.base / "injected.txt"
        evil_origin = f"chrome-extension://{TEST_EXT_ID}/&echo bad>{marker}"
        proc = subprocess.run(
            [str(launcher), evil_origin],
            input=b"hi",
            capture_output=True,
            check=True,
        )
        self.assertFalse(marker.exists())
        parsed = json.loads(proc.stdout.decode("utf-8"))
        self.assertEqual(parsed["argv"], [evil_origin])

        # Verify delayed expansion '!' is not expanded by launch.cmd.
        # (Outer cmd.exe /c invoked by Windows CreateProcess for .cmd files expands
        # caller-supplied %VAR% before entering launch.cmd; '!' stays literal inside.)
        bang_origin = f"chrome-extension://{TEST_EXT_ID}/!PATH!"
        proc_bang = subprocess.run(
            [str(launcher), bang_origin],
            input=b"ok",
            capture_output=True,
            check=True,
        )
        self.assertEqual(
            json.loads(proc_bang.stdout.decode("utf-8"))["argv"],
            [bang_origin],
        )

    def test_windows_launcher_escapes_percent_and_rejects_quotes(self) -> None:
        cmd_bytes = register_host._build_launcher_content(
            r"C:\Py 100%\python.exe",
            Path(r"C:\Host\updater.py"),
            "win32",
        )
        text = cmd_bytes.decode("utf-8")
        self.assertIn('"C:\\Py 100%%\\python.exe" -I -B "C:\\Host\\updater.py" "%~1"', text)

        with self.assertRaises(register_host.HostRegistrationError):
            register_host._validate_python_exe(r'C:\Bad"Path\python.exe', "win32")

    def test_macos_install_launcher_permissions_and_uninstall(self) -> None:
        fake_py = "/opt/my python/bin/python3"
        res_chrome = register_host.install_host(
            "chrome",
            self.ext,
            source_dir=self.src,
            platform_name="darwin",
            env=self.mac_env,
            python_exe=fake_py,
        )
        self.assertEqual(res_chrome["status"], "installed")
        self.assertIsNone(res_chrome["registry_key"])
        expected_manifest = (
            self.home
            / "Library"
            / "Application Support"
            / "Google"
            / "Chrome"
            / "NativeMessagingHosts"
            / "com.tabproject.zip_updater.json"
        )
        self.assertEqual(Path(res_chrome["manifest_path"]), expected_manifest)
        manifest = json.loads(expected_manifest.read_text(encoding="utf-8"))
        self.assertEqual(
            manifest["allowed_origins"], [f"chrome-extension://{TEST_EXT_ID}/"]
        )

        launcher = Path(res_chrome["launcher_path"])
        sh_text = launcher.read_text(encoding="utf-8")
        self.assertTrue(sh_text.startswith("#!/bin/sh\nexec "))
        self.assertIn("'/opt/my python/bin/python3' -I -B ", sh_text)
        self.assertTrue(sh_text.endswith(' "$@"\n'))
        if sys.platform != "win32":
            mode = stat.S_IMODE(launcher.stat().st_mode)
            self.assertEqual(mode, 0o700)
        else:
            # Verify chmod was requested with 0o700 even on Windows.
            with mock.patch("register_host.os.chmod") as chmod_mock:
                register_host.install_host(
                    "edge",
                    self.ext,
                    source_dir=self.src,
                    platform_name="darwin",
                    env=self.mac_env,
                    python_exe=fake_py,
                )
                chmod_mock.assert_called_once()
                self.assertEqual(chmod_mock.call_args.args[1], 0o700)

        edge_manifest = (
            self.home
            / "Library"
            / "Application Support"
            / "Microsoft Edge"
            / "NativeMessagingHosts"
            / "com.tabproject.zip_updater.json"
        )
        if not edge_manifest.exists():
            register_host.install_host(
                "edge",
                self.ext,
                source_dir=self.src,
                platform_name="darwin",
                env=self.mac_env,
                python_exe=fake_py,
            )
        self.assertTrue(edge_manifest.is_file())

        un_chrome = register_host.uninstall_host(
            "chrome",
            source_dir=self.src,
            platform_name="darwin",
            env=self.mac_env,
        )
        self.assertEqual(un_chrome["status"], "uninstalled")
        self.assertFalse(expected_manifest.exists())
        self.assertFalse(Path(res_chrome["host_dir"]).exists())
        self.assertTrue(edge_manifest.is_file())

    def test_macos_launcher_quotes_shell_metacharacters(self) -> None:
        raw = register_host._build_launcher_content(
            "/opt/py'$(id)/python3",
            Path("/tmp/host dir/updater.py"),
            "darwin",
        ).decode("utf-8")
        self.assertIn("'/opt/py'\"'\"'$(id)/python3' -I -B ", raw)
        self.assertTrue(raw.endswith(' "$@"\n'))
        self.assertNotIn("\r\n", raw)

    def test_rejects_relative_root_traversal_and_invalid_manifest(self) -> None:
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                "relative/path",
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                str(self.ext / ".." / self.ext.name),
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

        bad_ext = self.base / "bad-ext"
        bad_ext.mkdir()
        with self.assertRaises(ValueError):
            register_host.install_host(
                "chrome",
                bad_ext,
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

    def test_rejects_root_containing_host_or_source_and_vice_versa(self) -> None:
        # root contains source dir
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.base / "repo",
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

        # root contains host dir
        nested_app_data = self.ext / "appdata"
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.ext,
                source_dir=self.src,
                platform_name="win32",
                env={"LOCALAPPDATA": str(nested_app_data)},
                registry=self.reg,
            )

        # root inside source dir
        inside_src = self.src / "nested-ext"
        _write_fake_extension(inside_src)
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                inside_src,
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

        # host dir inside source dir
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.ext,
                source_dir=self.src,
                platform_name="win32",
                env={"LOCALAPPDATA": str(self.src)},
                registry=self.reg,
            )

    def test_rejects_symlink_or_junction_root(self) -> None:
        link_root = self.base / "ext-link"
        created = _try_make_symlink_or_junction(link_root, self.ext, is_dir=True)
        if not created:
            self.skipTest("OS does not permit creating symlinks or junctions here")
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                link_root,
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )

    def test_refuses_to_overwrite_or_delete_foreign_registration_or_files(self) -> None:
        key = rf"Software\Google\Chrome\NativeMessagingHosts\{register_host.HOST_NAME}"
        self.reg.values[key] = r"C:\OtherApp\host.json"
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.ext,
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.uninstall_host(
                "chrome",
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )
        self.assertEqual(self.reg.values[key], r"C:\OtherApp\host.json")

        # Foreign file in host dir.
        self.reg.values.clear()
        host_dir = self.local_app_data / "TabProject" / "ZipUpdaterHost" / "chrome"
        host_dir.mkdir(parents=True)
        foreign_file = host_dir / "keep-me.txt"
        foreign_file.write_text("user data", encoding="utf-8")
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.ext,
                source_dir=self.src,
                platform_name="win32",
                env=self.win_env,
                registry=self.reg,
            )
        self.assertTrue(foreign_file.is_file())

        # Foreign manifest with different extension ID on macOS.
        mac_manifest = (
            self.home
            / "Library"
            / "Application Support"
            / "Google"
            / "Chrome"
            / "NativeMessagingHosts"
            / "com.tabproject.zip_updater.json"
        )
        mac_manifest.parent.mkdir(parents=True)
        mac_host_dir = (
            self.home / "Library" / "Application Support" / "TabProject" / "ZipUpdaterHost" / "chrome"
        )
        mac_manifest.write_text(
            json.dumps(
                {
                    "name": register_host.HOST_NAME,
                    "path": str(mac_host_dir / "launch.sh"),
                    "type": "stdio",
                    "allowed_origins": [f"chrome-extension://{OTHER_EXT_ID}/"],
                }
            ),
            encoding="utf-8",
        )
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.install_host(
                "chrome",
                self.ext,
                source_dir=self.src,
                platform_name="darwin",
                env=self.mac_env,
            )
        with self.assertRaises(register_host.HostRegistrationError):
            register_host.uninstall_host(
                "chrome",
                source_dir=self.src,
                platform_name="darwin",
                env=self.mac_env,
            )
        self.assertTrue(mac_manifest.is_file())

    def test_winreg_adapter_uses_hkcu_only(self) -> None:
        fake_winreg = mock.MagicMock()
        fake_winreg.HKEY_CURRENT_USER = "HKCU"
        fake_winreg.KEY_READ = 1
        fake_winreg.KEY_SET_VALUE = 2
        fake_winreg.REG_SZ = 3
        fake_winreg.QueryValueEx.return_value = (r"C:\a\b.json", 3)
        key_ctx = mock.MagicMock()
        key_ctx.__enter__.return_value = "KEY_HANDLE"
        fake_winreg.OpenKey.return_value = key_ctx
        fake_winreg.CreateKeyEx.return_value = key_ctx

        with mock.patch.dict(sys.modules, {"winreg": fake_winreg}):
            adapter = register_host.WinregAdapter()
            key_path = rf"Software\Google\Chrome\NativeMessagingHosts\{register_host.HOST_NAME}"
            self.assertEqual(adapter.get_default(key_path), r"C:\a\b.json")
            adapter.set_default(key_path, r"C:\c\d.json")
            adapter.delete_key(key_path)

        fake_winreg.OpenKey.assert_called_once_with("HKCU", key_path, 0, 1)
        fake_winreg.CreateKeyEx.assert_called_once_with("HKCU", key_path, 0, 2)
        fake_winreg.SetValueEx.assert_called_once_with(
            "KEY_HANDLE", "", 0, 3, r"C:\c\d.json"
        )
        fake_winreg.DeleteKey.assert_called_once_with("HKCU", key_path)

    def test_cli_install_and_uninstall_dispatch(self) -> None:
        with mock.patch("register_host.install_host", return_value={"status": "installed"}) as inst:
            code = register_host.main(["install", "--browser", "edge", "--root", str(self.ext)])
        self.assertEqual(code, 0)
        inst.assert_called_once_with("edge", str(self.ext))

        with mock.patch("register_host.uninstall_host", return_value={"status": "uninstalled"}) as uninst:
            code = register_host.main(["uninstall", "--browser", "chrome"])
        self.assertEqual(code, 0)
        uninst.assert_called_once_with("chrome")


if __name__ == "__main__":
    unittest.main()
