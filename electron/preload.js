const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('athkarAPI', {
  // App metadata & window controls
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  hideWindow: () => ipcRenderer.invoke('window:hide'),
  showWindow: () => ipcRenderer.invoke('window:show'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),

  // Athkar data
  getAthkar: () => ipcRenderer.invoke('athkar:getAll'),

  // Settings & backup
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  exportSettingsBackup: () => ipcRenderer.invoke('settings:export'),
  importSettingsBackup: () => ipcRenderer.invoke('settings:import'),

  // Daily progress & favorites
  getProgress: () => ipcRenderer.invoke('progress:get'),
  saveProgress: (progress) => ipcRenderer.invoke('progress:save', progress),
  getFavorites: () => ipcRenderer.invoke('favorites:get'),
  toggleFavorite: (thikrId) => ipcRenderer.invoke('favorites:toggle', thikrId),

  // Tasbih
  getTasbih: () => ipcRenderer.invoke('tasbih:get'),
  saveTasbih: (tasbih) => ipcRenderer.invoke('tasbih:save', tasbih),

  // Scheduler & notifications
  getSchedulerStatus: () => ipcRenderer.invoke('scheduler:getStatus'),
  pauseReminders: (mode) => ipcRenderer.invoke('scheduler:pause', mode),
  resumeReminders: () => ipcRenderer.invoke('scheduler:resume'),
  triggerTestNotification: () => ipcRenderer.invoke('scheduler:triggerTest'),

  // Prayer times
  getPrayerTimes: (params) => ipcRenderer.invoke('prayer:getTimes', params),
  getCities: () => ipcRenderer.invoke('prayer:getCities'),

  // Custom notification toast actions
  getToastPayload: () => ipcRenderer.invoke('toast:getPayload'),
  sendToastAction: (action, payload) => ipcRenderer.invoke('toast:action', { action, payload }),

  // Main -> Renderer push subscriptions
  onOpenRoute: (cb) => subscribe('nav:openRoute', cb),
  onNavigateToThikr: (cb) => subscribe('nav:openThikr', cb),
  onSettingsUpdated: (cb) => subscribe('settings:updated', cb),
  onSchedulerUpdated: (cb) => subscribe('scheduler:updated', cb),
  onToastPayload: (cb) => subscribe('toast:payload', cb),
  onPlaySound: (cb) => subscribe('sound:play', cb),
});
