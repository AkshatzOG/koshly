/* =========================================================================
   KOSHLY V10 — Family & Splits Hub, Unified Import Hub,
   Ask Koshly Chatbot, and Zero-Knowledge Encrypted Account Sync.
   ========================================================================= */
window.EA_FEATURES = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  // ------------------------------------------------------------------
  // 1. Minimal Settlement Algorithm for Shared Group Bills
  // ------------------------------------------------------------------
  function computeSettlements(splits) {
    const net = new Map();
    for (const s of splits) {
      if (s.settled) continue;
      const people = (s.participants || []).map((p) => p.trim()).filter(Boolean);
      const amt = Number(s.amount) || 0;
      if (!s.paidBy || !people.length || amt <= 0) continue;
      const share = amt / people.length;
      net.set(s.paidBy, (net.get(s.paidBy) || 0) + amt);
      for (const p of people) {
        net.set(p, (net.get(p) || 0) - share);
      }
    }

    const debtors = [];
    const creditors = [];
    for (const [person, bal] of net.entries()) {
      const r = Math.round(bal * 100) / 100;
      if (r < -0.5) debtors.push({ person, amt: -r });
      else if (r > 0.5) creditors.push({ person, amt: r });
    }
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);

    const transfers = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const d = debtors[i];
      const cr = creditors[j];
      const pay = Math.min(d.amt, cr.amt);
      if (pay > 0.5) {
        transfers.push({ from: d.person, to: cr.person, amount: Math.round(pay) });
      }
      d.amt -= pay;
      cr.amt -= pay;
      if (d.amt < 0.5) i++;
      if (cr.amt < 0.5) j++;
    }
    return { transfers, netBalances: Object.fromEntries(net.entries()) };
  }

  function buildUpiLink(payeeName, amount, note, upiId = '') {
    const params = new URLSearchParams({
      pn: payeeName,
      am: String(Math.round(amount)),
      cu: 'INR',
      tn: note || 'Koshly split settle',
    });
    if (upiId) params.set('pa', upiId);
    return `upi://pay?${params.toString()}`;
  }

  // ------------------------------------------------------------------
  // 2. Family, Splits, IOUs & Reminders Controller (/family)
  // ------------------------------------------------------------------
  async function family() {
    if (!$('splitForm')) return;

    const render = () => {
      const splits = C.state.family.filter((x) => x.kind === 'split');
      const ious = C.state.family.filter((x) => x.kind === 'iou');
      const reminders = C.state.family.filter((x) => x.kind === 'reminder');
      const { transfers } = computeSettlements(splits);

      const lentPending = ious.filter((x) => !x.settled && x.direction === 'lent').reduce((s, x) => s + Number(x.amount || 0), 0);
      const borrowedPending = ious.filter((x) => !x.settled && x.direction === 'borrowed').reduce((s, x) => s + Number(x.amount || 0), 0);
      const activeSplitsTotal = splits.filter((x) => !x.settled).reduce((s, x) => s + Number(x.amount || 0), 0);
      const dueSoon = reminders.filter((x) => !x.done).length;

      $('famSplitsTotal').textContent = C.money(activeSplitsTotal);
      $('famLent').textContent = C.money(lentPending);
      $('famBorrowed').textContent = C.money(borrowedPending);
      $('famRemindersCount').textContent = String(dueSoon);

      // Minimal Settlements List
      const upiId = $('famUpiId')?.value.trim() || '';
      $('settlementList').innerHTML = transfers.length
        ? transfers.map((t) => `
          <div class="settlement-card">
            <div class="settlement-flow">
              <span>${C.esc(t.from)}</span>
              <i class="bi bi-arrow-right" style="color:var(--muted);"></i>
              <span>${C.esc(t.to)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <strong class="money-val">${C.money(t.amount)}</strong>
              ${upiId ? `<a class="upi-btn" href="${C.esc(buildUpiLink(t.to, t.amount, `Split: ${t.from} to ${t.to}`, upiId))}"><i class="bi bi-lightning-charge-fill"></i> UPI Pay</a>` : `<span class="tag">Add UPI ID to launch app</span>`}
            </div>
          </div>`).join('')
        : '<p class="muted">All group bills are settled up! 🎉</p>';

      // Splits Table
      $('splitList').innerHTML = splits.length
        ? [...splits].sort((a, b) => Number(!!a.settled) - Number(!!b.settled)).map((s) => `
          <div class="settlement-card" style="opacity:${s.settled ? '0.6' : '1'};">
            <div>
              <strong>${C.esc(s.title)}</strong>
              <small class="muted block">${C.esc(s.paidBy)} paid <span class="money-val">${C.money(s.amount)}</span> · split among ${C.esc((s.participants || []).join(', '))}</small>
            </div>
            <div class="row-actions">
              <button type="button" data-fam-toggle="${C.esc(s.id)}">${s.settled ? 'Reopen' : 'Mark Settled'}</button>
              <button type="button" class="del" data-fam-del="${C.esc(s.id)}">Delete</button>
            </div>
          </div>`).join('')
        : '<p class="muted">No shared bills yet. Add a family dinner, trip, or household bill above.</p>';

      // IOU / Lending List
      const today = C.todayISO();
      $('iouList').innerHTML = ious.length
        ? [...ious].sort((a, b) => Number(!!a.settled) - Number(!!b.settled)).map((x) => {
          const overdue = !x.settled && x.dueDate && x.dueDate < today;
          return `
            <div class="settlement-card" style="opacity:${x.settled ? '0.6' : '1'};">
              <div>
                <strong>${C.esc(x.person)}</strong>
                <span class="tag ${x.direction === 'lent' ? 'tag-success' : 'tag-danger'}" style="margin-left:6px;">${x.direction === 'lent' ? 'Owes you' : 'You owe'}</span>
                ${overdue ? '<span class="tag tag-danger">Overdue</span>' : ''}
                <small class="muted block"><span class="money-val">${C.money(x.amount)}</span>${x.dueDate ? ` · due ${C.esc(x.dueDate)}` : ''}${x.notes ? ` · ${C.esc(x.notes)}` : ''}</small>
              </div>
              <div class="row-actions">
                <button type="button" data-fam-toggle="${C.esc(x.id)}">${x.settled ? 'Undo' : 'Repaid'}</button>
                <button type="button" class="del" data-fam-del="${C.esc(x.id)}">Delete</button>
              </div>
            </div>`;
        }).join('')
        : '<p class="muted">Track informal lending & borrowing with friends or relatives here.</p>';

      // Reminders List
      $('reminderList').innerHTML = reminders.length
        ? [...reminders].sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'))).map((r) => {
          const overdue = !r.done && r.dueDate && r.dueDate < today;
          return `
            <div class="reminder-item" style="opacity:${r.done ? '0.6' : '1'};">
              <div>
                <strong>${C.esc(r.title)}</strong>
                ${overdue ? ' <span class="tag tag-danger">Due!</span>' : (r.done ? ' <span class="tag tag-success">Paid</span>' : '')}
                <small class="muted block"><span class="money-val">${C.money(r.amount)}</span>${r.dueDate ? ` · ${C.esc(r.dueDate)}` : ''} · ${C.esc(r.cadence || 'monthly')}</small>
              </div>
              <div class="row-actions">
                ${r.done ? '' : `<button type="button" data-rem-pay="${C.esc(r.id)}">Log Paid</button>`}
                <button type="button" class="del" data-fam-del="${C.esc(r.id)}">Delete</button>
              </div>
            </div>`;
        }).join('')
        : '<p class="muted">Add rent, EMIs, insurance renewals, or utility reminders.</p>';
    };

    // Load saved UPI ID & real QR image from IndexedDB settings
    const syncUpiUI = () => {
      if ($('famUpiId') && !$('famUpiId').value && C.state.settings.upiId) {
        $('famUpiId').value = C.state.settings.upiId;
      }
      const hasQr = !!C.state.settings.upiQrDataUrl;
      $('upiQrCard')?.classList.toggle('hidden', !hasQr);
      if (hasQr && $('upiQrImg')) {
        $('upiQrImg').src = C.state.settings.upiQrDataUrl;
        $('upiSavedIdLabel').textContent = C.state.settings.upiId || 'Your UPI QR';
      }
    };
    syncUpiUI();

    $('saveUpiBtn')?.addEventListener('click', async () => {
      C.state.settings.upiId = $('famUpiId').value.trim();
      await C.persistSettings();
      syncUpiUI();
      render();
      C.toast(C.state.settings.upiId ? 'UPI ID saved locally!' : 'UPI ID cleared.');
    });

    $('copyUpiIdBtn')?.addEventListener('click', async () => {
      const id = C.state.settings.upiId || $('famUpiId').value.trim();
      if (!id) return C.toast('No UPI ID saved yet.');
      try { await navigator.clipboard.writeText(id); C.toast(`Copied: ${id}`); } catch { C.toast('Clipboard unavailable.'); }
    });

    $('upiQrInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1.5 * 1024 * 1024) return C.toast('Please choose a QR image smaller than 1.5 MB.');
      const reader = new FileReader();
      reader.onload = async () => {
        C.state.settings.upiQrDataUrl = String(reader.result || '');
        await C.persistSettings();
        syncUpiUI();
        C.toast('Real UPI QR saved privately inside IndexedDB!');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    $('removeUpiQrBtn')?.addEventListener('click', async () => {
      if (!confirm('Remove saved UPI QR image?')) return;
      C.state.settings.upiQrDataUrl = '';
      await C.persistSettings();
      syncUpiUI();
      C.toast('QR removed.');
    });

    $('famUpiId')?.addEventListener('input', render);

    $('splitForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = $('splitTitle').value.trim();
      const amount = Number($('splitAmount').value);
      const paidBy = $('splitPaidBy').value.trim();
      const participants = $('splitPeople').value.split(',').map((s) => s.trim()).filter(Boolean);
      if (!title || amount <= 0 || !paidBy || !participants.length) return C.toast('Fill all split fields.');
      const item = { id: C.uid(), kind: 'split', title, amount, paidBy, participants, settled: false, date: C.todayISO() };
      await C.idbPut(C.STORES.family, item);
      C.state.family.push(item);
      e.target.reset();
      render();
      C.toast('Shared expense added & settlement updated!');
    });

    $('iouForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const person = $('iouPerson').value.trim();
      const amount = Number($('iouAmount').value);
      if (!person || amount <= 0) return C.toast('Enter person and valid amount.');
      const item = {
        id: C.uid(), kind: 'iou', person, amount,
        direction: $('iouDirection').value, dueDate: $('iouDue').value || '',
        notes: $('iouNotes').value.trim(), settled: false, date: C.todayISO(),
      };
      await C.idbPut(C.STORES.family, item);
      C.state.family.push(item);
      e.target.reset();
      render();
      C.toast('IOU saved privately.');
    });

    $('reminderForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = $('remTitle').value.trim();
      const amount = Number($('remAmount').value || 0);
      if (!title) return C.toast('Enter a reminder name.');
      const item = {
        id: C.uid(), kind: 'reminder', title, amount,
        dueDate: $('remDue').value || C.todayISO(), cadence: $('remCadence').value, done: false,
      };
      await C.idbPut(C.STORES.family, item);
      C.state.family.push(item);
      e.target.reset();
      render();
      C.toast('Reminder added.');
    });

    document.addEventListener('click', async (e) => {
      const tg = e.target.closest('[data-fam-toggle]');
      const dl = e.target.closest('[data-fam-del]');
      const py = e.target.closest('[data-rem-pay]');
      if (tg) {
        const row = C.state.family.find((x) => x.id === tg.dataset.famToggle);
        if (!row) return;
        row.settled = !row.settled;
        await C.idbPut(C.STORES.family, row);
        if (row.settled) C.celebrate();
        render();
        C.toast(row.settled ? 'Marked settled!' : 'Reopened.');
      }
      if (dl && confirm('Move this entry to Trash Bin (recoverable for 30 days)?')) {
        const victim = C.state.family.find((x) => x.id === dl.dataset.famDel);
        if (victim) {
          const entry = await C.softDelete(C.STORES.family, victim, victim.title || victim.person || 'Family entry');
          render();
          C.toastUndo('Moved to Trash Bin.', async () => {
            if (entry) await C.restoreFromTrash(entry.id);
            render();
            C.toast('Entry restored.');
          });
        }
      }
      if (py) {
        const row = C.state.family.find((x) => x.id === py.dataset.remPay);
        if (!row) return;
        row.done = true;
        await C.idbPut(C.STORES.family, row);
        if (Number(row.amount) > 0) {
          const nowISO = new Date().toISOString();
          const tx = {
            id: C.uid(), type: 'expense', amount: Number(row.amount),
            description: row.title, category: C.categorizeLocal(row.title),
            date: C.todayISO(), merchant: row.title, paymentMethod: 'UPI',
            notes: 'Logged from Family Reminders', recurring: true,
            createdAt: nowISO, updatedAt: nowISO,
          };
          await C.idbPut(C.STORES.tx, tx);
          C.state.transactions.push(tx);
        }
        render();
        C.toast('Reminder marked paid & logged to Transactions!');
      }
    });

    render();
  }

  // ------------------------------------------------------------------
  // 3. Unified Import Hub — CSV/Bank/Broker Mapper + SMS Paste Parser
  // ------------------------------------------------------------------
  function parseQuickLines(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const results = [];
    for (const line of lines) {
      // Match amounts like Rs. 450.00, INR 1,200, ₹500, $19.99, or standalone numbers
      const amtMatch = line.match(/(?:rs\.?|inr|₹|\$|€|£)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
      if (!amtMatch) continue;
      const amount = parseFloat(amtMatch[1].replace(/,/g, ''));
      if (!Number.isFinite(amount) || amount <= 0) continue;

      const lower = line.toLowerCase();
      const isIncome = /(credited|received|salary|refund|deposit|cashback|\bincome\b|\bcr\b)/i.test(lower);
      // Extract date YYYY-MM-DD or DD-MM-YYYY / DD/MM/YYYY
      let dateISO = C.todayISO();
      const ymd = line.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      const dmy = line.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
      if (ymd) {
        dateISO = `${ymd[1]}-${String(ymd[2]).padStart(2, '0')}-${String(ymd[3]).padStart(2, '0')}`;
      } else if (dmy) {
        const yr = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
        dateISO = `${yr}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
      }
      const payMethod = /upi|gpay|phonepe|paytm/i.test(lower) ? 'UPI'
        : /card|visa|mastercard|credit|debit/i.test(lower) ? 'Card'
          : /neft|imps|rtgs|bank/i.test(lower) ? 'Bank transfer'
            : /cash/i.test(lower) ? 'Cash' : '';

      // Clean merchant/desc
      let desc = line
        .replace(/(?:debited|credited|rs\.?|inr|₹|usd|\$|on|via|upi|ref\s*\w+)/gi, ' ')
        .replace(/\d{1,4}[-/]\d{1,2}[-/]\d{1,4}/g, ' ')
        .replace(/[0-9,]+\.?[0-9]*/g, ' ')
        .replace(/\s+/g, ' ').trim();
      if (!desc) desc = isIncome ? 'Imported Credit' : 'Imported Expense';
      desc = desc.slice(0, 80);

      results.push({
        date: dateISO,
        type: isIncome ? 'income' : 'expense',
        amount,
        description: desc,
        category: C.categorizeLocal(line),
        merchant: C.inferMerchantLocal(line),
        paymentMethod: payMethod,
      });
    }
    return results;
  }

  function splitCsvLine(line, delim = ',') {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = !inQ;
      else if (ch === delim && !inQ) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  async function importer() {
    if (!$('importFileInput')) return;

    let headers = [];
    let rawRows = [];
    let previewRows = [];

    const renderPreview = (targetEl, rows, mode = 'tx') => {
      if (!rows.length) {
        targetEl.innerHTML = '<p class="muted">No preview rows yet.</p>';
        return;
      }
      targetEl.innerHTML = `
        <div class="table-scroll">
          <table>
            <thead><tr><th>${mode === 'tx' ? 'Date' : 'Class'}</th><th>${mode === 'tx' ? 'Description' : 'Name'}</th><th>${mode === 'tx' ? 'Category' : 'Qty'}</th><th class="num">${mode === 'tx' ? 'Amount' : 'Value'}</th></tr></thead>
            <tbody>
              ${rows.slice(0, 20).map((r) => mode === 'tx'
                ? `<tr><td>${C.esc(r.date)}</td><td>${C.esc(r.description)}</td><td><span class="tag">${C.esc(r.category)}</span></td><td class="num ${r.type === 'income' ? 'type-income' : 'type-expense'}">${r.type === 'income' ? '+' : '−'}${C.money(r.amount)}</td></tr>`
                : `<tr><td><span class="tag tag-accent">${C.esc(r.assetClass)}</span></td><td>${C.esc(r.name)}</td><td>${r.quantity}</td><td class="num">${C.money(r.quantity * r.currentPrice)}</td></tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
        ${rows.length > 20 ? `<p class="muted" style="margin-top:8px;">Showing first 20 of ${rows.length} parsed rows.</p>` : ''}`;
    };

    const buildMapper = () => {
      if (!headers.length) return;
      const optHtml = ['<option value="-1">— Skip —</option>', ...headers.map((h, i) => `<option value="${i}">${C.esc(h)}</option>`)].join('');
      const autoPick = (names) => headers.findIndex((h) => names.some((n) => h.toLowerCase().includes(n)));

      const mode = $('importTarget').value;
      $('mapperPanel').classList.remove('hidden');
      if (mode === 'tx') {
        $('mapperFields').innerHTML = `
          <label>Date<select id="mapDate">${optHtml}</select></label>
          <label>Description / Narration<select id="mapDesc">${optHtml}</select></label>
          <label>Amount (or Debit)<select id="mapAmt">${optHtml}</select></label>
          <label>Credit (optional)<select id="mapCredit">${optHtml}</select></label>
          <label>Category (optional)<select id="mapCat">${optHtml}</select></label>
          <label>Payment Mode<select id="mapPay">${optHtml}</select></label>`;
        $('mapDate').value = String(autoPick(['date', 'txn']));
        $('mapDesc').value = String(autoPick(['desc', 'narration', 'particular', 'title', 'remark']));
        $('mapAmt').value = String(autoPick(['amount', 'debit', 'withdrawal', 'amt']));
        $('mapCredit').value = String(autoPick(['credit', 'deposit']));
        $('mapCat').value = String(autoPick(['cat']));
        $('mapPay').value = String(autoPick(['mode', 'payment', 'method']));
      } else {
        $('mapperFields').innerHTML = `
          <label>Holding Name / Symbol<select id="mapName">${optHtml}</select></label>
          <label>Asset Class<select id="mapClass">${optHtml}</select></label>
          <label>Quantity<select id="mapQty">${optHtml}</select></label>
          <label>Avg Buy Price<select id="mapBuy">${optHtml}</select></label>
          <label>Current Price / LTP<select id="mapCur">${optHtml}</select></label>`;
        $('mapName').value = String(autoPick(['name', 'symbol', 'instrument', 'fund', 'scheme']));
        $('mapClass').value = String(autoPick(['class', 'type', 'category']));
        $('mapQty').value = String(autoPick(['qty', 'quantity', 'units']));
        $('mapBuy').value = String(autoPick(['avg', 'buy', 'cost']));
        $('mapCur').value = String(autoPick(['ltp', 'cur', 'price', 'nav']));
      }

      const recompute = () => {
        previewRows = [];
        const today = C.todayISO();
        if (mode === 'tx') {
          const iD = Number($('mapDate').value);
          const iN = Number($('mapDesc').value);
          const iA = Number($('mapAmt').value);
          const iC = Number($('mapCredit').value);
          const iCat = Number($('mapCat').value);
          const iPay = Number($('mapPay').value);
          for (const cols of rawRows) {
            const desc = iN >= 0 ? String(cols[iN] || '').trim() : '';
            const debit = iA >= 0 ? Math.abs(parseFloat(String(cols[iA] || '').replace(/[^0-9.-]/g, ''))) : 0;
            const credit = iC >= 0 ? Math.abs(parseFloat(String(cols[iC] || '').replace(/[^0-9.-]/g, ''))) : 0;
            const amount = credit > 0 && !(debit > 0) ? credit : debit;
            if (!desc || !Number.isFinite(amount) || amount <= 0) continue;
            let rawDate = iD >= 0 ? String(cols[iD] || '').trim() : today;
            const dmy = rawDate.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
            if (dmy) rawDate = `${dmy[3].length === 2 ? '20' + dmy[3] : dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) rawDate = today;
            previewRows.push({
              date: rawDate,
              type: credit > 0 && !(debit > 0) ? 'income' : 'expense',
              amount,
              description: desc.slice(0, 120),
              category: iCat >= 0 && cols[iCat] ? cols[iCat] : C.categorizeLocal(desc),
              merchant: C.inferMerchantLocal(desc),
              paymentMethod: iPay >= 0 ? (cols[iPay] || '') : '',
            });
          }
        } else {
          const iN = Number($('mapName').value);
          const iCl = Number($('mapClass').value);
          const iQ = Number($('mapQty').value);
          const iB = Number($('mapBuy').value);
          const iCu = Number($('mapCur').value);
          for (const cols of rawRows) {
            const name = iN >= 0 ? String(cols[iN] || '').trim() : '';
            const qty = iQ >= 0 ? parseFloat(String(cols[iQ] || '').replace(/[^0-9.-]/g, '')) : 1;
            const buy = iB >= 0 ? parseFloat(String(cols[iB] || '').replace(/[^0-9.-]/g, '')) : 0;
            const cur = iCu >= 0 ? parseFloat(String(cols[iCu] || '').replace(/[^0-9.-]/g, '')) : buy;
            if (!name || !Number.isFinite(qty) || qty <= 0) continue;
            previewRows.push({
              name, kind: 'asset',
              assetClass: (iCl >= 0 && cols[iCl]) || 'Stocks',
              quantity: qty, buyPrice: Number.isFinite(buy) ? buy : 0, currentPrice: Number.isFinite(cur) ? cur : 0,
            });
          }
        }
        $('importPreviewCount').textContent = `${previewRows.length} valid row(s) ready`;
        renderPreview($('importPreviewTable'), previewRows, mode);
      };
      $('mapperFields').querySelectorAll('select').forEach((s) => s.addEventListener('change', recompute));
      recompute();
    };

    const handleFile = async (file) => {
      try {
        const text = await file.text();
        if (file.name.toLowerCase().endsWith('.json')) {
          const parsed = JSON.parse(text);
          const arr = Array.isArray(parsed) ? parsed : (parsed.transactions || parsed.expenses || []);
          if (!arr.length) throw new Error('No rows found in JSON file.');
          headers = Object.keys(arr[0]);
          rawRows = arr.map((o) => headers.map((h) => String(o[h] ?? '')));
        } else {
          const lines = text.split(/\r?\n/).filter((l) => l.trim());
          if (lines.length < 2) throw new Error('File needs header + data rows.');
          const delim = lines[0].includes('\t') ? '\t' : ',';
          headers = splitCsvLine(lines[0], delim);
          rawRows = lines.slice(1).map((l) => splitCsvLine(l, delim));
        }
        buildMapper();
        C.toast(`Parsed "${file.name}" — review column mapping below.`);
      } catch (err) {
        C.toast(`Import error: ${err.message}`);
      }
    };

    $('importFileInput').addEventListener('change', (e) => {
      if (e.target.files?.[0]) handleFile(e.target.files[0]);
    });
    $('importTarget').addEventListener('change', buildMapper);

    $('commitFileImport').addEventListener('click', async () => {
      if (!previewRows.length) return C.toast('No valid rows to import.');
      const mode = $('importTarget').value;
      const nowISO = new Date().toISOString();
      if (mode === 'tx') {
        for (const r of previewRows) {
          const rec = { ...r, id: C.uid(), notes: 'Imported via Import Hub', recurring: false, createdAt: nowISO, updatedAt: nowISO };
          await C.idbPut(C.STORES.tx, rec);
          C.state.transactions.push(rec);
        }
        C.toast(`Imported ${previewRows.length} transaction(s)!`);
      } else {
        for (const h of previewRows) {
          const rec = { ...h, id: C.uid(), notes: 'Imported CSV', updatedAt: nowISO };
          await C.idbPut(C.STORES.portfolio, rec);
          C.state.portfolio.push(rec);
        }
        C.toast(`Imported ${previewRows.length} portfolio holding(s)!`);
      }
      C.celebrate();
      $('mapperPanel').classList.add('hidden');
    });

    // Bank PDF Statement Parser (HDFC / ICICI / SBI / Axis / Kotak — password supported!)
    let pdfRows = [];
    $('pdfImportForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = $('pdfFileInput')?.files?.[0];
      if (!file) return C.toast('Select a PDF statement first.');
      const st = $('pdfStatus');
      st.textContent = 'Parsing statement PDF in memory…';
      $('commitPdfBtn').classList.add('hidden');
      const fd = new FormData();
      fd.append('file', file);
      fd.append('password', $('pdfPassword')?.value || '');
      try {
        const res = await fetch('/api/import/pdf', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not parse PDF.');
        pdfRows = Array.isArray(data.rows) ? data.rows : [];
        st.textContent = `${data.bank || 'PDF'} · ${data.count} transaction(s) found` + (data.warnings?.length ? ` · ${data.warnings.join(' ')}` : '');
        renderPreview($('pdfPreview'), pdfRows, 'tx');
        $('commitPdfBtn').classList.toggle('hidden', !pdfRows.length);
      } catch (err) {
        st.textContent = err.message;
        $('pdfPreview').innerHTML = '';
        C.toast(err.message);
      }
    });
    $('commitPdfBtn')?.addEventListener('click', async () => {
      const nowISO = new Date().toISOString();
      for (const r of pdfRows) {
        const rec = { ...r, id: C.uid(), notes: `Imported PDF (${r.source || 'Bank'})`, recurring: false, createdAt: nowISO, updatedAt: nowISO };
        await C.idbPut(C.STORES.tx, rec);
        C.state.transactions.push(rec);
      }
      C.celebrate();
      C.toast(`Saved ${pdfRows.length} transaction(s) from PDF!`);
      pdfRows = [];
      $('commitPdfBtn').classList.add('hidden');
      $('pdfPreview').innerHTML = '';
      $('pdfPassword').value = '';
    });

    // Quick SMS / WhatsApp Paste Parser
    let smsRows = [];
    $('parseSmsBtn').addEventListener('click', () => {
      smsRows = parseQuickLines($('smsInput').value);
      renderPreview($('smsPreview'), smsRows, 'tx');
      $('commitSmsBtn').classList.toggle('hidden', !smsRows.length);
      if (!smsRows.length) C.toast('No amounts detected. Paste lines like "Debited Rs 450 at Swiggy via UPI".');
    });
    $('commitSmsBtn').addEventListener('click', async () => {
      const nowISO = new Date().toISOString();
      for (const r of smsRows) {
        const rec = { ...r, id: C.uid(), notes: 'Parsed from SMS/text', recurring: false, createdAt: nowISO, updatedAt: nowISO };
        await C.idbPut(C.STORES.tx, rec);
        C.state.transactions.push(rec);
      }
      C.toast(`Added ${smsRows.length} transaction(s) from pasted text!`);
      $('smsInput').value = '';
      smsRows = [];
      renderPreview($('smsPreview'), [], 'tx');
      $('commitSmsBtn').classList.add('hidden');
    });
  }

  // ------------------------------------------------------------------
  // 4. Ask Koshly Chatbot (/assistant — Local Zero-Key + Optional AI!)
  // ------------------------------------------------------------------
  async function answerLocally(q) {
    const lower = q.toLowerCase();
    const today = C.todayISO();
    const monthStart = `${today.slice(0, 7)}-01`;
    const month = await C.analyze({ startDate: monthStart, endDate: today });
    const pf = C.computePortfolioTotals();
    const splits = C.state.family.filter((x) => x.kind === 'split');
    const ious = C.state.family.filter((x) => x.kind === 'iou' && !x.settled);
    const { transfers } = computeSettlements(splits);

    if (/owe|split|family|friend|relative|iou/.test(lower)) {
      const lent = ious.filter((x) => x.direction === 'lent').reduce((s, x) => s + Number(x.amount), 0);
      const borrowed = ious.filter((x) => x.direction === 'borrowed').reduce((s, x) => s + Number(x.amount), 0);
      const lines = transfers.map((t) => `• ${t.from} pays ${t.to} ${C.money(t.amount)}`);
      return `Family & Splits Snapshot:\n• Pending lent to others: ${C.money(lent)}\n• Pending borrowed: ${C.money(borrowed)}\n${lines.length ? `• Split settlements:\n${lines.join('\n')}` : '• All group splits are settled!'}`;
    }
    if (/net worth|portfolio|stock|invest|asset|debt|liabilit/.test(lower)) {
      return `Portfolio Snapshot:\n• Net Worth: ${C.money(pf.netWorth)}\n• Total Assets: ${C.money(pf.assets)}\n• Liabilities: ${C.money(pf.liabilities)}\n• Unrealized P&L: ${pf.pnl >= 0 ? '+' : ''}${C.money(pf.pnl)} (${pf.pnlPct.toFixed(1)}%)\nNote: Values are manual/local — no live ticker tracking.`;
    }
    if (/goal|save|target|laptop|emergency|macbook/.test(lower)) {
      if (!C.state.goals.length) return 'You have no savings goals yet. Open Savings Goals to set a target and track ETA!';
      const lines = C.state.goals.map((g) => {
        const rem = Math.max(0, Number(g.target) - Number(g.saved));
        const pct = Math.min(100, (Number(g.saved) / Math.max(1, Number(g.target))) * 100).toFixed(0);
        return `• ${g.name}: ${pct}% (${C.money(rem)} left)`;
      });
      return `Your Savings Goals:\n${lines.join('\n')}\nAvg monthly cash surplus: ${C.money(month.avg_monthly_surplus || 0)}.`;
    }
    if (/budget|over|limit|alert|warning/.test(lower)) {
      const over = month.budget_status.filter((b) => b.budget > 0 && b.spent > b.budget);
      if (!over.length) return `Nice discipline! None of your category budgets are exceeded this month. Your Financial Health Score is ${month.health_score?.score ?? 0}/100 (${month.health_score?.label || '—'}).`;
      return `Over-budget categories this month:\n${over.map((b) => `• ${b.category}: ${C.money(b.spent)} / ${C.money(b.budget)} (+${C.money(b.spent - b.budget)} over)`).join('\n')}`;
    }
    if (/recurring|subscription|bill|duplicate/.test(lower)) {
      const rec = (month.detected_recurring || []).slice(0, 5);
      return `Recurring & Hygiene:\n• Flagged recurring spend: ${C.money(month.recurring_total)} (${month.recurring_count} items)\n• Possible duplicates in period: ${month.duplicates.length}\n${rec.length ? rec.map((r) => `• ${r.name}: ${C.money(r.total)} (${r.cadence})`).join('\n') : '• No repeated subscription signals detected yet.'}`;
    }
    if (/rule of 72|sip|compound|inflation|emergency fund/.test(lower)) {
      return `Quick Finance Refresher:\n• Rule of 72: 72 ÷ annual return % ≈ years to double money.\n• 50/30/20: 50% Needs, 30% Wants, 20% Savings/Debt.\n• Emergency Fund: Aim for 3–6 months of essentials in safe liquid cash/FD.\nWant hands-on practice? Try the Finance Arcade!`;
    }
    // Check specific category query
    for (const cat of C.CATEGORIES) {
      if (lower.includes(cat.toLowerCase())) {
        const spent = month.category_totals[cat] || 0;
        const limit = C.state.budgets[cat] || 0;
        return `${cat} this month: ${C.money(spent)}` + (limit > 0 ? ` out of your ${C.money(limit)} budget (${((spent / limit) * 100).toFixed(0)}%).` : '.');
      }
    }
    // Default rich summary
    return `Here's your live snapshot for this month:\n• Spent: ${C.money(month.total)} (${month.expense_count} expenses)\n• Income: ${C.money(month.income_total)}\n• Net Cash Flow: ${C.money(month.net_total)}\n• Savings Rate: ${month.savings_rate}% | Health Score: ${month.health_score?.score ?? 0}/100\n• Top category: ${month.top_category || 'None yet'}\n\nTry asking: "Am I over budget?", "Who owes me money?", "What's my net worth?", or "How much did I spend on Food?"`;
  }

  async function assistant() {
    const msgs = $('chatMessages');
    const form = $('chatForm');
    if (!msgs || !form) return;

    const addBubble = (text, role = 'bot') => {
      const div = document.createElement('div');
      div.className = `chat-bubble ${role}`;
      div.textContent = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
    };

    addBubble('Hey! I’m Koshly Assistant. I read your local IndexedDB workspace privately — ask me about your spending, budgets, goals, net worth, family splits, or finance terms.');

    const ask = async (text) => {
      const q = text.trim();
      if (!q) return;
      addBubble(q, 'user');
      $('chatInput').value = '';

      const useCloud = $('copilotCloudToggle')?.checked;
      if (useCloud) {
        try {
          const month = await C.analyze();
          const summary = `Total spend: ${C.money(month.total)}, Income: ${C.money(month.income_total)}, Savings rate: ${month.savings_rate}%, Health: ${month.health_score?.score}/100, Top category: ${month.top_category}, Goals: ${C.state.goals.length}, Net worth: ${C.money(C.computePortfolioTotals().netWorth)}.`;
          const res = await fetch('/api/assistant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: q, contextSummary: summary }),
          });
          const data = await res.json();
          if (data.configured && data.reply) return addBubble(data.reply, 'bot');
        } catch {}
      }
      const reply = await window.EA_AGENT.execute(q);
      addBubble(reply, 'bot');
    };

    form.addEventListener('submit', (e) => { e.preventDefault(); ask($('chatInput').value); });
    document.querySelectorAll('[data-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => ask(btn.dataset.prompt));
    });
  }

  // ------------------------------------------------------------------
  // 5. Zero-Knowledge Account & E2E Encrypted Cloud Sync (/settings)
  // ------------------------------------------------------------------
  async function mountCloudSync() {
    if (!$('authStatus')) return;

    const refresh = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        const signedIn = !!data.authenticated;
        $('authForms').classList.toggle('hidden', signedIn);
        $('authSignedIn').classList.toggle('hidden', !signedIn);
        if (signedIn) {
          $('authUserLabel').textContent = `${data.user.display_name} (${data.user.email})`;
          $('authStatus').textContent = data.vault
            ? `Cloud vault synced (${(data.vault.size_bytes / 1024).toFixed(1)} KB encrypted blob)`
            : 'Signed in — no cloud backup pushed yet';
        } else {
          $('authStatus').textContent = 'Not signed in (local-only mode)';
        }
      } catch {
        $('authStatus').textContent = 'Offline — cloud sync unavailable';
      }
    };

    $('authRegisterBtn')?.addEventListener('click', async () => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: $('authEmail').value,
          password: $('authPassword').value,
          displayName: $('authName').value,
        }),
      });
      const data = await res.json();
      if (!res.ok) return C.toast(data.error || 'Registration failed.');
      C.toast('Account created securely!');
      refresh();
    });

    $('authLoginBtn')?.addEventListener('click', async () => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: $('authEmail').value, password: $('authPassword').value }),
      });
      const data = await res.json();
      if (!res.ok) return C.toast(data.error || 'Sign in failed.');
      C.toast('Signed in!');
      refresh();
    });

    $('authLogoutBtn')?.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      C.toast('Signed out.');
      refresh();
    });

    $('cloudPushBtn')?.addEventListener('click', async () => {
      const pass = $('vaultPass').value || prompt('Enter your Vault Passphrase to AES-256-GCM encrypt before uploading:');
      if (!pass) return;
      try {
        const plain = {
          format: 'Expense Analyzer Vault', encrypted: false, version: 7.0,
          exportedAt: new Date().toISOString(),
          transactions: C.state.transactions, budgets: C.state.budgets,
          settings: C.state.settings, goals: C.state.goals,
          portfolio: C.state.portfolio, family: C.state.family, arcade: C.state.arcade,
        };
        const envelope = await window.EA_CRYPTO.encryptVault(plain, pass);
        const res = await fetch('/api/vault/sync', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ envelope }),
        });
        const data = await res.json();
        if (!res.ok) return C.toast(data.error || 'Sync upload failed.');
        C.toast('🔒 Encrypted vault synced to cloud!');
        refresh();
      } catch (err) {
        C.toast(`Push error: ${err.message}`);
      }
    });

    $('cloudPullBtn')?.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/vault/sync');
        const data = await res.json();
        if (!res.ok) return C.toast(data.error || 'Pull failed.');
        if (!data.exists) return C.toast('No cloud backup exists for this account yet.');
        const pass = $('vaultPass').value || prompt('Enter your Vault Passphrase to decrypt your cloud backup:');
        if (!pass) return;
        const plain = await window.EA_CRYPTO.decryptVault(data.envelope, pass);
        await C.idbReplaceVault({
          transactions: plain.transactions || [],
          budgets: plain.budgets || C.state.budgets,
          settings: plain.settings ? { ...C.state.settings, ...plain.settings } : C.state.settings,
          goals: Array.isArray(plain.goals) ? plain.goals : [],
          portfolio: Array.isArray(plain.portfolio) ? plain.portfolio : [],
          family: Array.isArray(plain.family) ? plain.family : [],
          arcade: plain.arcade || C.state.arcade,
          replaceGoals: Array.isArray(plain.goals),
          replacePortfolio: Array.isArray(plain.portfolio),
          replaceFamily: Array.isArray(plain.family),
        });
        await C.loadState();
        C.applyTheme(C.state.settings.appearance);
        C.toast('Cloud vault decrypted & restored!');
      } catch (err) {
        C.toast(`Pull error: ${err.message}`);
      }
    });

    // Continuous local file save via File System Access API (Chrome/Edge)
    $('pickAutoBackup')?.addEventListener('click', async () => {
      if (!window.showSaveFilePicker) {
        return C.toast('Your browser does not support direct file save handles — use Export .eavault instead.');
      }
      const pass = $('vaultPass').value || prompt('Enter Vault Passphrase to save encrypted file on device:');
      if (!pass) return;
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'finance-studio-encrypted.eavault',
          types: [{ description: 'Encrypted Vault', accept: { 'application/json': ['.eavault'] } }],
        });
        const plain = {
          format: 'Expense Analyzer Vault', encrypted: false, version: 7.0,
          exportedAt: new Date().toISOString(),
          transactions: C.state.transactions, budgets: C.state.budgets,
          settings: C.state.settings, goals: C.state.goals,
          portfolio: C.state.portfolio, family: C.state.family, arcade: C.state.arcade,
        };
        const envelope = await window.EA_CRYPTO.encryptVault(plain, pass);
        const writable = await handle.createWritable();
        await writable.write(JSON.stringify(envelope, null, 2));
        await writable.close();
        C.toast('Encrypted backup written directly to your chosen device file!');
      } catch (err) {
        if (err.name !== 'AbortError') C.toast(`File save error: ${err.message}`);
      }
    });

    refresh();
  }

  return { family, importer, assistant, mountCloudSync };
})();
