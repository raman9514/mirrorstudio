/**
 * Registers all narrowly scoped IPC handlers for Mirror Studio.
 * Every handler validates its inputs before mutating state or calling privileged APIs.
 */

const { app } = require('electron');
const { IPC_CHANNELS } = require('../../shared/events');
const { APP_NAME, APP_VERSION, OUTPUT_MODES } = require('../../shared/constants');
const {
  validateDisplayId,
  validateFlipMode,
  validateOutputMode,
  validateTeleprompterConfig,
  sanitizeString,
} = require('../../shared/validation');
const {
  getScreenPermissionStatus,
  openScreenPermissionSettings,
} = require('../permission-manager');

function registerIpcHandlers({ ipcMain, store, displayManager, windowManager, captureManager }) {
  // App metadata
  ipcMain.handle(IPC_CHANNELS.APP_GET_INFO, () => ({
    name: APP_NAME,
    version: APP_VERSION,
    platform: process.platform,
    arch: process.arch,
    electronVersion: process.versions.electron,
    nodeVersion: process.versions.node,
  }));

  // Preferences
  ipcMain.handle(IPC_CHANNELS.PREFS_GET, () => store.getPreferences());
  ipcMain.handle(IPC_CHANNELS.PREFS_UPDATE, (_event, patch) => {
    return store.updatePreferences(patch);
  });
  ipcMain.handle(IPC_CHANNELS.PREFS_RESET, () => {
    return store.resetPreferences();
  });

  // Scripts
  ipcMain.handle(IPC_CHANNELS.SCRIPTS_LIST, () => store.listScripts());
  ipcMain.handle(IPC_CHANNELS.SCRIPTS_SAVE, (_event, payload) => {
    const saved = store.saveScript(payload);
    store.addActivity({
      type: 'script',
      title: `Saved script "${saved.title}"`,
      detail: `${saved.content.split(/\s+/).filter(Boolean).length} words`,
    });
    return saved;
  });
  ipcMain.handle(IPC_CHANNELS.SCRIPTS_RENAME, (_event, payload) => {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid rename payload.');
    }
    return store.renameScript(payload.id, payload.title);
  });
  ipcMain.handle(IPC_CHANNELS.SCRIPTS_DELETE, (_event, id) => {
    return store.deleteScript(id);
  });

  // Activity
  ipcMain.handle(IPC_CHANNELS.ACTIVITY_LIST, () => store.listActivity());
  ipcMain.handle(IPC_CHANNELS.ACTIVITY_ADD, (_event, entry) => store.addActivity(entry));
  ipcMain.handle(IPC_CHANNELS.ACTIVITY_CLEAR, () => store.clearActivity());

  // Displays
  ipcMain.handle(IPC_CHANNELS.DISPLAYS_GET_ALL, () => displayManager.getSnapshot('query'));
  ipcMain.handle(IPC_CHANNELS.DISPLAYS_SELECT, (_event, displayId) => {
    const validId = validateDisplayId(displayId);
    if (validId === null) {
      throw new Error('Invalid display ID.');
    }
    const display = displayManager.selectDisplay(validId);
    if (windowManager.getOutputState().isOpen) {
      windowManager.openOutputWindow({
        displayId: display.id,
        fullscreen: windowManager.getOutputState().isFullscreen,
      });
    }
    return display;
  });

  // Output window
  ipcMain.handle(IPC_CHANNELS.OUTPUT_GET_STATE, () => windowManager.getOutputState());
  ipcMain.handle(IPC_CHANNELS.OUTPUT_OPEN, (_event, options = {}) => {
    const safeOpts = options && typeof options === 'object' ? options : {};
    const displayId = safeOpts.displayId !== undefined ? validateDisplayId(safeOpts.displayId) : null;
    const fullscreen = typeof safeOpts.fullscreen === 'boolean' ? safeOpts.fullscreen : null;
    const mode = validateOutputMode(safeOpts.mode);
    const alwaysOnTop = typeof safeOpts.alwaysOnTop === 'boolean' ? safeOpts.alwaysOnTop : null;
    return windowManager.openOutputWindow({ displayId, fullscreen, mode, alwaysOnTop });
  });
  ipcMain.handle(IPC_CHANNELS.OUTPUT_CLOSE, () => {
    captureManager.setCapturingState({ active: false, paused: false, source: null });
    windowManager.closeOutputWindow();
    windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, captureManager.getStatus());
    return windowManager.getOutputState();
  });
  ipcMain.handle(IPC_CHANNELS.OUTPUT_SET_FULLSCREEN, (_event, flag) => {
    return windowManager.setOutputFullscreen(Boolean(flag));
  });
  ipcMain.handle(IPC_CHANNELS.OUTPUT_SET_ALWAYS_ON_TOP, (_event, flag) => {
    return windowManager.setOutputAlwaysOnTop(Boolean(flag));
  });
  ipcMain.handle(IPC_CHANNELS.OUTPUT_SET_MODE, (_event, mode) => {
    const validMode = validateOutputMode(mode);
    if (!validMode) {
      throw new Error('Invalid output mode.');
    }
    return windowManager.setOutputMode(validMode);
  });

  ipcMain.on(IPC_CHANNELS.OUTPUT_WINDOW_READY, () => {
    windowManager.markOutputReady();
  });

  ipcMain.on(IPC_CHANNELS.OUTPUT_EXIT_FULLSCREEN, () => {
    windowManager.setOutputFullscreen(false);
  });

  // Teleprompter synchronization
  ipcMain.on(IPC_CHANNELS.TELEPROMPTER_SYNC, (_event, payload) => {
    if (!payload || typeof payload !== 'object') return;
    const sanitized = {
      scriptId: typeof payload.scriptId === 'string' ? payload.scriptId.slice(0, 64) : null,
      title: sanitizeString(payload.title, 120, ''),
      content: sanitizeString(payload.content, 500000, ''),
      config: validateTeleprompterConfig(payload.config, store.getPreferences().teleprompter),
    };
    windowManager.pendingTeleprompterState = sanitized;
    windowManager.sendToOutput(IPC_CHANNELS.TELEPROMPTER_APPLY_STATE, sanitized);
  });

  ipcMain.on(IPC_CHANNELS.TELEPROMPTER_COMMAND, (_event, payload) => {
    if (!payload || typeof payload !== 'object') return;
    const allowed = new Set(['play', 'pause', 'reset', 'toggle', 'setSpeed', 'setFlip', 'setReverse']);
    if (!allowed.has(payload.command)) return;
    windowManager.sendToOutput(IPC_CHANNELS.TELEPROMPTER_APPLY_COMMAND, {
      command: payload.command,
      value: payload.value,
    });
  });

  ipcMain.on(IPC_CHANNELS.TELEPROMPTER_STATUS, (_event, status) => {
    if (!status || typeof status !== 'object') return;
    windowManager.sendToMain(IPC_CHANNELS.TELEPROMPTER_STATUS_EVENT, {
      playing: Boolean(status.playing),
      countingDown: Boolean(status.countingDown),
      countdown: Number(status.countdown) || 0,
      progress: Number(status.progress) || 0,
      position: Number(status.position) || 0,
      maxScroll: Number(status.maxScroll) || 0,
    });
  });

  // Screen capture & mirroring
  ipcMain.handle(IPC_CHANNELS.CAPTURE_GET_SOURCES, async () => {
    return captureManager.getSources();
  });

  ipcMain.handle(IPC_CHANNELS.CAPTURE_SELECT_SOURCE, (_event, sourceId) => {
    return captureManager.selectSource(sourceId);
  });

  ipcMain.handle(IPC_CHANNELS.CAPTURE_START, (_event, payload = {}) => {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid capture start payload.');
    }
    const sourceId = sanitizeString(payload.sourceId, 256, '').trim();
    const sourceName = sanitizeString(payload.sourceName, 200, 'Selected Source').trim();
    const sourceType = payload.sourceType === 'window' ? 'window' : 'screen';
    const flipMode = validateFlipMode(payload.flipMode) || store.getPreferences().mirror.flipMode;
    const objectFit = payload.objectFit === 'cover' ? 'cover' : 'contain';
    const displayId = payload.displayId !== undefined ? validateDisplayId(payload.displayId) : null;
    const fullscreen = typeof payload.fullscreen === 'boolean' ? payload.fullscreen : null;

    if (!sourceId) {
      throw new Error('Please select a capture source before starting mirroring.');
    }

    captureManager.selectSource(sourceId);

    const startMsg = { sourceId, sourceName, sourceType, flipMode, objectFit };
    windowManager.pendingCaptureStart = startMsg;
    windowManager.openOutputWindow({
      displayId,
      fullscreen,
      mode: OUTPUT_MODES.MIRROR,
    });

    if (windowManager.outputReady) {
      windowManager.sendToOutput(IPC_CHANNELS.CAPTURE_APPLY_START, startMsg);
      windowManager.pendingCaptureStart = null;
    }

    captureManager.setCapturingState({
      active: true,
      paused: false,
      source: { id: sourceId, name: sourceName, type: sourceType },
    });

    store.addActivity({
      type: 'mirror',
      title: `Started mirroring "${sourceName}"`,
      detail: `${sourceType === 'window' ? 'Window' : 'Display'} • Flip: ${flipMode}`,
    });

    const status = captureManager.getStatus();
    windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, status);
    return status;
  });

  ipcMain.handle(IPC_CHANNELS.CAPTURE_STOP, () => {
    windowManager.pendingCaptureStart = null;
    windowManager.sendToOutput(IPC_CHANNELS.CAPTURE_APPLY_STOP, {});
    captureManager.setCapturingState({ active: false, paused: false, source: null });
    if (windowManager.getOutputState().mode === OUTPUT_MODES.MIRROR) {
      windowManager.setOutputMode(OUTPUT_MODES.IDLE);
    }
    const status = captureManager.getStatus();
    windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, status);
    return status;
  });

  ipcMain.handle(IPC_CHANNELS.CAPTURE_PAUSE, (_event, paused) => {
    const isPaused = Boolean(paused);
    windowManager.sendToOutput(IPC_CHANNELS.CAPTURE_APPLY_PAUSE, { paused: isPaused });
    captureManager.setCapturingState({ active: captureManager.isCapturing, paused: isPaused });
    const status = captureManager.getStatus();
    windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, status);
    return status;
  });

  ipcMain.handle(IPC_CHANNELS.CAPTURE_SET_FLIP, (_event, flipMode) => {
    const valid = validateFlipMode(flipMode);
    if (!valid) throw new Error('Invalid flip mode.');
    store.updatePreferences({ mirror: { flipMode: valid } });
    windowManager.sendToOutput(IPC_CHANNELS.CAPTURE_APPLY_FLIP, { flipMode: valid });
    return { flipMode: valid };
  });

  ipcMain.on(IPC_CHANNELS.CAPTURE_STATUS, (_event, payload) => {
    if (!payload || typeof payload !== 'object') return;
    if (typeof payload.active === 'boolean') {
      captureManager.setCapturingState({
        active: payload.active,
        paused: Boolean(payload.paused),
      });
    }
    windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, {
      ...captureManager.getStatus(),
      error: typeof payload.error === 'string' ? payload.error.slice(0, 500) : null,
    });
  });

  // Permissions
  ipcMain.handle(IPC_CHANNELS.PERMISSIONS_GET_STATUS, () => getScreenPermissionStatus());
  ipcMain.handle(IPC_CHANNELS.PERMISSIONS_OPEN_SETTINGS, async () => {
    return openScreenPermissionSettings();
  });

  // Display changes -> forward to both windows
  displayManager.on('changed', (snapshot) => {
    windowManager.handleDisplayChange(snapshot);
    windowManager.sendToMain(IPC_CHANNELS.DISPLAYS_CHANGED, snapshot);
    windowManager.sendToOutput(IPC_CHANNELS.DISPLAYS_CHANGED, snapshot);
  });

  // Output closed -> stop capture state cleanly
  windowManager.on('output-closed', () => {
    if (captureManager.isCapturing) {
      captureManager.setCapturingState({ active: false, paused: false, source: null });
      windowManager.sendToMain(IPC_CHANNELS.CAPTURE_STATUS_EVENT, captureManager.getStatus());
    }
  });

  // Log session start on startup
  if (app && typeof app.isReady === 'function') {
    store.addActivity({
      type: 'session',
      title: 'Mirror Studio session started',
      detail: `${process.platform} (${process.arch})`,
    });
  }
}

module.exports = { registerIpcHandlers };
