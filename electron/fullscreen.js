const { execFile } = require('node:child_process');

const CACHE_TTL_MS = 5000;
let cachedResult = false;
let cachedAt = 0;
let pendingCheck = null;

/**
 * Queries Windows SHQueryUserNotificationState asynchronously.
 * Returns true if the user is in fullscreen D3D, presentation mode, or busy fullscreen app.
 * Values from Win32 QUERY_USER_NOTIFICATION_STATE:
 *   2 = QUNS_BUSY (fullscreen app)
 *   3 = QUNS_RUNNING_D3D_FULL_SCREEN (fullscreen game/video)
 *   4 = QUNS_PRESENTATION_MODE (PowerPoint / presentation)
 */
function isFullscreenActiveAsync() {
  if (process.platform !== 'win32') {
    return Promise.resolve(false);
  }
  const now = Date.now();
  if (now - cachedAt < CACHE_TTL_MS) {
    return Promise.resolve(cachedResult);
  }
  if (pendingCheck) {
    return pendingCheck;
  }

  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class WinNotifState {
  [DllImport("shell32.dll")]
  public static extern int SHQueryUserNotificationState(out int pquns);
  public static int Query() {
    int state = 0;
    SHQueryUserNotificationState(out state);
    return state;
  }
}
"@
[WinNotifState]::Query()
`;

  pendingCheck = new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { timeout: 1500, windowsHide: true },
      (err, stdout) => {
        pendingCheck = null;
        cachedAt = Date.now();
        if (err) {
          cachedResult = false;
          resolve(false);
          return;
        }
        const state = parseInt(String(stdout || '').trim(), 10);
        // 3 = QUNS_RUNNING_D3D_FULL_SCREEN, 4 = QUNS_PRESENTATION_MODE
        cachedResult = state === 3 || state === 4;
        resolve(cachedResult);
      }
    );
  });

  return pendingCheck;
}

module.exports = {
  isFullscreenActiveAsync,
};
