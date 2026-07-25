const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),

  // Config (encrypted via safeStorage)
  getConfig: (key) => ipcRenderer.invoke('config:get', key),
  setConfig: (key, value) => ipcRenderer.invoke('config:set', key, value),
  deleteConfig: (key) => ipcRenderer.invoke('config:delete', key),

  // Screen capture (FIXED: returns actual frame data)
  getScreenSources: () => ipcRenderer.invoke('screen:getSources'),
  captureScreen: (sourceId) => ipcRenderer.invoke('screen:capture', sourceId),

  // Audio permission (FIXED: now implemented)
  requestAudioPermission: () => ipcRenderer.invoke('audio:requestPermission'),

  // Keyboard shortcuts
  registerShortcut: (accelerator) => ipcRenderer.invoke('shortcuts:register', accelerator),
  unregisterShortcuts: () => ipcRenderer.invoke('shortcuts:unregisterAll'),
  onShortcutTriggered: (callback) => {
    ipcRenderer.on('shortcut:triggered', (_, accelerator) => callback(accelerator))
  },

  // Dialogs
  savePdfDialog: (defaultName) => ipcRenderer.invoke('dialog:save-pdf', defaultName),
  writeFile: (filePath, base64Data) => ipcRenderer.invoke('file:write', filePath, base64Data),

  // App info
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  quit: () => ipcRenderer.invoke('app:quit'),
})