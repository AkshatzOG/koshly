(() => {
  const DB = 'ExpenseAnalyzerV5';
  const VER = 3;
  const STORE = 'transactions';
  const SET = 'settings';
  const BUD = 'budgets';
  const GOALS = 'goals';

  const DEFAULT_BUDGETS = {
    Food: 8000,
    Travel: 5000,
    Shopping: 7000,
    Bills: 5000,
    Entertainment: 3000,
    Health: 3000,
    Education: 3000,
    Other: 4000,
  };

  const SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB' };
  const CATEGORIES = Object.keys(DEFAULT_BUDGETS);

  const state = {
    transactions: [],
    settings: { currency: 'INR', appearance: 'system' },
    budgets: { ...DEFAULT_BUDGETS },
    analysis: null,
    goals: [],
    loaded: false,
  };

  const $ = (id) => document.getElementById(id);

  function currencySymbol() {
    return SYMBOLS[state.settings.currency] || '₹';
  }

  function currencyLocale() {
    return LOCALES[state.settings.currency] || 'en-IN';
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('date', 'date');
          store.createIndex('type', 'type');
          store.createIndex('category', 'category');
          store.createIndex('merchant', 'merchant');
        } else {
          const store = req.transaction.objectStore(STORE);
          if (!store.indexNames.contains('merchant')) {
            store.createIndex('merchant', 'merchant');
          }
        }
        if (!db.objectStoreNames.contains(SET)) db.createObjectStore(SET, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(BUD)) db.createObjectStore(BUD, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(GOALS)) db.createObjectStore(GOALS, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbAll(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(store, obj) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(obj);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(store, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbClear(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbReplaceVault({ transactions, budgets, settings, goals, replaceGoals }) {
    const db = await openDB();
    const stores = [STORE, SET, BUD];
    if (replaceGoals) stores.push(GOALS);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      const txStore = tx.objectStore(STORE);
      txStore.clear();
      for (const row of transactions) txStore.put(row);

      if (budgets) tx.objectStore(BUD).put({ key: 'budgets', value: budgets });
      if (settings) tx.objectStore(SET).put({ key: 'workspace', value: settings });

      if (replaceGoals) {
        const goalStore = tx.objectStore(GOALS);
        goalStore.clear();
        for (const goal of goals) goalStore.put(goal);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Restore aborted'));
    });
  }

  async function loadState() {
    const [transactions, goals, settingsRows, budgetRows] = await Promise.all([
      idbAll(STORE),
      idbAll(GOALS),
      idbAll(SET),
      idbAll(BUD),
    ]);
    state.transactions = transactions;
    state.goals = goals;

    const savedSettings = settingsRows.find((x) => x.key === 'workspace');
    if (savedSettings && savedSettings.value) {
      state.settings = { ...state.settings, ...savedSettings.value };
    }
    const savedBudgets = budgetRows.find((x) => x.key === 'budgets');
    if (savedBudgets && savedBudgets.value) {
      state.budgets = { ...DEFAULT_BUDGETS, ...savedBudgets.value };
    }
    state.loaded = true;
  }

  async function persistSettings() {
    await idbPut(SET, { key: 'workspace', value: state.settings });
  }

  async function persistBudgets() {
    await idbPut(BUD, { key: 'budgets', value: state.budgets });
  }

  function uid() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function todayISO() {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - tzOffset).toISOString().slice(0, 10);
  }

  function money(v) {
    return currencySymbol() + Number(v || 0).toLocaleString(currencyLocale(), {
      maximumFractionDigits: 0,
    });
  }

  function exact(v) {
    return currencySymbol() + Number(v || 0).toLocaleString(currencyLocale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }[c]));
  }

  function normalizeText(v) {
    return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function toast(message) {
    const el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(window.__toast);
    window.__toast = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function theme() {
    const pref = state.settings.appearance;
    const isDark =
      pref === 'dark' ||
      (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }

  function colors(n) {
    const palette = [
      '#5968e8', '#55a58b', '#e2a340', '#d95a6b',
      '#8a6bd8', '#4f9bc4', '#9a7a58', '#718096',
    ];
    return Array.from({ length: n }, (_, i) => palette[i % palette.length]);
  }

  function chart(id, type, labels, data, extra = {}) {
    const canvas = $(id);
    if (!canvas || typeof Chart === 'undefined') return;
    if (canvas.__chart) canvas.__chart.destroy();
    canvas.__chart = new Chart(canvas, {
      type,
      data: {
        labels,
        datasets: extra.datasets || [{
          data,
          borderWidth: type === 'line' ? 2 : 0,
          borderColor: '#5968e8',
          backgroundColor: type === 'line' ? 'rgba(89,104,232,.10)' : colors(data.length),
          fill: type === 'line',
          tension: 0.35,
          borderRadius: type === 'bar' ? 5 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: extra.legend || false, position: 'bottom' } },
        scales: type === 'doughnut' ? {} : {
          x: { grid: { display: false }, ticks: { font: { size: 9 } } },
          y: { grid: { color: 'rgba(120,130,150,.10)' }, ticks: { font: { size: 9 } } },
        },
        ...extra.options,
      },
    });
  }

  function insightMarkup(x) {
    const icon = x.type === 'danger' ? '!' : x.type === 'warning' ? '△' : x.type === 'positive' ? '✓' : '✦';
    return `<div class="insight ${esc(x.type || 'info')}"><div class="insight-icon">${icon}</div><div><strong>${esc(x.title)}</strong><p>${esc(x.message)}</p></div></div>`;
  }

  function budgetMarkup(x) {
    const pct = Math.min(100, Math.max(0, x.percent));
    const cls = x.percent > 100 ? 'danger' : x.percent >= 80 ? 'warning' : '';
    return `<div><div class="budget-line-head"><span>${esc(x.category)}</span><b>${money(x.spent)} / ${money(x.budget)}</b></div><div class="progress ${cls}"><i style="width:${pct}%"></i></div></div>`;
  }

  function findDuplicates(list) {
    const seen = new Set();
    const dups = [];
    for (const x of list.filter((item) => item.type === 'expense')) {
      const key = `${x.type}|${Number(x.amount).toFixed(2)}|${normalizeText(x.description)}|${String(x.category || '').toLowerCase()}|${x.date}`;
      if (seen.has(key)) dups.push(x);
      else seen.add(key);
    }
    return dups;
  }

  function computeAverageMonthlySurplus(lookbackMonths = 3) {
    const byMonth = new Map();
    for (const x of state.transactions) {
      const month = String(x.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(month)) continue;
      const amt = Number(x.amount) || 0;
      const delta = x.type === 'income' ? amt : -amt;
      byMonth.set(month, (byMonth.get(month) || 0) + delta);
    }
    if (!byMonth.size) return { avg: 0, months: 0 };
    const recent = [...byMonth.keys()].sort().slice(-lookbackMonths);
    const total = recent.reduce((sum, key) => sum + (byMonth.get(key) || 0), 0);
    return { avg: total / recent.length, months: recent.length };
  }

  async function analyze(range = {}) {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expenses: state.transactions,
        budgets: state.budgets,
        startDate: range.startDate,
        endDate: range.endDate,
        currencySymbol: currencySymbol(),
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Analysis failed');
    }
    state.analysis = await res.json();
    return state.analysis;
  }

  function previousLabel(v) {
    if (v === 0) return '<span class="change-flat">—</span>';
    return `<span class="${v > 0 ? 'change-up' : 'change-down'}">${v > 0 ? '+' : ''}${Number(v).toFixed(1)}%</span>`;
  }

  function barList(targetId, entries, total) {
    const el = $(targetId);
    if (!el) return;
    el.innerHTML = entries.length
      ? entries.map(([name, value]) => {
          const pct = total ? (value / total) * 100 : 0;
          return `<div class="bar-item"><div class="bar-item-head"><strong>${esc(name)}</strong><span>${money(value)} · ${pct.toFixed(0)}%</span></div><div class="progress"><i style="width:${Math.min(100, pct)}%"></i></div></div>`;
        }).join('')
      : '<p class="muted">No data in this period.</p>';
  }

  // ------------------------------------------------------------------
  // Dashboard
  // ------------------------------------------------------------------
  async function dashboard() {
    try {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const startISO = `${monthStart.getFullYear()}-${String(monthStart.getMonth() + 1).padStart(2, '0')}-01`;
      const [all, month] = await Promise.all([
        analyze(),
        analyze({ startDate: startISO, endDate: todayISO() }),
      ]);

      $('metricTotal').textContent = money(all.total);
      $('metricMonth').textContent = money(month.total);
      $('metricNet').textContent = money(month.net_total);
      $('metricSavings').textContent = `${month.savings_rate}%`;
      $('metricCount').textContent = `${all.transaction_count} transaction${all.transaction_count === 1 ? '' : 's'}`;

      chart('trendChart', 'line', Object.keys(month.daily_totals), Object.values(month.daily_totals));
      const catNames = Object.keys(month.category_totals);
      chart('categoryChart', 'doughnut', catNames, Object.values(month.category_totals));

      $('categoryLegend').innerHTML = Object.entries(month.category_totals)
        .map(([name, val], i) => `<div class="legend-item"><i class="legend-dot" style="background:${colors(catNames.length)[i]}"></i>${esc(name)} <b>${money(val)}</b></div>`)
        .join('') || '<p class="muted">Add transactions to see your category mix.</p>';

      $('budgetPreview').innerHTML = month.budget_status.slice(0, 5).map(budgetMarkup).join('')
        || '<p class="muted">Set category budgets in Budgets.</p>';

      $('insightPreview').innerHTML = month.insights.slice(0, 3).map(insightMarkup).join('');
    } catch (err) {
      $('insightPreview').innerHTML = insightMarkup({
        type: 'danger',
        title: 'Unable to load dashboard analytics',
        message: err.message || 'Check that the Flask server is running and try refreshing.',
      });
    }
  }

  // ------------------------------------------------------------------
  // Transactions
  // ------------------------------------------------------------------
  async function transactions() {
    const form = $('expenseForm');
    if (!form) return;

    const amount = $('amount');
    const desc = $('description');
    const cat = $('category');
    const date = $('date');
    const edit = $('editId');
    const cancel = $('cancelEdit');

    date.value = todayISO();
    $('amountSymbol').textContent = currencySymbol();

    function render() {
      const q = $('searchInput').value.toLowerCase().trim();
      const filterCat = $('filterCategory').value;
      const filterType = $('filterType').value;
      const filterPay = $('filterPayment').value;
      const sort = $('sortBy').value;

      const rows = [...state.transactions]
        .filter((x) => !q || `${x.description} ${x.category} ${x.merchant} ${x.notes}`.toLowerCase().includes(q))
        .filter((x) => !filterCat || x.category === filterCat)
        .filter((x) => !filterType || x.type === filterType)
        .filter((x) => !filterPay || (filterPay === 'Not specified' ? !x.paymentMethod : x.paymentMethod === filterPay));

      rows.sort((a, b) => {
        if (sort === 'amount-desc') return b.amount - a.amount;
        if (sort === 'amount-asc') return a.amount - b.amount;
        if (sort === 'description') return a.description.localeCompare(b.description);
        if (sort === 'date-asc') return a.date.localeCompare(b.date);
        return b.date.localeCompare(a.date);
      });

      $('showingCount').textContent = rows.length;
      $('duplicateCount').textContent = findDuplicates(state.transactions).length;
      $('recurringCount').textContent = state.transactions.filter((x) => x.recurring).length;
      $('merchantCount').textContent = new Set(state.transactions.map((x) => x.merchant || x.description)).size;

      $('transactionTable').innerHTML = rows.map((x) => `
        <tr>
          <td>${esc(x.date)}</td>
          <td><strong>${esc(x.description)}</strong>${x.merchant ? `<small class="muted block">${esc(x.merchant)}</small>` : ''}</td>
          <td><span class="tag ${x.type === 'income' ? 'income-tag' : ''}">${esc(x.type)}</span></td>
          <td><span class="tag">${esc(x.category)}</span></td>
          <td>${esc(x.paymentMethod || '—')}</td>
          <td class="amount ${x.type === 'income' ? 'type-income' : 'type-expense'}">${x.type === 'income' ? '+' : '−'}${exact(x.amount)}</td>
          <td><div class="row-actions"><button type="button" data-edit="${esc(x.id)}">Edit</button><button type="button" data-delete="${esc(x.id)}">Delete</button></div></td>
        </tr>`).join('');

      $('transactionEmpty').classList.toggle('hidden', rows.length !== 0);
    }

    function resetForm() {
      form.reset();
      edit.value = '';
      date.value = todayISO();
      cat.value = 'Auto';
      $('formTitle').textContent = 'Add transaction';
      $('saveExpense').textContent = 'Save transaction';
      cancel.classList.add('hidden');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = Number(amount.value);
      const description = desc.value.trim();
      if (!Number.isFinite(val) || val <= 0 || !description || !date.value) {
        return toast('Enter a valid amount, description and date.');
      }

      let category = cat.value;
      if (category === 'Auto') {
        try {
          const r = await fetch('/api/categorize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ description }),
          });
          category = r.ok ? (await r.json()).category || 'Other' : 'Other';
        } catch {
          category = 'Other';
        }
      }

      const existing = edit.value ? state.transactions.find((x) => x.id === edit.value) : null;
      const nowISO = new Date().toISOString();
      const record = {
        id: edit.value || uid(),
        type: $('type').value,
        amount: val,
        description,
        category,
        date: date.value,
        merchant: $('merchant').value.trim(),
        paymentMethod: $('paymentMethod').value,
        notes: $('notes').value.trim(),
        recurring: $('recurring').checked,
        createdAt: existing?.createdAt || nowISO,
        updatedAt: nowISO,
      };

      await idbPut(STORE, record);
      const idx = state.transactions.findIndex((x) => x.id === record.id);
      if (idx >= 0) state.transactions[idx] = record;
      else state.transactions.push(record);

      const wasEdit = !!edit.value;
      resetForm();
      render();
      toast(wasEdit ? 'Transaction updated.' : 'Transaction added.');
    });

    cancel.addEventListener('click', resetForm);

    $('transactionTable').addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit]');
      const delBtn = e.target.closest('[data-delete]');
      if (editBtn) {
        const tx = state.transactions.find((y) => y.id === editBtn.dataset.edit);
        if (!tx) return;
        edit.value = tx.id;
        $('type').value = tx.type;
        amount.value = tx.amount;
        desc.value = tx.description;
        cat.value = tx.category;
        date.value = tx.date;
        $('merchant').value = tx.merchant || '';
        $('paymentMethod').value = tx.paymentMethod || '';
        $('notes').value = tx.notes || '';
        $('recurring').checked = !!tx.recurring;
        $('formTitle').textContent = 'Edit transaction';
        $('saveExpense').textContent = 'Update transaction';
        cancel.classList.remove('hidden');
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (delBtn && confirm('Delete this transaction?')) {
        await idbDelete(STORE, delBtn.dataset.delete);
        state.transactions = state.transactions.filter((x) => x.id !== delBtn.dataset.delete);
        render();
        toast('Transaction deleted.');
      }
    });

    ['searchInput', 'filterCategory', 'filterType', 'filterPayment', 'sortBy'].forEach((id) => {
      $(id).addEventListener(id === 'searchInput' ? 'input' : 'change', render);
    });

    if (new URLSearchParams(location.search).get('add') === '1') amount.focus();
    render();
  }

  // ------------------------------------------------------------------
  // Analytics
  // ------------------------------------------------------------------
  function rangeForSelection() {
    const p = $('analyticsPeriod')?.value || '30';
    if (p === 'custom') {
      return { startDate: $('analyticsStart').value, endDate: $('analyticsEnd').value };
    }
    if (p === 'all') return {};

    const end = todayISO();
    const start = new Date(`${end}T00:00:00`);
    start.setDate(start.getDate() - Number(p) + 1);
    const startStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    return { startDate: startStr, endDate: end };
  }

  async function analytics() {
    const period = $('analyticsPeriod');
    if (!period) return;

    function setupCustom() {
      const on = period.value === 'custom';
      $('customDates').classList.toggle('hidden', !on);
      if (on) {
        const end = todayISO();
        if (!$('analyticsEnd').value) $('analyticsEnd').value = end;
        if (!$('analyticsStart').value) {
          const d = new Date(`${end}T00:00:00`);
          d.setDate(d.getDate() - 29);
          $('analyticsStart').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }
    }

    async function render() {
      setupCustom();
      const range = rangeForSelection();
      if (range.startDate && range.endDate && range.startDate > range.endDate) {
        return toast('Start date must be before end date.');
      }

      try {
        const a = await analyze(range);
        $('aTotal').textContent = money(a.total);
        $('aExpenseMeta').textContent = `${a.expense_count} expense transaction${a.expense_count === 1 ? '' : 's'}`;
        $('aNet').textContent = money(a.net_total);
        $('aNetMeta').textContent = `${money(a.income_total)} income − ${money(a.total)} expenses`;
        $('aVelocity').textContent = money(a.velocity);
        $('aChange').innerHTML = previousLabel(a.period_change_percent);
        $('aChangeMeta').textContent = `vs ${a.previous.start} → ${a.previous.end}`;
        $('aIncome').textContent = money(a.income_total);
        $('aAverage').textContent = money(a.average);
        $('aProjected').textContent = money(a.projected_total);
        $('aSavings').textContent = `${a.savings_rate}%`;

        const days = [];
        const start = new Date(`${a.start}T00:00:00`);
        const end = new Date(`${a.end}T00:00:00`);
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          days.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
        }
        const expData = days.map((d) => a.daily_totals[d] || 0);
        const incomeMap = {};
        state.transactions
          .filter((x) => x.type === 'income' && x.date >= a.start && x.date <= a.end)
          .forEach((x) => { incomeMap[x.date] = (incomeMap[x.date] || 0) + Number(x.amount); });
        const incomeData = days.map((d) => incomeMap[d] || 0);

        chart('cashflowChart', 'line', days, [...expData], {
          legend: true,
          datasets: [
            {
              label: 'Expenses',
              data: expData,
              borderWidth: 2,
              borderColor: '#d95a6b',
              backgroundColor: 'rgba(217,90,107,.08)',
              fill: true,
              tension: 0.35,
            },
            {
              label: 'Income',
              data: incomeData,
              borderWidth: 2,
              borderColor: '#55a58b',
              backgroundColor: 'rgba(85,165,139,.05)',
              fill: true,
              tension: 0.35,
            },
          ],
        });

        const catNames = Object.keys(a.category_totals);
        chart('analyticsCategory', 'doughnut', catNames, Object.values(a.category_totals));
        $('analyticsCategoryLegend').innerHTML = Object.entries(a.category_totals)
          .map(([n, v], i) => `<div class="legend-item"><i class="legend-dot" style="background:${colors(catNames.length)[i]}"></i>${esc(n)} <b>${money(v)}</b></div>`)
          .join('') || '<p class="muted">No category data.</p>';

        chart('analyticsMonthly', 'bar', Object.keys(a.monthly_totals), Object.values(a.monthly_totals));
        const wd = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        chart('analyticsWeekday', 'bar', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], wd.map((d) => a.weekday_totals[d] || 0));

        $('categoryTrends').innerHTML = a.category_changes.length
          ? a.category_changes.map((x) => `<div class="trend-row"><div><strong>${esc(x.category)}</strong><small>${money(x.current)} now · ${money(x.previous)} previous</small></div><div>${previousLabel(x.change_percent)}</div></div>`).join('')
          : '<p class="muted">No category data.</p>';

        barList('paymentBreakdown', Object.entries(a.payment_method_totals).sort((x, y) => y[1] - x[1]), a.total);
        barList('merchantBreakdown', Object.entries(a.merchant_totals), a.total);

        const recurring = (a.detected_recurring || []).slice(0, 6);
        $('recurringBreakdown').innerHTML =
          (a.recurring_count
            ? `<div class="insight info"><div class="insight-icon">↻</div><div><strong>${a.recurring_count} marked recurring</strong><p>${money(a.recurring_total)} of expense outflow is marked recurring.</p></div></div>`
            : '') +
          (recurring.length
            ? recurring.map((x) => `<div class="bar-item"><div class="bar-item-head"><strong>${esc(x.name)}</strong><span>${money(x.total)} · ${x.count}× (${esc(x.cadence || 'repeated')})</span></div></div>`).join('')
            : '<p class="muted">No consistent recurring patterns detected in this period.</p>');
      } catch (err) {
        toast(err.message || 'Analytics could not be refreshed.');
      }
    }

    period.addEventListener('change', render);
    $('applyRange')?.addEventListener('click', render);
    render();
  }

  // ------------------------------------------------------------------
  // Budgets
  // ------------------------------------------------------------------
  async function budgets() {
    const editor = $('budgetEditor');
    if (!editor) return;

    editor.innerHTML = CATEGORIES.map((c) => `
      <div class="budget-input">
        <label>${esc(c)}<input type="number" min="0" step="100" data-budget="${esc(c)}" value="${Number(state.budgets[c] || 0)}"></label>
      </div>`).join('');

    function renderCards() {
      const totals = {};
      const month = todayISO().slice(0, 7);
      state.transactions
        .filter((x) => x.type === 'expense' && String(x.date).slice(0, 7) === month)
        .forEach((x) => { totals[x.category] = (totals[x.category] || 0) + Number(x.amount); });

      $('budgetCards').innerHTML = Object.entries(state.budgets).map(([cat, limit]) => {
        const spent = totals[cat] || 0;
        const pct = limit ? (spent / limit) * 100 : (spent ? 100 : 0);
        const cls = pct > 100 ? 'danger' : pct >= 80 ? 'warning' : '';
        return `
          <article class="budget-card">
            <h2>${esc(cat)}</h2>
            <div class="budget-value">${money(spent)}</div>
            <p class="muted">of ${money(limit)} monthly budget</p>
            <div class="budget-meta"><span>${pct.toFixed(0)}% used</span><span>${money(Math.max(0, limit - spent))} left</span></div>
            <div class="progress ${cls}"><i style="width:${Math.min(100, pct)}%"></i></div>
          </article>`;
      }).join('');
    }

    $('saveBudgets').addEventListener('click', async () => {
      editor.querySelectorAll('[data-budget]').forEach((input) => {
        state.budgets[input.dataset.budget] = Math.max(0, Number(input.value) || 0);
      });
      await persistBudgets();
      renderCards();
      toast('Budgets saved.');
    });

    renderCards();
  }

  // ------------------------------------------------------------------
  // Savings Goals (V5.3)
  // ------------------------------------------------------------------
  function monthsUntil(deadlineISO) {
    if (!deadlineISO) return null;
    const target = new Date(`${deadlineISO}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = (target - today) / 86400000;
    if (diffDays <= 0) return 0;
    return Math.max(1, Math.ceil(diffDays / 30.4375));
  }

  function formatEta(remaining, monthlySurplus) {
    if (remaining <= 0) return 'Completed';
    if (!monthlySurplus || monthlySurplus <= 0) return 'Need positive surplus';
    const months = Math.ceil(remaining / monthlySurplus);
    if (months > 120) return '10+ years at current pace';
    if (months === 1) return '~1 month';
    if (months < 12) return `~${months} months`;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    return remMonths ? `~${years}y ${remMonths}m` : `~${years} yr${years > 1 ? 's' : ''}`;
  }

  async function goals() {
    const form = $('goalForm');
    if (!form) return;

    const editId = $('goalEditId');
    const nameInput = $('goalName');
    const targetInput = $('goalTarget');
    const savedInput = $('goalSaved');
    const deadlineInput = $('goalDeadline');
    const saveBtn = $('saveGoal');
    const cancelBtn = $('cancelGoal');
    const formTitle = $('goalFormTitle');
    const cardsEl = $('goalCards');

    // Sync currency prefix symbols on the form
    form.querySelectorAll('.input-prefix > span').forEach((span) => {
      span.textContent = currencySymbol();
    });

    let surplusInfo = computeAverageMonthlySurplus(3);

    function resetForm() {
      form.reset();
      editId.value = '';
      savedInput.value = '0';
      formTitle.textContent = 'Create savings goal';
      saveBtn.textContent = 'Create goal';
      cancelBtn.classList.add('hidden');
    }

    function render() {
      surplusInfo = computeAverageMonthlySurplus(3);
      const surplusEl = $('goalSurplus');
      if (surplusEl) {
        surplusEl.textContent = surplusInfo.months > 0
          ? `Avg monthly surplus: ${money(surplusInfo.avg)} (${surplusInfo.months} mo)`
          : 'Add income & expenses to estimate ETA';
      }

      const validGoals = [...state.goals].sort((a, b) => {
        const aDone = Number(a.saved) >= Number(a.target);
        const bDone = Number(b.saved) >= Number(b.target);
        if (aDone !== bDone) return aDone ? 1 : -1;
        return String(a.deadline || '9999-12-31').localeCompare(String(b.deadline || '9999-12-31'));
      });

      const totalTarget = validGoals.reduce((sum, g) => sum + Math.max(0, Number(g.target) || 0), 0);
      const totalSaved = validGoals.reduce((sum, g) => sum + Math.max(0, Number(g.saved) || 0), 0);
      const totalRemaining = validGoals.reduce(
        (sum, g) => sum + Math.max(0, (Number(g.target) || 0) - (Number(g.saved) || 0)),
        0
      );

      $('goalsTarget').textContent = money(totalTarget);
      $('goalsSaved').textContent = money(totalSaved);
      $('goalsRemaining').textContent = money(totalRemaining);
      $('goalCount').textContent = `${validGoals.length} goal${validGoals.length === 1 ? '' : 's'}`;

      if (!validGoals.length) {
        cardsEl.innerHTML = `
          <div class="empty-state goal-empty">
            <div class="empty-icon">◎</div>
            <h3>No savings goals yet</h3>
            <p class="muted">Create your first goal above to track progress, required monthly saving, and estimated completion.</p>
          </div>`;
        return;
      }

      cardsEl.innerHTML = validGoals.map((g) => {
        const target = Math.max(1, Number(g.target) || 1);
        const saved = Math.max(0, Number(g.saved) || 0);
        const remaining = Math.max(0, target - saved);
        const pct = Math.min(100, (saved / target) * 100);
        const isComplete = saved >= target;
        const mLeft = monthsUntil(g.deadline);

        let requiredLabel = 'Set target date';
        if (isComplete) {
          requiredLabel = 'Goal reached';
        } else if (mLeft === 0) {
          requiredLabel = 'Target date passed';
        } else if (mLeft !== null) {
          requiredLabel = `${money(remaining / mLeft)} / mo`;
        }

        const etaLabel = formatEta(remaining, surplusInfo.avg);
        const deadlineText = g.deadline ? `Target: ${esc(g.deadline)}` : 'No target date';

        return `
          <article class="goal-card ${isComplete ? 'goal-complete' : ''}" data-goal-id="${esc(g.id)}">
            <div class="goal-card-top">
              <div>
                <div class="goal-icon">${isComplete ? '✓' : '◎'}</div>
                <div class="goal-title">
                  <span class="tag ${isComplete ? 'income-tag' : ''}">${isComplete ? 'Completed' : deadlineText}</span>
                  <h2>${esc(g.name)}</h2>
                </div>
              </div>
              <div class="row-actions">
                <button type="button" data-goal-edit="${esc(g.id)}">Edit</button>
                <button type="button" data-goal-delete="${esc(g.id)}">Delete</button>
              </div>
            </div>

            <div class="goal-progress-row">
              <strong>${pct.toFixed(0)}%</strong>
              <span>${money(saved)} of ${money(target)}</span>
            </div>
            <div class="progress ${isComplete ? 'success' : ''}"><i style="width:${pct}%"></i></div>

            <div class="goal-stats">
              <div><span>Remaining</span><strong>${money(remaining)}</strong></div>
              <div><span>Required / month</span><strong>${esc(requiredLabel)}</strong></div>
              <div><span>Estimated ETA</span><strong>${esc(etaLabel)}</strong></div>
              <div><span>Status</span><strong>${isComplete ? 'Complete' : (mLeft === 0 ? 'Overdue' : 'In progress')}</strong></div>
            </div>

            ${isComplete ? '' : `
            <div class="goal-contribute">
              <div class="goal-quick-row">
                <button type="button" class="secondary-button" data-goal-add="500" data-id="${esc(g.id)}">+${money(500)}</button>
                <button type="button" class="secondary-button" data-goal-add="1000" data-id="${esc(g.id)}">+${money(1000)}</button>
              </div>
              <form class="goal-contrib-form" data-goal-contrib="${esc(g.id)}">
                <div class="input-prefix">
                  <span>${esc(currencySymbol())}</span>
                  <input type="number" min="1" step="any" placeholder="Custom amount" required>
                </div>
                <button type="submit" class="primary-button">Add</button>
              </form>
            </div>`}
          </article>`;
      }).join('');
    }

    async function addContribution(id, amount) {
      const val = Number(amount);
      if (!Number.isFinite(val) || val <= 0) {
        return toast('Enter a positive contribution amount.');
      }
      const goal = state.goals.find((g) => g.id === id);
      if (!goal) return;

      const updated = {
        ...goal,
        saved: Math.round((Math.max(0, Number(goal.saved) || 0) + val) * 100) / 100,
        updatedAt: new Date().toISOString(),
      };
      await idbPut(GOALS, updated);
      const idx = state.goals.findIndex((g) => g.id === id);
      if (idx >= 0) state.goals[idx] = updated;
      render();
      if (updated.saved >= updated.target) {
        toast(`Goal "${updated.name}" completed!`);
      } else {
        toast(`Added ${money(val)} to "${updated.name}".`);
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const target = Number(targetInput.value);
      const saved = Number(savedInput.value || 0);
      const deadline = deadlineInput.value || '';

      if (!name) return toast('Enter a goal name.');
      if (!Number.isFinite(target) || target <= 0) return toast('Enter a target amount greater than 0.');
      if (!Number.isFinite(saved) || saved < 0) return toast('Already saved amount cannot be negative.');

      const existing = editId.value ? state.goals.find((g) => g.id === editId.value) : null;
      const nowISO = new Date().toISOString();
      const goal = {
        id: editId.value || uid(),
        name,
        target,
        saved,
        deadline,
        createdAt: existing?.createdAt || nowISO,
        updatedAt: nowISO,
      };

      try {
        await idbPut(GOALS, goal);
        const idx = state.goals.findIndex((g) => g.id === goal.id);
        if (idx >= 0) state.goals[idx] = goal;
        else state.goals.push(goal);

        const wasEdit = !!editId.value;
        resetForm();
        render();
        toast(wasEdit ? 'Goal updated.' : 'Savings goal created.');
      } catch (err) {
        toast(err.message || 'Could not save goal.');
      }
    });

    cancelBtn.addEventListener('click', resetForm);

    cardsEl.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-goal-edit]');
      const delBtn = e.target.closest('[data-goal-delete]');
      const addBtn = e.target.closest('[data-goal-add]');

      if (editBtn) {
        const g = state.goals.find((item) => item.id === editBtn.dataset.goalEdit);
        if (!g) return;
        editId.value = g.id;
        nameInput.value = g.name;
        targetInput.value = g.target;
        savedInput.value = g.saved;
        deadlineInput.value = g.deadline || '';
        formTitle.textContent = 'Edit savings goal';
        saveBtn.textContent = 'Update goal';
        cancelBtn.classList.remove('hidden');
        scrollTo({ top: 0, behavior: 'smooth' });
      }

      if (delBtn) {
        const g = state.goals.find((item) => item.id === delBtn.dataset.goalDelete);
        if (!g) return;
        if (!confirm(`Delete savings goal "${g.name}"?`)) return;
        await idbDelete(GOALS, g.id);
        state.goals = state.goals.filter((item) => item.id !== g.id);
        if (editId.value === g.id) resetForm();
        render();
        toast('Goal deleted.');
      }

      if (addBtn) {
        await addContribution(addBtn.dataset.id, addBtn.dataset.goalAdd);
      }
    });

    cardsEl.addEventListener('submit', async (e) => {
      const contribForm = e.target.closest('[data-goal-contrib]');
      if (!contribForm) return;
      e.preventDefault();
      const input = contribForm.querySelector('input[type="number"]');
      await addContribution(contribForm.dataset.goalContrib, input.value);
    });

    render();
  }

  // ------------------------------------------------------------------
  // Smart Insights
  // ------------------------------------------------------------------
  async function insights() {
    try {
      const a = await analyze();
      $('alertsList').innerHTML = a.alerts.map(insightMarkup).join('')
        || '<div class="empty-state"><h3>No active alerts</h3><p class="muted">Your current dataset has nothing urgent to flag.</p></div>';
      $('fullInsights').innerHTML = a.insights.map(insightMarkup).join('');
    } catch (err) {
      $('alertsList').innerHTML = insightMarkup({
        type: 'danger',
        title: 'Unable to load insights',
        message: err.message || 'Check that the Flask server is running and try again.',
      });
    }
  }

  // ------------------------------------------------------------------
  // Vault & Settings
  // ------------------------------------------------------------------
  function download(name, content, mime) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function vaultPayload() {
    return JSON.stringify({
      format: 'Expense Analyzer Vault',
      version: 5.3,
      exportedAt: new Date().toISOString(),
      transactions: state.transactions,
      budgets: state.budgets,
      settings: state.settings,
      goals: state.goals || [],
    }, null, 2);
  }

  function validateAndNormalizeVault(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('Backup file must be a JSON object.');
    }
    const rawRows = raw.transactions ?? raw.expenses;
    if (!Array.isArray(rawRows)) {
      throw new Error('Backup file is missing a transactions array.');
    }

    const nowISO = new Date().toISOString();
    const transactions = [];
    let skippedTx = 0;

    for (const item of rawRows) {
      if (!item || typeof item !== 'object') {
        skippedTx += 1;
        continue;
      }
      const amt = Number(item.amount);
      const description = String(item.description || '').trim();
      const dateStr = String(item.date || '').trim();
      if (!Number.isFinite(amt) || amt <= 0 || !description || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        skippedTx += 1;
        continue;
      }
      transactions.push({
        id: item.id ? String(item.id) : uid(),
        type: item.type === 'income' ? 'income' : 'expense',
        amount: amt,
        description,
        category: item.category ? String(item.category) : 'Other',
        date: dateStr,
        merchant: String(item.merchant || '').trim(),
        paymentMethod: String(item.paymentMethod || '').trim(),
        notes: String(item.notes || '').trim(),
        recurring: !!item.recurring,
        createdAt: item.createdAt || nowISO,
        updatedAt: item.updatedAt || nowISO,
      });
    }

    const hasGoals = Array.isArray(raw.goals);
    const goals = [];
    let skippedGoals = 0;
    if (hasGoals) {
      for (const g of raw.goals) {
        if (!g || typeof g !== 'object') {
          skippedGoals += 1;
          continue;
        }
        const name = String(g.name || '').trim();
        const target = Number(g.target);
        const saved = Number(g.saved ?? 0);
        if (!name || !Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved < 0) {
          skippedGoals += 1;
          continue;
        }
        goals.push({
          id: g.id ? String(g.id) : uid(),
          name,
          target,
          saved,
          deadline: String(g.deadline || '').trim(),
          createdAt: g.createdAt || nowISO,
          updatedAt: g.updatedAt || nowISO,
        });
      }
    }

    let budgets = null;
    if (raw.budgets && typeof raw.budgets === 'object' && !Array.isArray(raw.budgets)) {
      budgets = { ...DEFAULT_BUDGETS };
      for (const [k, v] of Object.entries(raw.budgets)) {
        const num = Number(v);
        if (Number.isFinite(num) && num >= 0) budgets[k] = num;
      }
    }

    let settings = null;
    if (raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings)) {
      settings = { ...state.settings };
      if (raw.settings.currency && SYMBOLS[raw.settings.currency]) {
        settings.currency = raw.settings.currency;
      }
      if (['system', 'light', 'dark'].includes(raw.settings.appearance)) {
        settings.appearance = raw.settings.appearance;
      }
    }

    return { transactions, goals, hasGoals, budgets, settings, skippedTx, skippedGoals };
  }

  async function importVault(file) {
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error('File is not valid JSON.');
    }

    const clean = validateAndNormalizeVault(parsed);
    const keepGoals = !clean.hasGoals && state.goals.length > 0;
    let replaceGoals = clean.hasGoals;
    if (keepGoals) {
      replaceGoals = !confirm(
        `This older backup does not include savings goals. Keep your ${state.goals.length} existing goal(s)?\n\nClick OK to keep existing goals, or Cancel to clear them.`
      );
    }

    const msg = `Restore ${clean.transactions.length} transaction(s)` +
      (clean.hasGoals ? ` and ${clean.goals.length} goal(s)` : '') +
      `?\nThis replaces your current local transactions.` +
      (clean.skippedTx ? `\n(${clean.skippedTx} invalid transaction row(s) will be skipped.)` : '');
    if (!confirm(msg)) return { cancelled: true };

    await idbReplaceVault({
      transactions: clean.transactions,
      budgets: clean.budgets || state.budgets,
      settings: clean.settings || state.settings,
      goals: clean.goals,
      replaceGoals,
    });

    state.transactions = clean.transactions;
    if (clean.budgets) state.budgets = clean.budgets;
    if (clean.settings) state.settings = clean.settings;
    if (replaceGoals) state.goals = clean.goals;

    theme();
    return {
      transactions: clean.transactions.length,
      goals: replaceGoals ? clean.goals.length : state.goals.length,
      skipped: clean.skippedTx + clean.skippedGoals,
    };
  }

  async function settings() {
    if (!$('currency')) return;
    $('currency').value = state.settings.currency;
    $('appearance').value = state.settings.appearance;

    $('saveSettings').addEventListener('click', async () => {
      state.settings.currency = $('currency').value;
      state.settings.appearance = $('appearance').value;
      await persistSettings();
      theme();
      toast('Preferences saved.');
    });

    $('exportVault').addEventListener('click', () => {
      download('expense-analyzer-backup.eavault', vaultPayload(), 'application/json');
      toast('Vault backup exported.');
    });

    $('exportCsv').addEventListener('click', () => {
      const header = ['date', 'type', 'description', 'category', 'amount', 'merchant', 'paymentMethod', 'notes', 'recurring'];
      const rows = [
        header,
        ...state.transactions.map((x) => [
          x.date, x.type, x.description, x.category, x.amount,
          x.merchant, x.paymentMethod, x.notes, x.recurring,
        ]),
      ];
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      download('expense-analyzer-transactions.csv', csv, 'text/csv');
      toast('CSV exported.');
    });

    $('importVault').addEventListener('change', async (e) => {
      const input = e.target;
      const file = input.files?.[0];
      if (!file) return;
      try {
        const result = await importVault(file);
        if (!result.cancelled) {
          $('currency').value = state.settings.currency;
          $('appearance').value = state.settings.appearance;
          const extra = result.skipped ? ` (${result.skipped} invalid skipped)` : '';
          toast(`Restored ${result.transactions} transactions${extra}.`);
        }
      } catch (err) {
        toast(`Restore failed: ${err.message || 'Invalid backup file.'}`);
      } finally {
        input.value = '';
      }
    });

    $('loadDemo').addEventListener('click', async () => {
      const count = state.transactions.length;
      const warning = count > 0
        ? `This will REPLACE your ${count} existing transaction(s) with V5.3 demo data.\n\nExport a .eavault backup first if you want to keep your real records. Continue?`
        : 'Load sample V5.3 demo transactions (and sample goals if none exist)?';
      if (!confirm(warning)) return;

      const base = new Date(`${todayISO()}T00:00:00`);
      const iso = (daysAgo) => {
        const d = new Date(base);
        d.setDate(d.getDate() - daysAgo);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const nowISO = new Date().toISOString();
      const sample = [
        { description: 'Monthly salary', amount: 60000, type: 'income', category: 'Other', date: iso(2), merchant: 'Employer', paymentMethod: 'Bank transfer', notes: '', recurring: true },
        { description: 'Swiggy dinner', amount: 720, type: 'expense', category: 'Food', date: iso(1), merchant: 'Swiggy', paymentMethod: 'UPI', notes: '', recurring: false },
        { description: 'Uber ride', amount: 310, type: 'expense', category: 'Travel', date: iso(2), merchant: 'Uber', paymentMethod: 'UPI', notes: '', recurring: false },
        { description: 'Amazon headphones', amount: 2499, type: 'expense', category: 'Shopping', date: iso(4), merchant: 'Amazon', paymentMethod: 'Card', notes: '', recurring: false },
        { description: 'Netflix', amount: 649, type: 'expense', category: 'Entertainment', date: iso(6), merchant: 'Netflix', paymentMethod: 'Card', notes: '', recurring: true },
        { description: 'Electricity bill', amount: 1850, type: 'expense', category: 'Bills', date: iso(8), merchant: 'Electricity', paymentMethod: 'UPI', notes: '', recurring: true },
        { description: 'Zomato lunch', amount: 560, type: 'expense', category: 'Food', date: iso(10), merchant: 'Zomato', paymentMethod: 'UPI', notes: '', recurring: false },
        { description: 'Fuel', amount: 1200, type: 'expense', category: 'Travel', date: iso(12), merchant: 'Fuel station', paymentMethod: 'Card', notes: '', recurring: false },
        { description: 'Myntra', amount: 1800, type: 'expense', category: 'Shopping', date: iso(16), merchant: 'Myntra', paymentMethod: 'Card', notes: '', recurring: false },
        { description: 'Gym', amount: 999, type: 'expense', category: 'Health', date: iso(18), merchant: 'Gym', paymentMethod: 'UPI', notes: '', recurring: true },
        { description: 'Swiggy dinner', amount: 840, type: 'expense', category: 'Food', date: iso(21), merchant: 'Swiggy', paymentMethod: 'UPI', notes: '', recurring: false },
      ].map((x) => ({ ...x, id: uid(), createdAt: nowISO, updatedAt: nowISO }));

      await idbClear(STORE);
      for (const tx of sample) await idbPut(STORE, tx);
      state.transactions = sample;

      if (!state.goals.length) {
        const deadlineDate = new Date(base);
        deadlineDate.setMonth(deadlineDate.getMonth() + 6);
        const deadlineISO = `${deadlineDate.getFullYear()}-${String(deadlineDate.getMonth() + 1).padStart(2, '0')}-${String(deadlineDate.getDate()).padStart(2, '0')}`;
        const demoGoals = [
          { id: uid(), name: 'Emergency fund', target: 100000, saved: 32000, deadline: deadlineISO, createdAt: nowISO, updatedAt: nowISO },
          { id: uid(), name: 'New laptop', target: 75000, saved: 15000, deadline: deadlineISO, createdAt: nowISO, updatedAt: nowISO },
        ];
        for (const g of demoGoals) await idbPut(GOALS, g);
        state.goals = demoGoals;
      }

      toast('V5.3 demo data loaded.');
    });

    $('clearAll').addEventListener('click', async () => {
      if (!confirm('Delete all local V5 transactions, budgets, goals and preferences?')) return;
      await Promise.all([idbClear(STORE), idbClear(SET), idbClear(BUD), idbClear(GOALS)]);
      state.transactions = [];
      state.goals = [];
      state.settings = { currency: 'INR', appearance: 'system' };
      state.budgets = { ...DEFAULT_BUDGETS };
      $('currency').value = 'INR';
      $('appearance').value = 'system';
      theme();
      toast('All V5 local data deleted.');
    });
  }

  // ------------------------------------------------------------------
  // Public API & Boot
  // ------------------------------------------------------------------
  function bindPage(fn) {
    return async () => {
      await loadState();
      theme();
      return fn();
    };
  }

  window.EA = {
    dashboard: bindPage(dashboard),
    transactions: bindPage(transactions),
    analytics: bindPage(analytics),
    budgets: bindPage(budgets),
    insights: bindPage(insights),
    goals: bindPage(goals),
    settings: bindPage(settings),
  };

  window.EA_BOOT = true;
  theme();

  $('themeToggle')?.addEventListener('click', async () => {
    if (!state.loaded) await loadState();
    state.settings.appearance = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    await persistSettings();
    theme();
  });

  $('mobileMenu')?.addEventListener('click', () => {
    $('sidebar')?.classList.toggle('open');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/static/sw.js').catch(() => {});
    });
  }
})();
