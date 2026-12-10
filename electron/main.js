const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  nativeImage,
  session,
  dialog,
  powerMonitor,
  Notification,
  screen,
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const logger = require('./logger');
const store = require('./store');
const { createScheduler, pickNextRandomThikr, formatNotificationBody } = require('./scheduler');
const prayerTimes = require('./prayerTimes');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const isDev = process.env.NODE_ENV === 'development';

let mainWindow = null;
let toastWindow = null;
let tray = null;
let scheduler = null;
let isQuitting = false;
let pendingOpenThikr = null;
let pendingOpenRoute = null;
let currentToastPayload = null;
const activeNotifications = new Set();

function resolveAssetPath(...segments) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, ...segments);
  }
  return path.join(__dirname, '..', ...segments);
}

function getAthkarDataPath() {
  if (app.isPackaged) {
    const resourcePath = path.join(process.resourcesPath, 'data', 'athkar.json');
    if (fs.existsSync(resourcePath)) return resourcePath;
  }
  return path.join(__dirname, '..', 'data', 'athkar.json');
}

function loadAthkarList() {
  try {
    const filePath = getAthkarDataPath();
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    logger.error('Failed to read athkar.json', err);
    return [];
  }
}

function syncAutoLaunch(enabled) {
  if (!app.isPackaged) {
    logger.info(`Dev mode: autoLaunch setting stored as ${Boolean(enabled)} (skipped OS login registration)`);
    return;
  }
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(enabled),
      path: app.getPath('exe'),
      args: ['--hidden'],
    });
  } catch (err) {
    logger.error('Failed to update Windows login item settings', err);
  }
}

function showMainWindow(routePath = null, thikrPayload = null) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow(false);
  }
  if (!mainWindow) return;

  try {
    mainWindow.webContents.setBackgroundThrottling(false);
  } catch {
    // Ignore if webContents not ready
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();

  if (thikrPayload) {
    if (mainWindow.webContents.isLoading()) {
      pendingOpenThikr = thikrPayload;
      pendingOpenRoute = null;
    } else {
      mainWindow.webContents.send('nav:openThikr', thikrPayload);
    }
  } else if (routePath) {
    if (mainWindow.webContents.isLoading()) {
      pendingOpenRoute = routePath;
    } else {
      mainWindow.webContents.send('nav:openRoute', routePath);
    }
  }
}

function hideMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.hide();
  try {
    mainWindow.webContents.setBackgroundThrottling(true);
  } catch {
    // Ignore
  }
}

function configureSecurity() {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const csp = isDev
      ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; media-src 'self' data:; connect-src 'self' ws://localhost:5173 http://localhost:5173;"
      : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; media-src 'self' data:; connect-src 'self';";

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (event, targetUrl) => {
      const allowedDev = isDev && targetUrl.startsWith('http://localhost:5173');
      const allowedProd = targetUrl.startsWith('file://');
      if (!allowedDev && !allowedProd) {
        logger.warn('Blocked external navigation attempt', targetUrl);
        event.preventDefault();
      }
    });
  });
}

