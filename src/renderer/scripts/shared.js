/**
 * Renderer ES module mirror of shared pure logic.
 * Kept strictly verified against src/shared/* by automated unit tests.
 */

export const FLIP_MODES = Object.freeze({
  NONE: 'none',
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
  BOTH: 'both',
});

export const FLIP_OPTIONS = Object.freeze([
  { id: FLIP_MODES.NONE, label: 'Normal', icon: 'flipNone' },
  { id: FLIP_MODES.HORIZONTAL, label: 'Horizontal', icon: 'flipHorizontal' },
  { id: FLIP_MODES.VERTICAL, label: 'Vertical', icon: 'flipVertical' },
  { id: FLIP_MODES.BOTH, label: 'Both', icon: 'flipBoth' },
]);

export const FONT_OPTIONS = Object.freeze([
  { label: 'System Sans', value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, "Times New Roman", Times, serif' },
  { label: 'Arial / Helvetica', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' },
]);

export const LIMITS = Object.freeze({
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
  MIN_VERTICAL_OFFSET: 10,
  MAX_VERTICAL_OFFSET: 85,
});

export function getFlipTransform(mode) {
  switch (mode) {
    case FLIP_MODES.HORIZONTAL:
      return 'scaleX(-1)';
    case FLIP_MODES.VERTICAL:
      return 'scaleY(-1)';
    case FLIP_MODES.BOTH:
      return 'scale(-1, -1)';
    case FLIP_MODES.NONE:
    default:
      return 'none';
  }
}

export function clampNumber(value, min, max, fallback = min) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function computeNextScrollPosition({
  currentPosition,
  deltaSeconds,
  speedPxPerSec,
  reverse = false,
  maxScroll = 0,
}) {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  const safeCurrent = clampNumber(currentPosition, 0, safeMax, 0);
  const safeDt = clampNumber(deltaSeconds, 0, 0.25, 0);
  const safeSpeed = clampNumber(speedPxPerSec, LIMITS.MIN_SPEED, LIMITS.MAX_SPEED, 60);

  const direction = reverse ? -1 : 1;
  const rawNext = safeCurrent + direction * safeSpeed * safeDt;
  const position = clampNumber(rawNext, 0, safeMax, safeCurrent);

  const reachedEnd = reverse ? position <= 0 && safeCurrent > 0 : position >= safeMax && safeMax > 0;
  return { position, reachedEnd };
}

export function calculateScrollProgress(position, maxScroll) {
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) return 0;
  return clampNumber((position / maxScroll) * 100, 0, 100, 0);
}
