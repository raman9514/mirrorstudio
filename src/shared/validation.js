/**
 * Input validation and sanitization helpers shared by main process and unit tests.
 */

const {
  VALID_FLIP_MODES,
  VALID_THEMES,
  OUTPUT_MODES,
  DEFAULT_TELEPROMPTER_CONFIG,
  DEFAULT_MIRROR_CONFIG,
  DEFAULT_DISPLAY_CONFIG,
  LIMITS,
} = require('./constants');
const { clampNumber } = require('./scroll');

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const VALID_ALIGNS = new Set(['left', 'center', 'right', 'justify']);
const VALID_OUTPUT_MODES = new Set(Object.values(OUTPUT_MODES));
const VALID_OBJECT_FITS = new Set(['contain', 'cover']);

function sanitizeColor(value, fallback) {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function sanitizeString(value, maxLength, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLength);
}

function sanitizeFontFamily(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[;{}<>]/g, '').trim();
  return cleaned.length > 0 && cleaned.length <= 200 ? cleaned : fallback;
}

function validateTeleprompterConfig(input = {}, base = DEFAULT_TELEPROMPTER_CONFIG) {
  const src = input && typeof input === 'object' ? input : {};
  const fallback = { ...DEFAULT_TELEPROMPTER_CONFIG, ...base };
  return {
    fontFamily: sanitizeFontFamily(src.fontFamily, fallback.fontFamily),
    fontSize: Math.round(clampNumber(src.fontSize ?? fallback.fontSize, LIMITS.MIN_FONT_SIZE, LIMITS.MAX_FONT_SIZE, fallback.fontSize)),
    fontWeight: [400, 500, 600, 700, 800].includes(Number(src.fontWeight)) ? Number(src.fontWeight) : fallback.fontWeight,
    textColor: sanitizeColor(src.textColor, fallback.textColor),
    backgroundColor: sanitizeColor(src.backgroundColor, fallback.backgroundColor),
    textAlign: VALID_ALIGNS.has(src.textAlign) ? src.textAlign : fallback.textAlign,
    lineHeight: Number(clampNumber(src.lineHeight ?? fallback.lineHeight, LIMITS.MIN_LINE_HEIGHT, LIMITS.MAX_LINE_HEIGHT, fallback.lineHeight).toFixed(2)),
    letterSpacing: Number(clampNumber(src.letterSpacing ?? fallback.letterSpacing, LIMITS.MIN_LETTER_SPACING, LIMITS.MAX_LETTER_SPACING, fallback.letterSpacing).toFixed(1)),
    contentWidth: Math.round(clampNumber(src.contentWidth ?? fallback.contentWidth, LIMITS.MIN_CONTENT_WIDTH, LIMITS.MAX_CONTENT_WIDTH, fallback.contentWidth)),
    marginX: Math.round(clampNumber(src.marginX ?? fallback.marginX, LIMITS.MIN_MARGIN, LIMITS.MAX_MARGIN, fallback.marginX)),
    marginY: Math.round(clampNumber(src.marginY ?? fallback.marginY, LIMITS.MIN_MARGIN, LIMITS.MAX_MARGIN, fallback.marginY)),
    speed: Math.round(clampNumber(src.speed ?? fallback.speed, LIMITS.MIN_SPEED, LIMITS.MAX_SPEED, fallback.speed)),
    reverse: typeof src.reverse === 'boolean' ? src.reverse : fallback.reverse,
    countdownSeconds: Math.round(clampNumber(src.countdownSeconds ?? fallback.countdownSeconds, 0, LIMITS.MAX_COUNTDOWN, fallback.countdownSeconds)),
    flipMode: VALID_FLIP_MODES.includes(src.flipMode) ? src.flipMode : fallback.flipMode,
    alwaysOnTop: typeof src.alwaysOnTop === 'boolean' ? src.alwaysOnTop : fallback.alwaysOnTop,
    verticalOffset: Math.round(clampNumber(src.verticalOffset ?? fallback.verticalOffset, LIMITS.MIN_VERTICAL_OFFSET, LIMITS.MAX_VERTICAL_OFFSET, fallback.verticalOffset)),
  };
}

function validateMirrorConfig(input = {}, base = DEFAULT_MIRROR_CONFIG) {
  const src = input && typeof input === 'object' ? input : {};
  const fallback = { ...DEFAULT_MIRROR_CONFIG, ...base };
  return {
    flipMode: VALID_FLIP_MODES.includes(src.flipMode) ? src.flipMode : fallback.flipMode,
    objectFit: VALID_OBJECT_FITS.has(src.objectFit) ? src.objectFit : fallback.objectFit,
  };
}

function validateDisplayConfig(input = {}, base = DEFAULT_DISPLAY_CONFIG) {
  const src = input && typeof input === 'object' ? input : {};
  const fallback = { ...DEFAULT_DISPLAY_CONFIG, ...base };
  const parseId = (v, fb) => {
    if (v === null) return null;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
    return fb;
  };
  return {
    defaultDisplayId: src.defaultDisplayId !== undefined ? parseId(src.defaultDisplayId, fallback.defaultDisplayId) : fallback.defaultDisplayId,
    lastSelectedDisplayId: src.lastSelectedDisplayId !== undefined ? parseId(src.lastSelectedDisplayId, fallback.lastSelectedDisplayId) : fallback.lastSelectedDisplayId,
    rememberLastDisplay: typeof src.rememberLastDisplay === 'boolean' ? src.rememberLastDisplay : fallback.rememberLastDisplay,
    defaultFullscreen: typeof src.defaultFullscreen === 'boolean' ? src.defaultFullscreen : fallback.defaultFullscreen,
  };
}

function validateTheme(theme, fallback = 'dark') {
  return VALID_THEMES.includes(theme) ? theme : fallback;
}

function validateOutputMode(mode) {
  return VALID_OUTPUT_MODES.has(mode) ? mode : null;
}

function validateScriptInput(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid script payload.');
  }
  const title = sanitizeString(input.title, LIMITS.MAX_SCRIPT_TITLE_LENGTH, '').trim();
  const content = sanitizeString(input.content, LIMITS.MAX_SCRIPT_LENGTH, '');
  const id = typeof input.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(input.id) ? input.id : null;

  if (!title) {
    throw new Error('Script title cannot be empty.');
  }
  return { id, title, content };
}

function validateDisplayId(displayId) {
  if (typeof displayId === 'number' && Number.isFinite(displayId)) {
    return displayId;
  }
  return null;
}

function validateFlipMode(mode) {
  return VALID_FLIP_MODES.includes(mode) ? mode : null;
}

module.exports = {
  sanitizeColor,
  sanitizeString,
  sanitizeFontFamily,
  validateTeleprompterConfig,
  validateMirrorConfig,
  validateDisplayConfig,
  validateTheme,
  validateOutputMode,
  validateScriptInput,
  validateDisplayId,
  validateFlipMode,
};
