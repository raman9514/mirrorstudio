# Mirror Studio

[![License: MIT](https://img.shields.io/badge/License-MIT-6366F1.svg)](./LICENSE)
[![Build & Release](https://github.com/raman9514/mirrorstudio/actions/workflows/release.yml/badge.svg)](https://github.com/raman9514/mirrorstudio/actions/workflows/release.yml)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue.svg)](#downloads--installation)

**Mirror Studio** is a free, open-source, cross-platform desktop **screen mirroring** and **teleprompter** application built with **Electron**, **Electron Forge**, and lightweight **Vanilla JavaScript (ES modules)** — no frontend framework, no telemetry, and no backend server required.

---

## Features

- **Teleprompter Mode**
  - Create, edit, save, rename, and delete scripts locally.
  - Smooth `requestAnimationFrame` auto-scrolling measured in pixels per second.
  - Play, pause, reset, reverse direction, and configurable start countdown.
  - Full typography controls (font family, size, weight, text/background colors, alignment, line spacing, letter spacing, content width, margins, and guide line position).
  - Real-time synchronization with the dedicated distraction-free output window.
- **Screen Mirroring Mode**
  - Real-time capture of any entire display or individual application window via Electron `desktopCapturer` and `session.setDisplayMediaRequestHandler`.
  - **Video-only** capture (system audio is never requested or captured).
  - Automatically excludes Mirror Studio's own output window to prevent recursive mirroring.
  - All media stays strictly local on the user's computer.
  - Includes macOS Screen Recording permission checks and Ubuntu/Linux Wayland PipeWire support (`WebRTCPipeWireCapturer` + source caching).
- **Shared Flip Engine (`getFlipTransform`)**
  - Normal (`none`), Horizontal Mirror (`scaleX(-1)`), Vertical Flip (`scaleY(-1)`), and Combined Flip (`scale(-1, -1)`).
  - Works independently for Teleprompter and Screen Mirroring modes and updates live.
- **Multi-Display Management**
  - Dynamic display detection using Electron's `screen` API.
  - Interactive display arrangement view and resolution/scaling details.
  - Graceful fallback when an output monitor is disconnected.
- **Security Hardening**
  - `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
  - Narrowly scoped `contextBridge` API (`window.mirrorStudio`).
  - Strict Content Security Policy (`connect-src 'none'`).
  - Navigation and window-open guards.
  - Electron Fuses enabled on packaged builds.
- **Light & Dark Themes** persisted locally across restarts.

---

## Downloads & Installation

Pre-built installers are published on the [GitHub Releases](https://github.com/raman9514/mirrorstudio/releases) page when a new version tag is pushed:

- **Ubuntu / Debian (`.deb`):**
  ```bash
  sudo dpkg -i mirror-studio_1.0.0_amd64.deb
  ```
- **Linux Portable (`.zip`):** Extract and run `./mirror-studio`.
- **Windows (`.exe`):** Run `MirrorStudioSetup.exe` (or extract the portable `Mirror Studio-win32-x64` folder and run `mirror-studio.exe`).
- **macOS (`.dmg`):** Open the DMG and drag **Mirror Studio** to Applications.

---

## Development

### Prerequisites
- Node.js LTS (v20 or v22+)
- npm

### Commands

```bash
npm install                   # Install dependencies
npm start                     # Launch Mirror Studio in development mode
npm test                      # Run unit tests
npm run test:all              # Run unit and integration tests
npm run lint                  # Syntax-check main & preload scripts
npm run package               # Package app with Electron Forge
npm run make                  # Build installer/archive for current OS
npm run make:linux            # Build Linux .deb and .zip
npm run make:win              # Build Windows Squirrel installer (.exe)
npm run make:mac              # Build macOS DMG (Apple Silicon)
npm run make:mac:universal    # Build macOS universal DMG
```

---

## Building with Docker (Linux x64)

A `Dockerfile` is included for reproducible testing and building Linux `.deb`/`.zip` artifacts without installing packaging tools locally:

```bash
docker build -t mirror-studio-builder .
docker run --rm -v "$(pwd)/out:/app/out" mirror-studio-builder
```

Build outputs will be written to `./out/make/deb/x64/` and `./out/make/zip/linux/x64/`.

---

## Publishing a Release

This repository includes a GitHub Actions workflow (`.github/workflows/release.yml`) that runs all tests and builds **Linux (`.deb` / `.zip`)**, **Windows (`.exe`)**, and **macOS (`.dmg` / `.zip`)** artifacts automatically.

To publish a new version:

1. Bump `"version"` in `package.json` and update `CHANGELOG.md`.
2. Commit and push your changes:
   ```bash
   git add .
   git commit -m "Release v1.0.0"
   git push origin master
   ```
3. Create and push a version tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
4. GitHub Actions will build all three platforms and automatically attach the installers to a new **GitHub Release**.

### Optional macOS Signing & Notarization Secrets
Add these secrets under **Settings → Secrets and variables → Actions** in GitHub if you want signed/notarized macOS builds:
- `APPLE_SIGNING_IDENTITY` — Developer ID Application certificate name.
- `APPLE_ID` — Apple Developer account email.
- `APPLE_ID_PASSWORD` — App-specific password.
- `APPLE_TEAM_ID` — 10-character Apple Team ID.

---

## Linux Notes (X11 & Wayland)

- **X11:** Works directly with Electron's `desktopCapturer`.
- **Wayland (Ubuntu 22.04/24.04+):** Uses `xdg-desktop-portal` + PipeWire (`WebRTCPipeWireCapturer` is enabled automatically on Linux). Source objects are cached to avoid duplicate portal prompts.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Pause teleprompter |
| `Up Arrow` | Increase scroll speed (+5 px/s) |
| `Down Arrow` | Decrease scroll speed (-5 px/s) |
| `Escape` | Exit fullscreen output |
| `Ctrl/Cmd + S` | Save current script |
| `Ctrl/Cmd + N` | New script |

---

## Project Structure

```text
mirrorstudio/
├── .github/workflows/release.yml
├── src/
│   ├── main/
│   │   ├── index.js
│   │   ├── store.js
│   │   ├── display-manager.js
│   │   ├── window-manager.js
│   │   ├── capture-manager.js
│   │   ├── permission-manager.js
│   │   └── ipc/register.js
│   ├── preload/index.js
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
├── Dockerfile
├── .dockerignore
├── LICENSE
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── CHANGELOG.md
├── forge.config.js
└── package.json
```

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md), [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), and [SECURITY.md](./SECURITY.md).

Released under the [MIT License](./LICENSE).
