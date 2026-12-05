# TOX-taskboard

A four-quadrant task board with drag-and-drop sorting, inline editing, deadline reminders, and estimated-vs-actual time comparison.


Default language is **English** and the default theme is **teal** . Both can be changed any time in the settings panel .

## Features

- **Four quadrants** arranged as a coordinate system: urgent/important (top-left), not urgent/important (top-right), urgent/not important (bottom-left), not urgent/not important (bottom-right).
- **Drag and drop** cards between quadrants; optional manual ordering (settings → Manual order).
- **Inline editing** of task name, time, estimated time, actual time, and deadline. Changes save on blur.
- **Auto sorting** inside each quadrant: numbers ascending first, then first letter / pinyin, symbols last. Toggleable.
- **Search** filters tasks by name, time, estimate, and actual time in real time.
- **Deadline reminders**: due today (orange), due within 3 days (light orange), overdue (red, with day count). Completed tasks are not flagged.
- **Time comparison bar**: green when actual is within estimate, red when exceeded, with the minute difference.
- **Completed tasks folding**, keyboard shortcuts, six color themes, and dark mode. Preferences are saved on the current device.

## Files

- `index.html` — the complete task board page (universal: cloud / local file / localStorage).
- `database-schema.json` — field definitions for the WorkBuddy cloud table.
- `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png` — make it an installable offline PWA.
- `desktop/` — Electron source for the standalone Windows app.

## One file, three environments

`index.html` detects where it is running and picks the right storage automatically — no configuration, no separate builds:

| Environment | Storage used |
|---|---|
| **WorkBuddy** page | Cloud database table (multi-device) |
| **Desktop app** (Electron) | Local JSON file `%APPDATA%\\tox-taskboard\\tasks.json` |
| **Any browser / other web harness** (e.g. DeepSeek harness) | Browser `localStorage` |

So the same file can be opened in WorkBuddy, in a plain browser, or in any other HTML preview environment, and editing always persists somewhere sensible. You only need one copy.

## Three ways to install / run

### 1. Windows desktop app (standalone)

See [`desktop/README.md`](desktop/README.md). Download a ready-made `.exe` from [Releases](../../releases), or build from `desktop/` with `npm install && npm run dist`. Data is saved to a local JSON file; no account, cloud, or internet required.

### 2. Android / installable web app (PWA)

The repository root is a **progressive web app**: `manifest.webmanifest` + `sw.js` + icons make it installable and offline-capable.

1. Host the repository over HTTPS (GitHub Pages works: Settings → Pages → deploy from `main`).
2. Open the published URL in Chrome on Android.
3. Tap the menu → **Add to Home screen / Install app**. It then opens full-screen with its own icon, like a native app, and keeps working offline.

### 3. WorkBuddy data page (cloud)

Open the page in your WorkBuddy library, or import it as a data page and bind it to a database with the fields in `database-schema.json`. When WorkBuddy injects its database SDK, the page automatically uses the cloud table and syncs across devices.

## License

MIT — see [LICENSE](LICENSE).

## Language

Set `var lang = 'en'` (or `'zh'`) and `var theme = 'teal'` (or any value in `THEMES`) near the top of the script block to change the built-in defaults. One-time migration flags (`taskboard_lang_default_en_<databaseId>` and `taskboard_theme_default_teal_<databaseId>`) apply the new defaults on the first load for existing users; after that, choices made in the settings panel are respected.
