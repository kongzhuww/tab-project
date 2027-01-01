<p align="center">
  <img src="assets/icon-128.png" alt="tab-project" width="80" height="80" />
</p>

<h1 align="center">TabProject</h1>

<p align="center"><strong>A new tab you can make your own.</strong><br>
Start with your bookmarks and search in Chrome or Edge. Add tasks, saved articles and music when you need them.</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install from Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><img src="https://img.shields.io/badge/Microsoft_Edge-Install-0078D4?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Install from Microsoft Edge Add-ons" /></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.md">简体中文</a> ·
  <a href="https://github.com/kongzhuww/tab-project/releases/latest">Releases</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="#installation">Install</a> ·
  <a href="#development">Development</a>
</p>

**Switching from an unpacked extension to a store build?** The extension ID may change. Export a backup first and keep your old copy until you have verified the restore.

## Feature Overview

**Find a page again.** Search bookmarks and browsing history together, or use `/bm` to limit results to bookmarks.

**Organize favorite sites.** Grant bookmark access to drag and drop your browser bookmarks on the board. Changes apply to the browser itself, so there is no second collection to maintain.

**Arrange your home page.** In Plugin Market → Widgets, choose the move action, select a widget, then pick an empty spot. Some boards can also be resized there.

<details>
<summary><strong>Keep articles, prompts and images handy</strong></summary>

Save articles and prompt templates in the library, zoom in on article images or connect a local sticker folder. You can export a backup of your local data.

</details>

<details>
<summary><strong>Organize GitHub repositories and Todoist tasks</strong></summary>

- **GitHub:** Group stars in folders, browse trending repositories and read READMEs. Public browsing needs no login. Configure a GitHub token for personal repository actions.
- **Todoist:** Add an API token to order tasks in Today or project boards, check the calendar and link tasks to repositories.

</details>

<details>
<summary><strong>Read feeds, browse Bilibili and listen to music</strong></summary>

- **AIHOT and RSS:** Browse stories from the past 24 hours or seven days. Custom feeds request site access as needed.
- **Bilibili:** Browse public content or sign in using the same browser to manage favorites, follow creators and play collections.
- **Music:** Monster Siren works immediately. Sign in to NetEase Cloud Music in the same browser to connect it. Each service has its own queue.

</details>

<details>
<summary><strong>Choose themes and workspace wallpapers</strong></summary>

Choose light, dark or warm paper and set a different wallpaper for each workspace. Use an image, video or web wallpaper, or connect a local Steam Workshop or custom folder. The weather widget makes network requests for location and weather data.

</details>

<details>
<summary><strong>Optional: AI workspace and digital employees (experimental)</strong></summary>

Off by default for new users. Connect cloud or local models, configure MCP tools or use a native bridge for CLI agents. Review the provider, data sent, permissions and costs before enabling. Use `Alt+W` for the sidebar and `Alt+H` to return home.

</details>

### Optional Self-Hosted / Cloud Services

Use a private HTTPS WebDAV folder such as Nextcloud. Upload from the original device first, then download on the new device. Preview differences and resolve conflicts before syncing. Browser bookmarks and API credentials are separate opt-ins.

**The sync key lives alongside the files. This does not provide end-to-end confidentiality.** Restrict folder access. See [Privacy](PRIVACY.md).

## Installation

### Recommended: Official Browser Stores (Auto-Updates)

- **Google Chrome**: Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj).
- **Microsoft Edge**: Install from [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco).

### Manual Installation (Release Zip)

