const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { LocalStore } = require('../../src/main/store');

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mirror-studio-test-'));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('LocalStore persists preferences across reloads and supports reset', () => {
  withTempDir((dir) => {
    const store1 = new LocalStore(dir);
    assert.equal(store1.getPreferences().theme, 'dark');

    store1.updatePreferences({
      theme: 'light',
      teleprompter: { fontSize: 72, speed: 120, flipMode: 'horizontal' },
    });

    const store2 = new LocalStore(dir);
    const prefs = store2.getPreferences();
    assert.equal(prefs.theme, 'light');
    assert.equal(prefs.teleprompter.fontSize, 72);
    assert.equal(prefs.teleprompter.speed, 120);
    assert.equal(prefs.teleprompter.flipMode, 'horizontal');

    const reset = store2.resetPreferences();
    assert.equal(reset.theme, 'dark');
    assert.equal(reset.teleprompter.fontSize, 48);
  });
});

test('LocalStore supports script CRUD lifecycle', () => {
  withTempDir((dir) => {
    const store = new LocalStore(dir);
    const initial = store.listScripts();
    assert.equal(initial.length, 1);

    const created = store.saveScript({ title: 'Keynote Intro', content: 'Hello everyone!' });
    assert.ok(created.id);
    assert.equal(store.listScripts().length, 2);

    const updated = store.saveScript({ id: created.id, title: 'Keynote Intro v2', content: 'Updated text' });
    assert.equal(updated.id, created.id);
    assert.equal(updated.title, 'Keynote Intro v2');

    const renamed = store.renameScript(created.id, 'Final Keynote');
    assert.equal(renamed.title, 'Final Keynote');

    assert.equal(store.deleteScript(created.id), true);
    assert.equal(store.deleteScript('nonexistent'), false);
    assert.equal(store.listScripts().length, 1);
  });
});

test('LocalStore caps recent activity and clears cleanly', () => {
  withTempDir((dir) => {
    const store = new LocalStore(dir);
    for (let i = 0; i < 40; i++) {
      store.addActivity({ type: 'session', title: `Event ${i}` });
    }
    assert.equal(store.listActivity().length, 25);
    assert.equal(store.listActivity()[0].title, 'Event 39');
    store.clearActivity();
    assert.equal(store.listActivity().length, 0);
  });
});

test('LocalStore recovers gracefully from corrupt JSON', () => {
  withTempDir((dir) => {
    fs.writeFileSync(path.join(dir, 'preferences.json'), '{not valid json', 'utf8');
    const store = new LocalStore(dir);
    assert.equal(store.getPreferences().theme, 'dark');
  });
});
