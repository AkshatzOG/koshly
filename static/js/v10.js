/* =========================================================================
   KOSHLY V10 — Live Finance News, Festival & Special Day Mode,
   and Embedded Slide-Out AI Drawer (inspired by Click-Book's pattern).
   ========================================================================= */
window.EA_V10 = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  // ------------------------------------------------------------------
  // 1. Festival & Special Day Adaptive Mode (2025-2028 Calendar)
  // ------------------------------------------------------------------
  const FESTIVALS = [
    { id: 'diwali', emoji: '🪔', name: 'Diwali', glow: 'rgba(245, 158, 11, 0.22)', msg: 'Happy Diwali! Track festival gifts, sweets & bonus wisely without post-festival bill shock.', cta: 'Split Gifts', href: '/family', dates: ['2025-10-20', '2026-11-08', '2027-10-29', '2028-10-17'] },
    { id: 'holi', emoji: '🎨', name: 'Holi', glow: 'rgba(236, 72, 153, 0.18)', msg: 'Happy Holi! Celebrate bright — keep party splits tidy inside Family Hub.', cta: 'Open Splits', href: '/family', dates: ['2025-03-14', '2026-03-04', '2027-03-22', '2028-03-11'] },
    { id: 'eid', emoji: '🌙', name: 'Eid Mubarak', glow: 'rgba(16, 185, 129, 0.20)', msg: 'Eid Mubarak! Log Eidi gifts, charity, and feast expenses easily.', cta: 'Track Goals', href: '/goals', dates: ['2025-03-31', '2026-03-20', '2027-03-10', '2028-02-27'] },
    { id: 'ganesh', emoji: '✨', name: 'Ganesh Chaturthi', glow: 'rgba(249, 115, 22, 0.20)', msg: 'Ganpati Bappa Morya! Plan decor, prasad & family contributions seamlessly.', cta: 'Add Split', href: '/family', dates: ['2025-08-27', '2026-09-14', '2027-09-04', '2028-08-23'] },
    { id: 'dussehra', emoji: '🏹', name: 'Dussehra', glow: 'rgba(234, 179, 8, 0.20)', msg: 'Happy Dussehra! Defeat one bad money habit today in the Cool-Off Vault.', cta: 'Money Lab', href: '/lab', dates: ['2025-10-02', '2026-10-20', '2027-10-09', '2028-09-27'] },
    { id: 'rakhi', emoji: '🧵', name: 'Raksha Bandhan', glow: 'rgba(244, 63, 94, 0.18)', msg: 'Happy Raksha Bandhan! Put a cool-off check on impulse gifts before checkout.', cta: 'Cool-Off Vault', href: '/lab', dates: ['2025-08-09', '2026-08-28', '2027-08-17', '2028-08-05'] },
    { id: 'budget_day', emoji: '📜', name: 'Union Budget Day', glow: 'rgba(14, 165, 233, 0.20)', msg: 'Union Budget Day (Feb 1)! Catch tax slab, market & personal finance updates live.', cta: 'Read Budget News', href: '/news', mmdd: '02-01' },
    { id: 'new_fy', emoji: '📊', name: 'New Financial Year', glow: 'rgba(180, 241, 5, 0.22)', msg: 'Happy New Financial Year (Apr 1)! Fresh start — review budgets & reset annual goals.', cta: 'Review Budgets', href: '/budgets', mmdd: '04-01' },
    { id: 'savings_day', emoji: '🏦', name: 'World Savings Day', glow: 'rgba(22, 163, 74, 0.20)', msg: 'World Savings Day (Oct 31)! Add a bonus boost to any goal and earn a celebration burst.', cta: 'Boost a Goal', href: '/goals', mmdd: '10-31' },
    { id: 'new_year', emoji: '🎆', name: 'New Year', glow: 'rgba(180, 241, 5, 0.24)', msg: 'Happy New Year! Set your boldest savings goals and check your 90-day Weather Radar.', cta: 'Set Goals', href: '/goals', mmdd: '01-01' },
    { id: 'republic', emoji: '🇮🇳', name: 'Republic Day', glow: 'rgba(249, 115, 22, 0.18)', msg: 'Happy Republic Day! Check today’s India market & economy headlines.', cta: 'India News', href: '/news', mmdd: '01-26' },
    { id: 'independence', emoji: '🇮🇳', name: 'Independence Day', glow: 'rgba(22, 163, 74, 0.18)', msg: 'Happy Independence Day! Build your own Financial Independence score in Wealth Run.', cta: 'Play Wealth Run', href: '/arcade', mmdd: '08-15' },
    { id: 'christmas', emoji: '🎄', name: 'Christmas', glow: 'rgba(220, 38, 38, 0.18)', msg: 'Merry Christmas! Track holiday gifts, dinners, and end-of-year splits cleanly.', cta: 'Family Splits', href: '/family', mmdd: '12-25' },
  ];

  function detectActiveFestival() {
    let preview = '';
    try { preview = localStorage.getItem('koshly_festival_preview') || ''; } catch {}
    if (preview === 'none') return null;
    if (preview) {
      const picked = FESTIVALS.find((f) => f.id === preview);
      if (picked) return picked;
    }
    const today = C.todayISO();
    const mmdd = today.slice(5);
    return FESTIVALS.find((f) => (f.dates && f.dates.includes(today)) || f.mmdd === mmdd) || null;
  }

  function initFestivalMode() {
    const existing = $('festivalBanner');
    if (existing) existing.remove();

    const fest = detectActiveFestival();
    if (!fest) return;

    const main = document.querySelector('.main');
    const topbar = document.querySelector('.topbar');
    if (!main || !topbar) return;

    const banner = document.createElement('div');
    banner.id = 'festivalBanner';
    banner.className = 'festival-banner';
    banner.style.setProperty('--fest-glow', fest.glow);
    banner.innerHTML = `
      <div class="fest-left">
        <span class="fest-emoji">${fest.emoji}</span>
        <div>
          <strong>${C.esc(fest.name)} Special Mode</strong>
          <span>${C.esc(fest.msg)}</span>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <a href="${fest.href}" class="btn-accent btn-sm">${C.esc(fest.cta)} →</a>
        <button type="button" class="icon-btn" id="festDismiss" style="width:28px;height:28px;font-size:12px;" title="Dismiss today"><i class="bi bi-x"></i></button>
      </div>`;
    topbar.insertAdjacentElement('afterend', banner);
    $('festDismiss')?.addEventListener('click', () => {
      try { localStorage.setItem('koshly_festival_preview', 'none'); } catch {}
      banner.remove();
    });
  }

  // ------------------------------------------------------------------
  // 2. Slide-Out AI Drawer (Click-Book pattern! Embedded on every page)
  // ------------------------------------------------------------------
  const drawerHistory = [];

  async function localCopilotReply(q) {
    const lower = q.toLowerCase();
    const today = C.todayISO();
    const month = await C.analyze({ startDate: `${today.slice(0, 7)}-01`, endDate: today });
    const pf = C.computePortfolioTotals();
    if (/owe|split|family|iou/.test(lower)) {
      const ious = C.state.family.filter((x) => x.kind === 'iou' && !x.settled);
      const lent = ious.filter((x) => x.direction === 'lent').reduce((s, x) => s + Number(x.amount), 0);
      const borrowed = ious.filter((x) => x.direction === 'borrowed').reduce((s, x) => s + Number(x.amount), 0);
      return `Family snapshot: ${C.money(lent)} owed to you, ${C.money(borrowed)} you owe. Open /family to settle with UPI deep links!`;
    }
    if (/net worth|portfolio|stock|asset|debt/.test(lower)) {
      return `Net Worth: ${C.money(pf.netWorth)} (Assets ${C.money(pf.assets)} − Liabilities ${C.money(pf.liabilities)}, P&L ${pf.pnl >= 0 ? '+' : ''}${pf.pnlPct.toFixed(1)}%).`;
    }
    if (/goal|save/.test(lower)) {
      return C.state.goals.length
        ? C.state.goals.map((g) => `• ${g.name}: ${C.money(g.saved)} / ${C.money(g.target)}`).join('\n')
        : 'No goals yet — visit /goals to create your first target!';
    }
    if (/budget|over|alert/.test(lower)) {
      const over = month.budget_status.filter((b) => b.budget > 0 && b.spent > b.budget);
      return over.length
        ? `Over budget:\n${over.map((b) => `• ${b.category}: ${C.money(b.spent)} / ${C.money(b.budget)}`).join('\n')}`
        : `All category budgets are under control! Health Score: ${month.health_score?.score ?? 0}/100.`;
    }
    if (/news|market|budget day|rbi|fed/.test(lower)) {
      return 'Head to /news for live daily global & country-specific finance headlines (India, US, UK, Europe, Global)!';
    }
    for (const cat of C.CATEGORIES) {
      if (lower.includes(cat.toLowerCase())) {
        return `${cat} this month: ${C.money(month.category_totals[cat] || 0)} (budget ${C.money(C.state.budgets[cat] || 0)}).`;
      }
    }
    return `This month: Spent ${C.money(month.total)}, Income ${C.money(month.income_total)}, Net ${C.money(month.net_total)}, Savings ${month.savings_rate}% (Health ${month.health_score?.score ?? 0}/100).`;
  }

  function initCopilotDrawer() {
    const fab = document.querySelector('.copilot-fab');
    if (!fab) return;

    fab.addEventListener('click', (e) => {
      e.preventDefault();
      let drawer = $('koshlyDrawer');
      if (!drawer) {
        drawer = document.createElement('aside');
        drawer.id = 'koshlyDrawer';
        drawer.className = 'ai-drawer';
        drawer.innerHTML = `
          <div class="ai-drawer-head">
            <div>
              <strong><i class="bi bi-stars" style="color:var(--accent);"></i> Ask Koshly</strong>
              <small class="muted block">Embedded assistant · Local-first by default</small>
            </div>
            <button type="button" class="icon-btn" id="aiDrawerClose" aria-label="Close"><i class="bi bi-x-lg"></i></button>
          </div>
          <label class="check" style="padding:8px 16px;border-bottom:1px solid var(--border);font-size:12px;">
            <input type="checkbox" id="aiDrawerCloud"> Opt-in Cloud AI (Gemini / fallback)
          </label>
          <div class="ai-drawer-feed" id="aiDrawerFeed">
            <div class="chat-bubble bot">Hey! I’m right here on every page. Ask about your spending, net worth, splits, goals, or finance terms — zero tab switching!</div>
          </div>
          <form class="ai-drawer-form" id="aiDrawerForm">
            <input id="aiDrawerInput" type="text" placeholder="Ask anything..." autocomplete="off" required>
            <button type="submit" class="btn-primary btn-sm"><i class="bi bi-send-fill"></i></button>
          </form>`;
        document.body.appendChild(drawer);
        $('aiDrawerClose').onclick = () => drawer.classList.remove('open');

        $('aiDrawerForm').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const input = $('aiDrawerInput');
          const feed = $('aiDrawerFeed');
          const q = input.value.trim();
          if (!q) return;
          input.value = '';

          const add = (txt, role) => {
            const b = document.createElement('div');
            b.className = `chat-bubble ${role}`;
            b.textContent = txt;
            feed.appendChild(b);
            feed.scrollTop = feed.scrollHeight;
            return b;
          };
          add(q, 'user');
          if (!C.state.loaded) await C.loadState();

          let reply = '';
          const useCloud = $('aiDrawerCloud').checked;
          if (useCloud) {
            const wait = add('Thinking…', 'bot');
            try {
              const month = await C.analyze();
              const summary = `Month spend: ${C.money(month.total)}, Income: ${C.money(month.income_total)}, Savings: ${month.savings_rate}%, Health: ${month.health_score?.score}/100, Top category: ${month.top_category}, Net worth: ${C.money(C.computePortfolioTotals().netWorth)}.`;
              const res = await fetch('/api/assistant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  question: q,
                  contextSummary: summary,
                  history: drawerHistory.slice(-6),
                  allowKeyless: true,
                }),
              });
              const data = await res.json();
              if (data.configured && data.reply) reply = data.reply;
            } catch {}
            wait.remove();
          }
          if (!reply) reply = await window.EA_AGENT.execute(q);
          add(reply, 'bot');
          drawerHistory.push({ role: 'user', content: q }, { role: 'assistant', content: reply });
        });
      }
      drawer.classList.toggle('open');
      setTimeout(() => $('aiDrawerInput')?.focus(), 120);
    });
  }

  // ------------------------------------------------------------------
  // 3. Live Finance News Controller (/news)
  // ------------------------------------------------------------------
  async function news() {
    if (!$('newsGrid')) return;
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('koshly_saved_news') || '[]'); } catch {}
    let region = 'IN';
    try { region = localStorage.getItem('koshly_news_region') || 'IN'; } catch {}
    let topic = 'all';
    $('newsRegion').value = region;

    const timeAgo = (iso) => {
      if (!iso) return 'Today';
      const diffHrs = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600000));
      if (diffHrs < 1) return 'Just now';
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return `${Math.floor(diffHrs / 24)}d ago`;
    };

    const renderSaved = () => {
      $('savedNewsList').innerHTML = saved.length
        ? saved.map((a, idx) => `
          <div class="settlement-card">
            <a href="${C.esc(a.link)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;font-size:13px;">${C.esc(a.title)}</a>
            <button type="button" class="btn-secondary btn-sm" data-unsave="${idx}">Remove</button>
          </div>`).join('')
        : '<p class="muted">Bookmark any headline to keep it here for quick reading.</p>';
    };

    const load = async (force = false) => {
      $('newsGrid').innerHTML = '<div class="panel"><p class="muted">Fetching trusted headlines…</p></div>';
      try {
        const res = await fetch(`/api/news?region=${encodeURIComponent(region)}&topic=${encodeURIComponent(topic)}&refresh=${force ? '1' : '0'}`);
        const data = await res.json();
        $('newsMeta').textContent = data.live
          ? `${data.region_label} · ${data.from_cache ? 'Daily cached edition' : 'Live updated'} (${data.updated_label})`
          : (data.warning || 'Offline mode');

        if (!data.articles?.length) {
          $('newsGrid').innerHTML = `<div class="panel"><p class="muted">${C.esc(data.warning || 'No headlines returned. Try another region or Refresh.')}</p></div>`;
          return;
        }
        $('newsGrid').innerHTML = data.articles.map((a, idx) => `
          <article class="panel news-card">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px;">
              <span class="tag tag-accent">${C.esc(a.source)}</span>
              <small class="muted">${C.esc(timeAgo(a.published))}</small>
            </div>
            <a href="${C.esc(a.link)}" target="_blank" rel="noopener noreferrer" class="news-title">${C.esc(a.title)}</a>
            ${a.summary ? `<p class="muted" style="margin-top:8px;">${C.esc(a.summary)}</p>` : ''}
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
              <a href="${C.esc(a.link)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;">Read source →</a>
              <button type="button" class="btn-secondary btn-sm" data-save-idx="${idx}"><i class="bi bi-bookmark"></i> Save</button>
            </div>
          </article>`).join('');

        $('newsGrid').querySelectorAll('[data-save-idx]').forEach((btn) => {
          btn.onclick = () => {
            const art = data.articles[Number(btn.dataset.saveIdx)];
            if (!saved.some((x) => x.link === art.link)) {
              saved.unshift(art);
              saved = saved.slice(0, 20);
              try { localStorage.setItem('koshly_saved_news', JSON.stringify(saved)); } catch {}
              renderSaved();
              C.toast('Headline bookmarked locally!');
            }
          };
        });
      } catch {
        $('newsGrid').innerHTML = '<div class="panel"><p class="muted">Could not reach /api/news right now.</p></div>';
      }
    };

    $('newsRegion').addEventListener('change', () => {
      region = $('newsRegion').value;
      try { localStorage.setItem('koshly_news_region', region); } catch {}
      load(false);
    });
    document.querySelectorAll('[data-news-topic]').forEach((ch) => {
      ch.addEventListener('click', () => {
        topic = ch.dataset.newsTopic;
        document.querySelectorAll('[data-news-topic]').forEach((c) => c.classList.toggle('active', c === ch));
        load(false);
      });
    });
    $('newsRefreshBtn').addEventListener('click', () => load(true));
    $('savedNewsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-unsave]');
      if (!btn) return;
      saved.splice(Number(btn.dataset.unsave), 1);
      try { localStorage.setItem('koshly_saved_news', JSON.stringify(saved)); } catch {}
      renderSaved();
    });

    renderSaved();
    load(false);
  }

  function mountFestivalPicker() {
    const sel = $('festivalPreviewSelect');
    if (!sel) return;
    try { sel.value = localStorage.getItem('koshly_festival_preview') || ''; } catch {}
    sel.addEventListener('change', () => {
      try {
        if (sel.value) localStorage.setItem('koshly_festival_preview', sel.value);
        else localStorage.removeItem('koshly_festival_preview');
      } catch {}
      initFestivalMode();
      C.toast(sel.value ? 'Festival preview activated!' : 'Auto festival detection restored.');
    });
  }

  return { FESTIVALS, initFestivalMode, initCopilotDrawer, news, mountFestivalPicker };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.EA_V10.initFestivalMode();
  window.EA_V10.initCopilotDrawer();
});