1. For new installations, download `tab-project-v<version>-extension.zip` from [GitHub Releases](https://github.com/kongzhuww/tab-project/releases/latest) (do not use GitHub's `Source code` archives directly).
2. Extract it to a permanent folder, open `chrome://extensions` or `edge://extensions`, and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`. Use Settings → About to check for releases and download them manually or use the [optional local updater](tools/zip-updater/README.md).

The new ZIP has a fixed ID. Before migrating from an older ZIP, back up your data, disable (do not uninstall) the old extension, and use a separate directory. Restore data and permissions before removing the old installation. The filename pattern has not changed. Do not overwrite a legacy installation during the initial migration.

### Build from Source

```bash
git clone https://github.com/kongzhuww/tab-project.git
cd tab-project
npm ci
npm run check
```

Load the repository root in Developer mode, or run `npm run release:build` to output a clean isolated extension package. See [TESTING.md](docs/TESTING.md) and [EDGE_STORE_PUBLISH.md](docs/EDGE_STORE_PUBLISH.md).

---

## Permissions & Privacy

`tab-project` follows **Chromium Manifest V3** guidelines with **zero analytics or telemetry servers**. User settings and caches stay locally in `chrome.storage.local`, IndexedDB, and OPFS unless you explicitly configure third-party APIs or self-hosted services.

| Permission | Purpose |
| :--- | :--- |
| `storage` / `unlimitedStorage` | Store local settings, library items, radio series, and caches. |
| `bookmarks` / `favicon` | Render and organize bookmarks with site icons in the local Worker search index. |
| `tabs` / `activeTab` | Support the top tab manager tree and focus existing workspace tabs. |
| `cookies` | Read Bilibili's `bili_jct` CSRF cookie when performing user-initiated Bilibili actions. |
| `declarativeNetRequest` | Attach required media/image headers for extension-initiated Bilibili requests. |
| `scripting` | Inject the overlay sidebar (`Alt+W`) or page image collector only when explicitly triggered. |
| `alarms` / `notifications` | Run user-scheduled AI tasks and deliver local completion notifications. |
| `downloads` | Export backups, save wallpapers, and download user-requested cached media. |
| `nativeMessaging` (optional) | Requested on demand for the ZIP updater or the local AI CLI agent bridge (Pi / Claude Code / Codex / OpenCode / ACP) in AI settings. |
| `optional_host_permissions` | Default `host_permissions` only cover built-in service origins; custom AI endpoints, WebDAV hosts, RSS feeds, and arbitrary page previews request site access on demand. |
| `search` | Execute general web queries on the new tab page via Chrome Search API using the user's browser default search engine. |
| `offscreen` | Host continuous background audio playback via MV3 Offscreen Documents. |
| `contextMenus` / `clipboardWrite` | Context actions and one-click copy of links, articles, and transcripts. |

See [PRIVACY.md](PRIVACY.md), [THIRD-PARTY-SERVICES.md](THIRD-PARTY-SERVICES.md), and [MANIFEST_PERMISSION_AUDIT.md](docs/MANIFEST_PERMISSION_AUDIT.md).

---

## Feedback & Updates

[Report a Bug](https://github.com/kongzhuww/tab-project/issues/new?template=bug_report.yml) · [Request a Feature](https://github.com/kongzhuww/tab-project/issues/new?template=feature_request.yml) · [Discussions](https://github.com/kongzhuww/tab-project/discussions) · [Releases](https://github.com/kongzhuww/tab-project/releases)

When filing an issue, include your extension version, browser version, and reproduction steps. Redact private information from screenshots and never share tokens, cookies, or credentials.

## Development

TabProject uses Vue 3, TypeScript and Chromium Manifest V3. See [manifest.json](manifest.json) for the source version and [product decisions](docs/agent/product.md) for interaction guidelines (Chinese).

[Find a module](docs/MODULE_INDEX.md) · [Choose tests](docs/TESTING.md) · [Browser and performance checks](tools/toolbox/README.md)

```bash
node tools/toolbox/run.mjs tests --module=github  # List test files and example titles
node tools/toolbox/run.mjs affected               # Preview tests for local changes
node tools/toolbox/run.mjs verify --brief         # Rebuild, run all Node tests and offline checks
```

To run individual steps:

```bash
npm test              # Run offline regression & policy suite
npm run ui:watch      # Watch and rebuild frontend modules
npm run check         # Validate locales, vue-tsc typecheck, and build bundles
npm run release:build # Produce isolated extension release directory & zip
```

Key directories:

```text
src/                 Frontend modules, SDK, workspaces, and background worker
native-host/         Optional local AI CLI Native Messaging host script
tests/               Unit & policy regression tests
docs/                Module index, testing guide, permission audit, and store publish docs
generated/           Built runtime artifacts
manifest.json        Chromium MV3 extension manifest
```

### Further Reading

- **Architecture & Modules**: [AGENTS.md](AGENTS.md) · [MODULE_INDEX.md](docs/MODULE_INDEX.md) · [EDGE_STORE_PUBLISH.md](docs/EDGE_STORE_PUBLISH.md)
- **Licensing & Legal**: [LICENSE](LICENSE) · [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) · [ATTRIBUTION.md](ATTRIBUTION.md) · [PRIVACY.md](PRIVACY.md)
