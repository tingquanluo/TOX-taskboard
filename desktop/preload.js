const { contextBridge, ipcRenderer } = require('electron');

// Expose a minimal, safe storage API to the renderer.
// The page's local adapter calls window.taskboardStore.load()/save(rows).
contextBridge.exposeInMainWorld('taskboardStore', {
  load: () => ipcRenderer.invoke('tb:load'),
  save: (rows) => ipcRenderer.invoke('tb:save', rows),
  dataPath: () => ipcRenderer.invoke('tb:datapath')
});

// Self-update bridge: version lookup, release check, download with progress,
// then silent install + relaunch. Absent in a browser, so the UI hides itself.
contextBridge.exposeInMainWorld('taskboardUpdate', {
  info: () => ipcRenderer.invoke('tb:update-info'),
  check: () => ipcRenderer.invoke('tb:update-check'),
  download: (url, name) => ipcRenderer.invoke('tb:update-download', url, name),
  install: (filePath) => ipcRenderer.invoke('tb:update-install', filePath),
  openPage: (url) => ipcRenderer.invoke('tb:update-open', url),
  onProgress: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('tb:update-progress', handler);
    return () => ipcRenderer.removeListener('tb:update-progress', handler);
  }
});
