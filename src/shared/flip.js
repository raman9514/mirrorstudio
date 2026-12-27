/**
 * Shared Flip Transformation Engine.
 * Supports: none, horizontal, vertical, both.
 */

const { FLIP_MODES, VALID_FLIP_MODES } = require('./constants');

function normalizeFlipMode(mode) {
  if (typeof mode === 'string' && VALID_FLIP_MODES.includes(mode)) {
    return mode;
  }
  return FLIP_MODES.NONE;
}

/**
 * Returns the CSS transform value for the given flip mode.
 * @param {'none'|'horizontal'|'vertical'|'both'} mode
 * @returns {string}
 */
function getFlipTransform(mode) {
  switch (normalizeFlipMode(mode)) {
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

function getFlipLabel(mode) {
  switch (normalizeFlipMode(mode)) {
    case FLIP_MODES.HORIZONTAL:
      return 'Horizontal Mirror';
    case FLIP_MODES.VERTICAL:
      return 'Vertical Flip';
    case FLIP_MODES.BOTH:
      return 'Combined Flip';
    case FLIP_MODES.NONE:
    default:
      return 'Normal';
  }
}

module.exports = {
  normalizeFlipMode,
  getFlipTransform,
  getFlipLabel,
};
