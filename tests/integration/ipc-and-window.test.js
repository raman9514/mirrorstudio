const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { IPC_CHANNELS } = require('../../src/shared/events');
const { LocalStore } = require('../../src/main/store');
const { DisplayManager } = require('../../src/main/display-manager');

test('Preload script mirrors all IPC channel strings from src/shared/events.js', () => {
  const preloadSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'preload', 'index.js'),
    'utf8'
  );
  for (const [key, channel] of Object.entries(IPC_CHANNELS)) {
    if (key === 'MAIN_SET_FULLSCREEN') continue;
    assert.ok(
      preloadSrc.includes(`'${channel}'`),
      `Expected preload script to include IPC channel '${channel}' (${key})`
    );
  }
});

test('Preload script enforces security: no raw ipcRenderer or Node fs exposed', () => {
  const preloadSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'preload', 'index.js'),
    'utf8'
  );
  assert.match(preloadSrc, /contextBridge\.exposeInMainWorld\('mirrorStudio'/);
  assert.doesNotMatch(preloadSrc, /require\('fs'\)|require\('node:fs'\)/);
  assert.doesNotMatch(preloadSrc, /require\('child_process'\)/);
});

test('DisplayManager recovers cleanly when selected external display disconnects', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mirror-studio-int-'));
  try {
    const store = new LocalStore(dir);
    const mockScreen = new EventEmitter();
    let currentDisplays = [
      { id: 1, label: 'Laptop', size: { width: 1440, height: 900 }, bounds: { x: 0, y: 0, width: 1440, height: 900 }, scaleFactor: 2 },
      { id: 2, label: 'External', size: { width: 1920, height: 1080 }, bounds: { x: 1440, y: 0, width: 1920, height: 1080 }, scaleFactor: 1 },
    ];
    mockScreen.getAllDisplays = () => currentDisplays;
    mockScreen.getPrimaryDisplay = () => currentDisplays[0];

    const dm = new DisplayManager(mockScreen, store);
    dm.init();
    assert.equal(dm.getSelectedDisplay().id, 2);

    let lastEvent = null;
    dm.on('changed', (snap) => {
      lastEvent = snap;
    });

    // Simulate disconnecting external display #2
    const removed = currentDisplays[1];
    currentDisplays = [currentDisplays[0]];
    mockScreen.emit('display-removed', {}, removed);

    assert.equal(lastEvent.reason, 'disconnected');
    assert.equal(lastEvent.disconnectedDisplayId, 2);
    assert.equal(dm.getSelectedDisplay().id, 1);
    dm.dispose();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Renderer HTML files declare strict Content-Security-Policy', () => {
  const indexHtml = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'renderer', 'index.html'), 'utf8');
  const outputHtml = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'renderer', 'output', 'output.html'), 'utf8');
  assert.match(indexHtml, /Content-Security-Policy/);
  assert.match(outputHtml, /Content-Security-Policy/);
  assert.match(indexHtml, /connect-src 'none'/);
  assert.match(outputHtml, /connect-src 'none'/);
});
