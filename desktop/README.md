# TOX Task Board — Desktop App

A Windows desktop version of the task board. It is fully standalone: **no WorkBuddy account, no cloud table, no internet required**. All data is saved to a local JSON file.

## Run the ready-made app

Download the `.exe` from the [Releases](../../releases) page:

- **`TOX Task Board 1.0.0.exe`** — portable, double-click to run, no install.
- **`TOX Task Board Setup 1.0.0.exe`** — installer (creates desktop & start-menu shortcuts).

## Build from source

```bash
cd desktop
npm install
npm run dist
```

The installers are written to `desktop/dist/`.

Requires Node.js 18+ and (on Windows) the standard VS build tools only if a native module needs compiling — normally not required.

## Where data is stored

Tasks are saved to:

```
%APPDATA%\tox-taskboard\tasks.json
```

On first launch the board is empty. Add your own tasks in the app. To back up, copy that file; to reset, delete it and relaunch.

## Features

Four-quadrant coordinate board with drag-and-drop, auto/manual sorting, search, deadline warnings, estimated-vs-actual time bars, completed-task folding, keyboard shortcuts, English/Simplified Chinese, 6 color themes, and dark mode. Preferences are stored in the app's local storage.

## License

MIT — see the [LICENSE](../LICENSE) in the repository root.
