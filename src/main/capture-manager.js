/**
 * Screen Capture Manager using Electron desktopCapturer and setDisplayMediaRequestHandler.
 * Guarantees:
 * - No audio capture (video only).
 * - Excludes Mirror Studio's own output window to prevent recursive mirroring.
 * - All captured streams stay strictly local.
 */

const { desktopCapturer } = require('electron');

class CaptureManager {
  /**
   * @param {import('./window-manager').WindowManager} windowManager
   */
  constructor(windowManager) {
    this.windowManager = windowManager;
    this.selectedSourceId = null;
    this.cachedSources = new Map();
    this.activeSource = null;
    this.isCapturing = false;
    this.isPaused = false;
    this._mediaHandlerRegistered = false;
  }

  /**
   * Register session.setDisplayMediaRequestHandler once on the default session.
   * When the output window calls navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }),
   * we supply only the explicitly approved video source and never attach audio.
   */
  registerDisplayMediaHandler(ses) {
    if (this._mediaHandlerRegistered) return;
    this._mediaHandlerRegistered = true;

    ses.setDisplayMediaRequestHandler(
      async (_request, callback) => {
        try {
          if (!this.selectedSourceId) {
            callback({});
            return;
          }

          // Prefer cached DesktopCapturerSource to avoid triggering a second
          // xdg-desktop-portal / PipeWire prompt on Wayland (Linux).
          let match = this.cachedSources.get(this.selectedSourceId) || null;
          if (!match) {
            const sources = await desktopCapturer.getSources({
              types: ['screen', 'window'],
              thumbnailSize: { width: 1, height: 1 },
            });
            for (const s of sources) {
              this.cachedSources.set(s.id, s);
            }
            match = this.cachedSources.get(this.selectedSourceId) || null;
          }

          if (!match) {
            callback({});
            return;
          }
          // Explicitly omit audio — video-only local mirroring.
          callback({ video: match });
        } catch (err) {
          console.error('[CaptureManager] Display media handler error:', err.message);
          callback({});
        }
      },
      { useSystemPicker: false }
    );
  }

  async getSources() {
    const rawSources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 320, height: 180 },
      fetchWindowIcons: false,
    });

    this.cachedSources.clear();
    for (const s of rawSources) {
      this.cachedSources.set(s.id, s);
    }

    const excludedIds = new Set(this.windowManager.getExcludedMediaSourceIds());

    const sources = rawSources
      .filter((source) => {
        if (excludedIds.has(source.id)) return false;
        const lowerName = (source.name || '').toLowerCase();
        // Exclude Mirror Studio's own output window even if mediaSourceId isn't ready
        if (lowerName === 'mirror studio output') return false;
        return true;
      })
      .map((source) => ({
        id: source.id,
        name: source.name || 'Untitled Source',
        type: source.id.startsWith('screen:') ? 'screen' : 'window',
        displayId: source.display_id || null,
        thumbnail: source.thumbnail && !source.thumbnail.isEmpty() ? source.thumbnail.toDataURL() : null,
      }));

    return sources;
  }

  selectSource(sourceId) {
    if (typeof sourceId !== 'string' || !sourceId.trim()) {
      throw new Error('Invalid capture source ID.');
    }
    this.selectedSourceId = sourceId.trim();
    return { selectedSourceId: this.selectedSourceId };
  }

  setCapturingState({ active, paused = false, source = null }) {
    this.isCapturing = Boolean(active);
    this.isPaused = Boolean(paused);
    if (source !== undefined) {
      this.activeSource = source;
    }
  }

  getStatus() {
    return {
      isCapturing: this.isCapturing,
      isPaused: this.isPaused,
      selectedSourceId: this.selectedSourceId,
      activeSource: this.activeSource,
    };
  }
}

module.exports = { CaptureManager };
