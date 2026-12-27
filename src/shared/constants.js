/**
 * Shared constants for Mirror Studio.
 * CommonJS module used by Electron main process and unit tests.
 */

const APP_NAME = 'Mirror Studio';
const APP_VERSION = '1.0.0';

const FLIP_MODES = Object.freeze({
  NONE: 'none',
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
  BOTH: 'both',
});

const VALID_FLIP_MODES = Object.freeze(Object.values(FLIP_MODES));

const OUTPUT_MODES = Object.freeze({
  IDLE: 'idle',
  TELEPROMPTER: 'teleprompter',
  MIRROR: 'mirror',
});

const THEMES = Object.freeze({
  DARK: 'dark',
  LIGHT: 'light',
});

const VALID_THEMES = Object.freeze(Object.values(THEMES));

const DEFAULT_SHORTCUTS = Object.freeze({
  playPause: 'Space',
  speedUp: 'ArrowUp',
  speedDown: 'ArrowDown',
  exitFullscreen: 'Escape',
  saveScript: 'Mod+S',
  newScript: 'Mod+N',
});

const DEFAULT_TELEPROMPTER_CONFIG = Object.freeze({
  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: 48,
  fontWeight: 600,
  textColor: '#FFFFFF',
  backgroundColor: '#000000',
  textAlign: 'center',
  lineHeight: 1.45,
  letterSpacing: 0,
  contentWidth: 80,
  marginX: 48,
  marginY: 48,
  speed: 60,
  reverse: false,
  countdownSeconds: 3,
  flipMode: FLIP_MODES.NONE,
  alwaysOnTop: false,
  verticalOffset: 35,
});

const DEFAULT_MIRROR_CONFIG = Object.freeze({
  flipMode: FLIP_MODES.NONE,
  objectFit: 'contain',
});

const DEFAULT_DISPLAY_CONFIG = Object.freeze({
  defaultDisplayId: null,
  lastSelectedDisplayId: null,
  rememberLastDisplay: true,
  defaultFullscreen: true,
});

const DEFAULT_PREFERENCES = Object.freeze({
  theme: THEMES.DARK,
  display: DEFAULT_DISPLAY_CONFIG,
  teleprompter: DEFAULT_TELEPROMPTER_CONFIG,
  mirror: DEFAULT_MIRROR_CONFIG,
  shortcuts: DEFAULT_SHORTCUTS,
});

const LIMITS = Object.freeze({
  MIN_FONT_SIZE: 16,
  MAX_FONT_SIZE: 160,
  MIN_SPEED: 10,
  MAX_SPEED: 400,
  MIN_LINE_HEIGHT: 1.0,
  MAX_LINE_HEIGHT: 2.5,
  MIN_LETTER_SPACING: -2,
  MAX_LETTER_SPACING: 12,
  MIN_CONTENT_WIDTH: 30,
  MAX_CONTENT_WIDTH: 100,
  MIN_MARGIN: 0,
  MAX_MARGIN: 200,
  MAX_COUNTDOWN: 10,
  MAX_RECENT_ACTIVITY: 25,
  MAX_SCRIPT_LENGTH: 500000,
  MAX_SCRIPT_TITLE_LENGTH: 120,
  MIN_VERTICAL_OFFSET: 10,
  MAX_VERTICAL_OFFSET: 85,
});

const SAMPLE_SCRIPT = {
  title: 'Welcome to Mirror Studio',
  content: `Welcome to Mirror Studio.

This is a sample teleprompter script designed to help you get started right away. You can edit, rename, or delete this script at any time, or create a new one from the script panel.

Press Space or click Play to start smooth automatic scrolling. Use the Up and Down arrow keys to fine-tune the scrolling speed in pixels per second while you read.

Open the output window on a connected monitor or projector and toggle fullscreen mode for a completely distraction-free presentation.

When using a physical beamsplitter teleprompter rig, switch the flip mode to Horizontal Mirror, Vertical Flip, or Combined Flip so your reflection reads clearly.`,
};

module.exports = {
  APP_NAME,
  APP_VERSION,
  FLIP_MODES,
  VALID_FLIP_MODES,
  OUTPUT_MODES,
  THEMES,
  VALID_THEMES,
  DEFAULT_SHORTCUTS,
  DEFAULT_TELEPROMPTER_CONFIG,
  DEFAULT_MIRROR_CONFIG,
  DEFAULT_DISPLAY_CONFIG,
  DEFAULT_PREFERENCES,
  LIMITS,
  SAMPLE_SCRIPT,
};
