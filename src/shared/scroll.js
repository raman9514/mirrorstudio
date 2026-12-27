/**
 * Pure scrolling calculation utilities for the Teleprompter engine.
 */

const { LIMITS } = require('./constants');

function clampNumber(value, min, max, fallback = min) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Compute next scroll offset given elapsed delta time in seconds.
 * @param {object} params
 * @param {number} params.currentPosition - Current scroll offset in px
 * @param {number} params.deltaSeconds - Elapsed seconds since last frame
 * @param {number} params.speedPxPerSec - Speed in px/s
 * @param {boolean} params.reverse - Scroll upward when true
 * @param {number} params.maxScroll - Maximum scrollable height in px
 * @returns {{ position: number, reachedEnd: boolean }}
 */
function computeNextScrollPosition({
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

/**
 * Calculate scroll progress percentage (0 - 100).
 */
function calculateScrollProgress(position, maxScroll) {
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) return 0;
  return clampNumber((position / maxScroll) * 100, 0, 100, 0);
}

/**
 * Estimate reading/scroll duration in seconds.
 */
function estimateScrollDuration(maxScroll, speedPxPerSec) {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  const safeSpeed = clampNumber(speedPxPerSec, LIMITS.MIN_SPEED, LIMITS.MAX_SPEED, 60);
  if (safeMax === 0) return 0;
  return safeMax / safeSpeed;
}

module.exports = {
  clampNumber,
  computeNextScrollPosition,
  calculateScrollProgress,
  estimateScrollDuration,
};
