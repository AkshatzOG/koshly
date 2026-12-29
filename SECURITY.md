# Security Model & Production Checklist — Koshly V12

## Threat Model (What Is Protected Today)
- **Zero-Knowledge Cloud Vault:** Before uploading to `PUT /api/vault/sync`, the browser encrypts the entire IndexedDB snapshot locally using the Web Crypto API (`PBKDF2-SHA256`, 210,000 iterations, random 16-byte salt -> `AES-256-GCM`, random 12-byte IV). The server **rejects plaintext uploads (`HTTP 400`)** and stores only opaque ciphertext.
- **Account Authentication:** Account passwords are hashed with `scrypt` via Werkzeug. Login endpoints enforce per-IP+email rate limiting (6 failed attempts / 5 minutes).
- **Session & HTTP Hardening:** `HttpOnly`, `SameSite=Lax` session cookies, optional `Secure` flag (`FLASK_SECURE_COOKIES=1`), parameterized SQLite queries, 5 MB vault payload cap, `Cache-Control: no-store` on `/api/*`, plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`.
- **Client-Side Local Mode:** Defaults to 100% browser-local analytics (`Local Browser Engine`) so transaction payloads do not leave the device unless the user opts into Server API or Cloud AI.
- **Encrypted Credential Locker:** Optional bank/broker logins are encrypted client-side with AES-256-GCM before being stored in IndexedDB and are never uploaded.
- **Privacy Mask & Local Passcode:** One-click balance blur mask + optional salted SHA-256 local lock screen for shared devices.
- **Transparency Pages:** See `/privacy`, `/terms`, `/guidelines`, and `/security` inside the app.

## Important Honest Limitations
- No software is "100% unhackable." A compromised device, malicious browser extension, or weak user passphrase can still expose local data.
- Forgetting your **Vault Passphrase** makes encrypted `.eavault` backups and cloud blobs permanently unrecoverable (by design).

## Required Before Public Multi-User Launch
1. Serve strictly over **HTTPS** and set `FLASK_SECURE_COOKIES=1`.
2. Set a strong, unique `FLASK_SECRET_KEY` environment variable (do not rely on the local auto-generated key file across multiple workers).
3. Migrate SQLite (`server_vault.py`) to managed PostgreSQL if running horizontally scaled containers with automated encrypted backups.
4. Keep Flask/Werkzeug/Gunicorn patched and review dependencies regularly.
5. For live banking/UPI money movement, integrate only regulated partners (India **Account Aggregator** / licensed **NPCI PSP**, EU **PSD2**, UK **Open Banking**, or **Plaid**) — never collect banking passwords.
6. When distributing native Android/iOS/Desktop apps, publish verified privacy/data-safety disclosures, in-app account deletion, and code-signed binaries.
