/* =========================================================================
   KOSHLY V11 — Smart Notifications Engine & Topbar Bell
   Auto-generates actionable, real-time notifications from IndexedDB:
   - End-of-month bank statement / full-month upload reminder (last day!)
   - Budget limit alerts (80% warning & 100%+ exceeded)
   - Bill, EMI & renewal reminders from Family Hub
   - Possible duplicate & unusually large transactions
   - Goal milestones (75%+ & completed)
   - 48-Hr Cool-Off Vault expired timers ready for decision
   - Security / backup hygiene nudges
   ========================================================================= */
window.EA_NOTIFS = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  const READ_KEY = 'koshly_notifs_read_v1';
  const DISMISS_KEY = 'koshly_notifs_dismiss_v1';
  const PREFS_KEY = 'koshly_notifs_prefs_v1';
  const LAST_BACKUP_KEY = 'koshly_last_backup_ts';

  const DEFAULT_PREFS = {
    monthlyStatement: true,
    budgetAlerts: true,
    billReminders: true,
    cooloffAlerts: true,
    goalMilestones: true,
    securityNudges: true,
    previewEndOfMonth: false,
  };

  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || '') ?? fallback; } catch { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function getPrefs() { return { ...DEFAULT_PREFS, ...readJson(PREFS_KEY, {}) }; }
  function getReadSet() { return new Set(readJson(READ_KEY, [])); }
  function getDismissSet() { return new Set(readJson(DISMISS_KEY, [])); }

  function isLastDayOfMonth(dateObj) {
    const tomorrow = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() + 1);
    return tomorrow.getDate() === 1;
  }

  function daysLeftInMonth(dateObj) {
    const lastDay = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
    return lastDay - dateObj.getDate();
  }

  async function generateNotifications() {
    if (!C.state.loaded) await C.loadState();
    const prefs = getPrefs();
    const dismissed = getDismissSet();
    const readSet = getReadSet();
    const now = new Date();
    const today = C.todayISO();
    const monthKey = today.slice(0, 7);
    const monthStart = `${monthKey}-01`;
    const list = [];

    const push = (n) => {
      if (dismissed.has(n.id)) return;
      list.push({ ...n, read: readSet.has(n.id) });
    };

    // 1. End-of-Month Statement / Full-Month Upload Reminder
    const daysLeft = daysLeftInMonth(now);
    const lastDay = isLastDayOfMonth(now);
    if (prefs.monthlyStatement && (lastDay || daysLeft <= 2 || prefs.previewEndOfMonth)) {
      const monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      push({
        id: `stmt_${monthKey}`,
        category: 'action',
        severity: lastDay ? 'warning' : 'info',
        icon: 'bi-file-earmark-arrow-up-fill',
        title: lastDay
          ? `Last day of ${monthName} — Upload your statement`
          : `${monthName} ends in ${daysLeft} day${daysLeft === 1 ? '' : 's'} — Prep statement`,
        message: 'Import your full-month bank, UPI, or broker CSV/SMS data so your monthly Health Score, Wrapped card, and Weather Radar stay 100% accurate.',
        ctaLabel: 'Open Import Hub',
        href: '/import',
        timeLabel: lastDay ? 'Today · Monthly' : 'Upcoming · Monthly',
      });
    }

    // 2. Budget Limit Alerts (80% warning, 100%+ danger)
    const month = await C.analyze({ startDate: monthStart, endDate: today });
    if (prefs.budgetAlerts) {
      for (const b of month.budget_status || []) {
        if (b.budget <= 0) continue;
        if (b.spent > b.budget) {
          push({
            id: `bud_over_${monthKey}_${b.category}`,
            category: 'bills',
            severity: 'danger',
            icon: 'bi-exclamation-octagon-fill',
            title: `${b.category} budget exceeded (${b.percent.toFixed(0)}%)`,
            message: `You spent ${C.money(b.spent)} vs ${C.money(b.budget)} limit (${C.money(b.spent - b.budget)} over).`,
            ctaLabel: 'Adjust Budget',
            href: '/budgets',
            timeLabel: 'This month',
          });
        } else if (b.percent >= 80) {
          push({
            id: `bud_warn_${monthKey}_${b.category}`,
            category: 'bills',
            severity: 'warning',
            icon: 'bi-exclamation-triangle-fill',
            title: `${b.category} nearing monthly limit (${b.percent.toFixed(0)}%)`,
            message: `${C.money(Math.max(0, b.budget - b.spent))} left before hitting your ${C.money(b.budget)} cap.`,
            ctaLabel: 'View Budgets',
            href: '/budgets',
            timeLabel: 'This month',
          });
        }
      }
    }

    // 3. Family Bill, EMI & Renewal Reminders
    if (prefs.billReminders) {
      for (const r of C.state.family.filter((x) => x.kind === 'reminder' && !x.done)) {
        const diffDays = r.dueDate
          ? Math.round((new Date(`${r.dueDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000)
          : 99;
        if (diffDays <= 7) {
          push({
            id: `rem_${r.id}_${r.dueDate}`,
            category: 'bills',
            severity: diffDays < 0 ? 'danger' : 'warning',
            icon: 'bi-calendar-event-fill',
            title: diffDays < 0 ? `Overdue: ${r.title}` : (diffDays === 0 ? `Due Today: ${r.title}` : `Due in ${diffDays}d: ${r.title}`),
            message: `Amount: ${C.money(r.amount)} (${r.cadence || 'monthly'}). Mark paid inside Family Hub to auto-log it.`,
            ctaLabel: 'Review Bill',
            href: '/family',
            timeLabel: r.dueDate || 'Soon',
          });
        }
      }
      // Overdue IOUs
      for (const x of C.state.family.filter((x) => x.kind === 'iou' && !x.settled && x.dueDate && x.dueDate < today)) {
        push({
          id: `iou_${x.id}_${x.dueDate}`,
          category: 'action',
          severity: 'warning',
          icon: 'bi-people-fill',
          title: `IOU past due: ${x.person}`,
          message: `${x.direction === 'lent' ? 'They owe you' : 'You owe'} ${C.money(x.amount)} (due ${x.dueDate}).`,
          ctaLabel: 'Settle Up',
          href: '/family',
          timeLabel: x.dueDate,
        });
      }
    }

    // 4. Duplicate & Large Transaction Alerts
    if (prefs.budgetAlerts && month.duplicates?.length) {
      push({
        id: `dups_${monthKey}_${month.duplicates.length}`,
        category: 'action',
        severity: 'danger',
        icon: 'bi-layers-fill',
        title: `${month.duplicates.length} possible duplicate transaction(s)`,
        message: 'Check matching amount, date, description & category so totals stay accurate.',
        ctaLabel: 'Review Ledger',
        href: '/transactions',
        timeLabel: 'Audit',
      });
    }

    // 5. Cool-Off Vault Timers Finished
    if (prefs.cooloffAlerts) {
      for (const item of C.state.cooloff.filter((x) => x.status === 'cooling' && Number(x.expiresAt) <= Date.now())) {
        push({
          id: `cool_${item.id}`,
          category: 'action',
          severity: 'positive',
          icon: 'bi-snow',
          title: `Cool-Off complete: ${item.title}`,
          message: `You waited out the timer on ${C.money(item.price)}. Still need it, or bank the win?`,
          ctaLabel: 'Decide in Lab',
          href: '/lab',
          timeLabel: 'Ready',
        });
      }
    }

    // 6. Goal Milestones (>=75% & 100%)
    if (prefs.goalMilestones) {
      for (const g of C.state.goals) {
        const pct = Math.min(100, (Number(g.saved) / Math.max(1, Number(g.target))) * 100);
        if (pct >= 100) {
          push({
            id: `goal_done_${g.id}`,
            category: 'milestones',
            severity: 'positive',
            icon: 'bi-trophy-fill',
            title: `Goal Reached: ${g.name}!`,
            message: `You hit ${C.money(g.target)} — huge discipline milestone.`,
            ctaLabel: 'Celebrate',
            href: '/goals',
            timeLabel: 'Milestone',
          });
        } else if (pct >= 75) {
          push({
            id: `goal_75_${g.id}`,
            category: 'milestones',
            severity: 'positive',
            icon: 'bi-bullseye',
            title: `${g.name} is ${pct.toFixed(0)}% complete!`,
            message: `Only ${C.money(Math.max(0, Number(g.target) - Number(g.saved)))} left to finish.`,
            ctaLabel: 'Boost Goal',
            href: '/goals',
            timeLabel: 'Almost there',
          });
        }
      }
    }

    // 7. Backup & Security Hygiene Nudges
    if (prefs.securityNudges && C.state.transactions.length > 0) {
      const lastBackup = Number(localStorage.getItem(LAST_BACKUP_KEY) || 0);
      if (!lastBackup || (Date.now() - lastBackup) > 14 * 86400 * 1000) {
        push({
          id: `backup_${monthKey}`,
          category: 'action',
          severity: 'info',
          icon: 'bi-shield-lock-fill',
          title: 'Back up your encrypted .eavault',
          message: 'Export an AES-256-GCM snapshot (or sync to your Zero-Knowledge cloud account) so browser resets never lose your history.',
          ctaLabel: 'Open Vault',
          href: '/settings',
          timeLabel: 'Safety',
        });
      }
    }

    // Sort: danger -> warning -> positive -> info, unread first
    const rank = { danger: 0, warning: 1, positive: 2, info: 3 };
    list.sort((a, b) => (Number(a.read) - Number(b.read)) || ((rank[a.severity] ?? 9) - (rank[b.severity] ?? 9)));
    return list;
  }

  function updateBadges(notifs) {
    const unread = notifs.filter((n) => !n.read).length;
    const bellDot = $('bellCount');
    if (bellDot) {
      bellDot.textContent = unread > 9 ? '9+' : String(unread);
      bellDot.classList.toggle('hidden', unread === 0);
    }
    const navBadge = $('navNotifBadge');
    if (navBadge) {
      navBadge.textContent = String(unread);
      navBadge.classList.toggle('hidden', unread === 0);
    }
  }

  async function mountTopbarBell() {
    const btn = $('notifBellBtn');
    if (!btn) return;
    let notifs = await generateNotifications();
    updateBadges(notifs);

    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      let pop = $('bellPopover');
      if (!pop) {
        pop = document.createElement('div');
        pop.id = 'bellPopover';
        pop.className = 'bell-popover';
        document.body.appendChild(pop);
        document.addEventListener('click', (ev) => {
          if (!pop.contains(ev.target) && ev.target !== btn && !btn.contains(ev.target)) {
            pop.classList.add('hidden');
          }
        });
      }
      if (!pop.classList.contains('hidden')) {
        pop.classList.add('hidden');
        return;
      }
      notifs = await generateNotifications();
      updateBadges(notifs);
      pop.innerHTML = `
        <div class="bell-pop-head">
          <strong>Notifications</strong>
          <a href="/notifications" style="font-size:12px;font-weight:700;">View all →</a>
        </div>
        <div class="bell-pop-list">
          ${notifs.length ? notifs.slice(0, 6).map((n) => `
            <a href="${C.esc(n.href)}" class="bell-item ${n.read ? '' : 'unread'}">
              <div class="notif-icon sev-${n.severity}"><i class="bi ${n.icon}"></i></div>
              <div style="min-width:0;">
                <strong>${C.esc(n.title)}</strong>
                <small>${C.esc(n.timeLabel)}</small>
              </div>
            </a>`).join('') : '<p class="muted" style="padding:18px;text-align:center;">All caught up! 🎉</p>'}
        </div>`;
      pop.classList.remove('hidden');
    });
  }

  async function page() {
    if (!$('notifFeed')) return;
    let activeFilter = 'all';

    const syncPrefsUI = () => {
      const p = getPrefs();
      Object.keys(DEFAULT_PREFS).forEach((k) => {
        const el = $(`pref_${k}`);
        if (el) el.checked = !!p[k];
      });
    };

    const render = async () => {
      const all = await generateNotifications();
      updateBadges(all);
      const filtered = all.filter((n) => {
        if (activeFilter === 'unread') return !n.read;
        if (activeFilter === 'action') return n.category === 'action';
        if (activeFilter === 'bills') return n.category === 'bills';
        if (activeFilter === 'milestones') return n.category === 'milestones';
        return true;
      });

      $('notifTotal').textContent = String(all.length);
      $('notifUnread').textContent = String(all.filter((n) => !n.read).length);
      $('notifUrgent').textContent = String(all.filter((n) => n.severity === 'danger' || n.severity === 'warning').length);
      const dLeft = daysLeftInMonth(new Date());
      $('notifMonthLeft').textContent = dLeft === 0 ? 'Today!' : `${dLeft} day${dLeft === 1 ? '' : 's'}`;

      $('notifFeed').innerHTML = filtered.length ? filtered.map((n) => `
        <article class="notif-card ${n.read ? '' : 'unread'} sev-${n.severity}">
          <div class="notif-icon sev-${n.severity}"><i class="bi ${n.icon}"></i></div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <strong>${C.esc(n.title)}</strong>
              <small class="muted">${C.esc(n.timeLabel)}</small>
            </div>
            <p class="muted" style="margin:4px 0 10px;">${C.esc(n.message)}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="${C.esc(n.href)}" class="btn-primary btn-sm">${C.esc(n.ctaLabel)} →</a>
              ${n.read ? '' : `<button type="button" class="btn-secondary btn-sm" data-mark-read="${C.esc(n.id)}">Mark Read</button>`}
              <button type="button" class="btn-secondary btn-sm" data-dismiss="${C.esc(n.id)}">Dismiss</button>
            </div>
          </div>
        </article>`).join('')
        : '<div class="empty-state"><h3>All clear in this view!</h3><p>No active notifications match this filter. Toggle "Preview End-of-Month Statement Reminder" on the right to test it anytime.</p></div>';
    };

    document.querySelectorAll('[data-notif-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeFilter = chip.dataset.notifFilter;
        document.querySelectorAll('[data-notif-filter]').forEach((c) => c.classList.toggle('active', c === chip));
        render();
      });
    });

    $('notifFeed').addEventListener('click', (e) => {
      const mr = e.target.closest('[data-mark-read]');
      const dm = e.target.closest('[data-dismiss]');
      if (mr) {
        const set = getReadSet(); set.add(mr.dataset.markRead); writeJson(READ_KEY, [...set]); render();
      }
      if (dm) {
        const set = getDismissSet(); set.add(dm.dataset.dismiss); writeJson(DISMISS_KEY, [...set]); render();
      }
    });

    $('notifMarkAllBtn')?.addEventListener('click', async () => {
      const all = await generateNotifications();
      const set = getReadSet();
      all.forEach((n) => set.add(n.id));
      writeJson(READ_KEY, [...set]);
      C.toast('All notifications marked read.');
      render();
    });

    $('notifResetBtn')?.addEventListener('click', () => {
      localStorage.removeItem(DISMISS_KEY);
      localStorage.removeItem(READ_KEY);
      C.toast('Dismissed alerts restored.');
      render();
    });

    Object.keys(DEFAULT_PREFS).forEach((k) => {
      $(`pref_${k}`)?.addEventListener('change', (e) => {
        const p = getPrefs(); p[k] = e.target.checked; writeJson(PREFS_KEY, p); render();
      });
    });

    $('browserNotifyBtn')?.addEventListener('click', async () => {
      if (!('Notification' in window)) return C.toast('Browser notifications not supported here.');
      const res = await Notification.requestPermission();
      C.toast(res === 'granted' ? 'Browser alerts enabled!' : `Notification permission: ${res}`);
    });

    syncPrefsUI();
    render();
  }

  return { generateNotifications, mountTopbarBell, page };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.EA_NOTIFS.mountTopbarBell();
});
