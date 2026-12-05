const { contextBridge, ipcRenderer } = require('electron');

// Expose a minimal, safe storage API to the renderer.
// The page's local adapter calls window.taskboardStore.load()/save(rows).
contextBridge.exposeInMainWorld('taskboardStore', {
  load: () => ipcRenderer.invoke('tb:load'),
  save: (rows) => ipcRenderer.invoke('tb:save', rows),
  dataPath: () => ipcRenderer.invoke('tb:datapath')
});