function createMainWindow(startHidden = false) {
  const iconPath = resolveAssetPath('build', 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 450,
    height: 720,
    minWidth: 380,
    minHeight: 560,
    title: 'أذكار المسلم',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: startHidden,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!startHidden) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (pendingOpenThikr) {
      mainWindow.webContents.send('nav:openThikr', pendingOpenThikr);
      pendingOpenThikr = null;
      pendingOpenRoute = null;
    } else if (pendingOpenRoute) {
      mainWindow.webContents.send('nav:openRoute', pendingOpenRoute);
      pendingOpenRoute = null;
    }
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      hideMainWindow();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function isPaused(settings) {
  return Boolean(settings.pauseUntil && Number(settings.pauseUntil) > Date.now());
}

function buildTrayMenu() {
  const settings = store.getSettings();
  const paused = isPaused(settings);

  return Menu.buildFromTemplate([
    {
      label: 'فتح أذكار المسلم',
      click: () => showMainWindow(),
    },
    { type: 'separator' },
    {
      label: paused ? 'إيقاف التذكير مؤقتاً (مفعّل)' : 'إيقاف التذكير مؤقتاً',
      submenu: [
        {
          label: 'لمدة ساعة',
          click: () => pauseReminders('1h'),
        },
        {
          label: 'حتى الغد',
          click: () => pauseReminders('tomorrow'),
        },
        { type: 'separator' },
        {
          label: 'استئناف التذكير الآن',
          enabled: paused,
          click: () => resumeReminders(),
        },
      ],
    },
    {
      label: 'الإعدادات',
      click: () => showMainWindow('/settings'),
    },
    { type: 'separator' },
    {
      label: 'خروج',
      click: () => {
        isQuitting = true;
        closeCustomToast();
        if (tray) {
          tray.destroy();
          tray = null;
        }
        app.quit();
      },
    },
  ]);
}

function refreshTrayMenu() {
  if (!tray || tray.isDestroyed()) return;
  tray.setContextMenu(buildTrayMenu());
}

function pauseReminders(mode) {
  let until = Date.now() + 60 * 60 * 1000;
  if (mode === 'tomorrow') {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(6, 0, 0, 0);
    until = tomorrow.getTime();
  }
  const updated = store.updateSettings({ pauseUntil: until });
  refreshTrayMenu();
  broadcastToRenderer('settings:updated', updated);
  if (scheduler) {
    scheduler.onSettingsChanged();
    broadcastToRenderer('scheduler:updated', scheduler.getStatus());
  }
  logger.info(`Reminders paused (${mode}) until ${new Date(until).toISOString()}`);
  return updated;
}

function resumeReminders() {
  const updated = store.updateSettings({ pauseUntil: null });
  refreshTrayMenu();
  broadcastToRenderer('settings:updated', updated);
  if (scheduler) {
    scheduler.onSettingsChanged();
    broadcastToRenderer('scheduler:updated', scheduler.getStatus());
  }
  logger.info('Reminders resumed');
  return updated;
}

function showNativeNotification(payload) {
  if (!Notification.isSupported()) {
    logger.warn('Native Electron Notification not supported on this host');
    return;
  }
  const iconPath = resolveAssetPath('build', 'icon.png');
  const notif = new Notification({
    title: payload.title || 'أذكار المسلم',
    body: payload.body || '',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    silent: true, // We handle gentle chime tone cleanly in app when enabled
  });

  activeNotifications.add(notif);
  notif.on('click', () => {
    showMainWindow('/', {
      id: payload.thikr?.id,
      category: payload.category || payload.thikr?.category || 'all',
    });
  });
  notif.on('close', () => {
    activeNotifications.delete(notif);
  });
  notif.show();
}

function showCustomToast(payload) {
  try {
    currentToastPayload = payload;
    const workArea = screen.getPrimaryDisplay().workArea;
    const width = 390;
    const height = 242;
    const x = Math.max(workArea.x, workArea.x + workArea.width - width - 14);
    const y = Math.max(workArea.y, workArea.y + workArea.height - height - 14);

    if (toastWindow && !toastWindow.isDestroyed()) {
      toastWindow.setBounds({ x, y, width, height });
      toastWindow.webContents.send('toast:payload', payload);
      toastWindow.showInactive();
      return;
    }

    toastWindow = new BrowserWindow({
      width,
      height,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    toastWindow.once('ready-to-show', () => {
      if (toastWindow && !toastWindow.isDestroyed()) {
        toastWindow.showInactive();
      }
    });

    toastWindow.webContents.once('did-finish-load', () => {
      if (toastWindow && !toastWindow.isDestroyed()) {
        toastWindow.webContents.send('toast:payload', payload);
      }
    });

    toastWindow.on('closed', () => {
      toastWindow = null;
    });

    if (isDev) {
      toastWindow.loadURL('http://localhost:5173/#/toast');
    } else {
      toastWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
        hash: '/toast',
      });
    }
  } catch (err) {
    logger.error('Failed to show custom toast window, falling back to native', err);
    showNativeNotification(payload);
  }
}

function closeCustomToast() {
  currentToastPayload = null;
  if (toastWindow && !toastWindow.isDestroyed()) {
    toastWindow.close();
  }
  toastWindow = null;
}

function dispatchNotification(payload) {
  const settings = store.getSettings();
  if (settings.soundEnabled) {
    broadcastToRenderer('sound:play', settings.soundTone || 'calm');
  }
  if (settings.notificationStyle === 'custom') {
    showCustomToast(payload);
  } else {
    showNativeNotification(payload);
  }
  if (scheduler) {
    broadcastToRenderer('scheduler:updated', scheduler.getStatus());
  }
}

function broadcastToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
  if (toastWindow && !toastWindow.isDestroyed()) {
    toastWindow.webContents.send(channel, payload);
  }
}

