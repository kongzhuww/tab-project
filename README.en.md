# tab-project

<p align="center">
  <img src="assets/icon-128.png" alt="tab-project" width="80" height="80" />
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install from Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><img src="https://img.shields.io/badge/Microsoft_Edge-Install-0078D4?style=for-the-badge&logo=microsoftedge&logoColor=white" alt="Install from Microsoft Edge Add-ons" /></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.md">简体中文</a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj"><strong>Chrome Web Store</strong></a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco"><strong>Edge Add-ons</strong></a> ·
  <a href="https://github.com/kongzhuww/tab-project/releases/latest">Releases</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="#installation">Install</a> ·
  <a href="#development">Development</a>
</p>

`tab-project` is a new tab extension for Chrome and Edge with a bookmark board, search, and a configurable widget layout. It uses Vue 3, TypeScript, and Chromium Manifest V3.

See [manifest.json](manifest.json) for the repository version and the [changelog](CHANGELOG.md) for release history.

## Feedback & Updates

[Report a Bug](https://github.com/kongzhuww/tab-project/issues/new?template=bug_report.yml) · [Request a Feature](https://github.com/kongzhuww/tab-project/issues/new?template=feature_request.yml) · [Discussions](https://github.com/kongzhuww/tab-project/discussions) · [Releases](https://github.com/kongzhuww/tab-project/releases)

When filing an issue, include your extension version, browser version, and reproduction steps. Redact private information from screenshots and never share tokens, cookies, or credentials.

---

## Feature Overview

| Module | Features | Requirements & Notes |
| :--- | :--- | :--- |
| **Live Wallpapers & Workshop** | Pure-browser Wallpaper Engine runtime (local OPFS cache, Steam Workshop `431960` scanning, 4K Video / Web / Scene playback, 128-band logarithmic audio visualizer), frame rate and device pixel ratio limits, and **per-workspace custom wallpapers** | Available by default; links directly to local Steam Workshop or custom folders |
| **Native Bookmark Board** | Works directly on your browser's native bookmark tree (source switcher, section tabs, `2×2` large folders, drag-and-drop reordering, inline title/URL editing, organizer suggestions, centered live loading progress bar) plus offline pinyin and fuzzy search in a Web Worker | Available by default; requires `bookmarks` permission and only edits items upon user action |
| **Quick Search & Home** | Unified search across history and bookmarks (`/bm` filter + GitHub, Bilibili, NetEase, Qichacha modes; web search uses your browser's default search engine); 3D clock, color presets, editable motto with wheel navigation through its history, and Open-Meteo weather | Available by default; weather uses read-only requests to Open-Meteo |
| **Bilibili Workspace & Radio** | Favorites organizer with top global search bar, personalized feed, following groups; **radio cover stage** (large cover, `♥` likes, previous/next switching directly within the active Bilibili favorites folder, Offscreen playback & refresh restore prompt); floating player (danmaku, playback speed, comments/sub-replies with **image emotes & clickable `@` mentions**, subtitle modal) and local video cache | Public browsing needs no login; personal favorites/following require signing into Bilibili in the same browser; preserves active sub-view on refresh |
| **GitHub Workspace** | Starred repository Lists, Topic kanban drag-and-drop sync, cached PRs & recent repos, Markdown README reader, and linked repository Todoist tasks | Public browsing works unauthenticated; private data & actions require a personal GitHub Token |
| **Todoist Kanban** | Local-first caching, ordered Today queue, calendar sidebar, attachment image viewer, and GitHub-linked tasks | Requires a Todoist API Token in settings |
| **Music Workspace** | Dual separated queues for NetEase Cloud (browser session login) and Monster Siren Records (built-in), 3D spinning player, lyrics, and tab-close audio controls | Monster Siren works immediately; NetEase requires browser login |
| **AIHOT News & RSS** | AIHOT curated news with 24-hour and 7-day views, a paginated feed, and custom RSS / Atom subscriptions | Available by default; preserves active sub-view across page refreshes |
| **AI Workspace & Digital Employees (Experimental)** | Multi-provider OpenAI-compatible support (DeepSeek, Kimi, SiliconFlow, GLM, Bailian, OpenAI, OpenRouter, local Ollama / LM Studio) with model picker; dual-transport MCP hub (HTTP/SSE + local Stdio); **Native Messaging** bridge for local CLI agents (Pi, Claude Code, Codex, OpenCode, ACP); digital employees (GitHub organizer, Trending assistant, Site Finder, etc.) and scheduled runs | Off by default for new users; enable explicitly, configure API keys or local host bridge, and review permissions and usage costs |
| **AI Library** | Manage local prompts, variable templates, saved articles, and stickers; article images open in the wheel-zoomable floating image viewer | Available by default with local storage and backup export |

In Plugin Market → Widgets, use the move action on an installed widget to open the home grid. Select a widget and an empty spot to move it. Resizable boards also have a size control in the grid. The motto occupies two columns and one row.

### Optional Self-Hosted / Cloud Services

| Service | Summary | Requirements |
| :--- | :--- | :--- |
| **WebDAV Cloud Sync** | Client-side end-to-end encrypted backup (`AES-256-GCM` + `PBKDF2-SHA-256`) for settings, GitHub groups, Bilibili/RSS subscriptions, employees, and AI library with diff preview and conflict protection | Bring your own HTTPS WebDAV endpoint, credentials, and backup passphrase |
| **Sticker Directory** | Sticker library management & local folder mounting via File System Access API | Opt-in local directory access from the AI library |

> **Themes & Layout**: Unified `light`, `dark`, and warm-paper (`lonetrail`) themes plus independent startup animations (`endfield` / `rhinelab`). Trigger the non-intrusive overlay sidebar anytime with `Alt+W`.

---

## Recent Changes

- **Experimental spreadsheet editor**: opt in separately in the component store. Univer loads on a separate page with multiple sheets, formulas, local autosave and WebDAV sync. Import UTF-8 CSV/TSV or editor JSON as a new document. CSV exports only the current sheet’s values; use JSON to retain formulas and formatting. XLSX transfers values from all sheets including hidden data, not formatting, charts or merges. Imported formulas use cached results that may be stale. No Word or PowerPoint conversion.

- **v1.0.30**:
  - Switched new-tab web search to Chrome Search API (`chrome.search.query()`), removed unused Google `identity` permission, and moved `nativeMessaging` plus wildcard hosts (`https://*/*`, `http://*/*`) into runtime optional permissions.
  - Retired the legacy Quick Sites shelf in favor of the native Bookmark Board with `2×2` large folders and a centered scan progress card, and fixed a workspace card / `<Teleport>` startup mount freeze.
- **v1.0.29**:
  - Added the redesigned `SidePanelAiChat` assistant with multi-engine switching, page context capture, and optional `debugger` CDP automation.
  - Added unified API/Pi model discovery and selection for Digital Employees, removed Jev and feedback memory clutter, aligned organizer peek per-step preview with cursor/subfolder targeting, and refined schedule card error layout and modular WebDAV backups.
- **v1.0.28**:
  - Revamped Bilibili radio into a cover stage (`♥` likes and previous/next controls within the active favorites folder), removed local custom playlist/queue UI, persisted the selected favorites folder across pauses, and added Bilibili comment emotes + clickable blue `@` mentions.
  - Uninstalled and removed Beaver Chatroom (`src/chat/`, UI hooks, sync keys, and `lw_private_chat_v1` cleanup), fixed Backpack article reader CSS scoping, modularized storage/sync/settings components, and added Chrome Web Store Service Account CI publishing.
- **v1.0.27**:
  - Revamped Bilibili radio into compact 2×7 cards with `♥` favorites, custom playlist popover & delete support, dashed-arrow drag cue, favorites hero search bar, and removed legacy tape bar, subscription sidebar entry, and newspaper mode.
  - Added sub-view refresh persistence across Bilibili, GitHub, Agent, and AIHOT; cached GitHub PRs/recent repos and Todoist views; enabled mouse-wheel zoom on Agent library images via `FloatingImageViewer`; added the Site Finder employee and AIHOT RSS channels.
  - Added independent per-workspace wallpapers, intermittent tab-return video click fix, music resume toast, and local legal/privacy documentation views.
- **v1.0.24 – v1.0.26**: Unified state machines and Vue 3 bridge, universal OpenAI-compatible presets + local CLI Native Messaging bridge, GitHub Trending scheduled digest with peek monitoring, bookmark/site organizer assistant, and regression hardening.

> See [CHANGELOG.md](CHANGELOG.md) for the complete release history.

---

## Installation

### Recommended: Official Browser Stores (Auto-Updates)

- **Google Chrome**: Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/tab-project-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/hogpkihhicjhiakkgjkbchpdoicmbolj).
- **Microsoft Edge**: Install from [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tabproject-%E6%96%B0%E6%A0%87%E7%AD%BE%E9%A1%B5/dbkaiojfbolnkpaegflocfbdgpmhjcco).

> **Migrating from an unpacked build?** Store builds may use a different extension ID and do not inherit local data automatically. Export your settings first and keep your unpacked copy until migration is verified.

### Manual Installation (Release Zip)

1. Download `tab-project-v<version>-extension.zip` from [GitHub Releases](https://github.com/kongzhuww/tab-project/releases/latest) (do not use GitHub's `Source code` archives directly).
2. Extract it to a permanent folder, open `chrome://extensions` or `edge://extensions`, and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.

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
| `nativeMessaging` (optional) | Requested on demand only when enabling the local AI CLI agent bridge (Pi / Claude Code / Codex / OpenCode / ACP) in AI settings. |
| `optional_host_permissions` | Default `host_permissions` only cover built-in service origins; custom AI endpoints, WebDAV hosts, RSS feeds, and arbitrary page previews request site access on demand. |
| `search` | Execute general web queries on the new tab page via Chrome Search API using the user's browser default search engine. |
| `offscreen` | Host continuous background audio playback via MV3 Offscreen Documents. |
| `contextMenus` / `clipboardWrite` | Context actions and one-click copy of links, articles, and transcripts. |

See [PRIVACY.md](PRIVACY.md), [THIRD-PARTY-SERVICES.md](THIRD-PARTY-SERVICES.md), and [MANIFEST_PERMISSION_AUDIT.md](docs/MANIFEST_PERMISSION_AUDIT.md).

---

## Development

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
