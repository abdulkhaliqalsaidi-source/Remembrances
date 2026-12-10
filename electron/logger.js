const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

let logFilePath = null;
const MAX_LOG_BYTES = 1024 * 1024; // 1 MB rotation cap

function resolveLogPath() {
  if (logFilePath) return logFilePath;
  try {
    const { app } = require('electron');
    if (app && typeof app.getPath === 'function') {
      const dir = path.join(app.getPath('userData'), 'logs');
      fs.mkdirSync(dir, { recursive: true });
      logFilePath = path.join(dir, 'athkar.log');
      return logFilePath;
    }
  } catch {
    // Fallback when running outside Electron (e.g. Vitest)
  }
  const fallbackDir = path.join(os.tmpdir(), 'athkar-app-logs');
  fs.mkdirSync(fallbackDir, { recursive: true });
  logFilePath = path.join(fallbackDir, 'athkar.log');
  return logFilePath;
}

function rotateIfNeeded(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      if (stats.size > MAX_LOG_BYTES) {
        const backup = `${filePath}.old`;
        if (fs.existsSync(backup)) fs.unlinkSync(backup);
        fs.renameSync(filePath, backup);
      }
    }
  } catch {
    // Ignore rotation errors to avoid crashing main loop
  }
}

function writeLog(level, message, details) {
  try {
    const filePath = resolveLogPath();
    rotateIfNeeded(filePath);
    const timestamp = new Date().toISOString();
    let suffix = '';
    if (details instanceof Error) {
      suffix = ` | ${details.stack || details.message}`;
    } else if (details !== undefined) {
      suffix = ` | ${typeof details === 'string' ? details : JSON.stringify(details)}`;
    }
    const line = `[${timestamp}] [${level}] ${message}${suffix}${os.EOL}`;
    fs.appendFileSync(filePath, line, 'utf8');
  } catch {
    // Silent fallback if filesystem is unavailable
  }
}

module.exports = {
  info: (message, details) => writeLog('INFO', message, details),
  warn: (message, details) => writeLog('WARN', message, details),
  error: (message, details) => writeLog('ERROR', message, details),
  getLogPath: () => resolveLogPath(),
};
