/**
 * Shared IPC channel names. Single source of truth for main process handlers.
 * Note: Because Electron sandboxed preload scripts cannot require local files,
 * src/preload/index.js keeps an exact mirror of these channel strings.
 */

const IPC_CHANNELS = Object.freeze({
  // App & info
  APP_GET_INFO: 'app:get-info',

  // Preferences & storage
  PREFS_GET: 'prefs:get',
  PREFS_UPDATE: 'prefs:update',
  PREFS_RESET: 'prefs:reset',

  // Scripts
  SCRIPTS_LIST: 'scripts:list',
  SCRIPTS_SAVE: 'scripts:save',
  SCRIPTS_DELETE: 'scripts:delete',
  SCRIPTS_RENAME: 'scripts:rename',

  // Recent activity
  ACTIVITY_LIST: 'activity:list',
  ACTIVITY_ADD: 'activity:add',
  ACTIVITY_CLEAR: 'activity:clear',

  // Displays
  DISPLAYS_GET_ALL: 'displays:get-all',
  DISPLAYS_SELECT: 'displays:select',
  DISPLAYS_CHANGED: 'displays:changed',

  // Output window
  OUTPUT_OPEN: 'output:open',
  OUTPUT_CLOSE: 'output:close',
  OUTPUT_GET_STATE: 'output:get-state',
  OUTPUT_SET_FULLSCREEN: 'output:set-fullscreen',
  OUTPUT_SET_ALWAYS_ON_TOP: 'output:set-always-on-top',
  OUTPUT_SET_MODE: 'output:set-mode',
  OUTPUT_STATE_CHANGED: 'output:state-changed',
  OUTPUT_WINDOW_READY: 'output:window-ready',

  // Teleprompter sync (main -> output)
  TELEPROMPTER_SYNC: 'teleprompter:sync',
  TELEPROMPTER_COMMAND: 'teleprompter:command',
  TELEPROMPTER_STATUS: 'teleprompter:status',
  TELEPROMPTER_APPLY_STATE: 'teleprompter:apply-state',
  TELEPROMPTER_APPLY_COMMAND: 'teleprompter:apply-command',
  TELEPROMPTER_STATUS_EVENT: 'teleprompter:status-event',

  // Screen mirroring & permissions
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

  // Permissions
  PERMISSIONS_GET_STATUS: 'permissions:get-status',
  PERMISSIONS_OPEN_SETTINGS: 'permissions:open-settings',

  // Navigation shortcut from main / output
  MAIN_SET_FULLSCREEN: 'main:set-fullscreen',
  OUTPUT_EXIT_FULLSCREEN: 'output:exit-fullscreen',
});

module.exports = { IPC_CHANNELS };
