const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getFlipTransform, normalizeFlipMode, getFlipLabel } = require('../../src/shared/flip');
const { FLIP_MODES } = require('../../src/shared/constants');

test('getFlipTransform returns expected CSS transforms for all modes', () => {
  assert.equal(getFlipTransform(FLIP_MODES.NONE), 'none');
  assert.equal(getFlipTransform(FLIP_MODES.HORIZONTAL), 'scaleX(-1)');
  assert.equal(getFlipTransform(FLIP_MODES.VERTICAL), 'scaleY(-1)');
  assert.equal(getFlipTransform(FLIP_MODES.BOTH), 'scale(-1, -1)');
});

test('getFlipTransform and normalizeFlipMode fall back safely on invalid input', () => {
  assert.equal(normalizeFlipMode('invalid'), 'none');
  assert.equal(normalizeFlipMode(null), 'none');
  assert.equal(normalizeFlipMode(undefined), 'none');
  assert.equal(getFlipTransform('diagonal'), 'none');
});

test('getFlipLabel returns human-readable labels', () => {
  assert.equal(getFlipLabel('none'), 'Normal');
  assert.equal(getFlipLabel('horizontal'), 'Horizontal Mirror');
  assert.equal(getFlipLabel('vertical'), 'Vertical Flip');
  assert.equal(getFlipLabel('both'), 'Combined Flip');
});

test('renderer shared.js implements identical flip transform strings', () => {
  const rendererShared = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'renderer', 'scripts', 'shared.js'),
    'utf8'
  );
  assert.match(rendererShared, /scaleX\(-1\)/);
  assert.match(rendererShared, /scaleY\(-1\)/);
  assert.match(rendererShared, /scale\(-1, -1\)/);
});