function createTray() {
  const trayPath = resolveAssetPath('build', 'tray-icon.png');
  const fallbackIcon = resolveAssetPath('build', 'icon.png');
  const iconFile = fs.existsSync(trayPath) ? trayPath : fallbackIcon;
  let trayImage = nativeImage.createFromPath(iconFile);
  if (trayImage.isEmpty()) {
    logger.warn('Tray icon image empty, falling back to blank nativeImage');
  } else {
    trayImage = trayImage.resize({ width: 16, height: 16 });
  }

  tray = new Tray(trayImage);
  tray.setToolTip('أذكار المسلم');
  refreshTrayMenu();

  tray.on('click', () => {
    if (mainWindow && mainWindow.isVisible()) {
      hideMainWindow();
    } else {
      showMainWindow();
    }
  });

  tray.on('double-click', () => {
    showMainWindow();
  });
}

function registerIpcHandlers() {
  ipcMain.handle('app:getInfo', () => ({
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    platform: process.platform,
    logPath: logger.getLogPath(),
  }));

  ipcMain.handle('window:hide', () => {
    hideMainWindow();
    return true;
  });

  ipcMain.handle('window:show', () => {
    showMainWindow();
    return true;
  });

  ipcMain.handle('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
    return true;
  });

  ipcMain.handle('athkar:getAll', () => loadAthkarList());

  ipcMain.handle('settings:get', () => store.getSettings());

  ipcMain.handle('settings:update', (_event, partial) => {
    const updated = store.updateSettings(partial);
    if (partial && Object.prototype.hasOwnProperty.call(partial, 'autoLaunch')) {
      syncAutoLaunch(updated.autoLaunch);
    }
    refreshTrayMenu();
    broadcastToRenderer('settings:updated', updated);
    if (scheduler) {
      scheduler.onSettingsChanged();
      broadcastToRenderer('scheduler:updated', scheduler.getStatus());
    }
    return updated;
  });

  ipcMain.handle('settings:export', async () => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'تصدير نسخة احتياطية من الإعدادات',
      defaultPath: `athkar-backup-${store.getTodayDateString()}.json`,
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    const backup = store.exportBackup();
    fs.writeFileSync(result.filePath, JSON.stringify(backup, null, 2), 'utf8');
    logger.info('Settings exported', result.filePath);
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('settings:import', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'استيراد نسخة احتياطية من الإعدادات',
      properties: ['openFile'],
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { canceled: true };
    }
    try {
      const content = fs.readFileSync(result.filePaths[0], 'utf8');
      const parsed = JSON.parse(content);
      const imported = store.importBackup(parsed);
      syncAutoLaunch(imported.settings.autoLaunch);
      refreshTrayMenu();
      broadcastToRenderer('settings:updated', imported.settings);
      if (scheduler) {
        scheduler.onSettingsChanged();
        broadcastToRenderer('scheduler:updated', scheduler.getStatus());
      }
      logger.info('Settings imported', result.filePaths[0]);
      return { canceled: false, settings: imported.settings };
    } catch (err) {
      logger.warn('Failed to import settings backup', err);
      throw err;
    }
  });

  ipcMain.handle('progress:get', () => store.getProgress());
  ipcMain.handle('progress:save', (_event, nextProgress) => store.saveProgress(nextProgress));

  ipcMain.handle('favorites:get', () => store.getFavorites());
  ipcMain.handle('favorites:toggle', (_event, thikrId) => store.toggleFavorite(thikrId));

  ipcMain.handle('tasbih:get', () => store.getTasbih());
  ipcMain.handle('tasbih:save', (_event, nextTasbih) => store.saveTasbih(nextTasbih));

  ipcMain.handle('scheduler:pause', (_event, mode) => pauseReminders(mode));
  ipcMain.handle('scheduler:resume', () => resumeReminders());
  ipcMain.handle('scheduler:getStatus', () => {
    if (scheduler) return scheduler.getStatus();
    const settings = store.getSettings();
    return {
      paused: isPaused(settings),
      pauseUntil: settings.pauseUntil,
      inQuietHours: false,
      nextReminderAt: null,
    };
  });
  ipcMain.handle('scheduler:triggerTest', () => {
    if (!scheduler) return { ok: false };
    const sent = scheduler.triggerImmediateTest();
    return { ok: Boolean(sent), payload: sent };
  });
  ipcMain.handle('prayer:getTimes', (_event, params) => {
    const settings = store.getSettings();
    const cfg = params ? { ...settings.postPrayerReminder, ...params } : settings.postPrayerReminder;
    return prayerTimes.calculatePrayerTimes(new Date(), cfg);
  });

  ipcMain.handle('prayer:getCities', () => ({
    cities: prayerTimes.CITIES,
    methods: prayerTimes.CALCULATION_METHODS,
  }));

  ipcMain.handle('toast:getPayload', () => currentToastPayload);

  ipcMain.handle('toast:action', (_event, req) => {
    const { action, payload } = req || {};
    if (action === 'done' || action === 'close') {
      closeCustomToast();
      return true;
    }
    if (action === 'open') {
      closeCustomToast();
      showMainWindow('/', {
        id: payload?.thikrId,
        category: payload?.category || 'all',
      });
      return true;
    }
    if (action === 'next') {
      const list = loadAthkarList();
      const state = store.getSchedulerState();
      const nextThikr = pickNextRandomThikr(list, payload?.thikrId || state.lastRandomThikrId);
      if (nextThikr) {
        store.saveSchedulerState({
          ...state,
          lastRandomThikrId: nextThikr.id,
        });
        const nextPayload = {
          type: 'random',
          title: 'أذكار المسلم',
          body: formatNotificationBody(nextThikr),
          thikr: nextThikr,
          category: nextThikr.category || 'all',
        };
        currentToastPayload = nextPayload;
        if (toastWindow && !toastWindow.isDestroyed()) {
          toastWindow.webContents.send('toast:payload', nextPayload);
        }
      }
      return true;
    }
    return false;
  });
}

