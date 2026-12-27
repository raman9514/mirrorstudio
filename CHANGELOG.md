# Changelog

All notable changes to Mirror Studio will be documented in this file.

## [1.0.0] - 2026-12-26

### Added
- **Phase 1 — Foundation:** Electron + Electron Forge architecture, secure sandboxed preload (`contextBridge`), sidebar navigation, Light/Dark theme system with exact CSS variable tokens, and atomic local JSON persistence.
- **Phase 2 — Display Management:** `DisplayManager` powered by Electron's `screen` API, interactive multi-monitor arrangement map, output display selection, dedicated distraction-free output window, fullscreen support, and graceful disconnect recovery.
- **Phase 3 — Teleprompter:** Full script editor with local CRUD persistence, live typography controls, color presets, smooth `requestAnimationFrame` scrolling engine, reverse mode, configurable countdown, always-on-top toggle, and real-time output synchronization.
- **Phase 4 — Screen Mirroring:** Real-time display and window source enumeration via `desktopCapturer`, video-only `setDisplayMediaRequestHandler` capture (audio strictly disabled), self-output window exclusion, pause/resume, Fit/Fill scaling, and cross-platform permission handling.
- **Phase 5 — Settings & Polish:** Preferences view for appearance, display defaults, teleprompter defaults, keyboard shortcuts, activity clearing, preferences reset, toast notifications, confirm/prompt modals, and empty/loading states.
- **Phase 6 — Testing & Distribution:** Unit and integration tests using `node --test`, Electron Forge configs for Windows (Squirrel) and macOS (DMG/ZIP) with hardened fuses and macOS entitlements, README, and CHANGELOG.
