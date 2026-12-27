<div align="center">
  <img src="./assets/icons/icon.png" alt="Mirror Studio Icon" width="96" height="96" />
  <h1>Mirror Studio</h1>
  <p>
    <strong>Free, open-source cross-platform desktop Teleprompter &amp; Screen Mirroring studio</strong>
  </p>
  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-6366F1.svg?style=flat-square" alt="License: MIT" /></a>
    <a href="https://github.com/raman9514/mirrorstudio/actions/workflows/release.yml"><img src="https://github.com/raman9514/mirrorstudio/actions/workflows/release.yml/badge.svg" alt="Build &amp; Release" /></a>
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-1E222B.svg?style=flat-square" alt="Platform" />
    <img src="https://img.shields.io/badge/Electron-35-47848F.svg?style=flat-square&logo=electron&logoColor=white" alt="Electron 35" />
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local-10B981.svg?style=flat-square" alt="100% Local" />
  </p>
  <p>
    <a href="#screenshots">Screenshots</a> •
    <a href="#features">Features</a> •
    <a href="#downloads--installation">Download</a> •
    <a href="#development">Development</a> •
    <a href="#building-with-docker-linux-x64">Docker</a> •
    <a href="#publishing-a-release">Publish</a>
  </p>
</div>

---

**Mirror Studio** is a lightweight, privacy-first desktop **teleprompter** and **screen mirroring** application built with **Electron**, **Electron Forge**, and **Vanilla JavaScript (ES modules)** — no frontend framework, no telemetry, and no backend server required.

---

## Screenshots

### Dashboard
<p align="center">
  <img src="./assets/screenshots/dashboard.png" alt="Mirror Studio Dashboard" width="900" />
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Teleprompter Mode</strong><br />
      <sub>Script editor, smooth auto-scroll, typography &amp; live flip preview</sub>
      <br /><br />
      <img src="./assets/screenshots/teleprompter.png" alt="Mirror Studio Teleprompter" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Screen Mirror Mode</strong><br />
      <sub>Display/window capture with video-only mirroring &amp; flip controls</sub>
      <br /><br />
      <img src="./assets/screenshots/screen-mirror.png" alt="Mirror Studio Screen Mirror" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Display Settings</strong><br />
      <sub>Interactive multi-monitor layout &amp; resolution details</sub>
      <br /><br />
      <img src="./assets/screenshots/display-settings.png" alt="Mirror Studio Display Settings" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Preferences</strong><br />
      <sub>Dark/Light themes, defaults, shortcuts &amp; local data controls</sub>
      <br /><br />
      <img src="./assets/screenshots/preferences.png" alt="Mirror Studio Preferences" width="100%" />
    </td>
  </tr>
</table>

---

## Features

| Feature | Details |
| --- | --- |
| **Teleprompter Mode** | Create, edit, save, rename, and delete scripts locally. Smooth `requestAnimationFrame` scrolling (px/s), play/pause/reset, reverse direction, countdown timer, typography controls, and live output sync. |
| **Screen Mirroring Mode** | Real-time capture of entire displays or application windows via `desktopCapturer` and `session.setDisplayMediaRequestHandler`. **Video-only** (no audio), excludes Mirror Studio's own output window, and keeps all media strictly local. |
| **Shared Flip Engine** | Instant CSS transformations shared by both modes: Normal (`none`), Horizontal Mirror (`scaleX(-1)`), Vertical Flip (`scaleY(-1)`), and Combined Flip (`scale(-1, -1)`). |
| **Multi-Display Manager** | Dynamic detection via Electron's `screen` API, interactive monitor arrangement view, resolution/scaling details, fullscreen output window, and disconnect fallback recovery. |
| **Themes & Persistence** | Polished Dark and Light themes persisted locally with atomic JSON storage for preferences, scripts, and recent activity. |
| **Security Hardened** | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, narrowly scoped `contextBridge` API, strict CSP (`connect-src 'none'`), navigation guards, and Electron Fuses. |

---

## Downloads & Installation

Pre-built installers are published on the [GitHub Releases](https://github.com/raman9514/mirrorstudio/releases) page:

- **Ubuntu / Debian (`.deb`):**
  ```bash
  sudo dpkg -i mirror-studio_1.0.0_amd64.deb
  ```
- **Linux Portable (`.zip`):** Extract and run `./mirror-studio`.
- **Windows (`.exe`):** Run `MirrorStudioSetup.exe` (or extract `Mirror Studio-win32-x64` and run `mirror-studio.exe`).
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

Build outputs are written to `./out/make/deb/x64/` and `./out/make/zip/linux/x64/`.

---

## Publishing a Release

This repository includes a GitHub Actions workflow ([`.github/workflows/release.yml`](./.github/workflows/release.yml)) that runs all tests and builds **Linux (`.deb` / `.zip`)**, **Windows (`.exe`)**, and **macOS (`.dmg` / `.zip`)** artifacts automatically.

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
4. GitHub Actions automatically attaches the built installers to a new **GitHub Release**.

### Optional macOS Signing & Notarization Secrets
Add these secrets under **Settings → Secrets and variables → Actions** in GitHub:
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
├── assets/
│   ├── branding/
│   ├── icons/
│   ├── screenshots/
│   └── entitlements.mac.plist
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
