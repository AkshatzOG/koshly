/* =========================================================================
   KOSHLY V10 — Workspace Page Controllers
   Dashboard, Transactions (+CSV Import), Analytics (+What-If), Budgets,
   Goals (+Confetti & optional ledger link), Portfolio, Insights, Settings.
   ========================================================================= */
window.EA_PAGES = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  function emptySvg(kind = 'wallet') {
    if (kind === 'goal') {
      return `<svg viewBox="0 0 120 96" fill="none"><circle cx="60" cy="48" r="34" fill="var(--accent-soft)"/><circle cx="60" cy="48" r="21" stroke="var(--brand-dark)" stroke-width="4" stroke-dasharray="6 4"/><circle cx="60" cy="48" r="9" fill="var(--accent)"/><path d="M60 48L86 22M86 22H74M86 22V34" stroke="var(--brand-dark)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    return `<svg viewBox="0 0 120 96" fill="none"><rect x="18" y="24" width="84" height="52" rx="14" fill="var(--accent-soft)"/><rect x="26" y="32" width="68" height="36" rx="10" fill="var(--brand-dark)"/><circle cx="76" cy="50" r="7" fill="var(--accent)"/><rect x="36" y="42" width="22" height="5" rx="2.5" fill="#fff" opacity=".6"/><rect x="36" y="53" width="14" height="5" rx="2.5" fill="#fff" opacity=".35"/></svg>`;
  }

  function insightMarkup(x) {
    const icon = x.type === 'danger' ? '!' : x.type === 'warning' ? '△' : x.type === 'positive' ? '✓' : '✦';
    return `<div class="insight ${C.esc(x.type || 'info')}"><div class="insight-icon">${icon}</div><div><strong>${C.esc(x.title)}</strong><p>${C.esc(x.message)}</p></div></div>`;
  }

  function budgetMarkup(x) {
    const pct = Math.min(100, Math.max(0, x.percent));
    const cls = x.percent > 100 ? 'danger' : x.percent >= 80 ? 'warning' : '';
    return `<div><div class="budget-line-head"><span>${C.esc(x.category)}</span><b class="money-val">${C.money(x.spent)} / ${C.money(x.budget)}</b></div><div class="progress ${cls}"><i style="width:${pct}%"></i></div></div>`;
  }

  function barList(targetId, entries, total) {
    const el = $(targetId);
    if (!el) return;
    el.innerHTML = entries.length
      ? entries.map(([name, val]) => {
          const pct = total ? (val / total) * 100 : 0;
          return `<div class="bar-item"><div class="bar-item-head"><strong>${C.esc(name)}</strong><span class="money-val">${C.money(val)} · ${pct.toFixed(0)}%</span></div><div class="progress"><i style="width:${Math.min(100, pct)}%"></i></div></div>`;
        }).join('')
      : '<p class="muted">No data in this period.</p>';
  }

  function changeBadge(v) {
    if (!v) return '<span class="change-flat">0%</span>';
    return `<span class="${v > 0 ? 'change-up' : 'change-down'}">${v > 0 ? '+' : ''}${Number(v).toFixed(1)}%</span>`;
  }

  // ------------------------------------------------------------------
  // 1. Dashboard (Spark Admin Command Center)
  // ------------------------------------------------------------------
  async function dashboard() {
    const draw = async () => {
      const today = C.todayISO();
      const monthStart = `${today.slice(0, 7)}-01`;
      const [all, month] = await Promise.all([
        C.analyze(),
        C.analyze({ startDate: monthStart, endDate: today }),
      ]);
      const pf = C.computePortfolioTotals();

      const welcome = $('welcomeBanner');
      if (welcome) welcome.classList.toggle('hidden', C.state.transactions.length > 0);
      $('loadWelcomeDemo')?.addEventListener('click', async () => {
        if (await C.loadDemoDataset({ force: true })) draw();
      });

      $('metricNetWorth').textContent = C.money(pf.netWorth || month.net_total);
      $('metricNetWorthSub').textContent = pf.assets > 0 ? `${C.money(pf.assets)} assets · ${C.money(pf.liabilities)} debt` : 'Net cash flow (add Portfolio assets)';
      $('metricMonth').textContent = C.money(month.total);
      $('metricMonthSub').textContent = `${month.expense_count} expense${month.expense_count === 1 ? '' : 's'} this month`;
      $('metricNet').textContent = C.money(month.net_total);
      $('metricNetSub').textContent = `${C.money(month.income_total)} income in`;
      $('metricSavings').textContent = `${month.savings_rate}%`;
      $('metricHealthSub').textContent = `Health Score: ${month.health_score?.score ?? 0}/100 (${month.health_score?.label || '—'})`;

      if ($('engineBadge')) {
        $('engineBadge').textContent = month.engine_used === 'server' ? 'Flask API' : 'Local Zero-Network';
      }

      const pal = C.chartPalette();
      // KPI Sparklines
      const sparkVals = Object.values(month.daily_totals);
      const sparkSeries = sparkVals.length >= 2 ? sparkVals : [0, 12, 8, 19, 14, 24, 18];
      const sparkCfg = (data, color) => ({
        chart: { type: 'area', height: 42, sparkline: { enabled: true } },
        series: [{ data }],
        stroke: { curve: 'smooth', width: 2 },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } },
        colors: [color],
        tooltip: { fixed: { enabled: false }, x: { show: false }, marker: { show: false } },
      });
      C.renderChart('sparkMonth', sparkCfg(sparkSeries, pal[2]));
      C.renderChart('sparkNet', sparkCfg([20, 28, 25, 36, 33, 44, 48], pal[3]));

      // Income vs Expense Monthly Bar Chart (Spark signature!)
      const mMap = {};
      for (const tx of C.state.transactions) {
        const m = String(tx.date || '').slice(0, 7);
        if (!m) continue;
        if (!mMap[m]) mMap[m] = { inc: 0, exp: 0 };
        if (tx.type === 'income') mMap[m].inc += Number(tx.amount);
        else mMap[m].exp += Number(tx.amount);
      }
      const mKeys = Object.keys(mMap).sort().slice(-6);
      if (mKeys.length) {
        C.renderChart('revenueChart', {
          chart: { type: 'bar', height: 255 },
          series: [
            { name: 'Income', data: mKeys.map((k) => Math.round(mMap[k].inc)) },
            { name: 'Expenses', data: mKeys.map((k) => Math.round(mMap[k].exp)) },
          ],
          colors: [pal[0], pal[1]],
          plotOptions: { bar: { columnWidth: '50%', borderRadius: 5 } },
          dataLabels: { enabled: false },
          xaxis: { categories: mKeys },
          yaxis: { labels: { formatter: (v) => C.money(v) } },
          legend: { position: 'top', horizontalAlign: 'right' },
          tooltip: { y: { formatter: (v) => C.money(v) } },
        });
      } else {
        $('revenueChart').innerHTML = `<div class="empty-state">${emptySvg()}<p>Add transactions to see Income vs. Expenses.</p></div>`;
      }

      // Recent Transactions List
      const recent = [...C.state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
      $('recentTxTable').innerHTML = recent.length
        ? recent.map((x) => `
          <tr>
            <td><strong>${C.esc(x.description)}</strong><small class="muted block">${C.esc(x.date)}${x.merchant ? ` · ${C.esc(x.merchant)}` : ''}</small></td>
            <td><span class="tag">${C.esc(x.category)}</span></td>
            <td class="amount ${x.type === 'income' ? 'type-income' : 'type-expense'}">${x.type === 'income' ? '+' : '−'}${C.exact(x.amount)}</td>
          </tr>`).join('')
        : `<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:24px;">No transactions yet. Click "+ Add" to begin.</td></tr>`;

      // Right Rail Donut (Category Mix)
      const cats = Object.entries(month.category_totals);
      if (cats.length) {
        C.renderChart('categoryDonut', {
          chart: { type: 'donut', height: 220 },
          series: cats.map((c) => Math.round(c[1])),
          labels: cats.map((c) => c[0]),
          colors: pal,
          stroke: { width: 2, colors: [C.cssVar('--surface', '#FFFFFF')] },
          legend: { show: false },
          dataLabels: { enabled: false },
          plotOptions: {
            pie: {
              donut: {
                size: '70%',
                labels: {
                  show: true,
                  name: { color: C.cssVar('--muted', '#5F7268') },
                  value: { color: C.cssVar('--text', '#0B130F'), fontWeight: 800 },
                  total: {
                    show: true,
                    label: 'Month Spend',
                    color: C.cssVar('--muted', '#5F7268'),
                    formatter: () => C.money(month.total),
                  },
                },
              },
            },
          },
          tooltip: { y: { formatter: (v) => C.money(v) } },
        });
        $('categoryLegend').innerHTML = cats.slice(0, 6).map(([n, v], i) => `
          <div class="legend-item"><span class="legend-dot" style="background:${pal[i % pal.length]}"></span><span>${C.esc(n)}</span><b class="money-val">${C.money(v)}</b></div>`).join('');
      } else {
        $('categoryDonut').innerHTML = '<div class="empty-state" style="padding:20px 0;"><p>No expenses this month.</p></div>';
        $('categoryLegend').innerHTML = '';
      }

      $('budgetPreview').innerHTML = month.budget_status.slice(0, 4).map(budgetMarkup).join('')
        || '<p class="muted">Set category budgets to track limits.</p>';
      $('insightPreview').innerHTML = month.insights.slice(0, 3).map(insightMarkup).join('');
    };

    window.addEventListener('ea:themechange', draw);
    await draw();
  }

  // ------------------------------------------------------------------
  // 2. Transactions (+ Quick Category Chips, Flatpickr, CSV Import!)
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
    date.value = C.todayISO();
    $('amountSymbol').textContent = C.currencySymbol();

    let fp = null;
    if (typeof flatpickr !== 'undefined') {
      fp = flatpickr(date, { dateFormat: 'Y-m-d', defaultDate: date.value });
    }

    // Quick category chips
    const chipRow = $('catChips');
    if (chipRow) {
      chipRow.innerHTML = ['Auto', ...C.CATEGORIES].map((c) => `<button type="button" class="chip ${c === 'Auto' ? 'active' : ''}" data-chip="${C.esc(c)}">${C.esc(c)}</button>`).join('');
      chipRow.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-chip]');
        if (!btn) return;
        cat.value = btn.dataset.chip;
        chipRow.querySelectorAll('.chip').forEach((ch) => ch.classList.toggle('active', ch === btn));
      });
    }

    const render = () => {
      const q = $('searchInput').value.toLowerCase().trim();
      const fc = $('filterCategory').value;
      const ft = $('filterType').value;
      const fpm = $('filterPayment').value;
      const sort = $('sortBy').value;

      const rows = [...C.state.transactions]
        .filter((x) => !q || `${x.description} ${x.category} ${x.merchant} ${x.notes}`.toLowerCase().includes(q))
        .filter((x) => !fc || x.category === fc)
        .filter((x) => !ft || x.type === ft)
        .filter((x) => !fpm || (fpm === 'Not specified' ? !x.paymentMethod : x.paymentMethod === fpm));

      rows.sort((a, b) => {
        if (sort === 'amount-desc') return b.amount - a.amount;
        if (sort === 'amount-asc') return a.amount - b.amount;
        if (sort === 'description') return a.description.localeCompare(b.description);
        if (sort === 'date-asc') return a.date.localeCompare(b.date);
        return b.date.localeCompare(a.date);
      });

      const dups = C.findDuplicates(C.state.transactions);
      const dupIds = new Set(dups.map((d) => d.id));

      $('showingCount').textContent = rows.length;
      $('duplicateCount').textContent = dups.length;
      $('recurringCount').textContent = C.state.transactions.filter((x) => x.recurring).length;
      $('merchantCount').textContent = new Set(C.state.transactions.map((x) => x.merchant || x.description)).size;

      $('transactionTable').innerHTML = rows.map((x) => `
        <tr>
          <td style="white-space:nowrap;">${C.esc(x.date)}</td>
          <td><strong>${C.esc(x.description)}</strong>${dupIds.has(x.id) ? ' <span class="tag tag-danger">Duplicate?</span>' : ''}${x.recurring ? ' <span class="tag tag-accent">↻</span>' : ''}${x.merchant ? `<small class="muted block">${C.esc(x.merchant)}</small>` : ''}</td>
          <td><span class="tag ${x.type === 'income' ? 'income-tag' : ''}">${C.esc(x.type)}</span></td>
          <td><span class="tag">${C.esc(x.category)}</span></td>
          <td>${C.esc(x.paymentMethod || '—')}</td>
          <td class="amount ${x.type === 'income' ? 'type-income' : 'type-expense'}">${x.type === 'income' ? '+' : '−'}${C.exact(x.amount)}</td>
          <td class="actions-col"><div class="row-actions"><button type="button" data-edit="${C.esc(x.id)}">Edit</button><button type="button" class="del" data-delete="${C.esc(x.id)}">Delete</button></div></td>
        </tr>`).join('');

      $('transactionEmpty').classList.toggle('hidden', rows.length !== 0);
    };

    const resetForm = () => {
      form.reset();
      edit.value = '';
      const today = C.todayISO();
      date.value = today;
      fp?.setDate(today);
      cat.value = 'Auto';
      chipRow?.querySelectorAll('.chip').forEach((ch) => ch.classList.toggle('active', ch.dataset.chip === 'Auto'));
      $('formTitle').textContent = 'Add transaction';
      $('saveExpense').textContent = 'Save transaction';
      cancel.classList.add('hidden');
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = Number(amount.value);
      const description = desc.value.trim();
      if (!Number.isFinite(val) || val <= 0 || !description || !date.value) {
        return C.toast('Enter a valid amount, description, and date.');
      }
      const category = cat.value === 'Auto' ? await C.categorize(description) : cat.value;
      const existing = edit.value ? C.state.transactions.find((x) => x.id === edit.value) : null;
      const nowISO = new Date().toISOString();
      const rec = {
        id: edit.value || C.uid(),
        type: $('type').value,
        amount: val,
        description,
        category,
        date: date.value,
        merchant: $('merchant').value.trim() || C.inferMerchantLocal(description),
        paymentMethod: $('paymentMethod').value,
        notes: $('notes').value.trim(),
        recurring: $('recurring').checked,
        createdAt: existing?.createdAt || nowISO,
        updatedAt: nowISO,
      };
      await C.idbPut(C.STORES.tx, rec);
      // Self-learning: remember user-selected category for this merchant/shop forever!
      if (cat.value !== 'Auto' && category !== 'Other') {
        await C.learnCategoryRule(rec.merchant || description, category);
      }
      const i = C.state.transactions.findIndex((x) => x.id === rec.id);
      if (i >= 0) C.state.transactions[i] = rec;
      else C.state.transactions.push(rec);
      const wasEdit = !!edit.value;
      resetForm();
      render();
      C.toast(wasEdit ? 'Transaction updated.' : `Saved under ${category}.`);
    });

    cancel.addEventListener('click', resetForm);

    $('transactionTable').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-edit]');
      const de = e.target.closest('[data-delete]');
      if (ed) {
        const tx = C.state.transactions.find((y) => y.id === ed.dataset.edit);
        if (!tx) return;
        edit.value = tx.id;
        $('type').value = tx.type;
        amount.value = tx.amount;
        desc.value = tx.description;
        cat.value = tx.category;
        date.value = tx.date;
        fp?.setDate(tx.date);
        chipRow?.querySelectorAll('.chip').forEach((ch) => ch.classList.toggle('active', ch.dataset.chip === tx.category));
        $('merchant').value = tx.merchant || '';
        $('paymentMethod').value = tx.paymentMethod || '';
        $('notes').value = tx.notes || '';
        $('recurring').checked = !!tx.recurring;
        $('formTitle').textContent = 'Edit transaction';
        $('saveExpense').textContent = 'Update transaction';
        cancel.classList.remove('hidden');
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (de && confirm('Move this transaction to Trash Bin (recoverable for 30 days)?')) {
        const victim = C.state.transactions.find((x) => x.id === de.dataset.delete);
        if (victim) {
          const entry = await C.softDelete(C.STORES.tx, victim, `${victim.description} (${C.money(victim.amount)})`);
          if (edit.value === victim.id) resetForm();
          render();
          C.toastUndo('Moved to Trash Bin.', async () => {
            if (entry) await C.restoreFromTrash(entry.id);
            render();
            C.toast('Transaction restored.');
          });
        }
      }
    });

    // CSV Import with column auto-detect
    $('csvImportInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) throw new Error('CSV needs a header row and at least one record.');
        const splitCsv = (line) => {
          const out = [];
          let cur = '';
          let inQ = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
            else if (ch === '"') inQ = !inQ;
            else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
            else cur += ch;
          }
          out.push(cur.trim());
          return out;
        };
        const headers = splitCsv(lines[0]).map((h) => h.toLowerCase());
        const findCol = (names) => headers.findIndex((h) => names.some((n) => h.includes(n)));
        const idxDate = findCol(['date']);
        const idxDesc = findCol(['desc', 'title', 'narration', 'name']);
        const idxAmt = findCol(['amount', 'amt', 'value']);
        const idxType = findCol(['type']);
        const idxCat = findCol(['cat']);
        const idxMerch = findCol(['merchant', 'vendor']);
        const idxPay = findCol(['payment', 'method', 'mode']);
        if (idxDate < 0 || idxDesc < 0 || idxAmt < 0) {
          throw new Error('CSV must include date, description, and amount columns.');
        }

        const nowISO = new Date().toISOString();
        const parsed = [];
        for (const line of lines.slice(1)) {
          const cols = splitCsv(line);
          const amt = Math.abs(parseFloat(String(cols[idxAmt] || '').replace(/[^0-9.-]/g, '')));
          const description = String(cols[idxDesc] || '').trim();
          const rawDate = String(cols[idxDate] || '').trim();
          const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);
          if (!Number.isFinite(amt) || amt <= 0 || !description || !dateOk) continue;
          const kind = idxType >= 0 && String(cols[idxType]).toLowerCase().includes('inc') ? 'income' : 'expense';
          parsed.push({
            id: C.uid(),
            date: rawDate,
            type: kind,
            amount: amt,
            description,
            category: idxCat >= 0 && cols[idxCat] ? cols[idxCat] : C.categorizeLocal(description),
            merchant: idxMerch >= 0 ? (cols[idxMerch] || '') : C.inferMerchantLocal(description),
            paymentMethod: idxPay >= 0 ? (cols[idxPay] || '') : '',
            notes: 'Imported CSV',
            recurring: false,
            createdAt: nowISO,
            updatedAt: nowISO,
          });
        }
        if (!parsed.length) throw new Error('No valid YYYY-MM-DD rows found in CSV.');
        if (!confirm(`Import ${parsed.length} transaction(s) from "${file.name}"?`)) return;
        for (const row of parsed) {
          await C.idbPut(C.STORES.tx, row);
          C.state.transactions.push(row);
        }
        render();
        C.toast(`Imported ${parsed.length} transaction(s).`);
      } catch (err) {
        C.toast(`CSV Import: ${err.message}`);
      } finally {
        e.target.value = '';
      }
    });

    ['searchInput', 'filterCategory', 'filterType', 'filterPayment', 'sortBy'].forEach((id) => {
      $(id).addEventListener(id === 'searchInput' ? 'input' : 'change', render);
    });
    if (new URLSearchParams(location.search).get('add') === '1') amount.focus();
    render();
  }

  // ------------------------------------------------------------------
  // 3. Analytics (ApexCharts + Flatpickr Range + What-If Simulator)
  // ------------------------------------------------------------------
  async function analytics() {
    const period = $('analyticsPeriod');
    if (!period) return;

    let rangePicker = null;
    if (typeof flatpickr !== 'undefined' && $('analyticsRange')) {
      rangePicker = flatpickr($('analyticsRange'), {
        mode: 'range',
        dateFormat: 'Y-m-d',
        onChange: (dates) => {
          if (dates.length === 2) {
            period.value = 'custom';
            render();
          }
        },
      });
    }

    const getRange = () => {
      const p = period.value;
      if (p === 'custom' && rangePicker?.selectedDates.length === 2) {
        const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return { startDate: fmt(rangePicker.selectedDates[0]), endDate: fmt(rangePicker.selectedDates[1]) };
      }
      if (p === 'all') return {};
      const end = C.todayISO();
      return { startDate: C.shiftISO(end, -(Number(p) - 1)), endDate: end };
    };

    const render = async () => {
      const a = await C.analyze(getRange());
      $('aTotal').textContent = C.money(a.total);
      $('aExpenseMeta').textContent = `${a.expense_count} expenses`;
      $('aNet').textContent = C.money(a.net_total);
      $('aNetMeta').textContent = `${C.money(a.income_total)} in − ${C.money(a.total)} out`;
      $('aVelocity').textContent = C.money(a.velocity);
      $('aChange').innerHTML = changeBadge(a.period_change_percent);
      $('aChangeMeta').textContent = `vs ${a.previous.start} → ${a.previous.end}`;
      $('aIncome').textContent = C.money(a.income_total);
      $('aAverage').textContent = C.money(a.average);
      $('aProjected').textContent = C.money(a.projected_total);
      $('aSavings').textContent = `${a.savings_rate}%`;

      const pal = C.chartPalette();
      const days = [];
      for (let cur = a.start; cur <= a.end; cur = C.shiftISO(cur, 1)) days.push(cur);
      const incMap = {};
      C.state.transactions.filter((x) => x.type === 'income' && x.date >= a.start && x.date <= a.end)
        .forEach((x) => { incMap[x.date] = (incMap[x.date] || 0) + Number(x.amount); });

      C.renderChart('cashflowChart', {
        chart: { type: 'area', height: 280 },
        series: [
          { name: 'Expenses', data: days.map((d) => a.daily_totals[d] || 0) },
          { name: 'Income', data: days.map((d) => incMap[d] || 0) },
        ],
        colors: [pal[2], pal[3]],
        stroke: { curve: 'smooth', width: 2.2 },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } },
        dataLabels: { enabled: false },
        xaxis: { categories: days, tickAmount: 8 },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
        tooltip: { y: { formatter: (v) => C.money(v) } },
      });

      const cats = Object.entries(a.category_totals);
      if (cats.length) {
        C.renderChart('analyticsCategory', {
          chart: { type: 'donut', height: 220 },
          series: cats.map((c) => Math.round(c[1])),
          labels: cats.map((c) => c[0]),
          colors: pal,
          legend: { show: false },
          dataLabels: { enabled: false },
          tooltip: { y: { formatter: (v) => C.money(v) } },
        });
        $('analyticsCategoryLegend').innerHTML = cats.map(([n, v], i) => `<div class="legend-item"><span class="legend-dot" style="background:${pal[i % pal.length]}"></span><span>${C.esc(n)}</span><b class="money-val">${C.money(v)}</b></div>`).join('');
      } else {
        $('analyticsCategory').innerHTML = '<div class="empty-state"><p>No category data.</p></div>';
        $('analyticsCategoryLegend').innerHTML = '';
      }

      C.renderChart('analyticsMonthly', {
        chart: { type: 'bar', height: 240 },
        series: [{ name: 'Spend', data: Object.values(a.monthly_totals) }],
        colors: [pal[0]],
        plotOptions: { bar: { borderRadius: 6, columnWidth: '48%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: Object.keys(a.monthly_totals) },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
      });

      const wd = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      C.renderChart('analyticsWeekday', {
        chart: { type: 'bar', height: 240 },
        series: [{ name: 'Spend', data: wd.map((d) => a.weekday_totals[d] || 0) }],
        colors: [pal[1]],
        plotOptions: { bar: { borderRadius: 6, columnWidth: '52%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
      });

      $('categoryTrends').innerHTML = a.category_changes.length
        ? a.category_changes.map((x) => `<div class="trend-row"><div><strong>${C.esc(x.category)}</strong><small class="money-val">${C.money(x.current)} now · ${C.money(x.previous)} prev</small></div>${changeBadge(x.change_percent)}</div>`).join('')
        : '<p class="muted">No data.</p>';

      barList('paymentBreakdown', Object.entries(a.payment_method_totals).sort((x, y) => y[1] - x[1]), a.total);
      barList('merchantBreakdown', Object.entries(a.merchant_totals), a.total);

      const rec = (a.detected_recurring || []).slice(0, 6);
      $('recurringBreakdown').innerHTML =
        (a.recurring_count ? `<div class="insight info"><div class="insight-icon">↻</div><div><strong>${a.recurring_count} marked recurring</strong><p>${C.money(a.recurring_total)} flagged in this period.</p></div></div>` : '') +
        (rec.length ? rec.map((x) => `<div class="bar-item"><div class="bar-item-head"><strong>${C.esc(x.name)}</strong><span>${C.money(x.total)} · ${x.count}× (${C.esc(x.cadence)})</span></div></div>`).join('') : '<p class="muted">No consistent recurring signals in this range.</p>');

      // What-If Savings Simulator
      const updateWhatIf = () => {
        const cutPct = Number($('whatIfSlider')?.value || 15);
        if ($('whatIfPct')) $('whatIfPct').textContent = `${cutPct}%`;
        const monthlySave = (a.total * (cutPct / 100)) * (30 / Math.max(1, a.days));
        if ($('whatIfMonthly')) $('whatIfMonthly').textContent = C.money(monthlySave);
        if ($('whatIfYearly')) $('whatIfYearly').textContent = C.money(monthlySave * 12);
        const fiveYr = monthlySave * (((Math.pow(1 + 0.1 / 12, 60) - 1) / (0.1 / 12)));
        if ($('whatIf5Yr')) $('whatIf5Yr').textContent = C.money(fiveYr);
      };
      if ($('whatIfSlider')) $('whatIfSlider').oninput = updateWhatIf;
      updateWhatIf();
    };

    period.addEventListener('change', render);
    window.addEventListener('ea:themechange', render);
    render();
  }

  // ------------------------------------------------------------------
  // 4. Budgets (+ Smart Auto-Suggest)
  // ------------------------------------------------------------------
  async function budgets() {
    const editor = $('budgetEditor');
    if (!editor) return;

    const buildInputs = () => {
      editor.innerHTML = C.CATEGORIES.map((c) => `
        <label class="field">${C.esc(c)}
          <div class="input-prefix"><span>${C.esc(C.currencySymbol())}</span><input type="number" min="0" step="100" data-budget="${C.esc(c)}" value="${Number(C.state.budgets[c] || 0)}"></div>
        </label>`).join('');
    };

    const renderCards = () => {
      const totals = {};
      const month = C.todayISO().slice(0, 7);
      C.state.transactions.filter((x) => x.type === 'expense' && String(x.date).slice(0, 7) === month)
        .forEach((x) => { totals[x.category] = (totals[x.category] || 0) + Number(x.amount); });

      $('budgetCards').innerHTML = Object.entries(C.state.budgets).map(([cat, limit]) => {
        const spent = totals[cat] || 0;
        const pct = limit ? (spent / limit) * 100 : (spent ? 100 : 0);
        const cls = pct > 100 ? 'danger' : pct >= 80 ? 'warning' : 'success';
        return `
          <article class="budget-card">
            <div class="metric-top"><h3>${C.esc(cat)}</h3><span class="tag ${pct > 100 ? 'tag-danger' : pct >= 80 ? 'tag-warning' : 'tag-success'}">${pct.toFixed(0)}%</span></div>
            <div class="budget-value">${C.money(spent)}</div>
            <p class="muted money-val">of ${C.money(limit)} monthly limit</p>
            <div class="budget-meta"><span>Remaining</span><b class="money-val">${C.money(Math.max(0, limit - spent))}</b></div>
            <div class="progress ${cls}"><i style="width:${Math.min(100, pct)}%"></i></div>
          </article>`;
      }).join('');
    };

    $('saveBudgets').addEventListener('click', async () => {
      editor.querySelectorAll('[data-budget]').forEach((input) => {
        C.state.budgets[input.dataset.budget] = Math.max(0, Number(input.value) || 0);
      });
      await C.persistBudgets();
      renderCards();
      C.toast('Budgets saved.');
    });

    $('suggestBudgets')?.addEventListener('click', async () => {
      const end = C.todayISO();
      const a = await C.analyze({ startDate: C.shiftISO(end, -89), endDate: end });
      const months = Math.max(1, a.days / 30);
      C.CATEGORIES.forEach((cat) => {
        const avg = (a.category_totals[cat] || 0) / months;
        if (avg > 0) C.state.budgets[cat] = Math.max(500, Math.ceil((avg * 1.1) / 500) * 500);
      });
      buildInputs();
      renderCards();
      C.toast('Suggested limits filled (+10% buffer). Click Save to persist.');
    });

    buildInputs();
    renderCards();
  }

  // ------------------------------------------------------------------
  // 5. Savings Goals (+ Optional Ledger Link + Confetti!)
  // ------------------------------------------------------------------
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

    form.querySelectorAll('.input-prefix > span').forEach((s) => { s.textContent = C.currencySymbol(); });

    const monthsUntil = (dl) => {
      if (!dl) return null;
      const t = new Date(`${dl}T00:00:00`);
      if (Number.isNaN(t.getTime())) return null;
      const diff = (t - new Date(`${C.todayISO()}T00:00:00`)) / 86400000;
      return diff <= 0 ? 0 : Math.max(1, Math.ceil(diff / 30.4375));
    };

    const formatEta = (rem, surplus) => {
      if (rem <= 0) return 'Completed';
      if (!surplus || surplus <= 0) return 'Need positive surplus';
      const m = Math.ceil(rem / surplus);
      if (m > 120) return '10+ yrs at pace';
      if (m < 12) return `~${m} mo`;
      return `~${Math.floor(m / 12)}y ${m % 12}m`;
    };

    const resetForm = () => {
      form.reset();
      editId.value = '';
      savedInput.value = '0';
      formTitle.textContent = 'Create savings goal';
      saveBtn.textContent = 'Create goal';
      cancelBtn.classList.add('hidden');
    };

    const render = async () => {
      const a = await C.analyze();
      const surplus = a.avg_monthly_surplus || 0;
      if ($('goalSurplus')) {
        $('goalSurplus').textContent = a.surplus_months > 0
          ? `Avg monthly surplus: ${C.money(surplus)} (${a.surplus_months} mo)`
          : 'Add income & expenses to estimate ETA';
      }

      const list = [...C.state.goals].sort((x, y) => {
        const dx = Number(x.saved) >= Number(x.target);
        const dy = Number(y.saved) >= Number(y.target);
        if (dx !== dy) return dx ? 1 : -1;
        return String(x.deadline || '9999').localeCompare(String(y.deadline || '9999'));
      });

      const tTarget = list.reduce((s, g) => s + Math.max(0, Number(g.target) || 0), 0);
      const tSaved = list.reduce((s, g) => s + Math.max(0, Number(g.saved) || 0), 0);
      const tRem = list.reduce((s, g) => s + Math.max(0, (Number(g.target) || 0) - (Number(g.saved) || 0)), 0);

      $('goalsTarget').textContent = C.money(tTarget);
      $('goalsSaved').textContent = C.money(tSaved);
      $('goalsRemaining').textContent = C.money(tRem);
      $('goalCount').textContent = `${list.length} goal${list.length === 1 ? '' : 's'}`;

      if (!list.length) {
        cardsEl.innerHTML = `<div class="empty-state goal-empty">${emptySvg('goal')}<h3>No savings goals yet</h3><p>Give your money a destination—track progress, monthly targets, and completion ETA.</p></div>`;
        return;
      }

      cardsEl.innerHTML = list.map((g) => {
        const target = Math.max(1, Number(g.target) || 1);
        const saved = Math.max(0, Number(g.saved) || 0);
        const rem = Math.max(0, target - saved);
        const pct = Math.min(100, (saved / target) * 100);
        const done = saved >= target;
        const mLeft = monthsUntil(g.deadline);
        const reqLabel = done ? 'Reached!' : (mLeft === 0 ? 'Past target date' : (mLeft ? `${C.money(rem / mLeft)} / mo` : 'Set date'));

        return `
          <article class="goal-card ${done ? 'goal-complete' : ''}">
            <div class="goal-card-top">
              <div>
                <div class="goal-icon">${done ? '<i class="bi bi-check-lg"></i>' : '<i class="bi bi-bullseye"></i>'}</div>
                <div class="goal-title">
                  <span class="tag ${done ? 'tag-success' : ''}">${done ? 'Completed' : (g.deadline ? `Target: ${C.esc(g.deadline)}` : 'No deadline')}</span>
                  <h2>${C.esc(g.name)}</h2>
                </div>
              </div>
              <div class="row-actions">
                <button type="button" data-goal-edit="${C.esc(g.id)}">Edit</button>
                <button type="button" class="del" data-goal-delete="${C.esc(g.id)}">Delete</button>
              </div>
            </div>
            <div class="goal-progress-row"><strong>${pct.toFixed(0)}%</strong><span class="money-val">${C.money(saved)} of ${C.money(target)}</span></div>
            <div class="progress ${done ? 'success' : 'accent'}"><i style="width:${pct}%"></i></div>
            <div class="goal-stats">
              <div><span>Remaining</span><strong class="money-val">${C.money(rem)}</strong></div>
              <div><span>Required / mo</span><strong class="money-val">${C.esc(reqLabel)}</strong></div>
              <div><span>Estimated ETA</span><strong>${C.esc(formatEta(rem, surplus))}</strong></div>
              <div><span>Status</span><strong>${done ? 'Complete' : (mLeft === 0 ? 'Overdue' : 'In progress')}</strong></div>
            </div>
            ${done ? '' : `
            <div class="goal-contribute">
              <div class="goal-quick-row">
                <button type="button" class="btn-secondary btn-sm" data-goal-add="500" data-id="${C.esc(g.id)}">+${C.money(500)}</button>
                <button type="button" class="btn-secondary btn-sm" data-goal-add="1000" data-id="${C.esc(g.id)}">+${C.money(1000)}</button>
                <button type="button" class="btn-secondary btn-sm" data-goal-add="5000" data-id="${C.esc(g.id)}">+${C.money(5000)}</button>
              </div>
              <form class="goal-contrib-form" data-goal-contrib="${C.esc(g.id)}">
                <div class="input-prefix"><span>${C.esc(C.currencySymbol())}</span><input type="number" min="1" step="any" placeholder="Custom contribution" required></div>
                <button type="submit" class="btn-primary btn-sm">Add</button>
              </form>
            </div>`}
          </article>`;
      }).join('');
    };

    const addContribution = async (id, amount) => {
      const val = Number(amount);
      if (!Number.isFinite(val) || val <= 0) return C.toast('Enter a positive amount.');
      const g = C.state.goals.find((item) => item.id === id);
      if (!g) return;
      const updated = { ...g, saved: Math.round((Math.max(0, Number(g.saved) || 0) + val) * 100) / 100, updatedAt: new Date().toISOString() };
      await C.idbPut(C.STORES.goals, updated);
      const idx = C.state.goals.findIndex((item) => item.id === id);
      if (idx >= 0) C.state.goals[idx] = updated;

      if ($('goalLogLedger')?.checked) {
        const nowISO = new Date().toISOString();
        const tx = {
          id: C.uid(), type: 'expense', amount: val, description: `Goal: ${g.name}`,
          category: 'Other', date: C.todayISO(), merchant: 'Savings Goal',
          paymentMethod: 'Bank transfer', notes: 'Linked goal contribution',
          recurring: false, createdAt: nowISO, updatedAt: nowISO,
        };
        await C.idbPut(C.STORES.tx, tx);
        C.state.transactions.push(tx);
      }

      render();
      if (updated.saved >= updated.target) {
        C.celebrate();
        C.toast(`🎉 Goal "${updated.name}" completed!`);
      } else {
        C.toast(`Added ${C.money(val)} to "${updated.name}".`);
      }
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const target = Number(targetInput.value);
      const saved = Number(savedInput.value || 0);
      if (!name || !Number.isFinite(target) || target <= 0 || saved < 0) return C.toast('Check your goal details.');
      const existing = editId.value ? C.state.goals.find((g) => g.id === editId.value) : null;
      const nowISO = new Date().toISOString();
      const goal = { id: editId.value || C.uid(), name, target, saved, deadline: deadlineInput.value || '', createdAt: existing?.createdAt || nowISO, updatedAt: nowISO };
      await C.idbPut(C.STORES.goals, goal);
      const idx = C.state.goals.findIndex((g) => g.id === goal.id);
      if (idx >= 0) C.state.goals[idx] = goal;
      else C.state.goals.push(goal);
      resetForm();
      render();
      C.toast(existing ? 'Goal updated.' : 'Savings goal created!');
    });

    cancelBtn.addEventListener('click', resetForm);
    cardsEl.addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-goal-edit]');
      const de = e.target.closest('[data-goal-delete]');
      const ad = e.target.closest('[data-goal-add]');
      if (ed) {
        const g = C.state.goals.find((x) => x.id === ed.dataset.goalEdit);
        if (!g) return;
        editId.value = g.id; nameInput.value = g.name; targetInput.value = g.target; savedInput.value = g.saved; deadlineInput.value = g.deadline || '';
        formTitle.textContent = 'Edit savings goal'; saveBtn.textContent = 'Update goal'; cancelBtn.classList.remove('hidden');
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (de) {
        const g = C.state.goals.find((x) => x.id === de.dataset.goalDelete);
        if (g && confirm(`Move "${g.name}" to Trash Bin (recoverable for 30 days)?`)) {
          const entry = await C.softDelete(C.STORES.goals, g, g.name);
          if (editId.value === g.id) resetForm();
          render();
          C.toastUndo('Goal moved to Trash Bin.', async () => {
            if (entry) await C.restoreFromTrash(entry.id);
            render();
            C.toast('Goal restored.');
          });
        }
      }
      if (ad) addContribution(ad.dataset.id, ad.dataset.goalAdd);
    });
    cardsEl.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-goal-contrib]');
      if (!f) return;
      e.preventDefault();
      addContribution(f.dataset.goalContrib, f.querySelector('input').value);
    });

    render();
  }

  // ------------------------------------------------------------------
  // 6. Portfolio & Net Worth Tracker (NEW!)
  // ------------------------------------------------------------------
  async function portfolio() {
    const form = $('pfForm');
    if (!form) return;

    const editId = $('pfEditId');
    const resetForm = () => {
      form.reset();
      editId.value = '';
      $('pfQty').value = '1';
      if ($('pfCurrency')) $('pfCurrency').value = C.state.settings.currency || 'INR';
      $('pfFormTitle').textContent = 'Add holding or liability';
      $('pfSave').textContent = 'Save holding';
      $('pfCancel').classList.add('hidden');
    };

    const render = () => {
      const totals = C.computePortfolioTotals();
      $('pfNetWorth').textContent = C.money(totals.netWorth);
      $('pfAssets').textContent = C.money(totals.assets);
      $('pfLiabilities').textContent = C.money(totals.liabilities);
      $('pfPnl').textContent = `${totals.pnl >= 0 ? '+' : ''}${C.money(totals.pnl)}`;
      $('pfPnl').className = totals.pnl >= 0 ? 'metric-value text-success' : 'metric-value text-danger';
      $('pfPnlSub').textContent = `${totals.pnlPct >= 0 ? '+' : ''}${totals.pnlPct.toFixed(1)}% vs cost basis`;
      const fxNote = $('pfFxNotice');
      if (fxNote) {
        if (totals.unconvertedCount > 0) {
          fxNote.textContent = `⚠ ${totals.unconvertedCount} mixed-currency holding(s) have no cached live FX rate yet — refresh FX in Settings for accurate totals.`;
        } else if (totals.mixedCurrencies) {
          fxNote.textContent = `Multi-currency totals converted to ${C.state.settings.currency} using cached live FX rates.`;
        } else {
          fxNote.textContent = 'Assets are sorted by current value; liabilities appear below.';
        }
      }

      const pal = C.chartPalette();
      const classes = Object.entries(totals.byClass);
      if (classes.length) {
        C.renderChart('pfAllocation', {
          chart: { type: 'donut', height: 245 },
          series: classes.map((c) => Math.round(c[1])),
          labels: classes.map((c) => c[0]),
          colors: pal,
          legend: { show: false },
          dataLabels: { enabled: false },
          tooltip: { y: { formatter: (v) => C.money(v) } },
        });
        $('pfLegend').innerHTML = classes.map(([n, v], i) => `
          <div class="legend-item"><span class="legend-dot" style="background:${pal[i % pal.length]}"></span><span>${C.esc(n)}</span><b class="money-val">${C.money(v)} (${((v / totals.assets) * 100).toFixed(0)}%)</b></div>`).join('');
      } else {
        $('pfAllocation').innerHTML = `<div class="empty-state">${emptySvg()}<p>Add assets to visualize your allocation.</p></div>`;
        $('pfLegend').innerHTML = '';
      }

      const rows = [...C.state.portfolio].sort((a, b) => (a.kind === b.kind ? (b.quantity * b.currentPrice) - (a.quantity * a.currentPrice) : a.kind === 'asset' ? -1 : 1));
      const baseCur = (C.state.settings.currency || 'INR').toUpperCase();
      $('pfTable').innerHTML = rows.length ? rows.map((h) => {
        const hCur = (h.currency || baseCur).toUpperCase();
        const conv = C.convertAmount(Number(h.quantity) * Number(h.currentPrice), hCur);
        const val = Number(h.quantity) * Number(h.currentPrice);
        const cost = Number(h.quantity) * Number(h.buyPrice);
        const pnl = val - cost;
        const pct = cost > 0 ? (pnl / cost) * 100 : 0;
        const curBadge = hCur !== baseCur ? ` <span class="tag">${C.esc(hCur)}${conv.missingRate ? ' ⚠' : ''}</span>` : '';
        return `
          <tr>
            <td><strong>${C.esc(h.name)}</strong>${curBadge}${h.notes ? `<small class="muted block">${C.esc(h.notes)}</small>` : ''}</td>
            <td><span class="tag ${h.kind === 'liability' ? 'tag-danger' : 'tag-accent'}">${C.esc(h.assetClass)}</span></td>
            <td class="num">${Number(h.quantity)}</td>
            <td class="num portfolio-val">${C.money(h.currentPrice)}</td>
            <td class="num portfolio-val"><strong>${h.kind === 'liability' ? '−' : ''}${C.money(conv.value)}</strong></td>
            <td class="num ${h.kind === 'liability' ? 'muted' : (pnl >= 0 ? 'type-income' : 'type-expense')}">${h.kind === 'liability' ? 'Debt' : `${pnl >= 0 ? '+' : ''}${pct.toFixed(1)}%`}</td>
            <td class="actions-col"><div class="row-actions"><button type="button" data-pf-edit="${C.esc(h.id)}">Edit</button><button type="button" class="del" data-pf-del="${C.esc(h.id)}">Delete</button></div></td>
          </tr>`;
      }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:26px;">No holdings yet. Add stocks, mutual funds, FDs, gold, cash, or loans above.</td></tr>`;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('pfName').value.trim();
      const qty = Number($('pfQty').value);
      const buy = Number($('pfBuy').value || 0);
      const cur = Number($('pfCur').value);
      if (!name || qty <= 0 || cur < 0) return C.toast('Enter valid holding details.');
      const h = {
        id: editId.value || C.uid(),
        name,
        kind: $('pfKind').value,
        assetClass: $('pfClass').value,
        quantity: qty,
        buyPrice: buy,
        currentPrice: cur,
        currency: $('pfCurrency') ? $('pfCurrency').value : (C.state.settings.currency || 'INR'),
        notes: $('pfNotes').value.trim(),
        updatedAt: new Date().toISOString(),
      };
      await C.idbPut(C.STORES.portfolio, h);
      const idx = C.state.portfolio.findIndex((x) => x.id === h.id);
      if (idx >= 0) C.state.portfolio[idx] = h;
      else C.state.portfolio.push(h);
      resetForm();
      render();
      C.toast('Portfolio updated.');
    });

    $('pfCancel').addEventListener('click', resetForm);
    $('pfTable').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-pf-edit]');
      const de = e.target.closest('[data-pf-del]');
      if (ed) {
        const h = C.state.portfolio.find((x) => x.id === ed.dataset.pfEdit);
        if (!h) return;
        editId.value = h.id; $('pfName').value = h.name; $('pfKind').value = h.kind; $('pfClass').value = h.assetClass;
        $('pfQty').value = h.quantity; $('pfBuy').value = h.buyPrice; $('pfCur').value = h.currentPrice; $('pfNotes').value = h.notes || '';
        if ($('pfCurrency')) $('pfCurrency').value = h.currency || C.state.settings.currency || 'INR';
        $('pfFormTitle').textContent = 'Edit holding'; $('pfSave').textContent = 'Update holding'; $('pfCancel').classList.remove('hidden');
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (de && confirm('Move this holding to Trash Bin (recoverable for 30 days)?')) {
        const victim = C.state.portfolio.find((x) => x.id === de.dataset.pfDel);
        if (victim) {
          const entry = await C.softDelete(C.STORES.portfolio, victim, victim.name);
          if (editId.value === victim.id) resetForm();
          render();
          C.toastUndo('Holding moved to Trash Bin.', async () => {
            if (entry) await C.restoreFromTrash(entry.id);
            render();
            C.toast('Holding restored.');
          });
        }
      }
    });

    window.addEventListener('ea:themechange', render);
    render();
  }

  // ------------------------------------------------------------------
  // 7. Smart Insights + Financial Health Score Gauge
  // ------------------------------------------------------------------
  async function insights() {
    const draw = async () => {
      const a = await C.analyze();
      const hs = a.health_score || { score: 0, label: 'No data yet', breakdown: {} };
      const pal = C.chartPalette();

      C.renderChart('healthGauge', {
        chart: { type: 'radialBar', height: 240 },
        series: [hs.score],
        labels: [hs.label],
        colors: [hs.score >= 70 ? pal[3] : hs.score >= 45 ? pal[2] : C.cssVar('--danger', '#DC2626')],
        plotOptions: {
          radialBar: {
            hollow: { size: '64%' },
            track: { background: C.cssVar('--surface-3', '#EDF2EF') },
            dataLabels: {
              name: { color: C.cssVar('--muted', '#5F7268'), fontSize: '13px', offsetY: 22 },
              value: { color: C.cssVar('--text', '#0B130F'), fontSize: '34px', fontWeight: 800, offsetY: -12, formatter: (v) => `${Math.round(v)}` },
            },
          },
        },
      });

      const bd = hs.breakdown || {};
      $('healthBreakdown').innerHTML = `
        <div><div class="budget-line-head"><span>Savings Rate</span><b>${bd.savings ?? 0} / 35</b></div><div class="progress success"><i style="width:${((bd.savings || 0) / 35) * 100}%"></i></div></div>
        <div><div class="budget-line-head"><span>Budget Discipline</span><b>${bd.budget_discipline ?? 0} / 35</b></div><div class="progress accent"><i style="width:${((bd.budget_discipline || 0) / 35) * 100}%"></i></div></div>
        <div><div class="budget-line-head"><span>Duplicate Hygiene</span><b>${bd.hygiene ?? 0} / 15</b></div><div class="progress"><i style="width:${((bd.hygiene || 0) / 15) * 100}%"></i></div></div>
        <div><div class="budget-line-head"><span>Recurring Balance</span><b>${bd.recurring_balance ?? 0} / 15</b></div><div class="progress"><i style="width:${((bd.recurring_balance || 0) / 15) * 100}%"></i></div></div>`;

      $('alertsList').innerHTML = a.alerts.map(insightMarkup).join('')
        || '<div class="empty-state"><h3>All clear!</h3><p>No urgent alerts in your current dataset.</p></div>';
      $('fullInsights').innerHTML = a.insights.map(insightMarkup).join('');
    };
    window.addEventListener('ea:themechange', draw);
    await draw();
  }

  // ------------------------------------------------------------------
  // 8. Settings (4 Themes, Zero-Network Engine, E2E Encrypted Vault, Lock)
  // ------------------------------------------------------------------
  async function settings() {
    if (!$('currency')) return;
    $('currency').value = C.state.settings.currency;
    $('engineMode').value = C.state.settings.engine || 'local';

    // Theme Swatches
    const syncSwatches = () => {
      document.querySelectorAll('[data-theme-pick]').forEach((b) => {
        b.classList.toggle('active', b.dataset.themePick === C.state.settings.appearance);
      });
    };
    document.querySelectorAll('[data-theme-pick]').forEach((b) => {
      b.addEventListener('click', async () => {
        await C.setTheme(b.dataset.themePick);
        syncSwatches();
        C.toast(`Theme switched to ${b.querySelector('strong').textContent}.`);
      });
    });
    syncSwatches();

    $('saveSettings').addEventListener('click', async () => {
      C.state.settings.currency = $('currency').value;
      C.state.settings.engine = $('engineMode').value;
      await C.persistSettings();
      C.toast('Preferences saved.');
    });

    // Passphrase strength meter
    $('vaultPass')?.addEventListener('input', () => {
      const s = window.EA_CRYPTO.passphraseStrength($('vaultPass').value);
      $('passStrength').textContent = s.label;
    });

    const download = async (name, text, mime) => {
      if (window.EA_NATIVE?.exportFile) {
        const res = await window.EA_NATIVE.exportFile(name, text, mime);
        if (!res.ok && !res.cancelled) C.toast(`Save error: ${res.error}`);
        return;
      }
      const url = URL.createObjectURL(new Blob([text], { type: mime }));
      const a = document.createElement('a');
      a.href = url; a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    };

    const buildPlainPayload = () => ({
      format: 'Expense Analyzer Vault',
      encrypted: false,
      version: 6.0,
      exportedAt: new Date().toISOString(),
      transactions: C.state.transactions,
      budgets: C.state.budgets,
      settings: C.state.settings,
      goals: C.state.goals,
      portfolio: C.state.portfolio,
      family: C.state.family,
      cooloff: C.state.cooloff,
      arcade: C.state.arcade,
    });

    // Encrypted Export
    $('exportVault').addEventListener('click', async () => {
      const pass = $('vaultPass').value;
      try {
        let out;
        if (pass) {
          out = await window.EA_CRYPTO.encryptVault(buildPlainPayload(), pass);
          download('finance-studio-encrypted.eavault', JSON.stringify(out, null, 2), 'application/json');
          try { localStorage.setItem('koshly_last_backup_ts', String(Date.now())); } catch {}
          C.toast('🔒 AES-256 encrypted .eavault downloaded.');
        } else {
          if (!confirm('No passphrase entered — export an UNENCRYPTED JSON backup?')) return;
          out = buildPlainPayload();
          download('finance-studio-backup.eavault', JSON.stringify(out, null, 2), 'application/json');
          C.toast('Unencrypted .eavault downloaded.');
        }
      } catch (err) {
        C.toast(`Export error: ${err.message}`);
      }
    });

    // Import (Encrypted OR Legacy Plain JSON)
    $('importVault').addEventListener('change', async (e) => {
      const input = e.target;
      const file = input.files?.[0];
      if (!file) return;
      try {
        let data = JSON.parse(await file.text());
        if (data && data.encrypted) {
          const pass = $('vaultPass').value || prompt('This vault is AES-256 encrypted. Enter passphrase to unlock:');
          if (!pass) return;
          data = await window.EA_CRYPTO.decryptVault(data, pass);
        }
        const rows = data.transactions || data.expenses;
        if (!Array.isArray(rows)) throw new Error('Backup missing transactions array.');

        const ok = confirm(`Restore ${rows.length} transaction(s)` + (Array.isArray(data.goals) ? `, ${data.goals.length} goal(s)` : '') + (Array.isArray(data.portfolio) ? `, ${data.portfolio.length} holding(s)` : '') + '?');
        if (!ok) return;

        await C.idbReplaceVault({
          transactions: rows,
          budgets: data.budgets || C.state.budgets,
          settings: data.settings ? { ...C.state.settings, ...data.settings } : C.state.settings,
          goals: Array.isArray(data.goals) ? data.goals : [],
          portfolio: Array.isArray(data.portfolio) ? data.portfolio : [],
          family: Array.isArray(data.family) ? data.family : [],
          cooloff: Array.isArray(data.cooloff) ? data.cooloff : [],
          arcade: data.arcade || C.state.arcade,
          replaceGoals: Array.isArray(data.goals),
          replacePortfolio: Array.isArray(data.portfolio),
          replaceFamily: Array.isArray(data.family),
          replaceCooloff: Array.isArray(data.cooloff),
        });
        await C.loadState();
        C.applyTheme(C.state.settings.appearance);
        syncSwatches();
        C.toast('Vault restored securely.');
      } catch (err) {
        C.toast(`Restore failed: ${err.message}`);
      } finally {
        input.value = '';
      }
    });

    $('exportCsv').addEventListener('click', () => {
      const rows = [
        ['date', 'type', 'description', 'category', 'amount', 'merchant', 'paymentMethod', 'notes', 'recurring'],
        ...C.state.transactions.map((x) => [x.date, x.type, x.description, x.category, x.amount, x.merchant, x.paymentMethod, x.notes, x.recurring]),
      ];
      download('transactions.csv', rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
      C.toast('CSV exported.');
    });

    // App Lock Passcode
    const syncLockLabel = () => {
      if ($('lockStatus')) $('lockStatus').textContent = C.state.settings.passcodeHash ? 'Passcode Enabled' : 'No passcode set';
      $('removePasscode')?.classList.toggle('hidden', !C.state.settings.passcodeHash);
    };
    syncLockLabel();

    $('setPasscode')?.addEventListener('click', async () => {
      const code = $('appPasscode').value.trim();
      if (code.length < 4) return C.toast('Use at least 4 characters for the passcode.');
      C.state.settings.passcodeHash = await window.EA_CRYPTO.hashPasscode(code);
      sessionStorage.setItem('ea_unlocked', '1');
      await C.persistSettings();
      $('appPasscode').value = '';
      syncLockLabel();
      C.toast('Local lock screen passcode enabled.');
    });
    $('removePasscode')?.addEventListener('click', async () => {
      if (!confirm('Remove local passcode lock?')) return;
      C.state.settings.passcodeHash = '';
      await C.persistSettings();
      syncLockLabel();
      C.toast('Passcode removed.');
    });

    $('loadDemo').addEventListener('click', () => C.loadDemoDataset({ force: false }));
    $('clearAll').addEventListener('click', async () => {
      if (!confirm('Delete ALL local transactions, budgets, goals, portfolio, family, trash, arcade XP, and settings?')) return;
      await Promise.all(Object.values(C.STORES).map((s) => C.idbClear(s)));
      C.state.transactions = []; C.state.goals = []; C.state.portfolio = []; C.state.family = []; C.state.trash = []; C.state.arcade = { ...C.DEFAULT_ARCADE };
      C.state.budgets = { ...C.DEFAULT_BUDGETS };
      C.state.settings = {
        currency: 'INR',
        appearance: 'forest',
        colorMode: 'light',
        privacyMasked: false,
        lifeHoursMode: false,
        hourlyRate: 500,
        engine: 'local',
        passcodeHash: '',
      };
      C.applyTheme('forest', 'light');
      syncSwatches();
      syncLockLabel();
      renderTrash();
      C.toast('All local data cleared.');
    });

    // 30-day Trash Bin UI
    const renderTrash = () => {
      const el = $('trashList');
      if (!el) return;
      if (!C.state.trash.length) {
        el.innerHTML = '<p class="muted">Trash bin is empty.</p>';
        return;
      }
      el.innerHTML = C.state.trash.map((tr) => {
        const daysLeft = Math.max(1, 30 - Math.floor((Date.now() - (tr.deletedAtMs || Date.now())) / 86400000));
        return `<div class="trash-row">
          <div><strong>${C.esc(tr.label)}</strong><small class="muted block">${C.esc(tr.store)} · ${daysLeft} day(s) left before permanent wipe</small></div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn-secondary btn-sm" data-trash-restore="${C.esc(tr.id)}">Restore</button>
            <button type="button" class="btn-danger btn-sm" data-trash-del="${C.esc(tr.id)}">Delete</button>
          </div>
        </div>`;
      }).join('');
    };
    $('trashList')?.addEventListener('click', async (e) => {
      const rs = e.target.closest('[data-trash-restore]');
      const dl = e.target.closest('[data-trash-del]');
      if (rs) {
        await C.restoreFromTrash(rs.dataset.trashRestore);
        renderTrash();
        C.toast('Item restored from Trash Bin.');
      }
      if (dl && confirm('Permanently delete this item?')) {
        await C.deleteTrashItem(dl.dataset.trashDel);
        renderTrash();
        C.toast('Permanently deleted.');
      }
    });
    $('emptyTrashBtn')?.addEventListener('click', async () => {
      if (!C.state.trash.length || !confirm('Permanently empty all items in Trash Bin?')) return;
      await C.emptyTrash();
      renderTrash();
      C.toast('Trash Bin emptied.');
    });
    renderTrash();

    // Honest Biometric Unlock Toggle (native Capacitor Android/iOS only)
    const syncBio = async () => {
      const st = $('biometricStatus');
      const btn = $('biometricToggleBtn');
      if (!st || !btn) return;
      const avail = await window.EA_NATIVE?.biometricAvailable?.();
      const on = localStorage.getItem('koshly_biometric_enabled') === '1';
      if (!avail) {
        st.textContent = 'Unavailable here — biometric unlock activates inside the native Android/iOS app.';
        btn.disabled = true;
      } else {
        btn.disabled = false;
        btn.innerHTML = on ? '<i class="bi bi-fingerprint"></i> Disable Biometric Unlock' : '<i class="bi bi-fingerprint"></i> Enable Biometric Unlock';
        st.textContent = on ? 'Enabled — Fingerprint / Face ID required on launch.' : 'Hardware biometrics detected and ready.';
      }
    };
    $('biometricToggleBtn')?.addEventListener('click', async () => {
      const on = localStorage.getItem('koshly_biometric_enabled') === '1';
      if (on) {
        localStorage.removeItem('koshly_biometric_enabled');
        C.toast('Biometric unlock disabled.');
      } else {
        const res = await window.EA_NATIVE.authenticateBiometric('Confirm biometrics to enable lock');
        if (res.ok) {
          localStorage.setItem('koshly_biometric_enabled', '1');
          C.toast('Biometric unlock enabled.');
        } else {
          C.toast(res.message || 'Biometric setup cancelled.');
        }
      }
      syncBio();
    });
    syncBio();

    window.EA_FEATURES?.mountCloudSync();
    window.EA_V10?.mountFestivalPicker();
    window.EA_LOCKER?.mount();

    // Light / Dark buttons inside the active theme palette
    $('modeLightBtn')?.addEventListener('click', () => C.setTheme(C.state.settings.appearance, 'light'));
    $('modeDarkBtn')?.addEventListener('click', () => C.setTheme(C.state.settings.appearance, 'dark'));

    // Live FX Rate checker (honest, zero fake rates)
    const loadFx = async (force = false) => {
      const el = $('fxStatus');
      if (!el) return;
      const base = $('currency').value || 'INR';
      el.textContent = 'Checking live rates…';
      try {
        const res = await fetch(`/api/fx?base=${encodeURIComponent(base)}&refresh=${force ? '1' : '0'}`);
        const data = await res.json();
        if (data.live && data.rates) {
          C.setFxCache(base, data.rates);
          const sample = ['USD', 'EUR', 'GBP', 'INR'].filter((c) => c !== base && data.rates[c]).slice(0, 2)
            .map((c) => `1 ${base} = ${Number(data.rates[c]).toFixed(base === 'INR' ? 4 : 2)} ${c}`).join(' · ');
          el.textContent = `${sample} (Live · ${data.source})`;
        } else {
          el.textContent = data.warning || 'Offline — no live FX rate available.';
        }
      } catch {
        el.textContent = 'Offline — FX server unreachable.';
      }
    };
    $('fxRefreshBtn')?.addEventListener('click', () => loadFx(true));
    $('currency')?.addEventListener('change', () => loadFx(false));
    loadFx(false);
  }

  function wrap(fn) {
    return async () => {
      await C.loadState();
      C.applyTheme(C.state.settings.appearance);
      C.enforceLockIfNeeded();
      return fn();
    };
  }

  return {
    dashboard: wrap(dashboard),
    transactions: wrap(transactions),
    importer: wrap(() => window.EA_FEATURES.importer()),
    analytics: wrap(analytics),
    forecast: wrap(() => window.EA_LAB.forecast()),
    lab: wrap(() => window.EA_LAB.lab()),
    pulse: wrap(() => window.EA_V9.pulse()),
    shield: wrap(() => window.EA_V9.shield()),
    news: wrap(() => window.EA_V10.news()),
    notifications: wrap(() => window.EA_NOTIFS.page()),
    budgets: wrap(budgets),
    goals: wrap(goals),
    family: wrap(() => window.EA_FEATURES.family()),
    portfolio: wrap(portfolio),
    insights: wrap(insights),
    assistant: wrap(() => window.EA_FEATURES.assistant()),
    arcade: wrap(() => window.EA_ARCADE.init()),
    settings: wrap(settings),
  };
})();

window.EA = window.EA_PAGES;
