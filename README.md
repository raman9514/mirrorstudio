# Mirror Studio

Mirror Studio is a cross-platform desktop **screen mirroring** and **teleprompter** application built with **Electron**, **Electron Forge**, and lightweight **Vanilla JavaScript (ES modules)** — no frontend framework or backend server required.

## Features

- **Teleprompter Mode**
  - Create, edit, save, rename, and delete scripts locally.
  - Smooth `requestAnimationFrame` auto-scrolling measured in pixels per second.
  - Play, pause, reset, reverse direction, and configurable start countdown.
  - Full typography controls (font family, size, weight, text/background colors, alignment, line spacing, letter spacing, content width, margins, and guide line position).
  - Live synchronization with the dedicated distraction-free output window.
- **Screen Mirroring Mode**
  - Real-time capture of any entire display or individual application window via Electron `desktopCapturer` and `session.setDisplayMediaRequestHandler`.
  - Video-only capture (no system audio is requested or recorded).
  - Automatically excludes Mirror Studio's own output window to prevent recursive mirroring.
  - All media stays strictly local on the user's machine.
  - Handles macOS Screen Recording permission checks and shortcuts.
- **Shared Flip Engine (`getFlipTransform`)**
  - Normal (`none`), Horizontal Mirror (`scaleX(-1)`), Vertical Flip (`scaleY(-1)`), and Combined Flip (`scale(-1, -1)`).
  - Works independently for Teleprompter and Screen Mirroring modes and updates live.
- **Multi-Display Management**
  - Dynamic display detection using Electron's `screen` API.
  - Interactive display arrangement view and scaling/resolution details.
  - Graceful fallback when an output monitor is disconnected.
- **Security Hardening**
  - `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
  - Narrowly scoped `contextBridge` API (`window.mirrorStudio`).
  - Strict Content Security Policy (`connect-src 'none'`).
  - Navigation and window-open guards.
  - Electron Fuses enabled on packaged builds.
- **Light & Dark Themes** persisted locally across restarts.

## Project Structure

```text
mirror-studio/
├── src/
│   ├── main/
│   │   ├── index.js
│   │   ├── store.js
│   │   ├── display-manager.js
│   │   ├── window-manager.js
│   │   ├── capture-manager.js
│   │   ├── permission-manager.js
│   │   └── ipc/
│   │       └── register.js
│   ├── preload/
│   │   └── index.js
│   ├── renderer/
│   │   ├── index.html
│   │   ├── output/
│   │   ├── styles/
│   │   └── scripts/
│   │       ├── components/
│   │       └── pages/
│   └── shared/
│       ├── constants.js
│       ├── events.js
│       ├── flip.js
│       ├── scroll.js
│       └── validation.js
├── tests/
│   ├── unit/
│   └── integration/
├── assets/
│   ├── icons/
│   ├── branding/
│   └── entitlements.mac.plist
├── forge.config.js
└── package.json
```

## Development

### Prerequisites
- Node.js LTS (v20 or v22+)
- npm

### Commands

```bash
npm install          # Install dependencies
npm start            # Launch Mirror Studio in development mode
npm test             # Run unit tests
npm run test:all     # Run unit and integration tests
npm run package      # Package app with Electron Forge
npm run make         # Build platform installer/archive
npm run make:win     # Build Windows installer (Squirrel)
npm run make:mac     # Build macOS DMG (Apple Silicon)
npm run make:mac:universal  # Build macOS universal DMG
```

## Code Signing & Notarization (macOS / Windows)

Never commit signing certificates or credentials. Configure these environment variables in your CI/release environment:

### macOS Signing & Notarization
- `APPLE_SIGNING_IDENTITY` — Developer ID Application certificate name.
- `APPLE_ID` — Apple Developer account email.
- `APPLE_ID_PASSWORD` — App-specific password.
- `APPLE_TEAM_ID` — 10-character Apple Team ID.

### Windows Packaging
Built with `@electron-forge/maker-squirrel` (`MirrorStudioSetup.exe`). For production Authenticode signing, configure a certificate step in your Windows CI runner before distributing the installer.

## Manual Cross-Platform Verification Checklist

Automated tests validate flip math, scrolling logic, input validation, persistence, display fallback, IPC parity, and CSP headers. The following scenarios require physical testing on target hardware:

- [ ] Windows 10/11: 1, 2, and 3 connected displays with mixed scaling factors
- [ ] Windows 10/11: Screen capture & individual window capture
- [ ] Windows 10/11: Squirrel installer (`MirrorStudioSetup.exe`) install & launch
- [ ] macOS (Apple Silicon / Intel): Screen Recording permission prompt & denial recovery
- [ ] macOS: DMG install, launch, and fullscreen external monitor behavior
- [ ] Monitor disconnection during active teleprompter and mirroring playback
- [ ] Switching between Teleprompter and Screen Mirroring while output window is open
- [ ] Switching all four flip modes during live playback
- [ ] 1080p 60 FPS and 4K capture performance benchmarking

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Pause teleprompter |
| `Up Arrow` | Increase scroll speed (+5 px/s) |
| `Down Arrow` | Decrease scroll speed (-5 px/s) |
| `Escape` | Exit fullscreen output |
| `Ctrl/Cmd + S` | Save current script |
| `Ctrl/Cmd + N` | New script |
