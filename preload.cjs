const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getLocalData: () => ipcRenderer.invoke('get-local-data'),
  saveLocalData: (data) => ipcRenderer.invoke('save-local-data', data),
  showTouchKeyboard: () => ipcRenderer.invoke('show-touch-keyboard'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  showNotification: (title, body) => ipcRenderer.invoke('show-notification', title, body),
  exportData: (csvData, filename) => ipcRenderer.invoke('export-data', csvData, filename),
  printLabel: (htmlContent) => ipcRenderer.invoke('print-label', htmlContent)
});
