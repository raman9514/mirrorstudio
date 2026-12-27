const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computeNextScrollPosition,
  calculateScrollProgress,
  estimateScrollDuration,
  clampNumber,
} = require('../../src/shared/scroll');

test('clampNumber enforces bounds and fallback', () => {
  assert.equal(clampNumber(5, 10, 20), 10);
  assert.equal(clampNumber(25, 10, 20), 20);
  assert.equal(clampNumber(15, 10, 20), 15);
  assert.equal(clampNumber('bad', 10, 20, 12), 12);
});

test('computeNextScrollPosition advances forward smoothly', () => {
  const res = computeNextScrollPosition({
    currentPosition: 100,
    deltaSeconds: 0.1,
    speedPxPerSec: 60,
    reverse: false,
    maxScroll: 1000,
  });
  assert.equal(res.position, 106);
  assert.equal(res.reachedEnd, false);
});

test('computeNextScrollPosition detects end of script', () => {
  const res = computeNextScrollPosition({
    currentPosition: 998,
    deltaSeconds: 0.1,
    speedPxPerSec: 60,
    reverse: false,
    maxScroll: 1000,
  });
  assert.equal(res.position, 1000);
  assert.equal(res.reachedEnd, true);
});

test('computeNextScrollPosition scrolls in reverse and stops at top', () => {
  const res = computeNextScrollPosition({
    currentPosition: 3,
    deltaSeconds: 0.1,
    speedPxPerSec: 60,
    reverse: true,
    maxScroll: 1000,
  });
  assert.equal(res.position, 0);
  assert.equal(res.reachedEnd, true);
});

test('computeNextScrollPosition caps extreme delta time to prevent jumps', () => {
  const res = computeNextScrollPosition({
    currentPosition: 0,
    deltaSeconds: 5,
    speedPxPerSec: 100,
    reverse: false,
    maxScroll: 1000,
  });
  assert.equal(res.position, 25); // 0.25s cap * 100px/s
});

test('calculateScrollProgress and estimateScrollDuration work cleanly', () => {
  assert.equal(calculateScrollProgress(250, 1000), 25);
  assert.equal(calculateScrollProgress(0, 0), 0);
  assert.equal(estimateScrollDuration(600, 60), 10);
  assert.equal(estimateScrollDuration(0, 60), 0);
});
