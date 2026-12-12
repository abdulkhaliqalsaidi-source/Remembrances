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

  // Athkar data & custom user athkar
  getAthkar: () => ipcRenderer.invoke('athkar:getAll'),
  getCustomAthkar: () => ipcRenderer.invoke('customAthkar:getAll'),
  addCustomThikr: (item) => ipcRenderer.invoke('customAthkar:add', item),
  updateCustomThikr: (id, patch) => ipcRenderer.invoke('customAthkar:update', { id, patch }),
  deleteCustomThikr: (id) => ipcRenderer.invoke('customAthkar:delete', id),

  // Settings & backup
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  exportSettingsBackup: () => ipcRenderer.invoke('settings:export'),
  importSettingsBackup: () => ipcRenderer.invoke('settings:import'),

  // Daily progress, stats & favorites
  getProgress: () => ipcRenderer.invoke('progress:get'),
  saveProgress: (progress) => ipcRenderer.invoke('progress:save', progress),
  getStats: () => ipcRenderer.invoke('stats:get'),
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

  // Prayer times & Islamic occasions
  getPrayerTimes: (params) => ipcRenderer.invoke('prayer:getTimes', params),
  getCities: () => ipcRenderer.invoke('prayer:getCities'),
  getTodayOccasions: () => ipcRenderer.invoke('occasions:getToday'),

  // Custom notification toast actions
  getToastPayload: () => ipcRenderer.invoke('toast:getPayload'),
  notifyToastReady: () => ipcRenderer.invoke('toast:ready'),
  sendToastAction: (action, payload) => ipcRenderer.invoke('toast:action', { action, payload }),

  // Main -> Renderer push subscriptions
  onOpenRoute: (cb) => subscribe('nav:openRoute', cb),
  onNavigateToThikr: (cb) => subscribe('nav:openThikr', cb),
  onSettingsUpdated: (cb) => subscribe('settings:updated', cb),
  onSchedulerUpdated: (cb) => subscribe('scheduler:updated', cb),
  onToastPayload: (cb) => subscribe('toast:payload', cb),
  onToastReveal: (cb) => subscribe('toast:reveal', cb),
  onPlaySound: (cb) => subscribe('sound:play', cb),
  onProgressUpdated: (cb) => subscribe('progress:updated', cb),
  onStatsUpdated: (cb) => subscribe('stats:updated', cb),
});
