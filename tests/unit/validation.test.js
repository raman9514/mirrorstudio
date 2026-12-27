const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sanitizeColor,
  sanitizeFontFamily,
  validateTeleprompterConfig,
  validateMirrorConfig,
  validateDisplayConfig,
  validateTheme,
  validateScriptInput,
  validateFlipMode,
  validateDisplayId,
} = require('../../src/shared/validation');

test('sanitizeColor accepts valid hex and rejects invalid values', () => {
  assert.equal(sanitizeColor('#ff00aa', '#000000'), '#FF00AA');
  assert.equal(sanitizeColor('#fff', '#000000'), '#FFF');
  assert.equal(sanitizeColor('red', '#123456'), '#123456');
  assert.equal(sanitizeColor('url(evil)', '#123456'), '#123456');
});

test('sanitizeFontFamily strips unsafe CSS characters', () => {
  assert.equal(sanitizeFontFamily('Arial; color:red}', 'sans-serif'), 'Arial color:red');
  assert.equal(sanitizeFontFamily('', 'sans-serif'), 'sans-serif');
});

test('validateTeleprompterConfig clamps numeric settings and validates enums', () => {
  const cfg = validateTeleprompterConfig({
    fontSize: 999,
    speed: -10,
    flipMode: 'invalid',
    textAlign: 'diagonal',
    textColor: 'not-a-color',
    fontWeight: 550,
    reverse: true,
    alwaysOnTop: true,
  });
  assert.equal(cfg.fontSize, 160);
  assert.equal(cfg.speed, 10);
  assert.equal(cfg.flipMode, 'none');
  assert.equal(cfg.textAlign, 'center');
  assert.equal(cfg.textColor, '#FFFFFF');
  assert.equal(cfg.fontWeight, 600);
  assert.equal(cfg.reverse, true);
  assert.equal(cfg.alwaysOnTop, true);
});

test('validateMirrorConfig and validateDisplayConfig handle defaults safely', () => {
  const mirror = validateMirrorConfig({ flipMode: 'horizontal', objectFit: 'cover' });
  assert.deepEqual(mirror, { flipMode: 'horizontal', objectFit: 'cover' });

  const display = validateDisplayConfig({ defaultDisplayId: 42, defaultFullscreen: false });
  assert.equal(display.defaultDisplayId, 42);
  assert.equal(display.defaultFullscreen, false);
});

test('validateScriptInput enforces non-empty title and safe ID', () => {
  const valid = validateScriptInput({ id: 'abc_123', title: '  My Script  ', content: 'Hello' });
  assert.deepEqual(valid, { id: 'abc_123', title: 'My Script', content: 'Hello' });

  const badId = validateScriptInput({ id: '../evil', title: 'Safe', content: 'Body' });
  assert.equal(badId.id, null);

  assert.throws(() => validateScriptInput({ title: '   ', content: 'Body' }));
  assert.throws(() => validateScriptInput(null));
});

test('validateTheme, validateFlipMode, and validateDisplayId validate strictly', () => {
  assert.equal(validateTheme('light'), 'light');
  assert.equal(validateTheme('neon', 'dark'), 'dark');
  assert.equal(validateFlipMode('both'), 'both');
  assert.equal(validateFlipMode('spin'), null);
  assert.equal(validateDisplayId(101), 101);
  assert.equal(validateDisplayId('101'), null);
});
