const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const updater = require('./update');

const DATA_FILE = path.join(app.getPath('userData'), 'tasks.json');

// First run: seed the four original tasks. Afterwards the file is authoritative
// (so a user who deletes all tasks keeps an empty board, no re-seeding).
const SEED_TASKS = [];

function ensureDataFile() {
  try {
    if (!fs.existsSync(app.getPath('userData'))) {
      fs.mkdirSync(app.getPath('userData'), { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_TASKS, null, 2), 'utf8');
    }
  } catch (e) {
    console.error('[TOX Task Board] init data file failed:', e);
  }
}

function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function writeData(rows) {
  try {
    // atomic-ish write: write temp then rename
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(rows, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
    return true;
  } catch (e) {
    console.error('[TOX Task Board] save data failed:', e);
    return false;
  }
}

ensureDataFile();

ipcMain.handle('tb:load', () => readData());
ipcMain.handle('tb:save', (event, rows) => writeData(Array.isArray(rows) ? rows : []));
ipcMain.handle('tb:datapath', () => DATA_FILE);

updater.register();

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    title: 'taskboard',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#f5f7fb',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  // Minimal app menu
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'Open data file', click: () => { dialog.showMessageBox(win, { message: DATA_FILE }); } },
      { type: 'separator' },
      { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
    ]},
    { label: 'View', submenu: [
      { role: 'reload', label: 'Reload' },
      { role: 'toggleDevTools', label: 'Toggle Developer Tools' }
    ]}
  ]));

  win.loadFile(path.join(__dirname, 'index.html'));

  // Keep the app name in the taskbar / title bar, regardless of the page title.
  win.on('page-title-updated', (e) => { e.preventDefault(); });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
