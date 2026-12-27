/**
 * Mirror Studio — Electron Main Process Entry Point
 */

const { app, BrowserWindow, ipcMain, screen, session } = require('electron');
const path = require('node:path');
const { LocalStore } = require('./store');
const { DisplayManager } = require('./display-manager');
const { WindowManager } = require('./window-manager');
const { CaptureManager } = require('./capture-manager');
const { registerIpcHandlers } = require('./ipc/register');

// Enable PipeWire screen capture support on Linux (Ubuntu Wayland)
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-features', 'WebRTCPipeWireCapturer');
}

// Handle Squirrel events on Windows installers
if (process.platform === 'win32') {
  try {
    if (require('electron-squirrel-startup')) {
      app.quit();
    }
  } catch {
    // electron-squirrel-startup optional during dev
  }
}

let store = null;
let displayManager = null;
let windowManager = null;
let captureManager = null;

function applyContentSecurityPolicy() {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob: mediastream:",
    "font-src 'self' data:",
    "connect-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });
}

function bootstrap() {
  const userDataDir = app.getPath('userData');
  store = new LocalStore(userDataDir);
  displayManager = new DisplayManager(screen, store);
  displayManager.init();

  windowManager = new WindowManager(displayManager, store);
  captureManager = new CaptureManager(windowManager);
  captureManager.registerDisplayMediaHandler(session.defaultSession);

  registerIpcHandlers({
    ipcMain,
    store,
    displayManager,
    windowManager,
    captureManager,
  });

  applyContentSecurityPolicy();
  windowManager.createMainWindow();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (windowManager && windowManager.mainWindow) {
      if (windowManager.mainWindow.isMinimized()) {
        windowManager.mainWindow.restore();
      }
      windowManager.mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    bootstrap();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && windowManager) {
        windowManager.createMainWindow();
      }
    });
  });
}

app.on('before-quit', () => {
  if (displayManager) displayManager.dispose();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Prevent unexpected webview creation from any renderer
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
});

// Keep references accessible for smoke testing only if needed
module.exports = { path };
