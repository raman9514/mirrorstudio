/**
 * Mirror Studio — Secure Preload Script
 * Runs with contextIsolation: true, nodeIntegration: false, sandbox: true.
 * Exposes only narrowly scoped IPC functions via contextBridge.
 */

const { contextBridge, ipcRenderer } = require('electron');

// Must match src/shared/events.js (sandboxed preload cannot require local files).
const CHANNELS = Object.freeze({
  APP_GET_INFO: 'app:get-info',

  PREFS_GET: 'prefs:get',
  PREFS_UPDATE: 'prefs:update',
  PREFS_RESET: 'prefs:reset',

  SCRIPTS_LIST: 'scripts:list',
  SCRIPTS_SAVE: 'scripts:save',
  SCRIPTS_DELETE: 'scripts:delete',
  SCRIPTS_RENAME: 'scripts:rename',

  ACTIVITY_LIST: 'activity:list',
  ACTIVITY_ADD: 'activity:add',
  ACTIVITY_CLEAR: 'activity:clear',

  DISPLAYS_GET_ALL: 'displays:get-all',
  DISPLAYS_SELECT: 'displays:select',
  DISPLAYS_CHANGED: 'displays:changed',

  OUTPUT_OPEN: 'output:open',
  OUTPUT_CLOSE: 'output:close',
  OUTPUT_GET_STATE: 'output:get-state',
  OUTPUT_SET_FULLSCREEN: 'output:set-fullscreen',
  OUTPUT_SET_ALWAYS_ON_TOP: 'output:set-always-on-top',
  OUTPUT_SET_MODE: 'output:set-mode',
  OUTPUT_STATE_CHANGED: 'output:state-changed',
  OUTPUT_WINDOW_READY: 'output:window-ready',
  OUTPUT_EXIT_FULLSCREEN: 'output:exit-fullscreen',

  TELEPROMPTER_SYNC: 'teleprompter:sync',
  TELEPROMPTER_COMMAND: 'teleprompter:command',
  TELEPROMPTER_STATUS: 'teleprompter:status',
  TELEPROMPTER_APPLY_STATE: 'teleprompter:apply-state',
  TELEPROMPTER_APPLY_COMMAND: 'teleprompter:apply-command',
  TELEPROMPTER_STATUS_EVENT: 'teleprompter:status-event',

  CAPTURE_GET_SOURCES: 'capture:get-sources',
  CAPTURE_SELECT_SOURCE: 'capture:select-source',
  CAPTURE_START: 'capture:start',
  CAPTURE_STOP: 'capture:stop',
  CAPTURE_PAUSE: 'capture:pause',
  CAPTURE_SET_FLIP: 'capture:set-flip',
  CAPTURE_STATUS: 'capture:status',
  CAPTURE_APPLY_START: 'capture:apply-start',
  CAPTURE_APPLY_STOP: 'capture:apply-stop',
  CAPTURE_APPLY_PAUSE: 'capture:apply-pause',
  CAPTURE_APPLY_FLIP: 'capture:apply-flip',
  CAPTURE_STATUS_EVENT: 'capture:status-event',

  PERMISSIONS_GET_STATUS: 'permissions:get-status',
  PERMISSIONS_OPEN_SETTINGS: 'permissions:open-settings',
});

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('mirrorStudio', {
  app: {
    getInfo: () => ipcRenderer.invoke(CHANNELS.APP_GET_INFO),
  },
  prefs: {
    get: () => ipcRenderer.invoke(CHANNELS.PREFS_GET),
    update: (patch) => ipcRenderer.invoke(CHANNELS.PREFS_UPDATE, patch),
    reset: () => ipcRenderer.invoke(CHANNELS.PREFS_RESET),
  },
  scripts: {
    list: () => ipcRenderer.invoke(CHANNELS.SCRIPTS_LIST),
    save: (script) => ipcRenderer.invoke(CHANNELS.SCRIPTS_SAVE, script),
    rename: (id, title) => ipcRenderer.invoke(CHANNELS.SCRIPTS_RENAME, { id, title }),
    delete: (id) => ipcRenderer.invoke(CHANNELS.SCRIPTS_DELETE, id),
  },
  activity: {
    list: () => ipcRenderer.invoke(CHANNELS.ACTIVITY_LIST),
    add: (entry) => ipcRenderer.invoke(CHANNELS.ACTIVITY_ADD, entry),
    clear: () => ipcRenderer.invoke(CHANNELS.ACTIVITY_CLEAR),
  },
  displays: {
    getAll: () => ipcRenderer.invoke(CHANNELS.DISPLAYS_GET_ALL),
    select: (displayId) => ipcRenderer.invoke(CHANNELS.DISPLAYS_SELECT, displayId),
    onChanged: (cb) => subscribe(CHANNELS.DISPLAYS_CHANGED, cb),
  },
  output: {
    open: (options) => ipcRenderer.invoke(CHANNELS.OUTPUT_OPEN, options),
    close: () => ipcRenderer.invoke(CHANNELS.OUTPUT_CLOSE),
    getState: () => ipcRenderer.invoke(CHANNELS.OUTPUT_GET_STATE),
    setFullscreen: (flag) => ipcRenderer.invoke(CHANNELS.OUTPUT_SET_FULLSCREEN, Boolean(flag)),
    setAlwaysOnTop: (flag) => ipcRenderer.invoke(CHANNELS.OUTPUT_SET_ALWAYS_ON_TOP, Boolean(flag)),
    setMode: (mode) => ipcRenderer.invoke(CHANNELS.OUTPUT_SET_MODE, mode),
    ready: () => ipcRenderer.send(CHANNELS.OUTPUT_WINDOW_READY),
    exitFullscreen: () => ipcRenderer.send(CHANNELS.OUTPUT_EXIT_FULLSCREEN),
    onStateChanged: (cb) => subscribe(CHANNELS.OUTPUT_STATE_CHANGED, cb),
  },
  teleprompter: {
    sync: (state) => ipcRenderer.send(CHANNELS.TELEPROMPTER_SYNC, state),
    sendCommand: (command, value) => ipcRenderer.send(CHANNELS.TELEPROMPTER_COMMAND, { command, value }),
    reportStatus: (status) => ipcRenderer.send(CHANNELS.TELEPROMPTER_STATUS, status),
    onApplyState: (cb) => subscribe(CHANNELS.TELEPROMPTER_APPLY_STATE, cb),
    onApplyCommand: (cb) => subscribe(CHANNELS.TELEPROMPTER_APPLY_COMMAND, cb),
    onStatus: (cb) => subscribe(CHANNELS.TELEPROMPTER_STATUS_EVENT, cb),
  },
  capture: {
    getSources: () => ipcRenderer.invoke(CHANNELS.CAPTURE_GET_SOURCES),
    selectSource: (sourceId) => ipcRenderer.invoke(CHANNELS.CAPTURE_SELECT_SOURCE, sourceId),
    start: (options) => ipcRenderer.invoke(CHANNELS.CAPTURE_START, options),
    stop: () => ipcRenderer.invoke(CHANNELS.CAPTURE_STOP),
    pause: (paused) => ipcRenderer.invoke(CHANNELS.CAPTURE_PAUSE, Boolean(paused)),
    setFlip: (flipMode) => ipcRenderer.invoke(CHANNELS.CAPTURE_SET_FLIP, flipMode),
    reportStatus: (status) => ipcRenderer.send(CHANNELS.CAPTURE_STATUS, status),
    onApplyStart: (cb) => subscribe(CHANNELS.CAPTURE_APPLY_START, cb),
    onApplyStop: (cb) => subscribe(CHANNELS.CAPTURE_APPLY_STOP, cb),
    onApplyPause: (cb) => subscribe(CHANNELS.CAPTURE_APPLY_PAUSE, cb),
    onApplyFlip: (cb) => subscribe(CHANNELS.CAPTURE_APPLY_FLIP, cb),
    onStatus: (cb) => subscribe(CHANNELS.CAPTURE_STATUS_EVENT, cb),
  },
  permissions: {
    getStatus: () => ipcRenderer.invoke(CHANNELS.PERMISSIONS_GET_STATUS),
    openSettings: () => ipcRenderer.invoke(CHANNELS.PERMISSIONS_OPEN_SETTINGS),
  },
});
