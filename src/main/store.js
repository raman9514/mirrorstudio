/**
 * Local JSON persistence store for Mirror Studio.
 * Stores preferences, scripts, and recent activity in the user data directory.
 * Uses atomic writes to reduce the risk of file corruption.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  DEFAULT_PREFERENCES,
  LIMITS,
  SAMPLE_SCRIPT,
} = require('../shared/constants');
const {
  validateTheme,
  validateDisplayConfig,
  validateTeleprompterConfig,
  validateMirrorConfig,
  validateScriptInput,
  sanitizeString,
} = require('../shared/validation');

function cloneDefaults() {
  return {
    theme: DEFAULT_PREFERENCES.theme,
    display: { ...DEFAULT_PREFERENCES.display },
    teleprompter: { ...DEFAULT_PREFERENCES.teleprompter },
    mirror: { ...DEFAULT_PREFERENCES.mirror },
    shortcuts: { ...DEFAULT_PREFERENCES.shortcuts },
  };
}

class LocalStore {
  /**
   * @param {string} dataDir - Directory where JSON files will be stored.
   */
  constructor(dataDir) {
    if (!dataDir || typeof dataDir !== 'string') {
      throw new Error('LocalStore requires a valid dataDir path.');
    }
    this.dataDir = dataDir;
    this.prefsPath = path.join(dataDir, 'preferences.json');
    this.scriptsPath = path.join(dataDir, 'scripts.json');
    this.activityPath = path.join(dataDir, 'activity.json');

    this._ensureDir();
    this.preferences = this._loadPreferences();
    this.scripts = this._loadScripts();
    this.activity = this._loadActivity();
  }

  _ensureDir() {
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  _readJson(filePath, fallback) {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      const raw = fs.readFileSync(filePath, 'utf8');
      if (!raw.trim()) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error(`[LocalStore] Failed reading ${path.basename(filePath)}:`, err.message);
      return fallback;
    }
  }

  _writeJson(filePath, data) {
    this._ensureDir();
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  }

  _mergePreferences(raw) {
    const base = cloneDefaults();
    if (!raw || typeof raw !== 'object') return base;
    return {
      theme: validateTheme(raw.theme, base.theme),
      display: validateDisplayConfig(raw.display, base.display),
      teleprompter: validateTeleprompterConfig(raw.teleprompter, base.teleprompter),
      mirror: validateMirrorConfig(raw.mirror, base.mirror),
      shortcuts: {
        ...base.shortcuts,
        ...(raw.shortcuts && typeof raw.shortcuts === 'object' ? this._sanitizeShortcuts(raw.shortcuts, base.shortcuts) : {}),
      },
    };
  }

  _sanitizeShortcuts(input, base) {
    const out = {};
    for (const key of Object.keys(base)) {
      if (typeof input[key] === 'string' && input[key].trim().length > 0 && input[key].trim().length <= 32) {
        out[key] = input[key].trim();
      }
    }
    return out;
  }

  _loadPreferences() {
    const raw = this._readJson(this.prefsPath, null);
    const merged = this._mergePreferences(raw);
    if (!raw) {
      this._writeJson(this.prefsPath, merged);
    }
    return merged;
  }

  _loadScripts() {
    const raw = this._readJson(this.scriptsPath, null);
    if (Array.isArray(raw)) {
      return raw.filter((s) => s && typeof s.id === 'string' && typeof s.title === 'string');
    }
    const now = new Date().toISOString();
    const initial = [
      {
        id: 'script-welcome',
        title: SAMPLE_SCRIPT.title,
        content: SAMPLE_SCRIPT.content,
        createdAt: now,
        updatedAt: now,
      },
    ];
    this._writeJson(this.scriptsPath, initial);
    return initial;
  }

  _loadActivity() {
    const raw = this._readJson(this.activityPath, null);
    if (Array.isArray(raw)) {
      return raw.filter((a) => a && typeof a.type === 'string' && typeof a.timestamp === 'string');
    }
    return [];
  }

  getPreferences() {
    return JSON.parse(JSON.stringify(this.preferences));
  }

  updatePreferences(patch) {
    if (!patch || typeof patch !== 'object') {
      return this.getPreferences();
    }
    const current = this.preferences;
    const next = {
      theme: patch.theme !== undefined ? validateTheme(patch.theme, current.theme) : current.theme,
      display: patch.display !== undefined ? validateDisplayConfig(patch.display, current.display) : current.display,
      teleprompter: patch.teleprompter !== undefined ? validateTeleprompterConfig(patch.teleprompter, current.teleprompter) : current.teleprompter,
      mirror: patch.mirror !== undefined ? validateMirrorConfig(patch.mirror, current.mirror) : current.mirror,
      shortcuts: patch.shortcuts !== undefined
        ? { ...current.shortcuts, ...this._sanitizeShortcuts(patch.shortcuts, DEFAULT_PREFERENCES.shortcuts) }
        : current.shortcuts,
    };
    this.preferences = next;
    this._writeJson(this.prefsPath, next);
    return this.getPreferences();
  }

  resetPreferences() {
    const defaults = cloneDefaults();
    this.preferences = defaults;
    this._writeJson(this.prefsPath, defaults);
    return this.getPreferences();
  }

  listScripts() {
    return [...this.scripts].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  saveScript(input) {
    const { id, title, content } = validateScriptInput(input);
    const now = new Date().toISOString();

    if (id) {
      const idx = this.scripts.findIndex((s) => s.id === id);
      if (idx !== -1) {
        const updated = {
          ...this.scripts[idx],
          title,
          content,
          updatedAt: now,
        };
        this.scripts[idx] = updated;
        this._writeJson(this.scriptsPath, this.scripts);
        return { ...updated };
      }
    }

    const newScript = {
      id: id || `script-${crypto.randomBytes(6).toString('hex')}`,
      title,
      content,
      createdAt: now,
      updatedAt: now,
    };
    this.scripts.unshift(newScript);
    this._writeJson(this.scriptsPath, this.scripts);
    return { ...newScript };
  }

  renameScript(id, newTitle) {
    if (typeof id !== 'string') throw new Error('Invalid script ID.');
    const title = sanitizeString(newTitle, LIMITS.MAX_SCRIPT_TITLE_LENGTH, '').trim();
    if (!title) throw new Error('Script title cannot be empty.');
    const idx = this.scripts.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Script not found.');
    const updated = {
      ...this.scripts[idx],
      title,
      updatedAt: new Date().toISOString(),
    };
    this.scripts[idx] = updated;
    this._writeJson(this.scriptsPath, this.scripts);
    return { ...updated };
  }

  deleteScript(id) {
    if (typeof id !== 'string') throw new Error('Invalid script ID.');
    const before = this.scripts.length;
    this.scripts = this.scripts.filter((s) => s.id !== id);
    if (this.scripts.length === before) {
      return false;
    }
    this._writeJson(this.scriptsPath, this.scripts);
    return true;
  }

  listActivity() {
    return [...this.activity];
  }

  addActivity(entry) {
    if (!entry || typeof entry !== 'object') return this.listActivity();
    const type = sanitizeString(entry.type, 40, 'info');
    const title = sanitizeString(entry.title, 140, '').trim();
    const detail = sanitizeString(entry.detail, 240, '').trim();
    if (!title) return this.listActivity();

    const item = {
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      type,
      title,
      detail,
      timestamp: new Date().toISOString(),
    };
    this.activity.unshift(item);
    if (this.activity.length > LIMITS.MAX_RECENT_ACTIVITY) {
      this.activity = this.activity.slice(0, LIMITS.MAX_RECENT_ACTIVITY);
    }
    this._writeJson(this.activityPath, this.activity);
    return this.listActivity();
  }

  clearActivity() {
    this.activity = [];
    this._writeJson(this.activityPath, this.activity);
    return [];
  }
}

module.exports = { LocalStore };
