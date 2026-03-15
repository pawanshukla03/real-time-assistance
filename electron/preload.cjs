const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rta', {
  generateSteps: (goal) => ipcRenderer.invoke('generate-steps', goal),
  analyzeScreen: (payload) => ipcRenderer.invoke('analyze-screen', payload),
  getDisplaySources: () => ipcRenderer.invoke('get-display-sources'),
  setSelectedSourceId: (id) => ipcRenderer.invoke('set-selected-source-id', id),
  showOverlay: () => ipcRenderer.invoke('show-overlay'),
  hideOverlay: () => ipcRenderer.invoke('hide-overlay'),
  overlaySend: (payload) => ipcRenderer.invoke('overlay-send', payload),
  onOverlayUpdate: (cb) => {
    ipcRenderer.on('overlay-update', (_, payload) => cb(payload));
  },
});
