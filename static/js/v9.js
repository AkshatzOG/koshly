/* =========================================================================
   KOSHLY V10 — Never-Before-Seen Cross-Domain Engines
   1. /pulse: Spending Seismograph + Web Audio API Sonification +
      Daily Safe-to-Spend Gauge + Real-Data RPG Skill Tree +
      Spotify-Wrapped-style Shareable PNG Card!
   2. /shield: Subscription Vampire Hunter + Local UPI/SMS Scam Firewall +
      Family Safety Checklist!
   ========================================================================= */
window.EA_V9 = (() => {
  const C = window.EA_CORE;
  const $ = C.$;

  // ------------------------------------------------------------------
  // 1. Web Audio API Sonification ("Hear Your Month" — Zero external audio!)
  // ------------------------------------------------------------------
  let audioCtx = null;
  let playingTimer = null;

  function stopAudio() {
    if (playingTimer) {
      clearInterval(playingTimer);
      playingTimer = null;
    }
    const btn = $('pulsePlayBtn');
    if (btn) btn.innerHTML = '<i class="bi bi-play-fill"></i> Hear Your Month';
  }

  function playNote(freq, duration = 0.16, type = 'triangle', gainVal = 0.08) {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function toggleSonification(dailyPoints, avgDaily) {
    if (playingTimer) return stopAudio();
    if (!dailyPoints.length) return C.toast('Add transactions first to hear your spending rhythm!');
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3];
    let idx = 0;
    const btn = $('pulsePlayBtn');
    if (btn) btn.innerHTML = '<i class="bi bi-stop-fill"></i> Stop Audio';

    playingTimer = setInterval(() => {
      if (idx >= dailyPoints.length) return stopAudio();
      const pt = dailyPoints[idx];
      if (pt.inc > 0) {
        // Warm harmonic major chord on income days
        playNote(392.0, 0.3, 'sine', 0.08);
        playNote(493.9, 0.3, 'sine', 0.06);
        playNote(587.3, 0.3, 'sine', 0.05);
      } else if (pt.exp > avgDaily * 2.2 && pt.exp > 1000) {
        // Low seismic spike note on splurge days
        playNote(110.0, 0.28, 'sawtooth', 0.065);
      } else if (pt.exp > 0) {
        const note = scale[Math.min(scale.length - 1, Math.floor((pt.exp / Math.max(1, avgDaily * 2)) * scale.length))];
        playNote(note, 0.14, 'triangle', 0.065);
      } else {
        // Quiet calm high ping on zero-spend days!
        playNote(659.25, 0.09, 'sine', 0.03);
      }
      if ($('pulseNowDay')) {
        $('pulseNowDay').textContent = `${pt.date} · Spend ${C.money(pt.exp)}${pt.inc > 0 ? ` · Income +${C.money(pt.inc)}` : ''}`;
      }
      idx++;
    }, 240);
  }

  // ------------------------------------------------------------------
  // 2. Money Wrapped Archetype + Shareable Canvas PNG Card
  // ------------------------------------------------------------------
  function computeArchetype(month, coolSaved) {
    if (month.transaction_count === 0) {
      return { name: 'The Blank Canvas', desc: 'Add transactions or load sample data to unlock your monthly money persona.' };
    }
    if (month.savings_rate >= 45) return { name: 'The Stealth Builder', desc: 'Quiet discipline, high savings rate, and relentless compounding power.' };
    if (coolSaved >= 5000) return { name: 'The Impulse Monk', desc: 'You froze temptations and turned FOMO into real banked wealth.' };
    if (month.top_category === 'Food') return { name: 'The Flavor Explorer', desc: 'Great taste in meals—trimming a couple deliveries unlocks easy upside.' };
    if (month.top_category === 'Travel') return { name: 'The Horizon Seeker', desc: 'Experiences fuel you—keep a dedicated travel sinking fund ready.' };
    if (month.savings_rate >= 20) return { name: 'The Balanced Strategist', desc: 'Healthy mix of living well today and building freedom for tomorrow.' };
    return { name: 'The Momentum Starter', desc: 'Every great financial run begins with tracking clearly. Trim one top leak next.' };
  }

  function downloadWrappedPNG(summary) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#051C12');
    grad.addColorStop(0.65, '#072F1F');
    grad.addColorStop(1, '#124B32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Subtle lime accent circles
    ctx.fillStyle = 'rgba(180, 241, 5, 0.16)';
    ctx.beginPath(); ctx.arc(860, 80, 170, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(74, 222, 128, 0.1)';
    ctx.beginPath(); ctx.arc(100, 490, 160, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#B4F105';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('KOSHLY V10 · MONEY WRAPPED', 56, 68);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText(summary.archetype, 56, 134);

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(summary.desc.slice(0, 66), 56, 174);

    const cards = [
      ['MONTH SPEND', summary.spend],
      ['SAVINGS RATE', summary.savings],
      ['HEALTH SCORE', summary.health],
      ['TOP CATEGORY', summary.topCat],
    ];
    cards.forEach(([label, val], i) => {
      const x = 56 + (i % 2) * 430;
      const y = 225 + Math.floor(i / 2) * 118;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, y, 405, 96);
      ctx.strokeStyle = 'rgba(180,241,5,0.32)';
      ctx.strokeRect(x, y, 405, 96);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(label, x + 22, y + 32);
      ctx.fillStyle = i === 1 || i === 2 ? '#B4F105' : '#FFFFFF';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(val, x + 22, y + 72);
    });

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Generated privately in your browser — zero personal data uploaded.', 56, 496);

    const a = document.createElement('a');
    a.download = 'money-wrapped.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    C.toast('Money Wrapped card downloaded as PNG!');
  }

  // ------------------------------------------------------------------
  // 3. /pulse Controller
  // ------------------------------------------------------------------
  async function pulse() {
    if (!$('seismoChart')) return;
    window.addEventListener('beforeunload', stopAudio);

    const today = C.todayISO();
    const start30 = C.shiftISO(today, -29);
    const monthStart = `${today.slice(0, 7)}-01`;
    const [p30, month] = await Promise.all([
      C.analyze({ startDate: start30, endDate: today }),
      C.analyze({ startDate: monthStart, endDate: today }),
    ]);

    // Build 30-day seismic series
    const incByDay = {};
    C.state.transactions.filter((t) => t.type === 'income' && t.date >= start30 && t.date <= today)
      .forEach((t) => { incByDay[t.date] = (incByDay[t.date] || 0) + Number(t.amount); });

    const pts = [];
    for (let d = start30; d <= today; d = C.shiftISO(d, 1)) {
      pts.push({ date: d, exp: p30.daily_totals[d] || 0, inc: incByDay[d] || 0 });
    }
    const avgDaily = p30.velocity || 0;
    const peak = pts.reduce((best, p) => (p.exp > best.exp ? p : best), { date: '—', exp: 0 });
    const zeroDays = pts.filter((p) => p.exp === 0).length;
    const richter = avgDaily > 0 ? Math.min(9.9, 1 + (peak.exp / avgDaily) * 1.4) : 0;

    // Daily Safe-to-Spend Gauge
    const totalBudget = Object.values(C.state.budgets).reduce((s, v) => s + Math.max(0, Number(v) || 0), 0);
    const daysLeftInMonth = Math.max(1, new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0).getDate() - Number(today.slice(8, 10)) + 1);
    const budgetLeft = Math.max(0, totalBudget - month.total);
    const safePerDay = budgetLeft / daysLeftInMonth;

    $('pulseSafeToday').textContent = C.money(safePerDay);
    $('pulseRichter').textContent = `${richter.toFixed(1)} M`;
    $('pulsePeak').textContent = peak.exp > 0 ? `${C.money(peak.exp)}` : '₹0';
    $('pulsePeakSub').textContent = peak.exp > 0 ? `on ${peak.date}` : 'No spend spike';
    $('pulseZeroDays').textContent = `${zeroDays} / 30`;

    const pal = C.chartPalette();
    const renderSeismo = () => {
      C.renderChart('seismoChart', {
        chart: { type: 'line', height: 265 },
        series: [
          { name: 'Daily Expense', data: pts.map((p) => Math.round(p.exp)) },
          { name: 'Daily Income', data: pts.map((p) => Math.round(p.inc)) },
        ],
        colors: [pal[2], pal[3]],
        stroke: { curve: 'stepline', width: [2.5, 2] },
        dataLabels: { enabled: false },
        xaxis: { categories: pts.map((p) => p.date.slice(5)), tickAmount: 10 },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
        tooltip: { y: { formatter: (v) => C.money(v) } },
      });
    };
    renderSeismo();
    window.addEventListener('ea:themechange', renderSeismo);
    $('pulsePlayBtn').addEventListener('click', () => toggleSonification(pts, avgDaily));

    // Real-Data RPG Skill Tree (9 Achievements!)
    const coolSaved = C.state.cooloff.filter((x) => x.status === 'saved').reduce((s, x) => s + Number(x.price || 0), 0);
    const overBudgets = month.budget_status.filter((b) => b.budget > 0 && b.spent > b.budget).length;
    const assetClasses = new Set(C.state.portfolio.filter((p) => p.kind === 'asset').map((p) => p.assetClass)).size;
    const skills = [
      { name: 'Seed Tracker', icon: 'bi-seedling', desc: 'Log your first transaction', done: C.state.transactions.length >= 1 },
      { name: 'Shield Bearer', icon: 'bi-shield-check', desc: 'Hit ≥10% savings rate this month', done: month.savings_rate >= 10 },
      { name: 'Budget Knight', icon: 'bi-award-fill', desc: '0 over-budget categories this month', done: C.state.transactions.length > 0 && overBudgets === 0 },
      { name: 'Goal Architect', icon: 'bi-bullseye', desc: 'Create at least 1 savings goal', done: C.state.goals.length >= 1 },
      { name: 'Diversified Mind', icon: 'bi-pie-chart-fill', desc: 'Hold ≥2 portfolio asset classes', done: assetClasses >= 2 },
      { name: 'Family Anchor', icon: 'bi-people-fill', desc: 'Track a shared split, IOU or reminder', done: C.state.family.length >= 1 },
      { name: 'Impulse Monk', icon: 'bi-snow', desc: 'Defeat an impulse in Cool-Off Vault', done: coolSaved > 0 },
      { name: 'Vault Guardian', icon: 'bi-lock-fill', desc: 'Enable local passcode lock', done: !!C.state.settings.passcodeHash },
      { name: 'Arcade Scholar', icon: 'bi-controller', desc: 'Earn 100+ XP in Finance Arcade', done: (C.state.arcade.xp || 0) >= 100 },
    ];
    const unlockedCount = skills.filter((s) => s.done).length;
    $('rpgCount').textContent = `${unlockedCount} / ${skills.length} Unlocked`;
    $('rpgTree').innerHTML = skills.map((s) => `
      <div class="rpg-node ${s.done ? 'unlocked' : ''}">
        <div class="rpg-icon"><i class="bi ${s.icon}"></i></div>
        <div>
          <strong>${C.esc(s.name)} ${s.done ? '✓' : ''}</strong>
          <small>${C.esc(s.desc)}</small>
        </div>
      </div>`).join('');

    // Money Wrapped Card
    const persona = computeArchetype(month, coolSaved);
    const wrappedSummary = {
      archetype: persona.name,
      desc: persona.desc,
      spend: C.money(month.total),
      savings: `${month.savings_rate}%`,
      health: `${month.health_score?.score ?? 0}/100`,
      topCat: month.top_category || 'None',
    };
    $('wrapPersona').textContent = persona.name;
    $('wrapDesc').textContent = persona.desc;
    $('wrapSpend').textContent = wrappedSummary.spend;
    $('wrapSavings').textContent = wrappedSummary.savings;
    $('wrapHealth').textContent = wrappedSummary.health;
    $('wrapTopCat').textContent = wrappedSummary.topCat;

    $('wrapDownloadBtn').addEventListener('click', () => downloadWrappedPNG(wrappedSummary));
    $('wrapCopyBtn').addEventListener('click', async () => {
      const txt = `My Koshly Money Wrapped:\n• Persona: ${wrappedSummary.archetype}\n• Month Spend: ${wrappedSummary.spend}\n• Savings Rate: ${wrappedSummary.savings}\n• Health Score: ${wrappedSummary.health}\n• Top Category: ${wrappedSummary.topCat}`;
      try {
        await navigator.clipboard.writeText(txt);
        C.toast('Wrapped summary copied to clipboard!');
      } catch {
        C.toast('Copy unavailable — use Download PNG instead.');
      }
    });
  }

  // ------------------------------------------------------------------
  // 4. /shield — Subscription Vampire Hunter + Local Scam Firewall
  // ------------------------------------------------------------------
  function scanScamMessage(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    const lower = text.toLowerCase();
    const flags = [];
    let score = 0;

    const rules = [
      { re: /(upi\s*pin|enter\s*pin|otp|cvv)/i, pts: 40, label: 'Asks for UPI PIN, OTP, or CVV (banks & refunds NEVER ask for this!)' },
      { re: /(receive|refund|cashback|prize|lottery|won).{0,40}(pin|link|click|pay|approve)/i, pts: 35, label: 'Classic refund/cashback bait — approving a collect request SENDS money!' },
      { re: /(bit\.ly|tinyurl|t\.me|shorturl|rb\.gy|wa\.me\/[0-9]+)/i, pts: 22, label: 'Contains shortened or external messaging link masking the true destination.' },
      { re: /(blocked|suspended|kyc|urgent|immediately|24\s*hours|last\s*warning|freeze)/i, pts: 22, label: 'High-pressure urgency wording designed to make you panic before thinking.' },
      { re: /(guaranteed|double\s*your|30%\s*month|50%\s*return|vip\s*trading|risk[\s-]*free)/i, pts: 32, label: 'Unrealistic "guaranteed" high-return promise — classic investment/Ponzi scam.' },
      { re: /(remote|anydesk|teamviewer|apk|screen\s*share)/i, pts: 45, label: 'Requests screen-sharing or APK install — critical account-takeover danger!' },
    ];
    for (const r of rules) {
      if (r.re.test(text)) {
        score += r.pts;
        flags.push(r.label);
      }
    }
    score = Math.min(100, score);
    const level = score >= 55 ? { label: 'HIGH SCAM RISK', cls: 'tag-danger', advice: 'DO NOT tap links, share OTP/PIN, or send money. Verify directly inside your official bank app.' }
      : score >= 20 ? { label: 'SUSPICIOUS — VERIFY FIRST', cls: 'tag-warning', advice: 'Pause and independently contact the sender using an official number or website.' }
        : { label: 'No obvious scam patterns', cls: 'tag-success', advice: 'Still stay vigilant—our local checker catches common phishing patterns, not every possible scam.' };
    return { score, flags, ...level };
  }

  async function shield() {
    if (!$('vampireList')) return;

    // A. Subscription Vampire Hunter
    const a = await C.analyze();
    const marked = C.state.transactions.filter((t) => t.type === 'expense' && t.recurring);
    const seen = new Map();
    for (const tx of marked) {
      const key = C.normText(tx.merchant || tx.description);
      if (!seen.has(key) || tx.date > seen.get(key).date) seen.set(key, tx);
    }
    const vampires = [...seen.values()].sort((x, y) => Number(y.amount) - Number(x.amount));
    const annualDrain = vampires.reduce((s, v) => s + Number(v.amount) * 12, 0);
    const fiveYrCost = (annualDrain / 12) * ((Math.pow(1 + 0.1 / 12, 60) - 1) / (0.1 / 12));

    $('vampAnnual').textContent = C.money(annualDrain);
    $('vamp5Yr').textContent = C.money(fiveYrCost);
    $('vampCount').textContent = String(vampires.length);

    $('vampireList').innerHTML = vampires.length ? vampires.map((v) => `
      <div class="settlement-card">
        <div>
          <strong>${C.esc(v.description)}</strong>
          <small class="muted block">${C.esc(v.category)} · last logged ${C.esc(v.date)}</small>
        </div>
        <div style="text-align:right;">
          <strong class="money-val text-danger">${C.money(v.amount)}/mo</strong>
          <small class="muted block money-val">${C.money(Number(v.amount) * 12)}/yr</small>
        </div>
      </div>`).join('') : '<p class="muted">No recurring subscriptions flagged yet. Mark recurring bills on /transactions to track annual drain.</p>';

    // B. Scam & SMS Risk Firewall
    $('scamScanBtn').addEventListener('click', () => {
      const res = scanScamMessage($('scamInput').value);
      if (!res) return C.toast('Paste an SMS, WhatsApp forward, or payment link to scan.');
      $('scamResult').innerHTML = `
        <div class="bento-card" style="background:var(--surface-2);margin-top:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="tag ${res.cls}">${res.label}</span>
            <strong>Risk Score: ${res.score} / 100</strong>
          </div>
          <div class="progress ${res.score >= 55 ? 'danger' : res.score >= 20 ? 'warning' : 'success'}" style="margin-bottom:10px;"><i style="width:${res.score}%"></i></div>
          <p class="muted" style="margin-bottom:8px;"><strong>Action:</strong> ${C.esc(res.advice)}</p>
          ${res.flags.length ? `<ul style="margin:0;padding-left:18px;font-size:12.5px;display:grid;gap:4px;">${res.flags.map((f) => `<li>${C.esc(f)}</li>`).join('')}</ul>` : ''}
        </div>`;
    });

    // C. Family Safety Checklist (persisted in localStorage)
    const checks = [
      'Everyone in family knows: NEVER enter UPI PIN to receive money.',
      '2-Factor Authentication enabled on primary email & banking apps.',
      'Nominee updated on bank accounts, mutual funds, and insurance.',
      'Health Insurance active (prevents ICU bills wiping out savings).',
      'Encrypted .eavault backup saved off-device recently.',
      'Emergency fund (3–6 months essentials) parked in liquid savings/FD.',
    ];
    let doneSet = new Set();
    try { doneSet = new Set(JSON.parse(localStorage.getItem('ea_safety_checks') || '[]')); } catch {}
    const renderChecklist = () => {
      $('safetyChecklist').innerHTML = checks.map((label, i) => `
        <label class="check" style="padding:10px 12px;border:1px solid var(--border);border-radius:11px;background:var(--surface-2);">
          <input type="checkbox" data-safe-idx="${i}" ${doneSet.has(i) ? 'checked' : ''}>
          <span>${C.esc(label)}</span>
        </label>`).join('');
      $('safetyPct').textContent = `${Math.round((doneSet.size / checks.length) * 100)}% Ready`;
    };
    $('safetyChecklist').addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.safeIdx);
      if (e.target.checked) doneSet.add(idx);
      else doneSet.delete(idx);
      try { localStorage.setItem('ea_safety_checks', JSON.stringify([...doneSet])); } catch {}
      renderChecklist();
    });
    renderChecklist();
  }

  return { pulse, shield };
})();
