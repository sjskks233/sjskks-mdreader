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
  getZoom: () => ipcRenderer.invoke('desktop:getZoom'),
  zoomIn: () => ipcRenderer.invoke('desktop:zoomIn'),
  zoomOut: () => ipcRenderer.invoke('desktop:zoomOut'),
  zoomReset: () => ipcRenderer.invoke('desktop:zoomReset'),
  setZoom: (factor) => ipcRenderer.invoke('desktop:setZoom', factor),
  onZoomChanged: (callback) => {
    const handler = (_event, factor) => callback(factor);
    ipcRenderer.on('desktop:zoom-changed', handler);
    return () => ipcRenderer.removeListener('desktop:zoom-changed', handler);
  },
});
