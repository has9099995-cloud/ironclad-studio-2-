const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hollowvaleDesktop', {
  isElectron: true,
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.invoke('hollowvale:toggle-fullscreen'),
  getAppInfo: () => ipcRenderer.invoke('hollowvale:get-app-info'),
});
