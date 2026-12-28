const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sjskksDesktop', {
  isElectron: true,
  platform: process.platform,
  openFiles: () => ipcRenderer.invoke('desktop:openFiles'),
  openFolder: () => ipcRenderer.invoke('desktop:openFolder'),
  writeFile: (diskPath, content) => ipcRenderer.invoke('desktop:writeFile', diskPath, content),
  saveAs: (suggestedName, content) => ipcRenderer.invoke('desktop:saveAs', suggestedName, content),
  getPendingFiles: () => ipcRenderer.invoke('desktop:getPendingFiles'),
  onOpenFiles: (callback) => {
    const handler = (_event, docs) => callback(docs);
    ipcRenderer.on('desktop:open-files', handler);
    return () => ipcRenderer.removeListener('desktop:open-files', handler);
  },
});
