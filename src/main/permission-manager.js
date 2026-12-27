/**
 * Cross-platform Screen Recording Permission Manager.
 */

const { systemPreferences, shell } = require('electron');

function getScreenPermissionStatus() {
  const platform = process.platform;

  if (platform === 'darwin') {
    try {
      const status = systemPreferences.getMediaAccessStatus('screen');
      return {
        platform,
        status, // 'not-determined' | 'granted' | 'denied' | 'restricted' | 'unknown'
        granted: status === 'granted',
        canOpenSettings: true,
        message:
          status === 'granted'
            ? 'Screen Recording permission is granted.'
            : 'Screen Recording permission is required to capture displays or windows on macOS. Open System Settings > Privacy & Security > Screen Recording and enable Mirror Studio.',
      };
    } catch (err) {
      return {
        platform,
        status: 'unknown',
        granted: false,
        canOpenSettings: true,
        message: `Unable to determine macOS Screen Recording permission: ${err.message}`,
      };
    }
  }

  if (platform === 'win32') {
    return {
      platform,
      status: 'granted',
      granted: true,
      canOpenSettings: false,
      message: 'Screen capture is managed directly by Windows. No separate permission toggle is required.',
    };
  }

  return {
    platform,
    status: 'unknown',
    granted: true,
    canOpenSettings: false,
    message:
      'On Linux, screen capture uses your desktop portal (Wayland/PipeWire or X11). If prompted by your system, grant access to the selected screen or window.',
  };
}

async function openScreenPermissionSettings() {
  if (process.platform === 'darwin') {
    await shell.openExternal(
      'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture'
    );
    return { opened: true };
  }
  return {
    opened: false,
    message: 'System permission settings shortcut is only available on macOS.',
  };
}

module.exports = {
  getScreenPermissionStatus,
  openScreenPermissionSettings,
};
