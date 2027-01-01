<div align="center">

<img src="static/icon.svg" alt="Koshly logo" width="76" height="76">

# Koshly V12

**Local-first, zero-knowledge E2E-encrypted personal money OS.**  
Expense intelligence · 90-day weather radar · Family splits &amp; UPI QR · Live global FX &amp; news · Finance Arcade · Multi-language UI · Agentic assistant.

[![Version](https://img.shields.io/badge/release-v12.1-B4F105?style=flat-square&labelColor=051C12)](https://github.com/AkshatzOG/koshly/releases/tag/v12.1)
[![License: Proprietary](https://img.shields.io/badge/license-All%20Rights%20Reserved-EF4444?style=flat-square&labelColor=051C12)](LICENSE.md)
[![Python](https://img.shields.io/badge/python-3.10+-38BDF8?style=flat-square&labelColor=051C12)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/flask-3.x-E2E8F0?style=flat-square&labelColor=051C12)](https://flask.palletsprojects.com/)
[![Encryption](https://img.shields.io/badge/vault-AES--256--GCM-F59E0B?style=flat-square&labelColor=051C12)](SECURITY.md)
[![Offline Ready](https://img.shields.io/badge/PWA-offline%20ready-2DD4BF?style=flat-square&labelColor=051C12)](static/manifest.webmanifest)

[⬇️ Download App](#-download--install-koshly-v121) · [Walkthrough](#-first-5-minutes-walkthrough) · [Features](#-complete-22-page-workspace) · [Architecture](#-architecture) · [Run From Source](#-quick-start) · [Security](#-security--zero-knowledge-model) · [Compliance](#-privacy-legal--country-guidelines)

</div>

---

## ⬇️ Download & Install Koshly `v12.1`

> **Release Page:** [github.com/AkshatzOG/koshly/releases/tag/v12.1](https://github.com/AkshatzOG/koshly/releases/tag/v12.1)

| Platform | Direct Download | Size | SHA-256 Checksum |
| --- | --- | ---: | --- |
| **Windows (64-bit)** | [Koshly-windows-x64.exe](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-windows-x64.exe) | `15.54 MB` | `b49f98a85f286780eace71121c47228e09a6456d89e035ad6c7de821a1e0fea5` |
| **Android (APK)** | [Koshly-android-debug.apk](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-android-debug.apk) | `4.66 MB` | `1caf1694287c904dd9c150b8d76cb0b34534b32dace15e414007a375cc376a9a` |
| **Linux (64-bit)** | [Koshly-linux-x64.tar.gz](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-linux-x64.tar.gz) | `27.25 MB` | `d7473200a7a760691fc7ffdc3276fbde319c99785fa475182e32ce3c58e22c03` |
| **macOS &amp; iOS** | *Not bundled in `v12.1`* | — | See [macOS &amp; iOS status](#macos--ios-status) below |

### 🪟 Windows Installation Walkthrough (`.exe`)
No Python, browser tabs, or setup wizard required — Koshly runs in its **own native WebView2 desktop window** with the full local backend built in.

1. **Download** [`Koshly-windows-x64.exe`](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-windows-x64.exe) (15.54 MB) from the `v12.1` release.
2. *(Optional — verify integrity)* Open PowerShell and confirm the hash matches the table above:
   ```powershell
   Get-FileHash "$HOME\Downloads\Koshly-windows-x64.exe" -Algorithm SHA256
   ```
3. **Move the file** to a permanent folder if you like (for example, `Documents\Apps\Koshly\`) and double-click it to launch.
4. **If Windows SmartScreen appears** (*"Windows protected your PC"*):
   - This is expected because `v12.1` is an **unsigned** open-source build without a paid code-signing certificate yet — it is **not** a virus.
   - Click **More info** (small link under the message).
   - Click **Run anyway**.
   - *(Windows remembers your choice for that file, so it won't ask again next time.)*
5. **Where your data is saved:** All local data (`webview_storage`, `vault.sqlite3`, `.secret_key`) is stored safely inside:
   ```text
   %LOCALAPPDATA%\Koshly\
   ```
6. **Updating:** Download the newer `.exe` and replace the old one — your data in `%LOCALAPPDATA%\Koshly\` stays intact.
7. **Uninstalling:** Delete `Koshly-windows-x64.exe` (and optionally delete `%LOCALAPPDATA%\Koshly\` to wipe all local data permanently).

> **Note:** On older Windows 10 PCs without Microsoft Edge WebView2 Runtime, Koshly automatically falls back to a dedicated Chromium/Edge app window.

---

### 🤖 Android Installation Walkthrough (`.apk`)
A real installable **Capacitor Android** app containing all **22 pages** bundled locally inside the APK (`android:allowBackup="false"` so Android does **not** upload plaintext finance data to Google Drive).

1. **Download** [`Koshly-android-debug.apk`](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-android-debug.apk) (4.66 MB) directly on your Android phone.
2. *(Optional — verify integrity)* Confirm the SHA-256 hash matches `1caf1694287c904dd9c150b8d76cb0b34534b32dace15e414007a375cc376a9a`.
3. Tap the downloaded APK from your notification shade or **Files** app.
4. **Allow installing unknown apps** (only because this APK is not on the Google Play Store yet):
   - Tap **Settings** on the prompt → toggle **Allow from this source** ON → go back.
5. Tap **Install**, then tap **Open** (you can now turn *Allow from this source* back OFF for safety).
6. **What works inside the Android APK:**
   - **100% offline:** Dashboard, Transactions, Budgets, Goals, Portfolio, Family Splits + saved UPI ID/QR, Analytics, Weather Radar, Smart Insights, Money Lab, Money Pulse, Scam Shield, Notifications, Finance Arcade, Themes, Languages, Local Assistant, and encrypted **`.eavault`** backup/restore.
   - **Requires a backend server (optional):** Live FX rate proxy, cached Google News RSS, Zero-Knowledge cloud sync, and server-side Gemini AI proxy. Without a server, Koshly fails gracefully with zero fake rates or broken spinners.
7. **Updating & Uninstalling:**
   - Export an encrypted **`.eavault`** backup from **Vault &amp; Settings** first!
   - Install the newer APK over the existing one (or uninstall to wipe local app storage).

---

### 🐧 Linux Installation Walkthrough (`.tar.gz`)
1. **Download** [`Koshly-linux-x64.tar.gz`](https://github.com/AkshatzOG/koshly/releases/download/v12.1/Koshly-linux-x64.tar.gz) (27.25 MB).
2. Extract, verify, and run:
   ```bash
   sha256sum Koshly-linux-x64.tar.gz
   tar -xzf Koshly-linux-x64.tar.gz
   chmod +x Koshly-linux-x64
   ./Koshly-linux-x64
   ```
3. Local data is stored under `~/.local/share/Koshly/` (or `$XDG_DATA_HOME/Koshly`).

---

### macOS &amp; iOS Status
- **macOS (`.dmg`):** GitHub's free `macos-latest` arm64 runner pool had no available capacity during the `v12.1` build, so no `.dmg` was attached to `v12.1`. You can run Koshly from source on macOS right now (`pip install -r requirements-desktop.txt && python desktop_app.py`), or trigger the workflow manually later from the **Actions** tab.
- **iOS / iPadOS (`.ipa`):** Apple blocks direct `.ipa` sideloading for everyday users. Shipping an iPhone app requires a Mac with Xcode + an **Apple Developer Program (`$99/yr`)** account to distribute via TestFlight or the App Store using the exported `Koshly-offline-bundle` (`mobile_dist/`).

---

## 🧭 First 5 Minutes Walkthrough

Once Koshly opens on Windows, Android, or Linux, follow this quick flow to set everything up safely:

1. **Personalize (`Vault & Settings`):**
   - Pick any of the **4 palettes × 2 modes** (Light &amp; Dark = 8 themes: *Forest Spark*, *Editorial Ivory*, *Mint Studio*, *Ocean Sapphire*).
   - Select your **Language** (English, Hindi, Spanish, French, German, Portuguese, Japanese, or Arabic RTL) and **Display Currency** (`INR`, `USD`, `EUR`, `GBP`, `JPY`, `AED`, `SGD`, `CAD`, `AUD`, `CHF`, `BRL`, `ZAR`).
2. **Add Your First Transactions (`Transactions` or `Ctrl+K`):**
   - Click **+ Add** (or press `Ctrl+K` on desktop) and type naturally, e.g., `Swiggy dinner 420` or `Souled Store tshirt 1000`.
   - Koshly auto-categorizes unseen brands, detects typos/income, and remembers any category fix you make via `customRules`.
   - Have a bank statement? Jump to **Import Hub** (`/import`) to paste SMS alerts or map a CSV/TSV/JSON file.
3. **Set Budgets &amp; Savings Goals (`Budgets` / `Goals`):**
   - Use **Auto-Suggest** on Budgets (or ask `Ask Koshly`: *"set budget according to my salary"*), then create savings goals with target dates and ETA tracking.
4. **Configure Family &amp; UPI QR (`Family & Splits`):**
   - Add family/friends to split shared bills with minimal settlements, save your UPI ID, and upload your real UPI QR image locally.
5. **Explore Safety, Forecast &amp; Learning Tools:**
   - **Weather Radar** (`/forecast`) for 90-day cashflow &amp; crash-tests.
   - **Scam Shield** (`/shield`) to check suspicious UPI/SMS messages locally.
   - **Notifications** (`/notifications`) for end-of-month statement reminders and 80%/100% budget alerts.
   - **Finance Arcade** (`/arcade`) to play *Wealth Run* and 4 other money-skill games.
6. **Create Your Encrypted Backup (`Vault & Settings` → `E2E Encrypted Vault`):**
   - Enter a strong **Vault Passphrase** (write it down safely — **lost passphrases cannot be recovered**).
   - Click **Export `.eavault`** to save an **AES-256-GCM** encrypted backup file you can restore anytime on any device.

---

## Why Koshly?

Most personal finance apps ask you to hand over bank logins, tolerate ads, or trust plaintext cloud databases. **Koshly** flips that model:

- **Local-First by Default:** Your transactions, goals, family splits, UPI QR images, and custom rules live in your browser's IndexedDB (`ExpenseAnalyzerV5` v7) — zero sign-up required.
- **Zero-Knowledge Encryption:** Optional cloud sync encrypts your entire workspace locally with **PBKDF2-SHA256 (210,000 rounds) → AES-256-GCM**. The backend strictly rejects plaintext uploads (`HTTP 400`).
- **Global & Multilingual:** 8 languages (`en`, `hi`, `es`, `fr`, `de`, `pt`, `ja`, `ar` with automatic RTL), 12 currencies with **honest live FX** (`open.er-api.com`, zero fake fallback rates), and 4 palettes × 2 modes (**Light & Dark = 8 themes**).
- **Open-World Intelligence:** Pure-stdlib multi-signal categorizer handles global/multilingual brands, Hinglish, typos, unseen brand suffixes, `customRules` auto-learning, IQR anomaly detection, and fuzzy near-duplicate matching at **~14k–17k rows/sec**.
- **Workspace Modes (`All` · `Personal` · `Family` · `Business`) &amp; Guided Tour:** Focus your sidebar on what fits your life with one click, plus a 7-step interactive **Feature Tour** (compass icon in the topbar) so first-time users never miss a feature.
- **Built-In Trust & Compliance:** Dedicated Privacy Policy, Terms of Service, Security Trust Center, and searchable Country Guidelines covering 10 major jurisdictions.

---

## 📸 Complete 22-Page Workspace

### Money OS Core
| Route | Page | Highlights |
| --- | --- | --- |
| `/` | **Overview Dashboard** | Onboarding, 4 sparkline KPIs, Income vs. Expenses chart, category donut, budgets, quick actions |
| `/transactions` | **Transactions** | Multi-signal auto-categorizer + self-learning `customRules`, Flatpickr date picker, CSV import/export, duplicate/recurring flags |
| `/budgets` | **Budgets** | Monthly category limits + 1-click Auto-Suggest from last 90 days |
| `/goals` | **Savings Goals** | CRUD, quick/custom contributions, 3-month surplus ETA, confetti on completion |

### Wealth, Family & Imports
| Route | Page | Highlights |
| --- | --- | --- |
| `/portfolio` | **Portfolio** | Manual assets & liabilities, Net Worth, allocation donut, unrealized P&amp;L |
| `/family` | **Family &amp; Splits** | Minimal-settlement group splitter, saveable UPI ID + uploaded real UPI QR image, `upi://pay` links, IOUs, bill reminders |
| `/import` | **Import Hub** | Bank/UPI/broker CSV/TSV/JSON column mapper with preview + SMS/WhatsApp quick paste parser |

### Intelligence, Planning & Safety
| Route | Page | Highlights |
| --- | --- | --- |
| `/analytics` | **Analytics** | Custom date range, Cash Flow area, category/monthly/weekday breakdowns, recurring cadence, What-If Savings Booster |
| `/forecast` | **Weather Radar** | 90-day cashflow forecast (Clear / Tight / Storm), live Crash-Test simulator, print/PDF summary |
| `/insights` | **Smart Insights** | 0–100 Financial Health Score radial gauge, sub-score bars, spending alerts, weekend multiplier |
| `/lab` | **Money Lab** | Life-Hours converter (global `⏳` lens), 48-Hour Cool-Off Vault, Loan Prepayment Chess visualizer |
| `/pulse` | **Money Pulse** | 30-day Spending Seismograph, Web Audio **"Hear Your Month"**, 9-node real-data RPG skill tree, Money Wrapped PNG export |
| `/shield` | **Scam Shield** | Local UPI/SMS fraud scanner, Subscription Vampire Hunter, family cyber-safety checklist |
| `/news` | **Live News** | Daily Google News Business RSS (`IN`, `US`, `GB`, `EU`, `GLOBAL` × 5 topics), 24h cache + local bookmarks |
| `/notifications` | **Notifications** | Topbar bell badge + reminders for end-of-month statement upload, 80%/100% budget limits, due IOUs, goal milestones |
| `/arcade` | **Finance Arcade** | 5 interactive games including **Wealth Run** (3 meters, 4 leverages, boss waves, SWR freedom math), *Term Blitz*, *Budget Hero*, *Compound Quest*, *Scam Detector* |
| `/assistant` | **Ask Koshly** | Agentic assistant executing real local actions (log expense/income, 50/30/20 budgets, goals, IOUs) + opt-in Gemini/keyless proxy drawer |
| `/settings` | **Vault &amp; Settings** | 4×2 Theme Studio, 8 languages, live FX, festival mode preview, `.eavault` backup, Zero-Knowledge sync, App Lock, AES-256 Credential Locker |

### Trust, Legal & Global Compliance
| Route | Page | Highlights |
| --- | --- | --- |
| `/privacy` | **Privacy Policy** | Plain-language disclosure of local IndexedDB, zero-knowledge sync, external fetches, cookies, and deletion rights |
| `/terms` | **Terms of Service** | Financial non-advisory disclaimer, passphrase recovery rules, acceptable use, MIT license terms |
| `/guidelines` | **Country Guidelines** | Searchable overview for **India, EU/EEA, UK, US, Canada, Australia, Singapore, Japan, Brazil, UAE** + store publishing rules |
| `/security` | **Security Center** | Threat model, cipher parameters, HTTP hardening, honest limitations, responsible disclosure |

---

## 🏗 Architecture

```mermaid
flowchart LR
  subgraph Device["User Device (Local-First Browser / PWA)"]
    UI["22 Jinja Templates + 8 Themes + 8 Languages"]
    IDB["IndexedDB v7\n(tx, budgets, goals, family, locker)"]
    Crypto["Web Crypto API\nPBKDF2 210k -> AES-256-GCM"]
    Engine["Local JS Engine + Agent\n(core.js / agent.js / arcade.js)"]
    UI <--> Engine
    Engine <--> IDB
    IDB <--> Crypto
  end

  subgraph Server["Flask API (Optional / Self-Hosted)"]
    Flask["app.py (WSGI + Security Headers)"]
    Analyzer["analyzer.py (Pure stdlib)"]
    Vault["server_vault.py\nSQLite (scrypt + ciphertext only)"]
    FX["fx_service.py\nopen.er-api.com (6h cache)"]
    News["news_service.py\nGoogle News RSS (24h cache)"]
    AI["/api/assistant\nRate-limited Gemini proxy"]
    Flask --> Analyzer
    Flask --> Vault
    Flask --> FX
    Flask --> News
    Flask --> AI
  end

  Crypto -- "Opaque Ciphertext Only (PUT /api/vault/sync)" --> Vault
  UI -. "Opt-in public rates" .-> FX
  UI -. "Opt-in headlines" .-> News
  UI -. "Opt-in Cloud AI" .-> AI
```

### Tech Stack
| Layer | Technology |
| --- | --- |
| **Frontend** | Vanilla ES modules, HTML5, CSS3 design tokens (zero framework lock-in), bundled offline `ApexCharts`, `Flatpickr`, `Bootstrap Icons` |
| **Local Storage & Crypto** | IndexedDB (`ExpenseAnalyzerV5` v7), Service Worker PWA, Web Crypto API (`PBKDF2-SHA256`, `AES-256-GCM`) |
| **Backend** | Python 3.10+, Flask 3.x, Gunicorn / WSGI, pure stdlib `analyzer.py`, `fx_service.py`, `news_service.py` |
| **Auth & Cloud Vault** | SQLite (`server_vault.py`), Werkzeug `scrypt` password hashing, `HttpOnly` / `SameSite=Lax` sessions, per-IP rate limiting |
| **Testing** | Python `unittest` (page routes, security headers, zero-knowledge enforcement, analyzer accuracy & performance) |

---

## ⚡ Quick Start

### 1. Run Locally
```bash
git clone https://github.com/AkshatzOG/koshly.git
cd koshly
pip install -r requirements.txt
python app.py
```
Open **http://127.0.0.1:5000/** in your browser.

### 2. Run with Docker
```bash
docker build -t koshly .
docker run -p 8000:8000 -e FLASK_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_hex(32))')" koshly
```

### 3. Production WSGI (Gunicorn / Self-Hosted)
Entry point: `wsgi:application` ([wsgi.py](wsgi.py)).

### Environment Variables
| Variable | Required | Purpose |
| --- | --- | --- |
| `FLASK_SECRET_KEY` | Recommended (prod) | Strong random hex key for session cookies (falls back to `instance/.secret_key` locally) |
| `FLASK_SECURE_COOKIES` | Prod HTTPS (`1`) | Enables the `Secure` flag on session cookies |
| `FLASK_DEBUG` | Never in prod | Set `1` only during local development |
| `EA_VAULT_DB` | Optional | Custom path for the SQLite zero-knowledge vault database |
| `GEMINI_API_KEY` | Optional | Enables Tier-1 Gemini (`gemini-2.5-flash`) replies on `/api/assistant` |
| `GEMINI_MODEL` | Optional | Overrides the Gemini model ID |

---

## 🧪 Tests & Benchmarks

Run the full automated test suite:
```bash
python -m unittest tests/test_app.py -v
```

Latest verified benchmark (`analyzer.analyze_expenses`, pure Python stdlib):
| Dataset Size | Elapsed Time | Throughput |
| ---: | ---: | ---: |
| 10,000 rows | `0.591 s` | **16,921 rows/sec** |
| 50,000 rows | `3.647 s` | **13,709 rows/sec** |
| 100,000 rows | `6.994 s` | **14,298 rows/sec** |

---

## 🔒 Security & Zero-Knowledge Model

- **Zero-knowledge sync:** Plaintext uploads to `PUT /api/vault/sync` are rejected with `HTTP 400`. Only client-encrypted `AES-256-GCM` envelopes with `salt`, `iv`, `cipher`, and `ciphertext` are stored.
- **Credential Locker:** Optional local-only encrypted store inside IndexedDB — never transmitted to any server.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cache-Control: no-store` on `/api/*`.
- **Full details & pre-launch checklist:** See [SECURITY.md](SECURITY.md) or visit `/security` inside the app.

> **Important:** No software is "100% unhackable." Losing your **Vault Passphrase** makes encrypted `.eavault` backups and cloud blobs permanently unrecoverable by design.

---

## 🛠 How Installers Are Built (GitHub Actions)

Koshly no longer relies on a shared hosted website — every installer is compiled cleanly from source via [`.github/workflows/build-apps.yml`](.github/workflows/build-apps.yml):

| Package | Runtime | Runner |
| --- | --- | --- |
| **`Koshly-windows-x64.exe`** | **Native WebView2 window** via `pywebview` ([desktop_app.py](desktop_app.py)) — full local Flask backend on `127.0.0.1`, persistent storage in `%LOCALAPPDATA%\Koshly\` | `windows-latest` |
| **`Koshly-macos.dmg`** | **Native WKWebView `.app`** packaged as a macOS `.dmg` *(skips release blocking if runner pool is full)* | `macos-latest` |
| **`Koshly-linux-x64.tar.gz`** | Standalone Linux desktop binary (uses `pywebview` / Chromium app fallback) | `ubuntu-latest` |
| **`Koshly-android-debug.apk`** | Offline-first **Capacitor Android** app with all 22 pages, IndexedDB, AES-256-GCM, and `android:allowBackup="false"` ([build_mobile.py](build_mobile.py)) | `ubuntu-latest` |

### Trigger a Fresh Build
No Android Studio, Rust, Xcode, or PyInstaller needed on your PC:
1. Open the **Actions** tab on GitHub → select **Build Desktop (Win/macOS/Linux) &amp; Android APK** → click **Run workflow** (or push a new tag like `git tag v12.2 && git push origin v12.2`).
2. Download the installers from **Artifacts** or directly from the **Releases** page on tag pushes.
3. For signed Android updates that install cleanly over older versions, follow **[docs/ANDROID_SIGNING.md](docs/ANDROID_SIGNING.md)** (4 GitHub Secrets + 2-backup keystore checklist).

> **New in V12.2 (on `main`):** Password-protected bank PDF parser (`/api/import/pdf` via `pypdf` for HDFC/ICICI/SBI/Axis/Kotak), **30-day Trash Bin** with Undo toast (IndexedDB v8), **multi-currency Portfolio totals** using live cached FX rates, honest **Capacitor native bridge** (Biometric unlock, Camera QR, native Save/Share sheet), **Playwright E2E UI tests** in CI, and weekly **Dependabot** security updates.

> **Trust &amp; Signing Note:** Unsigned desktop apps and debug APKs trigger OS warnings (Windows SmartScreen, macOS Gatekeeper, Android "Install unknown apps") until signed with a code-signing certificate / Microsoft Store submission / Apple Developer ID (`$99/yr`) / Android release keystore (Google Play `$25` one-time).

---

## 🌍 Privacy, Legal & Country Guidelines

Koshly includes dedicated built-in transparency pages:
- **Privacy Policy** (`/privacy`)
- **Terms of Service** (`/terms`)
- **Country Guidelines** (`/guidelines`) — India (DPDP/RBI/SEBI), EU/EEA (GDPR/PSD2), UK (UK GDPR/FCA), USA (CCPA/CPRA/SEC), Canada (PIPEDA), Australia (Privacy Act/ASIC), Singapore (PDPA/MAS), Japan (APPI/FSA), Brazil (LGPD/BCB), UAE (PDPL)
- **Security Center** (`/security`)

> **Disclaimer:** Koshly is an educational and personal record-keeping tool — **not** licensed financial, investment, tax, or legal advice. Commercial operators must review compliance obligations with qualified local legal counsel.

---

## 🕰 Project Evolution & History

All earlier Git commits from the initial prototype through **V5.3** are preserved in this repository's Git history (`git log --oneline`). Versions **V6 through V12** were consolidated and released together in commit `6f2628f` when the project was rebranded from *Expense Analyzer* to **Koshly**.

---

## ⚖️ Intellectual Property, Anti-Cloning &amp; License Notice

> **Copyright © 2026–2027 Ash (AkshatzOG). All Rights Reserved.**  
> **Koshly is proprietary software.** Viewing this repository does **not** grant an MIT or open-source license.

Strictly **prohibited** without prior written permission (see full terms in [LICENSE.md](LICENSE.md)):
- **No copying, cloning, or redistribution** of Koshly's source code, exclusive features, UI/UX, or brand assets.
- **No reverse engineering (`REA`)**, decompiling, disassembling, or extracting internal logic from compiled installers (`.exe`, `.apk`, `.dmg`, `.tar.gz`).
- **No automated/AI agentic scraping or feature cloning** to build derivative or competing apps.
- **Patent &amp; Trademark Notice:** Certain features and workflows may be protected by copyright, trademark, trade secrets, and/or pending or future patent applications.

To request licensing, collaborations, or bug reports, contact the maintainer via [github.com/AkshatzOG/koshly](https://github.com/AkshatzOG/koshly).
