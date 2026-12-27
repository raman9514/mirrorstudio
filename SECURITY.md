# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Mirror Studio, please **do not** open a public issue with exploit details.

Instead, report it privately using **GitHub Security Advisories** on this repository (`https://github.com/raman9514/mirrorstudio/security/advisories/new`).

Please include:
- A description of the vulnerability and potential impact
- Steps to reproduce or a minimal proof of concept
- Affected OS and Mirror Studio version

## Security Guarantees

Mirror Studio is designed to be **local-first and privacy-preserving**:
- Screen capture is **video-only** (system audio is never requested or captured).
- Captured screen content and teleprompter scripts stay strictly on the user's device.
- No telemetry, analytics, or backend cloud services are used.
- `contextIsolation`, `sandbox`, strict CSP (`connect-src 'none'`), and Electron Fuses are enabled.
