# Contributing to Mirror Studio

Thank you for your interest in contributing to **Mirror Studio**! Contributions of all kinds are welcome — bug reports, feature requests, documentation improvements, platform testing, and pull requests.

## Getting Started

1. Fork the repository at `https://github.com/raman9514/mirrorstudio`.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/mirrorstudio.git
   cd mirrorstudio
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the application in development mode:
   ```bash
   npm start
   ```

## Running Tests & Checks

Before opening a pull request, make sure all automated tests pass:

```bash
npm run test:all
```

To verify syntax across main, preload, and shared modules:

```bash
npm run lint
```

## Project Architecture

- `src/main/` — Electron main process (window management, display detection, capture, permissions, local JSON storage, IPC handlers).
- `src/preload/` — Secure sandboxed `contextBridge` API (`window.mirrorStudio`).
- `src/renderer/` — Lightweight HTML5/CSS3/Vanilla JS ES module UI and dedicated output window.
- `src/shared/` — Pure shared logic (constants, IPC channel names, flip engine, scroll math, validation).
- `tests/` — Automated unit and integration tests (`node --test`).

## Security Guidelines

Mirror Studio strictly enforces Electron security best practices:
- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`
- Narrowly scoped `contextBridge` IPC methods with input validation
- Strict Content Security Policy (`connect-src 'none'`)
- Local-only, video-only screen capture (no audio, no cloud uploads)

Please do not weaken any of these protections in pull requests.

## Pull Request Process

1. Create a descriptive branch (`git checkout -b fix/wayland-capture`).
2. Keep changes focused and modular.
3. Add or update unit/integration tests for new logic or bug fixes.
4. Update `CHANGELOG.md` and `README.md` if user-facing behavior changes.
5. Open a pull request describing what changed and which OS/session type you tested on (Windows 10/11, macOS, Linux X11/Wayland).

## Reporting Bugs

When filing a bug report, please include:
- Operating system and version (and X11 vs. Wayland on Linux)
- Mirror Studio version
- Number of connected displays and scaling factors
- Exact error message shown (if any) and steps to reproduce
