/**
 * Window Manager for Mirror Studio.
 * Owns the main dashboard window and the dedicated output window.
 */

const { BrowserWindow } = require('electron');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { OUTPUT_MODES } = require('../shared/constants');
const { IPC_CHANNELS } = require('../shared/events');

class WindowManager extends EventEmitter {
  /**
   * @param {import('./display-manager').DisplayManager} displayManager
   * @param {import('./store').LocalStore} store
   */
  constructor(displayManager, store) {
    super();
    this.displayManager = displayManager;
    this.store = store;
    this.mainWindow = null;
    this.outputWindow = null;
    this.outputReady = false;
    this.currentMode = OUTPUT_MODES.IDLE;
    this.outputDisplayId = null;
    this.outputAlwaysOnTop = false;
    this.pendingTeleprompterState = null;
    this.pendingCaptureStart = null;
  }

  _getPreloadPath() {
    return path.join(__dirname, '..', 'preload', 'index.js');
  }

  _getIconPath() {
    const ext = process.platform === 'linux' ? 'icon.png' : 'icon.svg';
    return path.join(__dirname, '..', '..', 'assets', 'icons', ext);
  }

  _attachSecurityGuards(win, allowedFilePath) {
    const allowedNormalized = path.resolve(allowedFilePath);

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

    win.webContents.on('will-navigate', (event, navigationUrl) => {
      try {
        const parsed = new URL(navigationUrl);
        if (parsed.protocol !== 'file:') {
          event.preventDefault();
          return;
        }
        const targetPath = path.resolve(decodeURIComponent(parsed.pathname));
        // On Windows pathname can start with /C:/...
        const safeTarget = process.platform === 'win32' && targetPath.startsWith('\\')
          ? targetPath.slice(1)
          : targetPath;
        if (safeTarget !== allowedNormalized) {
          event.preventDefault();
        }
      } catch {
        event.preventDefault();
      }
    });
  }