// Single-instance enforcement
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    logger.info('Second instance blocked; focusing primary window');
    showMainWindow();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.athkar.muslim.app');
    configureSecurity();
    registerIpcHandlers();

    const settings = store.getSettings();
    syncAutoLaunch(settings.autoLaunch);

    const launchedHidden =
      process.argv.includes('--hidden') || Boolean(settings.startMinimized);

    createMainWindow(launchedHidden);
    createTray();

    scheduler = createScheduler({
      getSettings: () => store.getSettings(),
      getAthkarList: () => loadAthkarList(),
      getState: () => store.getSchedulerState(),
      saveState: (next) => store.saveSchedulerState(next),
      getPrayerTimesForDate: (date, currentSettings) =>
        prayerTimes.getPrayerDatesForScheduler(date, currentSettings),
      onNotify: (payload) => dispatchNotification(payload),
      logger,
    });
    scheduler.start();

    powerMonitor.on('resume', () => {
      logger.info('System resumed from sleep; recalculating scheduler');
      if (scheduler) {
        scheduler.onSystemResume();
        broadcastToRenderer('scheduler:updated', scheduler.getStatus());
      }
    });

    powerMonitor.on('unlock-screen', () => {
      if (scheduler) {
        scheduler.evaluate(Date.now());
        broadcastToRenderer('scheduler:updated', scheduler.getStatus());
      }
    });

    logger.info('Application started', { launchedHidden, isDev });
  });

  app.on('before-quit', () => {
    isQuitting = true;
    if (scheduler) scheduler.stop();
  });

  app.on('window-all-closed', () => {
    // Keep background tray alive on Windows unless quitting explicitly
    if (isQuitting && process.platform !== 'darwin') {
      app.quit();
    }
  });
}

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception in main process', err);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection in main process', reason);
});
