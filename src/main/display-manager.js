/**
 * Display Management Engine using Electron's screen API.
 * Detects connected displays, monitors changes, and resolves output display fallbacks.
 */

const { EventEmitter } = require('node:events');

/**
 * Pure helper to format an Electron Display object into a safe serializable DTO.
 */
function formatDisplay(display, primaryId, index) {
  const isPrimary = display.id === primaryId;
  const label =
    display.label && display.label.trim().length > 0
      ? display.label.trim()
      : isPrimary
        ? `Primary Display`
        : `External Display ${index + 1}`;
  const scaleFactor = Number(display.scaleFactor) || 1;
  const width = Math.round(display.size?.width ?? display.bounds?.width ?? 0);
  const height = Math.round(display.size?.height ?? display.bounds?.height ?? 0);

  return {
    id: display.id,
    name: label,
    isPrimary,
    resolution: `${width} × ${height}`,
    width,
    height,
    physicalWidth: Math.round(width * scaleFactor),
    physicalHeight: Math.round(height * scaleFactor),
    scaleFactor,
    rotation: display.rotation || 0,
    bounds: {
      x: display.bounds?.x ?? 0,
      y: display.bounds?.y ?? 0,
      width: display.bounds?.width ?? width,
      height: display.bounds?.height ?? height,
    },
    workArea: {
      x: display.workArea?.x ?? 0,
      y: display.workArea?.y ?? 0,
      width: display.workArea?.width ?? width,
      height: display.workArea?.height ?? height,
    },
    connected: true,
    internal: Boolean(display.internal),
  };
}

/**
 * Pure display selection logic (easily unit tested).
 * Prefers: preferredId -> secondary display -> primary display -> first available.
 */
function resolveSelectedDisplayId(displays, preferredIds = []) {
  if (!Array.isArray(displays) || displays.length === 0) {
    return null;
  }
  const availableIds = new Set(displays.map((d) => d.id));
  for (const id of preferredIds) {
    if (id !== null && id !== undefined && availableIds.has(id)) {
      return id;
    }
  }
  const secondary = displays.find((d) => !d.isPrimary);
  if (secondary) return secondary.id;
  const primary = displays.find((d) => d.isPrimary);
  return primary ? primary.id : displays[0].id;
}

class DisplayManager extends EventEmitter {
  /**
   * @param {Electron.Screen} screenApi
   * @param {import('./store').LocalStore} store
   */
  constructor(screenApi, store) {
    super();
    this.screen = screenApi;
    this.store = store;
    this.selectedDisplayId = null;
    this._boundChanged = this._handleDisplayChange.bind(this);
    this._initialized = false;
  }

  init() {
    if (this._initialized) return;
    this._initialized = true;

    const displays = this.getDisplays();
    const prefs = this.store.getPreferences().display;
    const preferred = [];
    if (prefs.rememberLastDisplay && prefs.lastSelectedDisplayId !== null) {
      preferred.push(prefs.lastSelectedDisplayId);
    }
    if (prefs.defaultDisplayId !== null) {
      preferred.push(prefs.defaultDisplayId);
    }
    this.selectedDisplayId = resolveSelectedDisplayId(displays, preferred);

    this.screen.on('display-added', this._boundChanged);
    this.screen.on('display-removed', this._boundChanged);
    this.screen.on('display-metrics-changed', this._boundChanged);
  }

  dispose() {
    if (!this._initialized) return;
    this._initialized = false;
    this.screen.removeListener('display-added', this._boundChanged);
    this.screen.removeListener('display-removed', this._boundChanged);
    this.screen.removeListener('display-metrics-changed', this._boundChanged);
  }

  getDisplays() {
    try {
      const rawDisplays = this.screen.getAllDisplays();
      const primary = this.screen.getPrimaryDisplay();
      const primaryId = primary ? primary.id : (rawDisplays[0]?.id ?? null);
      return rawDisplays.map((d, idx) => formatDisplay(d, primaryId, idx));
    } catch (err) {
      console.error('[DisplayManager] Failed to enumerate displays:', err.message);
      return [];
    }
  }

  getDisplayById(displayId) {
    const displays = this.getDisplays();
    return displays.find((d) => d.id === displayId) || null;
  }

  getSelectedDisplay() {
    const displays = this.getDisplays();
    if (displays.length === 0) return null;
    const current = displays.find((d) => d.id === this.selectedDisplayId);
    if (current) return current;
    const fallbackId = resolveSelectedDisplayId(displays, []);
    this.selectedDisplayId = fallbackId;
    return displays.find((d) => d.id === fallbackId) || displays[0];
  }

  selectDisplay(displayId) {
    const displays = this.getDisplays();
    const target = displays.find((d) => d.id === displayId);
    if (!target) {
      throw new Error('The selected display is no longer connected.');
    }
    this.selectedDisplayId = target.id;
    const prefs = this.store.getPreferences().display;
    if (prefs.rememberLastDisplay) {
      this.store.updatePreferences({
        display: { ...prefs, lastSelectedDisplayId: target.id },
      });
    }
    this.emit('changed', this.getSnapshot('selected'));
    return target;
  }

  getSnapshot(reason = 'refresh', disconnectedDisplayId = null) {
    const displays = this.getDisplays();
    const selected = this.getSelectedDisplay();
    return {
      displays,
      selectedDisplayId: selected ? selected.id : null,
      reason,
      disconnectedDisplayId,
      timestamp: Date.now(),
    };
  }

  _handleDisplayChange(_event, changedDisplay) {
    const previousId = this.selectedDisplayId;
    const displays = this.getDisplays();
    const stillExists = displays.some((d) => d.id === previousId);

    let reason = 'metrics-changed';
    let disconnectedDisplayId = null;

    if (!stillExists && previousId !== null) {
      reason = 'disconnected';
      disconnectedDisplayId = previousId;
      this.selectedDisplayId = resolveSelectedDisplayId(displays, []);
    } else if (changedDisplay && displays.some((d) => d.id === changedDisplay.id)) {
      reason = 'updated';
    }

    this.emit('changed', this.getSnapshot(reason, disconnectedDisplayId));
  }
}

module.exports = {
  DisplayManager,
  formatDisplay,
  resolveSelectedDisplayId,
};