  createMainWindow() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.focus();
      return this.mainWindow;
    }

    const indexPath = path.join(__dirname, '..', 'renderer', 'index.html');
    const prefs = this.store.getPreferences();

    this.mainWindow = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 960,
      minHeight: 640,
      show: false,
      title: 'Mirror Studio',
      backgroundColor: prefs.theme === 'light' ? '#F7F8FA' : '#111318',
      autoHideMenuBar: true,
      icon: this._getIconPath(),
      webPreferences: {
        preload: this._getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
      },
    });

    this._attachSecurityGuards(this.mainWindow, indexPath);
    this.mainWindow.loadFile(indexPath);

    this.mainWindow.once('ready-to-show', () => {
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.show();
      }
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
      this.closeOutputWindow();
    });

    return this.mainWindow;
  }

  openOutputWindow({ displayId = null, fullscreen = null, mode = null, alwaysOnTop = null } = {}) {
    const targetDisplay =
      displayId !== null
        ? this.displayManager.getDisplayById(displayId) || this.displayManager.getSelectedDisplay()
        : this.displayManager.getSelectedDisplay();

    if (!targetDisplay) {
      throw new Error('No display is currently available for output.');
    }

    const prefs = this.store.getPreferences();
    const shouldFullscreen =
      typeof fullscreen === 'boolean' ? fullscreen : prefs.display.defaultFullscreen;
    const shouldTop =
      typeof alwaysOnTop === 'boolean' ? alwaysOnTop : this.outputAlwaysOnTop;

    if (mode) {
      this.currentMode = mode;
    }

    this.outputDisplayId = targetDisplay.id;
    this.outputAlwaysOnTop = shouldTop;

    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this._moveWindowToDisplay(this.outputWindow, targetDisplay, shouldFullscreen);
      this.outputWindow.setAlwaysOnTop(shouldTop, 'screen-saver');
      if (!this.outputWindow.isVisible()) {
        this.outputWindow.show();
      }
      this.outputWindow.focus();
      this._emitOutputState();
      return this.getOutputState();
    }

    const outputPath = path.join(__dirname, '..', 'renderer', 'output', 'output.html');
    const bounds = targetDisplay.bounds;

    this.outputReady = false;
    this.outputWindow = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      show: false,
      title: 'Mirror Studio Output',
      frame: !shouldFullscreen,
      fullscreen: false,
      autoHideMenuBar: true,
      backgroundColor: '#000000',
      alwaysOnTop: shouldTop,
      icon: this._getIconPath(),
      webPreferences: {
        preload: this._getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
        backgroundThrottling: false,
      },
    });

    this._attachSecurityGuards(this.outputWindow, outputPath);
    this.outputWindow.loadFile(outputPath);

    this.outputWindow.once('ready-to-show', () => {
      if (!this.outputWindow || this.outputWindow.isDestroyed()) return;
      this.outputWindow.setBounds(targetDisplay.bounds);
      this.outputWindow.show();
      if (shouldFullscreen) {
        this.outputWindow.setFullScreen(true);
      }
      this._emitOutputState();
    });

    this.outputWindow.on('enter-full-screen', () => this._emitOutputState());
    this.outputWindow.on('leave-full-screen', () => this._emitOutputState());
    this.outputWindow.on('resize', () => this._emitOutputState());

    this.outputWindow.on('closed', () => {
      this.outputWindow = null;
      this.outputReady = false;
      this.emit('output-closed');
      this._emitOutputState();
    });

    return this.getOutputState();
  }

  _moveWindowToDisplay(win, display, shouldFullscreen) {
    const wasFull = win.isFullScreen();
    if (wasFull) {
      win.setFullScreen(false);
    }
    win.setBounds(display.bounds);
    if (shouldFullscreen) {
      win.setFullScreen(true);
    }
  }

  handleDisplayChange(snapshot) {
    if (!this.outputWindow || this.outputWindow.isDestroyed()) return;

    if (snapshot.reason === 'disconnected' && snapshot.disconnectedDisplayId === this.outputDisplayId) {
      const fallback = this.displayManager.getSelectedDisplay();
      if (fallback) {
        this.outputDisplayId = fallback.id;
        this._moveWindowToDisplay(this.outputWindow, fallback, false);
        this.outputWindow.show();
      } else {
        this.closeOutputWindow();
      }
      this._emitOutputState();
      return;
    }

    const current = this.displayManager.getDisplayById(this.outputDisplayId);
    if (current && !this.outputWindow.isFullScreen()) {
      this.outputWindow.setBounds(current.bounds);
    }
    this._emitOutputState();
  }

  markOutputReady() {
    this.outputReady = true;
    this.sendToOutput(IPC_CHANNELS.OUTPUT_STATE_CHANGED, this.getOutputState());
    if (this.pendingTeleprompterState) {
      this.sendToOutput(IPC_CHANNELS.TELEPROMPTER_APPLY_STATE, this.pendingTeleprompterState);
    }
    if (this.pendingCaptureStart) {
      this.sendToOutput(IPC_CHANNELS.CAPTURE_APPLY_START, this.pendingCaptureStart);
      this.pendingCaptureStart = null;
    }
  }

  closeOutputWindow() {
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.close();
    }
    this.outputWindow = null;
    this.outputReady = false;
    this.currentMode = OUTPUT_MODES.IDLE;
    this._emitOutputState();
  }

  setOutputFullscreen(flag) {
    if (!this.outputWindow || this.outputWindow.isDestroyed()) {
      return this.getOutputState();
    }
    const desired = Boolean(flag);
    this.outputWindow.setFullScreen(desired);
    this._emitOutputState();
    return this.getOutputState();
  }

  setOutputAlwaysOnTop(flag) {
    this.outputAlwaysOnTop = Boolean(flag);
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.setAlwaysOnTop(this.outputAlwaysOnTop, 'screen-saver');
    }
    this._emitOutputState();
    return this.getOutputState();
  }

  setOutputMode(mode) {
    this.currentMode = mode;
    this.sendToOutput(IPC_CHANNELS.OUTPUT_STATE_CHANGED, this.getOutputState());
    this._emitOutputState();
    return this.getOutputState();
  }

  getOutputState() {
    const isOpen = Boolean(this.outputWindow && !this.outputWindow.isDestroyed());
    const display = this.outputDisplayId ? this.displayManager.getDisplayById(this.outputDisplayId) : null;
    return {
      isOpen,
      isFullscreen: isOpen ? this.outputWindow.isFullScreen() : false,
      alwaysOnTop: isOpen ? this.outputWindow.isAlwaysOnTop() : this.outputAlwaysOnTop,
      mode: this.currentMode,
      displayId: display ? display.id : this.outputDisplayId,
      displayName: display ? display.name : null,
      resolution: display ? display.resolution : null,
    };
  }

  getExcludedMediaSourceIds() {
    const ids = [];
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      try {
        const id = this.outputWindow.getMediaSourceId();
        if (id) ids.push(id);
      } catch {
        // Ignore if unavailable on platform
      }
    }
    return ids;
  }

  sendToMain(channel, payload) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, payload);
    }
  }

  sendToOutput(channel, payload) {
    if (this.outputWindow && !this.outputWindow.isDestroyed()) {
      this.outputWindow.webContents.send(channel, payload);
    }
  }

  _emitOutputState() {
    const state = this.getOutputState();
    this.sendToMain(IPC_CHANNELS.OUTPUT_STATE_CHANGED, state);
    if (this.outputReady) {
      this.sendToOutput(IPC_CHANNELS.OUTPUT_STATE_CHANGED, state);
    }
  }
}

module.exports = { WindowManager };
