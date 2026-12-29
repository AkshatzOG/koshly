# Koshly V10

A ship-ready, local-first, zero-knowledge E2E-encrypted personal money OS — combining expense analytics, family splits, live global finance news, festival-aware UX, interactive learning games, cross-domain money tools, and an embedded multi-turn AI drawer.

## 17 Complete Pages
| Route | Page | What It Does |
| --- | --- | --- |
| `/` | Dashboard | Onboarding, 4 sparkline KPIs, Income vs. Expenses bars, recent ledger, category donut, budgets, Arcade promo |
| `/transactions` | Transactions | 4-layer brand + product-noun auto-categorizer (self-learning `customRules`), Flatpickr, CSV import/export, duplicate/recurring flags |
| `/import` | Import Hub | Bank/UPI/Broker CSV/TSV/JSON column mapper + preview + **SMS/WhatsApp Quick Paste Parser** |
| `/analytics` | Analytics | Flatpickr range, Cash Flow area, category/monthly/weekday charts, recurring cadence, What-If Savings Booster |
| `/forecast` | Weather Radar | 90-day cashflow forecast (Clear/Tight/Storm banner), live Crash-Test simulator, Print/PDF brief |
| `/lab` | Money Lab | Life-Hours Converter (+ global `⏳` lens), 48-Hour Cool-Off Vault, Loan Prepayment Chess Visualizer |
| `/pulse` | Money Pulse | 30-day Spending Seismograph, Web Audio **"Hear Your Month"**, Real-Data RPG Skill Tree, **Money Wrapped PNG** |
| `/shield` | Scam Shield | Local UPI/SMS Fraud Firewall, Subscription Vampire Hunter, Family Cyber Safety Checklist |
| `/news` | Live News | Daily global & country-specific business RSS (`IN`, `US`, `GB`, `EU`, `GLOBAL`), 24h cache + refresh + local bookmarks |
| `/budgets` | Budgets | Monthly category limits + 1-click Auto-Suggest from last 90 days |
| `/goals` | Savings Goals | CRUD, quick/custom contributions, optional ledger link, 3-mo surplus ETA, confetti on completion |
| `/family` | Family & Splits | Shared bill splitter, minimal-settlement algorithm, `upi://pay` settle links, IOUs, bill/EMI reminders |
| `/portfolio` | Portfolio | Manual assets & liabilities, Net Worth, allocation donut, unrealized P&L |
| `/insights` | Smart Insights | 0–100 Financial Health Score radial gauge, sub-score bars, alerts, AI readiness |
| `/assistant` | Ask Koshly | Multi-turn assistant (embedded slide-out drawer on every page + full page view), private local engine + opt-in Gemini/fallback proxy |
| `/arcade` | Finance Arcade | 5 games incl. flagship **Wealth Run** (3 meters, 4 leverages, boss waves, SWR freedom math), XP, levels, badges |
| `/settings` | Vault & Settings | 4 themes, Festival Mode preview, global `⏳ Life-Hours` rate, **AES-256-GCM `.eavault`**, **Zero-Knowledge Cloud Sync** (`scrypt` + SQLite), App Lock |

## Run Locally & Test
```bash
pip install -r requirements.txt
python app.py
python -m unittest tests/test_app.py -v
```

## Deploy
- **PythonAnywhere / Gunicorn:** `wsgi:application` ([wsgi.py](wsgi.py))
- **Docker:** `docker build -t koshly . && docker run -p 8000:8000 -e FLASK_SECRET_KEY=... koshly`
- **Security model:** See [SECURITY.md](SECURITY.md).
