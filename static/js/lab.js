/* =========================================================================
   KOSHLY V10 — Cross-Domain Remix Engines
   1. Cashflow Weather Radar (Meteorology × 90-Day Forecast + Crash Test)
   2. Money Lab: Life-Hours Converter, 48-Hr Cool-Off Vault, Loan Chess
   ========================================================================= */
window.EA_LAB = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  // ------------------------------------------------------------------
  // 1. Cashflow Weather Radar (/forecast)
  // ------------------------------------------------------------------
  async function forecast() {
    if (!$('fcChart')) return;

    const pf = C.computePortfolioTotals();
    const today = C.todayISO();
    const recent30 = await C.analyze({ startDate: C.shiftISO(today, -29), endDate: today });

    // Infer baseline starting cash from Portfolio Cash/FD/Assets, or fallback to positive net cash
    const liquidAssets = C.state.portfolio
      .filter((p) => p.kind === 'asset' && ['Cash', 'Fixed Deposit'].includes(p.assetClass))
      .reduce((s, p) => s + Number(p.quantity) * Number(p.currentPrice), 0);
    const defaultStartCash = Math.round(liquidAssets || Math.max(25000, recent30.net_total || 50000));
    $('fcStartCash').value = String(defaultStartCash);

    const draw = () => {
      const startCash = Number($('fcStartCash').value || 0);
      const horizon = Number($('fcHorizon').value || 90);
      const incomeDropPct = Number($('fcDrop').value || 0);
      const shockAmt = Number($('fcShock').value || 0);
      const inflationPct = Number($('fcInfl').value || 0);

      $('fcDropV').textContent = `-${incomeDropPct}%`;
      $('fcShockV').textContent = C.money(shockAmt);
      $('fcInflV').textContent = `+${inflationPct}%`;

      // Estimate monthly recurring income/expenses from ledger
      const recurringInc = C.state.transactions
        .filter((t) => t.type === 'income' && t.recurring)
        .reduce((s, t) => s + Number(t.amount), 0);
      const baselineInc = (recurringInc > 0 ? recurringInc : (recent30.income_total || 50000)) * (1 - incomeDropPct / 100);
      const dailyExp = Math.max(0, (recent30.velocity || 1200) * (1 + inflationPct / 100));

      // Upcoming reminders mapped by date offset
      const reminders = C.state.family.filter((x) => x.kind === 'reminder' && !x.done && x.dueDate);
      const reminderByDate = new Map();
      for (const r of reminders) {
        reminderByDate.set(r.dueDate, (reminderByDate.get(r.dueDate) || []).concat(r));
      }

      const labels = [];
      const baseCurve = [];
      const stressCurve = [];
      let bBal = startCash;
      let sBal = startCash;
      let firstDangerDay = null;
      let minStress = startCash;
      const safetyFloor = Math.max(10000, dailyExp * 15);
      const stormEvents = [];

      for (let day = 0; day <= horizon; day++) {
        const dISO = C.shiftISO(today, day);
        labels.push(day === 0 ? 'Today' : `D+${day}`);

        if (day > 0) {
          // Daily burn (base vs inflation-adjusted)
          bBal -= recent30.velocity || 1000;
          sBal -= dailyExp;

          // Monthly paycheck lands on day 1 / 30 / 60 / 90
          if (day % 30 === 1) {
            const pay = recurringInc > 0 ? recurringInc : (recent30.income_total || 50000);
            bBal += pay;
            sBal += baselineInc;
            stormEvents.push({ day: dISO, label: 'Expected Income', delta: baselineInc, type: 'positive' });
          }

          // Shock lands at Day 14 in stress scenario
          if (day === 14 && shockAmt > 0) {
            sBal -= shockAmt;
            stormEvents.push({ day: dISO, label: 'Crash-Test Emergency Shock', delta: -shockAmt, type: 'danger' });
          }

          // Family reminders
          const dayRems = reminderByDate.get(dISO) || [];
          for (const rem of dayRems) {
            const amt = Number(rem.amount) || 0;
            bBal -= amt;
            sBal -= amt;
            if (amt > 0) stormEvents.push({ day: dISO, label: rem.title, delta: -amt, type: 'warning' });
          }
        }

        baseCurve.push(Math.round(bBal));
        stressCurve.push(Math.round(sBal));
        if (sBal < minStress) minStress = sBal;
        if (firstDangerDay === null && sBal < safetyFloor) firstDangerDay = day;
      }

      // Weather Classification
      let weather = { icon: '☀️', title: 'Clear Financial Skies', sub: 'Your projected balance stays comfortably above your safety floor across the full forecast.', cls: 'clear' };
      if (minStress < 0) {
        weather = { icon: '⛈️', title: 'Cashflow Storm Warning', sub: `Under this stress scenario, cash turns negative around Day +${firstDangerDay}. Build buffer or cut recurring outflow now.`, cls: 'storm' };
      } else if (firstDangerDay !== null) {
        weather = { icon: '⛅', title: 'Partly Tight Forecast', sub: `Balance dips below your 15-day safety floor (${C.money(safetyFloor)}) around Day +${firstDangerDay}.`, cls: 'tight' };
      }

      const banner = $('weatherBanner');
      banner.className = `weather-banner ${weather.cls}`;
      $('weatherIcon').textContent = weather.icon;
      $('weatherTitle').textContent = weather.title;
      $('weatherSub').textContent = weather.sub;
      $('fcEndBase').textContent = C.money(baseCurve[baseCurve.length - 1]);
      $('fcEndStress').textContent = C.money(stressCurve[stressCurve.length - 1]);
      $('fcMinBal').textContent = C.money(minStress);
      $('fcRunway').textContent = dailyExp > 0 ? `${Math.max(0, Math.round(startCash / dailyExp))} days` : '∞';

      const pal = C.chartPalette();
      C.renderChart('fcChart', {
        chart: { type: 'area', height: 300 },
        series: [
          { name: 'Baseline Forecast', data: baseCurve },
          { name: 'Stress Scenario', data: stressCurve },
        ],
        colors: [pal[0], pal[2]],
        stroke: { curve: 'smooth', width: [2.5, 2.5], dashArray: [0, 5] },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.22, opacityTo: 0.02 } },
        dataLabels: { enabled: false },
        xaxis: { categories: labels, tickAmount: 9 },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
        tooltip: { y: { formatter: (v) => C.money(v) } },
      });

      $('stormTimeline').innerHTML = stormEvents.length
        ? stormEvents.slice(0, 10).map((ev) => `
          <div class="insight ${ev.type}">
            <div class="insight-icon">${ev.delta >= 0 ? '↑' : '↓'}</div>
            <div>
              <strong>${C.esc(ev.label)} · ${C.esc(ev.day)}</strong>
              <p class="money-val">${ev.delta >= 0 ? '+' : '−'}${C.money(Math.abs(ev.delta))}</p>
            </div>
          </div>`).join('')
        : '<p class="muted">No scheduled cash events found in this window.</p>';
    };

    ['fcStartCash', 'fcHorizon', 'fcDrop', 'fcShock', 'fcInfl'].forEach((id) => {
      $(id)?.addEventListener('input', draw);
      $(id)?.addEventListener('change', draw);
    });
    $('fcPrintBtn')?.addEventListener('click', () => window.print());
    window.addEventListener('ea:themechange', draw);
    draw();
  }

  // ------------------------------------------------------------------
  // 2. Money Lab (/lab): Life-Hours + 48-Hr Cool-Off + Loan Chess
  // ------------------------------------------------------------------
  async function lab() {
    if (!$('lhIncome')) return;

    // --- A. Life-Hours Converter ---
    const savedRate = C.hourlyRate();
    $('lhIncome').value = String(Math.round(savedRate * 160));
    $('lhHours').value = '40';

    const updateLifeHours = () => {
      const monthlyInc = Math.max(1, Number($('lhIncome').value) || 80000);
      const hrsPerWeek = Math.max(1, Number($('lhHours').value) || 40);
      const rate = monthlyInc / (hrsPerWeek * 4.33);
      const purchase = Math.max(0, Number($('lhPrice').value) || 0);
      const lifeHrs = purchase / rate;
      const workDays = lifeHrs / 8;
      const opp10Yr = purchase * Math.pow(1.10, 10);

      $('lhRate').textContent = `${C.currencySymbol()}${Math.round(rate)} / hr`;
      $('lhLifeHrs').textContent = `${lifeHrs.toFixed(1)} hrs`;
      $('lhWorkDays').textContent = `${workDays.toFixed(1)} days`;
      $('lhOppCost').textContent = C.money(opp10Yr);
      return rate;
    };

    ['lhIncome', 'lhHours', 'lhPrice'].forEach((id) => $(id).addEventListener('input', updateLifeHours));
    $('lhSaveRateBtn').addEventListener('click', async () => {
      C.state.settings.hourlyRate = Math.round(updateLifeHours());
      await C.persistSettings();
      C.toast(`Hourly rate saved (${C.currencySymbol()}${C.state.settings.hourlyRate}/hr). Toggle ⏳ in the topbar anytime!`);
    });
    updateLifeHours();

    // --- B. 48-Hour Cool-Off Vault ---
    const renderCooloff = () => {
      const list = [...C.state.cooloff].sort((a, b) => (a.status === 'cooling' ? -1 : 1));
      const totalSaved = C.state.cooloff
        .filter((x) => x.status === 'saved')
        .reduce((s, x) => s + Number(x.price || 0), 0);
      $('coolSavedTotal').textContent = C.money(totalSaved);

      $('coolList').innerHTML = list.length ? list.map((item) => {
        const remainingMs = Number(item.expiresAt) - Date.now();
        const ready = remainingMs <= 0;
        const hrsLeft = Math.max(0, Math.ceil(remainingMs / 3600000));
        const isSaved = item.status === 'saved';
        const isBought = item.status === 'bought';
        return `
          <div class="settlement-card" style="opacity:${isSaved || isBought ? '0.68' : '1'};">
            <div>
              <strong>${C.esc(item.title)}</strong>
              ${isSaved ? ' <span class="tag tag-success">Impulse Defeated!</span>'
                : isBought ? ' <span class="tag">Purchased</span>'
                  : (ready ? ' <span class="tag tag-accent">Timer Done — Decide!</span>' : ` <span class="tag tag-warning">⏳ ${hrsLeft}h left</span>`)}
              <small class="muted block money-val">${C.money(item.price)} · ${(Number(item.price) / C.hourlyRate()).toFixed(1)} life hours</small>
            </div>
            <div class="row-actions">
              ${item.status === 'cooling' ? `
                <button type="button" data-cool-save="${C.esc(item.id)}">Skip &amp; Save</button>
                <button type="button" data-cool-buy="${C.esc(item.id)}">Buy</button>` : ''}
              <button type="button" class="del" data-cool-del="${C.esc(item.id)}">Delete</button>
            </div>
          </div>`;
      }).join('') : '<p class="muted">No items cooling off right now. Put your next temptation on ice for 48 hours!</p>';
    };

    $('coolForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = $('coolTitle').value.trim();
      const price = Number($('coolPrice').value);
      if (!title || price <= 0) return C.toast('Enter item name and price.');
      const hrs = Number($('coolHours').value || 48);
      const item = {
        id: C.uid(), title, price, category: 'Shopping',
        expiresAt: Date.now() + hrs * 3600 * 1000, status: 'cooling',
        createdAt: new Date().toISOString(),
      };
      await C.idbPut(C.STORES.cooloff, item);
      C.state.cooloff.push(item);
      e.target.reset();
      $('coolHours').value = '48';
      renderCooloff();
      C.toast(`🧊 "${title}" frozen for ${hrs} hours!`);
    });

    $('coolList').addEventListener('click', async (e) => {
      const sv = e.target.closest('[data-cool-save]');
      const by = e.target.closest('[data-cool-buy]');
      const dl = e.target.closest('[data-cool-del]');
      if (sv) {
        const item = C.state.cooloff.find((x) => x.id === sv.dataset.coolSave);
        if (!item) return;
        item.status = 'saved';
        await C.idbPut(C.STORES.cooloff, item);
        C.celebrate();
        renderCooloff();
        C.toast(`🎉 Impulse defeated! You saved ${C.money(item.price)}.`);
      }
      if (by) {
        const item = C.state.cooloff.find((x) => x.id === by.dataset.coolBuy);
        if (!item) return;
        item.status = 'bought';
        await C.idbPut(C.STORES.cooloff, item);
        const nowISO = new Date().toISOString();
        const tx = {
          id: C.uid(), type: 'expense', amount: Number(item.price), description: item.title,
          category: 'Shopping', date: C.todayISO(), merchant: '', paymentMethod: 'UPI',
          notes: 'Bought after Cool-Off check', recurring: false, createdAt: nowISO, updatedAt: nowISO,
        };
        await C.idbPut(C.STORES.tx, tx);
        C.state.transactions.push(tx);
        renderCooloff();
        C.toast('Logged purchase to Transactions.');
      }
      if (dl) {
        await C.idbDelete(C.STORES.cooloff, dl.dataset.coolDel);
        C.state.cooloff = C.state.cooloff.filter((x) => x.id !== dl.dataset.coolDel);
        renderCooloff();
      }
    });
    renderCooloff();

    // --- C. Loan Prepayment Chess Visualizer ---
    const drawLoan = () => {
      const principal = Math.max(10000, Number($('loanAmt').value) || 2500000);
      const ratePct = Math.max(1, Number($('loanRate').value) || 8.5);
      const years = Math.max(1, Number($('loanYears').value) || 20);
      const extraMo = Math.max(0, Number($('loanExtra').value) || 0);

      const r = ratePct / 100 / 12;
      const n = years * 12;
      const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

      const simulate = (extra) => {
        let bal = principal;
        let totalInterest = 0;
        let months = 0;
        const yearly = [Math.round(bal)];
        while (bal > 1 && months < n + 12) {
          const interest = bal * r;
          const prinPay = Math.min(bal, (emi + extra) - interest);
          bal = Math.max(0, bal - prinPay);
          totalInterest += interest;
          months++;
          if (months % 12 === 0 || bal <= 1) yearly.push(Math.round(bal));
        }
        return { totalInterest, months, yearly };
      };

      const base = simulate(0);
      const fast = simulate(extraMo);
      const savedInt = Math.max(0, base.totalInterest - fast.totalInterest);
      const monthsShaved = Math.max(0, base.months - fast.months);

      $('loanEmi').textContent = C.money(emi);
      $('loanIntSaved').textContent = C.money(savedInt);
      $('loanTimeSaved').textContent = `${(monthsShaved / 12).toFixed(1)} yrs (${monthsShaved} mo)`;
      $('loanTotalInt').textContent = C.money(base.totalInterest);

      const len = Math.max(base.yearly.length, fast.yearly.length);
      const labels = Array.from({ length: len }, (_, i) => `Y${i}`);
      const pad = (arr) => arr.concat(Array(Math.max(0, len - arr.length)).fill(0));
      const pal = C.chartPalette();

      C.renderChart('loanChart', {
        chart: { type: 'area', height: 255 },
        series: [
          { name: 'Standard EMI', data: pad(base.yearly) },
          { name: 'With Prepayment', data: pad(fast.yearly) },
        ],
        colors: [pal[2], pal[3]],
        stroke: { curve: 'smooth', width: 2.5 },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.22, opacityTo: 0.02 } },
        dataLabels: { enabled: false },
        xaxis: { categories: labels, tickAmount: 8 },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
        tooltip: { y: { formatter: (v) => C.money(v) } },
      });
    };

    ['loanAmt', 'loanRate', 'loanYears', 'loanExtra'].forEach((id) => $(id).addEventListener('input', drawLoan));
    window.addEventListener('ea:themechange', drawLoan);
    drawLoan();
  }

  return { forecast, lab };
})();
