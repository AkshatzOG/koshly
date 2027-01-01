/* =========================================================================
   KOSHLY V12 — Interactive First-Time Feature Walkthrough ("Zero FOMO Tour")
   Shows once on first visit to `/`, replayable anytime via the topbar
   compass button (`#tourBtn`). Includes live Workspace Mode selector.
   ========================================================================= */
window.EA_TOUR = (() => {
  const DONE_KEY = 'koshly_tour_done_v1';

  const STEPS = [
    {
      badge: '1 / 7 · Welcome',
      icon: 'bi-stars',
      title: 'Welcome to Koshly — your Money OS',
      body: 'Everything runs local-first with zero ads or bank passwords. Pick a workspace mode below to focus your sidebar on what matters to you (nothing is ever deleted — switch anytime!).',
      href: null,
      cta: null,
      showModes: true,
    },
    {
      badge: '2 / 7 · Smart Ledger',
      icon: 'bi-arrow-left-right',
      title: 'Quick-Log & Self-Learning Categorizer',
      body: 'Press Ctrl+K anywhere or open Transactions to log naturally (e.g. "Swiggy dinner 420" or "gta6 1000"). Koshly detects brands, typos, duplicates, and learns every fix you make.',
      href: '/transactions',
      cta: 'Open Transactions',
    },
    {
      badge: '3 / 7 · Zero-Typing Imports',
      icon: 'bi-file-earmark-pdf-fill',
      title: 'Bank PDFs, CSVs & SMS Paste',
      body: 'Drop HDFC, ICICI, SBI, Axis, or Kotak statements — even password-protected PDFs (decrypted in memory only) — or paste messy SMS alerts to auto-extract transactions in seconds.',
      href: '/import',
      cta: 'Open Import Hub',
    },
    {
      badge: '4 / 7 · Intelligence & Planning',
      icon: 'bi-cloud-sun-fill',
      title: '90-Day Weather Radar, Money Lab & Pulse',
      body: 'Simulate cashflow storms 90 days ahead, convert prices into Work Hours, cool off impulse buys for 48 hours, hear your spending month, and export a Money Wrapped PNG.',
      href: '/forecast',
      cta: 'Explore Weather Radar',
    },
    {
      badge: '5 / 7 · Family & Real UPI',
      icon: 'bi-people-fill',
      title: 'Family Splits, IOUs & Saved UPI QR',
      body: 'Track shared bills with a minimal-settlement algorithm, save your real UPI ID & QR image locally, launch upi://pay settle links, and stay on top of EMIs and reminders.',
      href: '/family',
      cta: 'Open Family Hub',
    },
    {
      badge: '6 / 7 · Protection & Mastery',
      icon: 'bi-controller',
      title: 'Scam Shield, Live News & Finance Arcade',
      body: 'Scan suspicious UPI/SMS messages locally, hunt forgotten Subscription Vampires, read daily country-specific business news, and level up money skills inside Wealth Run!',
      href: '/arcade',
      cta: 'Launch Arcade',
    },
    {
      badge: '7 / 7 · Encryption & Safety',
      icon: 'bi-shield-lock-fill',
      title: 'AES-256 Vault, 30-Day Trash & Themes',
      body: 'Deleted items stay recoverable in the 30-day Trash Bin. Export AES-256-GCM .eavault backups, switch across 8 Light/Dark themes & 8 languages, and lock your app with a passcode.',
      href: '/settings',
      cta: 'Open Vault & Settings',
    },
  ];

  let idx = 0;
  let overlay = null;

  function close() {
    overlay?.remove();
    overlay = null;
    try { localStorage.setItem(DONE_KEY, '1'); } catch {}
  }

  function render() {
    if (!overlay) return;
    const s = STEPS[idx];
    const modeNow = (window.EA_UX?.getWorkspace?.() || localStorage.getItem('koshly_workspace_mode') || 'all');

    overlay.innerHTML = `
      <div class="tour-card" role="dialog" aria-modal="true" aria-label="Koshly Feature Walkthrough">
        <div class="tour-top">
          <span class="tag tag-accent">${s.badge}</span>
          <button type="button" class="tour-close" id="tourCloseBtn" aria-label="Close tour"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="tour-icon-wrap"><i class="bi ${s.icon}"></i></div>
        <h2>${s.title}</h2>
        <p class="muted">${s.body}</p>
        ${s.showModes ? `
          <div class="tour-mode-grid">
            ${[
              ['all', 'All Features', 'bi-grid-3x3-gap', 'Every one of the 22 pages'],
              ['personal', 'Personal', 'bi-person-fill', 'Budgets, goals, wealth, lab & arcade'],
              ['family', 'Family', 'bi-people-fill', 'Splits, UPI QR, shared bills & safety'],
              ['business', 'Business', 'bi-briefcase-fill', 'Ledger, PDF import, analytics & forecast'],
            ].map(([id, label, icon, desc]) => `
              <button type="button" class="tour-mode-btn ${modeNow === id ? 'active' : ''}" data-tour-mode="${id}">
                <i class="bi ${icon}"></i>
                <strong>${label}</strong>
                <small>${desc}</small>
              </button>
            `).join('')}
          </div>
        ` : ''}
        <div class="tour-dots">${STEPS.map((_, i) => `<span class="${i === idx ? 'on' : ''}"></span>`).join('')}</div>
        <div class="tour-actions">
          <button type="button" class="btn-secondary btn-sm" id="tourPrevBtn" ${idx === 0 ? 'disabled' : ''}>← Back</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${s.href ? `<a href="${s.href}" class="btn-secondary btn-sm" id="tourJumpBtn">${s.cta} →</a>` : ''}
            ${idx < STEPS.length - 1
              ? `<button type="button" class="btn-primary btn-sm" id="tourNextBtn">Next →</button>`
              : `<button type="button" class="btn-primary btn-sm" id="tourDoneBtn">Start Using Koshly ✓</button>`}
          </div>
        </div>
      </div>`;

    overlay.querySelector('#tourCloseBtn')?.addEventListener('click', close);
    overlay.querySelector('#tourPrevBtn')?.addEventListener('click', () => {
      if (idx > 0) { idx--; render(); }
    });
    overlay.querySelector('#tourNextBtn')?.addEventListener('click', () => {
      if (idx < STEPS.length - 1) { idx++; render(); }
    });
    overlay.querySelector('#tourDoneBtn')?.addEventListener('click', close);
    overlay.querySelector('#tourJumpBtn')?.addEventListener('click', () => {
      try { localStorage.setItem(DONE_KEY, '1'); } catch {}
    });
    overlay.querySelectorAll('[data-tour-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        window.EA_UX?.setWorkspace?.(b.dataset.tourMode);
        render();
      });
    });
  }

  function start(force = false) {
    if (!force) {
      try {
        if (localStorage.getItem(DONE_KEY) === '1') return;
      } catch {}
    }
    idx = 0;
    overlay?.remove();
    overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    overlay.id = 'koshlyTourOverlay';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });
    document.body.appendChild(overlay);
    render();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tourBtn')?.addEventListener('click', () => start(true));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay) close();
    });
    // Auto-launch once on Dashboard for first-time visitors
    if (window.location.pathname === '/' || window.location.pathname.endsWith('/index.html')) {
      setTimeout(() => start(false), 650);
    }
  });

  return { start, close };
})();
