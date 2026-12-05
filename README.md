# TOX-taskboard

A four-quadrant task board with drag-and-drop sorting, inline editing, deadline reminders, and estimated-vs-actual time comparison.

默认语言为英文、默认配色为第 6 种青色，均可在页面右上角设置面板更改。

Default language is **English** and the default theme is **teal** (the sixth swatch). Both can be changed any time in the settings panel (gear icon, top right).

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

- `index.html` — the complete task board page.
- `database-schema.json` — the backing data table field definitions.

## Two ways to run

### 1. Desktop app (standalone, no WorkBuddy needed)

See [`desktop/README.md`](desktop/README.md). The Windows `.exe` runs on its own with no account, no cloud, and no internet — data is saved to a local JSON file. Download a ready-made build from [Releases](../../releases), or build it from the `desktop/` source with `npm install && npm run dist`.

### 2. WorkBuddy data page (cloud)

The root `index.html` is a WorkBuddy data page. It loads the WorkBuddy page SDK and writes to a specific cloud database, so **opening it as a plain local file shows a static preview only** — editing will not persist.

To use it with live data:

1. Open the page in your WorkBuddy library (the published page already contains the SDK injection).
2. Or create a new data page in WorkBuddy, paste this HTML, and bind it to a database with the fields in `database-schema.json`.
3. Update `DATABASE_ID` near the top of the `<script>` block if you bind a different database.

## License

MIT — see [LICENSE](LICENSE).

## Language

Set `var lang = 'en'` (or `'zh'`) and `var theme = 'teal'` (or any value in `THEMES`) near the top of the script block to change the built-in defaults. One-time migration flags (`taskboard_lang_default_en_<databaseId>` and `taskboard_theme_default_teal_<databaseId>`) apply the new defaults on the first load for existing users; after that, choices made in the settings panel are respected.
