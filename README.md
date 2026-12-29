<div align="center">

<img src="static/icon.svg" alt="Koshly logo" width="76" height="76">

# Koshly V12

**Local-first, zero-knowledge E2E-encrypted personal money OS.**  
Expense intelligence · 90-day weather radar · Family splits &amp; UPI QR · Live global FX &amp; news · Finance Arcade · Multi-language UI · Agentic assistant.

[![Version](https://img.shields.io/badge/version-V12.0-B4F105?style=flat-square&labelColor=051C12)](https://github.com/AkshatzOG/koshly)
[![License: MIT](https://img.shields.io/badge/license-MIT-10B981?style=flat-square&labelColor=051C12)](LICENSE.md)
[![Python](https://img.shields.io/badge/python-3.10+-38BDF8?style=flat-square&labelColor=051C12)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/flask-3.x-E2E8F0?style=flat-square&labelColor=051C12)](https://flask.palletsprojects.com/)
[![Encryption](https://img.shields.io/badge/vault-AES--256--GCM-F59E0B?style=flat-square&labelColor=051C12)](SECURITY.md)
[![Offline Ready](https://img.shields.io/badge/PWA-offline%20ready-2DD4BF?style=flat-square&labelColor=051C12)](static/manifest.webmanifest)

[Features](#-complete-22-page-workspace) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [Security](#-security--zero-knowledge-model) · [Native App Roadmap](#-mobile--desktop-app-roadmap) · [Compliance](#-privacy-legal--country-guidelines)

</div>

---

## Why Koshly?

Most personal finance apps ask you to hand over bank logins, tolerate ads, or trust plaintext cloud databases. **Koshly** flips that model:

- **Local-First by Default:** Your transactions, goals, family splits, UPI QR images, and custom rules live in your browser's IndexedDB (`ExpenseAnalyzerV5` v7) — zero sign-up required.
- **Zero-Knowledge Encryption:** Optional cloud sync encrypts your entire workspace locally with **PBKDF2-SHA256 (210,000 rounds) → AES-256-GCM**. The backend strictly rejects plaintext uploads (`HTTP 400`).
- **Global & Multilingual:** 8 languages (`en`, `hi`, `es`, `fr`, `de`, `pt`, `ja`, `ar` with automatic RTL), 12 currencies with **honest live FX** (`open.er-api.com`, zero fake fallback rates), and 4 palettes × 2 modes (**Light & Dark = 8 themes**).
- **Open-World Intelligence:** Pure-stdlib multi-signal categorizer handles global/multilingual brands, Hinglish, typos, unseen brand suffixes, `customRules` auto-learning, IQR anomaly detection, and fuzzy near-duplicate matching at **~14k–17k rows/sec**.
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

## 📱 Distributable Apps (Windows `.exe`, macOS `.dmg`, Linux &amp; Android `.apk`)

Koshly no longer relies on a shared hosted website — users can run it directly as a **native desktop app** or **offline-first Android `.apk`**:

| Package | Runtime | How It Is Built |
| --- | --- | --- |
| **`Koshly-windows-x64.exe`** | **Native WebView2 window** via `pywebview` ([desktop_app.py](desktop_app.py)) — full local Flask backend on `127.0.0.1`, persistent storage in `%LOCALAPPDATA%\Koshly\` | GitHub Actions (`windows-latest`) |
| **`Koshly-macos.dmg`** | **Native WKWebView `.app`** packaged as a macOS `.dmg` | GitHub Actions (`macos-latest`) |
| **`Koshly-linux-x64.tar.gz`** | Standalone Linux desktop binary (uses `pywebview` / Chromium app fallback) | GitHub Actions (`ubuntu-latest`) |
| **`Koshly-android-debug.apk`** | Offline-first **Capacitor Android** app with all 22 pages, IndexedDB, AES-256-GCM, and `android:allowBackup="false"` ([build_mobile.py](build_mobile.py)) | GitHub Actions (`ubuntu-latest`) |
| **iOS (`.ipa`)** | Reuse `Koshly-offline-bundle` with Capacitor + Xcode on macOS (requires Apple Developer Program, `$99/yr`, for TestFlight/App Store) | Manual / Future release |

### Build All Installers Automatically via GitHub Actions
No Android Studio, Rust, Xcode, or PyInstaller needed on your PC:
1. Open the **Actions** tab on GitHub → select **Build Desktop (Win/macOS/Linux) &amp; Android APK** → click **Run workflow** (or push a tag like `git tag v12.1 && git push origin v12.1`).
2. Download the installers from the workflow **Artifacts** (or directly from the **Releases** page on tag pushes).

> **Trust &amp; Signing Note:** Unsigned desktop apps and debug APKs trigger OS warnings (Windows SmartScreen, macOS Gatekeeper, Android "Install unknown apps") until signed with a code-signing certificate / Apple Developer ID (`$99/yr`) / Android release keystore (Google Play `$25` one-time).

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

## 🤝 Contributing & License

Pull requests, bug reports, localization fixes, and security advisories are welcome at [github.com/AkshatzOG/koshly](https://github.com/AkshatzOG/koshly).

Licensed under the **MIT License** — see [LICENSE.md](LICENSE.md).
