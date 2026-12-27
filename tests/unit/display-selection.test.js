const test = require('node:test');
const assert = require('node:assert/strict');
const { formatDisplay, resolveSelectedDisplayId } = require('../../src/main/display-manager');

test('formatDisplay computes logical and physical resolution accurately', () => {
  const dto = formatDisplay(
    {
      id: 10,
      label: 'Studio Display',
      size: { width: 2560, height: 1440 },
      scaleFactor: 2,
      bounds: { x: 1440, y: 0, width: 2560, height: 1440 },
      workArea: { x: 1440, y: 25, width: 2560, height: 1415 },
      internal: false,
    },
    1,
    1
  );
  assert.equal(dto.id, 10);
  assert.equal(dto.name, 'Studio Display');
  assert.equal(dto.isPrimary, false);
  assert.equal(dto.resolution, '2560 × 1440');
  assert.equal(dto.physicalWidth, 5120);
  assert.equal(dto.physicalHeight, 2880);
  assert.equal(dto.connected, true);
});

test('resolveSelectedDisplayId prefers requested display, then secondary, then primary', () => {
  const displays = [
    { id: 1, isPrimary: true },
    { id: 2, isPrimary: false },
    { id: 3, isPrimary: false },
  ];
  assert.equal(resolveSelectedDisplayId(displays, [3]), 3);
  assert.equal(resolveSelectedDisplayId(displays, [999]), 2);
  assert.equal(resolveSelectedDisplayId([{ id: 1, isPrimary: true }], [999]), 1);
  assert.equal(resolveSelectedDisplayId([], [1]), null);
});
