/* =========================================================================
   FINANCE ARCADE — Playful Learning Mini-Games
   Inspired by Google Santa Tracker's safe-to-fail, joyful micro-learning.
   4 games: Term Blitz, Budget Hero, Compound Quest, Scam & Impulse Detector.
   ========================================================================= */
window.EA_ARCADE = (() => {
  const C = window.EA_CORE;

  const TERMS = [
    { q: 'What does the "Rule of 72" estimate?', opts: ['How many years it takes money to double', 'Your ideal monthly rent %', 'Minimum tax bracket', 'Maximum credit card limit'], ans: 0, tip: 'Divide 72 by your annual return %. At 8% return, money doubles in roughly 72 ÷ 8 = 9 years.' },
    { q: 'Which best describes an Emergency Fund?', opts: ['Money for festival shopping', '3–6 months of essential expenses in liquid savings', 'High-risk crypto bets', 'Long-term locked real estate'], ans: 1, tip: 'Keep it safe and instantly accessible (savings/FD/liquid fund) for job loss or medical surprises.' },
    { q: 'What is "Inflation"?', opts: ['Rise in average prices reducing purchasing power', 'When your salary increases automatically', 'Bank interest bonus', 'Paying off a loan early'], ans: 0, tip: 'If inflation is 6% and your cash earns 3%, your real buying power quietly shrinks by ~3% a year.' },
    { q: 'Why does Diversification reduce risk?', opts: ['It guarantees 100% profits', 'Spreading across assets cushions any single drop', 'It eliminates all taxes', 'It doubles dividends'], ans: 1, tip: 'If stocks dip while bonds or gold hold steady, your total portfolio ride stays much smoother.' },
    { q: 'What is "Credit Utilization"?', opts: ['Total years you held a card', 'Share of your credit limit currently used', 'Number of debit cards', 'Your annual bank fees'], ans: 1, tip: 'Keeping card utilization under 30% generally helps maintain a healthier credit score.' },
    { q: 'What is "Compound Interest"?', opts: ['Interest earned only on original deposit', 'Interest earned on both principal and past interest', 'A flat monthly bank penalty', 'Cashback on groceries'], ans: 1, tip: 'Compounding is a snowball: early time in the market matters far more than chasing hot picks.' },
    { q: 'What does SIP stand for in investing?', opts: ['Single Instant Purchase', 'Systematic Investment Plan', 'Safe Insurance Policy', 'Savings Income Penalty'], ans: 1, tip: 'Investing a fixed amount regularly builds habit and averages out your purchase cost over time.' },
    { q: 'What is "Opportunity Cost"?', opts: ['The shipping fee on an order', 'Value of the best alternative you give up', 'Your yearly tax refund', 'Interest rate on a loan'], ans: 1, tip: 'Spending ₹50,000 today costs not just the cash, but also what it could have grown into if invested.' },
    { q: 'What is "Liquidity" of an asset?', opts: ['How shiny or physical it is', 'How fast it converts to cash without big loss', 'Its annual dividend yield', 'Its inflation rate'], ans: 1, tip: 'Savings accounts are highly liquid; property takes months to sell and is illiquid.' },
    { q: 'What is a Mutual Fund "Expense Ratio"?', opts: ['Your personal spending budget', 'Annual fee charged by the fund manager (%)', 'Government sales tax', 'Bonus paid to investors'], ans: 1, tip: 'Even a 1% higher annual fee can eat a surprisingly huge chunk of long-term compounding.' },
    { q: 'What is "Net Worth"?', opts: ['Your monthly salary', 'Total Assets minus Total Liabilities', 'Total cash in your wallet', 'Annual credit card spend'], ans: 1, tip: 'High income does not always equal high net worth—owning assets and limiting debt builds it.' },
    { q: 'What does the 50/30/20 rule suggest?', opts: ['50% Needs, 30% Wants, 20% Savings/Debt', '50% Crypto, 30% Gold, 20% Cash', '50% Shopping, 30% Bills, 20% Travel', '50% Taxes, 30% Rent, 20% Food'], ans: 0, tip: 'It is a flexible starter framework—adjust the ratios for your income, city, and goals.' },
    { q: 'What is "CAGR"?', opts: ['Cash Advance Growth Rate', 'Compound Annual Growth Rate', 'Credit Account General Ratio', 'Current Asset Gross Return'], ans: 1, tip: 'CAGR smooths bumpy yearly returns into one steady annual growth rate for easy comparison.' },
    { q: 'Why pay Credit Card "Total Due" instead of "Minimum Due"?', opts: ['Minimum due avoids interest', 'Minimum due leaves high-interest revolving debt', 'Banks prefer total due only on weekends', 'It gives zero reward points'], ans: 1, tip: 'Credit card APRs often run 30–42% yearly. Paying only the minimum keeps you trapped in interest.' },
  ];

  const SCENARIOS = [
    { kind: 'TRAP', icon: 'bi-exclamation-triangle-fill', color: '#DC2626', title: 'Urgent UPI Refund Link', text: 'An SMS claims your bank froze ₹12,500 and tells you to tap a shortened link and enter your UPI PIN to receive a refund.', choiceA: 'Scam / Trap', choiceB: 'Legit Move', ans: 0, lesson: 'You NEVER enter your UPI PIN to receive money. A PIN only authorizes money leaving your account.' },
    { kind: 'TRAP', icon: 'bi-bag-x-fill', color: '#D97706', title: '"No-Cost EMI" on a ₹60k Phone', text: 'You only have ₹15k saved, no emergency fund yet, and a flash sale offers a "0% EMI for 12 months" with a ₹1,999 processing fee.', choiceA: 'Debt Trap', choiceB: 'Smart Deal', ans: 0, lesson: 'Hidden fees + fixed monthly obligations without an emergency buffer reduce flexibility and invite debt.' },
    { kind: 'SMART', icon: 'bi-shield-check', color: '#16A34A', title: '48-Hour Cool-Off Rule', text: 'You spot sneakers on sale for ₹4,999. You add them to a wish list and wait 48 hours before deciding if they fit your monthly budget.', choiceA: 'Impulse Risk', choiceB: 'Smart Move', ans: 1, lesson: 'Delaying non-essential buys breaks FOMO marketing pressure and dramatically cuts regret purchases.' },
    { kind: 'TRAP', icon: 'bi-cash-coin', color: '#DC2626', title: '"Guaranteed 30% Monthly Returns"', text: 'A Telegram group invites you to invest ₹10,000 in a secret trading bot promising guaranteed 30% profit every single month.', choiceA: 'Scam / Trap', choiceB: 'Legit Move', ans: 0, lesson: 'Any "guaranteed" ultra-high return is a classic Ponzi or advance-fee scam. Higher return always carries risk.' },
    { kind: 'SMART', icon: 'bi-piggy-bank-fill', color: '#16A34A', title: 'Pay Yourself First', text: 'On payday, an automatic transfer moves 20% of your salary straight into a savings goal / index SIP before discretionary spending begins.', choiceA: 'Risky Habit', choiceB: 'Smart Move', ans: 1, lesson: 'Automating savings removes willpower friction—you spend what is left after saving, not vice versa.' },
    { kind: 'TRAP', icon: 'bi-credit-card-2-back-fill', color: '#D97706', title: 'Paying Only Minimum Card Due', text: 'Your card bill is ₹24,000. You pay the ₹1,200 minimum so you can spend the rest on a weekend trip.', choiceA: 'Debt Trap', choiceB: 'Smart Move', ans: 0, lesson: 'Carrying the remaining balance triggers steep compounding interest from day one on the full statement.' },
    { kind: 'SMART', icon: 'bi-check2-circle', color: '#16A34A', title: 'Quarterly Subscription Audit', text: 'You review recurring charges every 3 months and cancel two streaming apps you haven’t opened in 60 days.', choiceA: 'Waste of Time', choiceB: 'Smart Move', ans: 1, lesson: 'Small forgotten subscriptions quietly drain thousands every year—easy savings with zero sacrifice.' },
  ];

  const BADGES = [
    { id: 'first_play', icon: 'bi-joystick', label: 'First Play' },
    { id: 'quiz_master', icon: 'bi-lightning-charge-fill', label: 'Term Wizard (80%+)' },
    { id: 'streak_5', icon: 'bi-fire', label: '5x Streak' },
    { id: 'budget_hero', icon: 'bi-shield-fill-check', label: 'Budget Hero' },
    { id: 'scam_hunter', icon: 'bi-radar', label: 'Scam Hunter' },
    { id: 'freedom_runner', icon: 'bi-rocket-takeoff-fill', label: 'Freedom Runner' },
    { id: 'level_3', icon: 'bi-trophy-fill', label: 'Level 3 Pro' },
  ];

  const BUDGET_EVENTS = [
    { title: 'Unexpected Dentist Visit', desc: 'A sudden toothache costs ₹4,500 this month.', delta: -4500, type: 'danger', tip: 'An Emergency Buffer absorbs shocks without ruining your savings plan.' },
    { title: 'Weekend Freelance Gig', desc: 'A quick project pays you an extra ₹6,000!', delta: 6000, type: 'positive', tip: 'Split windfalls: save/invest most of it, enjoy a small guilt-free slice.' },
    { title: 'Friend’s Birthday Dinner', desc: 'You get invited to a celebratory dinner (₹2,200).', delta: -2200, type: 'warning', tip: 'Social joy matters! Just plan it inside your Wants budget.' },
    { title: 'Cashback & Electricity Rebate', desc: 'Smart bill timing saves you ₹1,800.', delta: 1800, type: 'positive', tip: 'Small recurring wins add up quietly across the year.' },
    { title: 'Phone Screen Repair', desc: 'Cracked screen! Repair costs ₹3,800.', delta: -3800, type: 'danger', tip: 'Having dedicated buffer cash prevents pulling out high-interest credit.' },
  ];

  function levelInfo(xp) {
    const level = Math.floor(xp / 200) + 1;
    const within = xp % 200;
    return { level, within, pct: Math.round((within / 200) * 100) };
  }

  async function awardXP(amount, extraBadges = []) {
    const a = C.state.arcade;
    a.xp += amount;
    a.gamesPlayed += 1;
    const unlocked = new Set(a.badges || []);
    unlocked.add('first_play');
    for (const b of extraBadges) unlocked.add(b);
    if (levelInfo(a.xp).level >= 3) unlocked.add('level_3');
    a.badges = [...unlocked];
    await C.persistArcade();
    refreshHeader();
  }

  function refreshHeader() {
    const a = C.state.arcade;
    const lvl = levelInfo(a.xp);
    if (C.$('arcadeXp')) C.$('arcadeXp').textContent = `${a.xp} XP`;
    if (C.$('arcadeLevel')) C.$('arcadeLevel').textContent = `Level ${lvl.level}`;
    if (C.$('arcadeStreak')) C.$('arcadeStreak').textContent = `${a.bestStreak}`;
    if (C.$('arcadePlayed')) C.$('arcadePlayed').textContent = `${a.gamesPlayed}`;
    if (C.$('arcadeLevelBar')) C.$('arcadeLevelBar').style.width = `${lvl.pct}%`;
    if (C.$('arcadeLevelMeta')) C.$('arcadeLevelMeta').textContent = `${lvl.within} / 200 XP to Level ${lvl.level + 1}`;
    const shelf = C.$('badgeShelf');
    if (shelf) {
      const set = new Set(a.badges || []);
      shelf.innerHTML = BADGES.map((b) => `
        <div class="arcade-badge ${set.has(b.id) ? 'unlocked' : ''}">
          <i class="bi ${b.icon}"></i><span>${C.esc(b.label)}</span>
        </div>`).join('');
    }
  }

  // ------------------------------------------------------------------
  // Game 1: Term Blitz (Quiz + Streak)
  // ------------------------------------------------------------------
  function renderTermBlitz(stage) {
    const pool = [...TERMS].sort(() => Math.random() - 0.5).slice(0, 6);
    let idx = 0;
    let score = 0;
    let streak = 0;

    function showQuestion() {
      if (idx >= pool.length) {
        const pct = Math.round((score / pool.length) * 100);
        const xp = score * 25 + (pct >= 80 ? 40 : 0);
        const badges = pct >= 80 ? ['quiz_master'] : [];
        if (streak >= 5) badges.push('streak_5');
        if (score > C.state.arcade.quizHigh) C.state.arcade.quizHigh = score;
        awardXP(xp, badges);
        if (pct >= 66) C.celebrate();
        stage.innerHTML = `
          <div class="empty-state" style="padding:30px 10px;">
            <div class="goal-icon" style="width:64px;height:64px;font-size:28px;background:var(--accent);color:var(--accent-ink);"><i class="bi bi-trophy-fill"></i></div>
            <h2>Round Complete! ${score} / ${pool.length} (${pct}%)</h2>
            <p>You earned <strong>+${xp} XP</strong>. Every answer builds sharper money instincts.</p>
            <button type="button" class="btn-primary" id="tbRestart"><i class="bi bi-arrow-repeat"></i> Play Another Round</button>
          </div>`;
        C.$('tbRestart').onclick = () => renderTermBlitz(stage);
        return;
      }

      const item = pool[idx];
      stage.innerHTML = `
        <div class="panel-head">
          <div>
            <span class="tag tag-accent">Question ${idx + 1} / ${pool.length}</span>
            <h2 style="font-size:20px;margin-top:8px;">${C.esc(item.q)}</h2>
          </div>
          <span class="tag"><i class="bi bi-fire"></i> Streak: ${streak}</span>
        </div>
        <div class="progress accent" style="margin-bottom:14px;"><i style="width:${(idx / pool.length) * 100}%"></i></div>
        <div class="quiz-grid">
          ${item.opts.map((opt, i) => `<button type="button" class="quiz-option" data-opt="${i}"><span class="tag">${String.fromCharCode(65 + i)}</span>${C.esc(opt)}</button>`).join('')}
        </div>
        <div id="tbFeedback"></div>`;

      stage.querySelectorAll('[data-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.dataset.opt);
          const ok = picked === item.ans;
          stage.querySelectorAll('[data-opt]').forEach((b, j) => {
            b.disabled = true;
            if (j === item.ans) b.classList.add('correct');
            else if (j === picked && !ok) b.classList.add('wrong');
          });
          if (ok) {
            score++;
            streak++;
            if (streak > C.state.arcade.bestStreak) C.state.arcade.bestStreak = streak;
          } else {
            streak = 0;
          }
          C.$('tbFeedback').innerHTML = `
            <div class="insight ${ok ? 'positive' : 'warning'}" style="margin-top:12px;">
              <div class="insight-icon">${ok ? '✓' : '★'}</div>
              <div>
                <strong>${ok ? 'Spot on!' : 'Lesson Unlocked!'}</strong>
                <p>${C.esc(item.tip)}</p>
              </div>
            </div>
            <div style="margin-top:12px;display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="tbNext">${idx + 1 === pool.length ? 'See Results' : 'Next Question →'}</button>
            </div>`;
          C.$('tbNext').onclick = () => { idx++; showQuestion(); };
        });
      });
    }
    showQuestion();
  }

  // ------------------------------------------------------------------
  // Game 2: Budget Hero (Interactive Paycheck Allocation Simulator)
  // ------------------------------------------------------------------
  function renderBudgetHero(stage) {
    const income = 50000;
    const minNeeds = 22000;
    const event = BUDGET_EVENTS[Math.floor(Math.random() * BUDGET_EVENTS.length)];

    stage.innerHTML = `
      <div class="panel-head">
        <div>
          <span class="tag tag-accent">Monthly Simulator</span>
          <h2 style="font-size:20px;margin-top:8px;">Allocate a ${C.money(income)} paycheck</h2>
          <p class="muted">Essentials cost at least ${C.money(minNeeds)}. Balance life happiness, savings, and an emergency shield—then survive a surprise event!</p>
        </div>
      </div>
      <div class="two-column" style="margin-bottom:0;">
        <div>
          <div class="slider-row">
            <div class="slider-row-head"><span><i class="bi bi-house-fill"></i> Needs (Rent, Food, Bills)</span><span id="bhNeedsV">${C.money(25000)}</span></div>
            <input id="bhNeeds" type="range" min="15000" max="40000" step="1000" value="25000">
          </div>
          <div class="slider-row">
            <div class="slider-row-head"><span><i class="bi bi-bag-heart-fill"></i> Wants (Fun, Dining, Shopping)</span><span id="bhWantsV">${C.money(12000)}</span></div>
            <input id="bhWants" type="range" min="0" max="25000" step="1000" value="12000">
          </div>
          <div class="slider-row">
            <div class="slider-row-head"><span><i class="bi bi-piggy-bank-fill"></i> Savings &amp; SIP</span><span id="bhSaveV">${C.money(8000)}</span></div>
            <input id="bhSave" type="range" min="0" max="25000" step="1000" value="8000">
          </div>
          <div class="slider-row">
            <div class="slider-row-head"><span><i class="bi bi-shield-fill-check"></i> Emergency Buffer</span><span id="bhBufV">${C.money(5000)}</span></div>
            <input id="bhBuf" type="range" min="0" max="15000" step="1000" value="5000">
          </div>
          <button type="button" class="btn-primary full" id="bhRun"><i class="bi bi-play-fill"></i> Run Month Simulation</button>
        </div>
        <div id="bhPreview" class="bento-card" style="background:var(--surface-2);"></div>
      </div>`;

    const calc = () => {
      const needs = Number(C.$('bhNeeds').value);
      const wants = Number(C.$('bhWants').value);
      const save = Number(C.$('bhSave').value);
      const buf = Number(C.$('bhBuf').value);
      const total = needs + wants + save + buf;
      const left = income - total;
      C.$('bhNeedsV').textContent = C.money(needs);
      C.$('bhWantsV').textContent = C.money(wants);
      C.$('bhSaveV').textContent = C.money(save);
      C.$('bhBufV').textContent = C.money(buf);

      const statusCls = left < 0 ? 'tag-danger' : left === 0 ? 'tag-success' : 'tag-warning';
      C.$('bhPreview').innerHTML = `
        <div class="panel-head" style="margin-bottom:10px;">
          <h3>Live Allocation</h3>
          <span class="tag ${statusCls}">${left < 0 ? `Over by ${C.money(-left)}` : `${C.money(left)} left`}</span>
        </div>
        <div class="stack">
          <div><div class="budget-line-head"><span>Allocated Total</span><b>${C.money(total)} / ${C.money(income)}</b></div><div class="progress ${left < 0 ? 'danger' : 'success'}"><i style="width:${Math.min(100, (total / income) * 100)}%"></i></div></div>
          <p class="muted"><strong>Rule check:</strong> Essentials ≥ ${C.money(minNeeds)} • Wants ideal ≤ 30% • Savings + Buffer ideal ≥ 20%.</p>
          <div id="bhOutcome"></div>
        </div>`;
      return { needs, wants, save, buf, left };
    };

    ['bhNeeds', 'bhWants', 'bhSave', 'bhBuf'].forEach((id) => C.$(id).addEventListener('input', calc));
    calc();

    C.$('bhRun').addEventListener('click', () => {
      const { needs, wants, save, buf, left } = calc();
      if (left < 0) return C.toast('Bring your total allocation within your paycheck first!');
      const afterBuf = buf + event.delta + left;
      const essentialsOk = needs >= minNeeds;
      const shockSurvived = afterBuf >= 0;
      const savingsPct = Math.round(((save + Math.max(0, buf)) / income) * 100);
      const happiness = Math.min(100, Math.round(45 + (wants / income) * 130 + (essentialsOk ? 15 : -25)));

      let score = 40;
      if (essentialsOk) score += 20;
      if (shockSurvived) score += 20;
      if (savingsPct >= 20) score += 20;

      const xp = score >= 80 ? 80 : 40;
      awardXP(xp, score >= 80 ? ['budget_hero'] : []);
      if (score >= 80) C.celebrate();
      C.$('bhOutcome').innerHTML = `
        <div class="insight ${event.type}" style="margin-top:8px;">
          <div class="insight-icon">!</div>
          <div><strong>Plot Twist: ${C.esc(event.title)}</strong><p>${C.esc(event.desc)} ${C.esc(event.tip)}</p></div>
        </div>
        <div class="goal-stats" style="margin:12px 0 0;">
          <div><span>Month Score</span><strong>${score} / 100 (+${xp} XP)</strong></div>
          <div><span>Happiness</span><strong>${happiness}%</strong></div>
          <div><span>Savings + Buffer</span><strong>${savingsPct}%</strong></div>
          <div><span>Post-Event Cash</span><strong class="${shockSurvived ? 'text-success' : 'text-danger'}">${C.money(afterBuf)}</strong></div>
        </div>
        <button type="button" class="btn-secondary btn-sm full" style="margin-top:10px;" id="bhRetry">Try Another Event</button>`;
      C.$('bhRetry').onclick = () => renderBudgetHero(stage);
    });
  }

  // ------------------------------------------------------------------
  // Game 3: Compound Quest (Time-Travel Wealth Visualizer)
  // ------------------------------------------------------------------
  function renderCompoundQuest(stage) {
    stage.innerHTML = `
      <div class="panel-head">
        <div>
          <span class="tag tag-accent">Time-Travel Simulator</span>
          <h2 style="font-size:20px;margin-top:8px;">Early Bird vs. Late Starter</h2>
          <p class="muted">Slide the controls to see why starting just 5 years earlier bends the entire wealth curve.</p>
        </div>
      </div>
      <div class="dashboard-grid" style="margin-bottom:0;">
        <div>
          <div class="slider-row">
            <div class="slider-row-head"><span>Monthly Investment (SIP)</span><span id="cqAmtV">${C.money(5000)}</span></div>
            <input id="cqAmt" type="range" min="1000" max="50000" step="1000" value="5000">
          </div>
          <div class="slider-row">
            <div class="slider-row-head"><span>Expected Annual Return</span><span id="cqRateV">10%</span></div>
            <input id="cqRate" type="range" min="4" max="16" step="0.5" value="10">
          </div>
          <div class="slider-row">
            <div class="slider-row-head"><span>Years Investing (Early Bird)</span><span id="cqYrsV">20 yrs</span></div>
            <input id="cqYrs" type="range" min="6" max="35" step="1" value="20">
          </div>
          <div class="goal-stats">
            <div><span>Early Bird Final</span><strong id="cqEarly" class="text-success">—</strong></div>
            <div><span>Starts 5 Yrs Later</span><strong id="cqLate">—</strong></div>
            <div><span>Total Invested</span><strong id="cqInv">—</strong></div>
            <div><span>Rule of 72 Doubling</span><strong id="cq72">—</strong></div>
          </div>
          <button type="button" class="btn-secondary btn-sm full" id="cqXpBtn"><i class="bi bi-stars"></i> Claim Explorer XP (+20 XP)</button>
        </div>
        <div>
          <div id="cqChart" class="chart-box tall"></div>
          <p id="cqInsight" class="muted" style="margin-top:8px;text-align:center;"></p>
        </div>
      </div>`;

    const calcSeries = (monthly, ratePct, years, startDelayYears) => {
      const r = ratePct / 100 / 12;
      let bal = 0;
      const pts = [0];
      for (let y = 1; y <= years; y++) {
        for (let m = 0; m < 12; m++) {
          if (y > startDelayYears) bal = (bal + monthly) * (1 + r);
        }
        pts.push(Math.round(bal));
      }
      return pts;
    };

    const draw = () => {
      const amt = Number(C.$('cqAmt').value);
      const rate = Number(C.$('cqRate').value);
      const yrs = Number(C.$('cqYrs').value);
      C.$('cqAmtV').textContent = C.money(amt);
      C.$('cqRateV').textContent = `${rate}%`;
      C.$('cqYrsV').textContent = `${yrs} yrs`;

      const labels = Array.from({ length: yrs + 1 }, (_, i) => `Y${i}`);
      const early = calcSeries(amt, rate, yrs, 0);
      const late = calcSeries(amt, rate, yrs, 5);
      const invested = amt * 12 * yrs;
      const diff = early[early.length - 1] - late[late.length - 1];

      C.$('cqEarly').textContent = C.money(early[early.length - 1]);
      C.$('cqLate').textContent = C.money(late[late.length - 1]);
      C.$('cqInv').textContent = C.money(invested);
      C.$('cq72').textContent = `${(72 / rate).toFixed(1)} yrs`;
      C.$('cqInsight').textContent = `Starting 5 years earlier adds ${C.money(diff)} in extra wealth!`;

      const pal = C.chartPalette();
      C.renderChart('cqChart', {
        chart: { type: 'area', height: 290 },
        series: [
          { name: 'Early Bird', data: early },
          { name: '5 Yrs Later', data: late },
        ],
        colors: [pal[0], pal[2]],
        stroke: { curve: 'smooth', width: 2.5 },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.28, opacityTo: 0.02 } },
        dataLabels: { enabled: false },
        xaxis: { categories: labels, tickAmount: 7 },
        yaxis: { labels: { formatter: (v) => C.money(v) } },
        tooltip: { y: { formatter: (v) => C.money(v) } },
      });
    };

    ['cqAmt', 'cqRate', 'cqYrs'].forEach((id) => C.$(id).addEventListener('input', draw));
    C.$('cqXpBtn').onclick = () => {
      awardXP(20);
      C.toast('+20 XP! Compounding lesson saved.');
      C.$('cqXpBtn').disabled = true;
    };
    draw();
  }

  // ------------------------------------------------------------------
  // Game 4: Scam & Impulse Detector
  // ------------------------------------------------------------------
  function renderScamDetector(stage) {
    const deck = [...SCENARIOS].sort(() => Math.random() - 0.5);
    let idx = 0;
    let hits = 0;

    function showCard() {
      if (idx >= deck.length) {
        const xp = hits * 20 + (hits === deck.length ? 35 : 0);
        awardXP(xp, hits >= deck.length - 1 ? ['scam_hunter'] : []);
        if (hits >= deck.length - 1) C.celebrate();
        stage.innerHTML = `
          <div class="empty-state" style="padding:30px 10px;">
            <div class="goal-icon" style="width:64px;height:64px;font-size:28px;background:var(--success-bg);color:var(--success);"><i class="bi bi-shield-fill-check"></i></div>
            <h2>Radar Check Complete: ${hits} / ${deck.length}</h2>
            <p>You spotted <strong>${hits}</strong> scenarios accurately and earned <strong>+${xp} XP</strong>.</p>
            <button type="button" class="btn-primary" id="sdAgain">Play Again</button>
          </div>`;
        C.$('sdAgain').onclick = () => renderScamDetector(stage);
        return;
      }

      const card = deck[idx];
      stage.innerHTML = `
        <div class="panel-head">
          <span class="tag tag-accent">Scenario ${idx + 1} / ${deck.length}</span>
          <span class="tag">Caught: ${hits}</span>
        </div>
        <div class="bento-card" style="background:var(--surface-2);max-width:640px;margin:10px auto 16px;text-align:center;padding:28px;">
          <div class="goal-icon" style="margin:0 auto 14px;width:54px;height:54px;font-size:24px;background:${card.color}1a;color:${card.color};">
            <i class="bi ${card.icon}"></i>
          </div>
          <h2 style="font-size:21px;margin-bottom:8px;">${C.esc(card.title)}</h2>
          <p style="font-size:14px;color:var(--muted);margin:0 auto;max-width:50ch;">${C.esc(card.text)}</p>
        </div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;" id="sdBtns">
          <button type="button" class="btn-danger" data-sd="0" style="min-width:170px;height:44px;"><i class="bi bi-shield-exclamation"></i> ${C.esc(card.choiceA)}</button>
          <button type="button" class="btn-primary" data-sd="1" style="min-width:170px;height:44px;"><i class="bi bi-check-circle"></i> ${C.esc(card.choiceB)}</button>
        </div>
        <div id="sdResult"></div>`;

      stage.querySelectorAll('[data-sd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ok = Number(btn.dataset.sd) === card.ans;
          if (ok) hits++;
          stage.querySelectorAll('[data-sd]').forEach((b) => { b.disabled = true; });
          C.$('sdResult').innerHTML = `
            <div class="insight ${ok ? 'positive' : 'warning'}" style="max-width:640px;margin:16px auto 0;">
              <div class="insight-icon">${ok ? '✓' : '★'}</div>
              <div><strong>${ok ? 'Good catch!' : 'Plot Twist — Lesson Learned!'}</strong><p>${C.esc(card.lesson)}</p></div>
            </div>
            <div style="text-align:center;margin-top:12px;">
              <button type="button" class="btn-primary" id="sdNext">${idx + 1 === deck.length ? 'Finish Round' : 'Next Scenario →'}</button>
            </div>`;
          C.$('sdNext').onclick = () => { idx++; showCard(); };
        });
      });
    }
    showCard();
  }

  // ------------------------------------------------------------------
  // Game 5 (Flagship): Wealth Run — Financial Freedom Edition
  // Inspired by "The Money Game" 6-level wealth-freedom concept.
  // Teaches Active vs Passive vs Portfolio, 4 Leverages, Shield & Armor
  // defence against shocks, Sirens parry, and Safe Withdrawal Rate math.
  // ------------------------------------------------------------------
  function renderWealthRun(stage) {
    const SIRENS = [
      { title: 'Luxury Flex Car EMI', text: 'Upgrade your ride for status (+₹12,000/mo lifestyle creep if you give in).', expenseBump: 12000, cashBonus: 0, tip: 'Lifestyle inflation quietly multiplies your F-U Money target by 25×–40×!' },
      { title: 'FOMO Hot-Tip Trading Group', text: 'Bet ₹40,000 on an unverified tip?', expenseBump: 0, cashRisk: 40000, tip: 'Discipline (Thought Sword) protects compounding from emotional speculation.' },
      { title: 'Flash Sale Impulse Cart', text: 'Spend ₹15,000 right now on gadgets you weren’t planning to buy.', expenseBump: 0, cashRisk: 15000, tip: 'Wait 48 hours before non-essential purchases so impulse cools off.' },
      { title: 'Status Upgrade Apartment', text: 'Bigger apartment adds +₹10,000/mo permanently to your living cost.', expenseBump: 10000, cashBonus: 0, tip: 'A ₹10k/mo jump adds ₹30L–₹48L to your required financial-freedom corpus!' },
    ];

    const BOSSES = [
      { id: 'medical', name: 'ICU / Medical Boss', icon: '🏥', rawDmg: 180000, lesson: 'Health Insurance (Helmet) slashed hospital damage by 80%!', gear: 'healthHelmet' },
      { id: 'layoff', name: 'Layoff / Income Shock Boss', icon: '⚡', rawDmg: 120000, lesson: '6-Month Emergency Shield absorbed the shock so you never broke your SIPs!', gear: 'shield' },
      { id: 'inflation', name: 'Inflation Spike Boss', icon: '🔥', rawDmg: 65000, lesson: 'Portfolio equity & Leverage pipelines outpace rising everyday prices.', gear: 'termArmor' },
      { id: 'theft', name: 'Unexpected Repair / Loss', icon: '🛠️', rawDmg: 55000, lesson: 'Liquid buffer cash kept unexpected chaos from turning into debt.', gear: 'shield' },
    ];

    let setupDone = false;
    let game = null;

    function initGame(monthlyExp, swrPct) {
      const annualExp = monthlyExp * 12;
      const multiplier = Math.round((100 / swrPct) * 10) / 10;
      game = {
        month: 1,
        monthlyExp,
        swrPct,
        multiplier,
        targetCorpus: annualExp * multiplier,
        cash: Math.round(monthlyExp * 1.2),
        activeIncome: Math.round(monthlyExp * 1.15),
        codeLvl: 0,
        mediaLvl: 0,
        laborLvl: 0,
        corpus: 0,
        shield: false,
        healthHelmet: false,
        termArmor: false,
        disciplinePts: 0,
        peace: 80,
        activeSiren: null,
        lastBoss: null,
        log: 'Level 1: Tap "Work Shift" on the active wheel, then build Leverage pipelines & Defence gear!',
        won: false,
        lost: false,
      };
      setupDone = true;
      render();
    }

    function passiveMonthly() {
      return (game.codeLvl * 18000) + (game.mediaLvl * 12000) + (game.laborLvl * 24000);
    }

    function portfolioMonthly() {
      return Math.round((game.corpus * (game.swrPct / 100)) / 12);
    }

    function totalCashFlow() {
      return game.activeIncome + passiveMonthly() + portfolioMonthly();
    }

    function runwayMonths() {
      return game.monthlyExp > 0 ? Math.max(0, game.cash / game.monthlyExp) : 0;
    }

    function autonomyPct() {
      const byIncome = ((passiveMonthly() + portfolioMonthly()) / Math.max(1, game.monthlyExp)) * 100;
      const byCorpus = (game.corpus / Math.max(1, game.targetCorpus)) * 100;
      return Math.min(100, Math.round(Math.max(byIncome, byCorpus)));
    }

    function triggerBoss() {
      const boss = BOSSES[Math.floor(Math.random() * BOSSES.length)];
      let dmg = boss.rawDmg;
      let blockedMsg = '';
      if (boss.gear === 'healthHelmet' && game.healthHelmet) {
        dmg = Math.round(dmg * 0.2);
        blockedMsg = `BLOCKED by Health Helmet! Paid only ${C.money(dmg)}. ${boss.lesson}`;
      } else if (boss.gear === 'shield' && game.shield) {
        dmg = Math.round(dmg * 0.25);
        blockedMsg = `ABSORBED by Emergency Shield! Impact cut to ${C.money(dmg)}. ${boss.lesson}`;
      } else if (boss.gear === 'termArmor' && game.termArmor) {
        dmg = Math.round(dmg * 0.4);
        blockedMsg = `SOFTENED by Term Armor! Impact cut to ${C.money(dmg)}. ${boss.lesson}`;
      } else {
        blockedMsg = `HIT HARD! Lost ${C.money(dmg)} — equip Shield / Helmet / Armor to defend next time!`;
      }
      game.cash -= dmg;
      game.lastBoss = { name: boss.name, icon: boss.icon, msg: blockedMsg, defended: dmg < boss.rawDmg * 0.5 };
      game.log = `${boss.icon} ${boss.name}: ${blockedMsg}`;
      if (game.cash < -game.monthlyExp * 4) {
        game.cash = Math.round(game.monthlyExp * 0.5);
        game.peace = Math.max(15, game.peace - 20);
        game.log += ' Emergency reset (debt bailout lesson): never skip your buffer & insurance!';
      }
    }

    function advanceMonth(extraActive = 0) {
      if (game.won) return;
      game.month += 1;
      const net = (totalCashFlow() + extraActive) - game.monthlyExp;
      game.cash += net;
      // Portfolio grows ~0.85%/mo (~10.7% annual compounding simulation!)
      game.corpus = Math.round(game.corpus * 1.0085);
      // Recompute target if lifestyle changed
      game.targetCorpus = game.monthlyExp * 12 * game.multiplier;

      if (autonomyPct() >= 100) {
        game.won = true;
        awardXP(180, ['freedom_runner']);
        C.celebrate();
        render();
        return;
      }

      // Sirens popup every ~3 months, Boss wave every ~4 months
      if (!game.activeSiren && game.month % 3 === 0) {
        game.activeSiren = SIRENS[Math.floor(Math.random() * SIRENS.length)];
      } else if (game.month % 4 === 0) {
        triggerBoss();
      } else {
        game.lastBoss = null;
        game.log = `Month ${game.month}: Net flow ${net >= 0 ? '+' : ''}${C.money(net)}. Portfolio compounded +0.85% to ${C.money(game.corpus)}.`;
      }
      render(true);
    }

    function renderSetup() {
      const defExp = 50000;
      stage.innerHTML = `
        <div class="panel-head">
          <div>
            <span class="tag tag-accent"><i class="bi bi-controller"></i> Flagship Game • Inspired by "The Money Game"</span>
            <h2 style="font-size:22px;margin-top:8px;">Wealth Run: Financial Freedom Edition</h2>
            <p class="muted" style="max-width:64ch;">Start on the Active Income wheel, build <strong>Code / Media / Labor / Capital</strong> leverage, equip your <strong>Emergency Shield + Insurance Armor</strong> against Boss Waves, parry <strong>Siren</strong> traps, and hit <strong>100% Autonomy</strong>!</p>
          </div>
        </div>
        <div class="two-column" style="margin-bottom:0;align-items:start;">
          <div class="wr-card">
            <h4><i class="bi bi-sliders"></i> Configure Your Run</h4>
            <div class="slider-row">
              <div class="slider-row-head"><span>Monthly Lifestyle Expenses</span><span id="wrExpVal">${C.money(defExp)}</span></div>
              <input id="wrExpInput" type="range" min="20000" max="150000" step="5000" value="${defExp}">
            </div>
            <label class="field">Safe Withdrawal Rate (SWR Difficulty)
              <select id="wrSwrSelect">
                <option value="4">4% SWR — 25× annual (Classic US Rule)</option>
                <option value="3">3% SWR — 33× annual (Inflation Buffer)</option>
                <option value="2.5" selected>2.5% SWR — 40× annual (Conservative India-Ready)</option>
              </select>
            </label>
            <div class="goal-stats" style="margin-bottom:14px;">
              <div><span>Your Freedom Target</span><strong id="wrTargetPreview" class="text-success">—</strong></div>
              <div><span>Run Goal</span><strong>100% Autonomy</strong></div>
            </div>
            <button type="button" class="btn-accent full" id="wrStartBtn"><i class="bi bi-play-fill"></i> Start Wealth Run</button>
          </div>
          <div class="wr-card">
            <h4><i class="bi bi-info-circle"></i> The 3 Meters You Master</h4>
            <div class="stack" style="gap:10px;">
              <div class="insight info" style="padding:10px;"><div class="insight-icon">1</div><div><strong>Cash Flow</strong><p>Active work + Passive Leverage (Code/Media/Labor) + Portfolio income.</p></div></div>
              <div class="insight positive" style="padding:10px;"><div class="insight-icon">2</div><div><strong>Runway</strong><p>Months you survive shocks without panic-selling investments.</p></div></div>
              <div class="insight warning" style="padding:10px;"><div class="insight-icon">3</div><div><strong>Autonomy (SWR %)</strong><p>Progress toward never needing to work for money again.</p></div></div>
            </div>
          </div>
        </div>`;

      const syncPreview = () => {
        const e = Number(C.$('wrExpInput').value);
        const s = Number(C.$('wrSwrSelect').value);
        C.$('wrExpVal').textContent = C.money(e);
        C.$('wrTargetPreview').textContent = C.money(e * 12 * (100 / s));
      };
      C.$('wrExpInput').addEventListener('input', syncPreview);
      C.$('wrSwrSelect').addEventListener('change', syncPreview);
      syncPreview();
      C.$('wrStartBtn').addEventListener('click', () => {
        initGame(Number(C.$('wrExpInput').value), Number(C.$('wrSwrSelect').value));
      });
    }

    function render(shake = false) {
      if (!setupDone || !game) return renderSetup();

      if (game.won) {
        stage.innerHTML = `
          <div class="empty-state" style="padding:32px 12px;">
            <div class="goal-icon" style="width:72px;height:72px;font-size:32px;background:var(--accent);color:var(--accent-ink);"><i class="bi bi-trophy-fill"></i></div>
            <h2>FINANCIAL AUTONOMY ACHIEVED! 🎉</h2>
            <p>You reached <strong>100% Autonomy</strong> in <strong>${game.month} simulated months</strong> using the <strong>${game.swrPct}% SWR (${game.multiplier}×)</strong> rule and earned <strong>+180 XP + Freedom Runner Badge!</strong></p>
            <div class="goal-stats" style="max-width:560px;width:100%;margin:16px auto;">
              <div><span>Passive Cash Flow</span><strong class="text-success">${C.money(passiveMonthly() + portfolioMonthly())}/mo</strong></div>
              <div><span>Portfolio Corpus</span><strong>${C.money(game.corpus)}</strong></div>
              <div><span>Lifestyle Cost</span><strong>${C.money(game.monthlyExp)}/mo</strong></div>
              <div><span>Sirens Parried</span><strong>${game.disciplinePts}</strong></div>
            </div>
            <p class="muted" style="max-width:56ch;margin-bottom:14px;">Remember Level 6: Money is a tool, not the scoreboard. Balance freedom, joy, and peace of mind.</p>
            <button type="button" class="btn-primary" id="wrReplay"><i class="bi bi-arrow-repeat"></i> Play Again</button>
          </div>`;
        C.$('wrReplay').onclick = () => renderSetup();
        return;
      }

      const passive = passiveMonthly();
      const portInc = portfolioMonthly();
      const totalCF = totalCashFlow();
      const runway = runwayMonths();
      const auto = autonomyPct();

      const costs = {
        code: 60000 + game.codeLvl * 35000,
        media: 45000 + game.mediaLvl * 28000,
        labor: 95000 + game.laborLvl * 50000,
        invest: 100000,
        shield: Math.round(game.monthlyExp * 3),
        helmet: 25000,
        armor: 20000,
      };

      stage.innerHTML = `
        <div class="wr-hud">
          <div class="wr-meter">
            <div class="wr-meter-head"><span>1. Cash Flow</span><span>Month ${game.month}</span></div>
            <strong>${C.money(totalCF)}<small style="font-size:11px;color:var(--muted);">/mo</small></strong>
            <div class="progress success" style="margin-top:6px;"><i style="width:${Math.min(100, (totalCF / (game.monthlyExp * 3)) * 100)}%"></i></div>
          </div>
          <div class="wr-meter">
            <div class="wr-meter-head"><span>2. Runway</span><span>${runway.toFixed(1)} mo</span></div>
            <strong>${C.money(game.cash)}</strong>
            <div class="progress ${runway < 3 ? 'danger' : runway < 6 ? 'warning' : 'success'}" style="margin-top:6px;"><i style="width:${Math.min(100, (runway / 12) * 100)}%"></i></div>
          </div>
          <div class="wr-meter">
            <div class="wr-meter-head"><span>3. Autonomy (${game.swrPct}% SWR)</span><span>${auto}%</span></div>
            <strong>${C.money(game.corpus)} <small style="font-size:11px;color:var(--muted);">/ ${C.money(game.targetCorpus)}</small></strong>
            <div class="progress accent" style="margin-top:6px;"><i style="width:${auto}%"></i></div>
          </div>
        </div>

        <div class="wr-scene ${shake && game.lastBoss && !game.lastBoss.defended ? 'shake' : ''}">
          <div class="wr-track">
            <div class="wr-avatar">
              <div class="wr-sprite ${shake ? 'hop' : ''}">${auto >= 70 ? '🚀' : (passive > 0 ? '⚡' : '🏃')}</div>
              <div>
                <div style="font-size:12px;color:#B4F105;font-weight:800;letter-spacing:0.06em;">
                  ${auto >= 70 ? 'STAGE 4 · FREEDOM RUN' : (game.corpus > 0 ? 'STAGE 3 · COMPOUNDING' : (passive > 0 ? 'STAGE 2 · LEVERAGE PIPES' : 'STAGE 1 · ACTIVE WHEEL'))}
                </div>
                <div style="font-size:13px;color:rgba(255,255,255,0.88);">
                  Active: <b>${C.money(game.activeIncome)}</b> · Passive: <b>${C.money(passive)}</b> · Portfolio: <b>${C.money(portInc)}</b>
                </div>
                <div class="wr-gear-row">
                  <span class="wr-gear-pill ${game.shield ? 'on' : ''}">🛡 Shield</span>
                  <span class="wr-gear-pill ${game.healthHelmet ? 'on' : ''}">⛑ Helmet</span>
                  <span class="wr-gear-pill ${game.termArmor ? 'on' : ''}">🦺 Armor</span>
                  <span class="wr-gear-pill ${game.disciplinePts > 0 ? 'on' : ''}">⚔ Sword (${game.disciplinePts})</span>
                </div>
              </div>
            </div>
            ${game.lastBoss ? `
              <div class="wr-boss-box ${game.lastBoss.defended ? 'good' : ''}">
                <strong>${game.lastBoss.icon} ${C.esc(game.lastBoss.name)}</strong>
                <small>${C.esc(game.lastBoss.msg)}</small>
              </div>` : `
              <div class="wr-boss-box good">
                <strong>Clear Skies · Peace ${game.peace}%</strong>
                <small>Expenses: ${C.money(game.monthlyExp)}/mo · Keep investing surplus!</small>
              </div>`}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;position:relative;z-index:2;margin-top:12px;margin-bottom:10px;">
            <button type="button" class="btn-accent btn-sm" id="wrWorkBtn"><i class="bi bi-briefcase-fill"></i> Work Shift (+${C.money(Math.round(game.monthlyExp * 0.55))} &amp; +1 Mo)</button>
            <button type="button" class="btn-secondary btn-sm" id="wrNextMoBtn" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.25);">Next Month →</button>
            <button type="button" class="btn-secondary btn-sm" id="wrResetBtn" style="margin-left:auto;background:transparent;color:rgba(255,255,255,0.7);border-color:rgba(255,255,255,0.2);">Restart</button>
          </div>
        </div>

        ${game.activeSiren ? `
          <div class="wr-siren-banner">
            <div>
              <strong style="color:var(--text);">⚔ Psychological Siren: ${C.esc(game.activeSiren.title)}</strong>
              <p class="muted" style="margin:2px 0 0;">${C.esc(game.activeSiren.text)}</p>
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn-primary btn-sm" id="wrResist">⚔ Resist (Thought Sword)</button>
              <button type="button" class="btn-danger btn-sm" id="wrGiveIn">Give In</button>
            </div>
          </div>` : ''}

        <div class="wr-grid">
          <div class="wr-card">
            <h4><i class="bi bi-diagram-3-fill"></i> 4 Leverages (Build Passive &amp; Portfolio)</h4>
            <div class="wr-btn-grid">
              <button type="button" class="wr-upgrade-btn" data-wr-buy="code" ${game.cash < costs.code ? 'disabled' : ''}>
                <div><strong>💻 Code Pipeline (Lv.${game.codeLvl})</strong><small>+${C.money(18000)}/mo passive income</small></div>
                <span class="tag tag-accent">${C.money(costs.code)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="media" ${game.cash < costs.media ? 'disabled' : ''}>
                <div><strong>🎥 Media Engine (Lv.${game.mediaLvl})</strong><small>+${C.money(12000)}/mo passive income</small></div>
                <span class="tag tag-accent">${C.money(costs.media)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="labor" ${game.cash < costs.labor ? 'disabled' : ''}>
                <div><strong>👥 Labor / Team (Lv.${game.laborLvl})</strong><small>+${C.money(24000)}/mo passive income</small></div>
                <span class="tag tag-accent">${C.money(costs.labor)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="invest" ${game.cash < costs.invest ? 'disabled' : ''}>
                <div><strong>📈 Capital (Index SIP)</strong><small>Adds ${C.money(costs.invest)} to compounding corpus</small></div>
                <span class="tag tag-success">${C.money(costs.invest)}</span>
              </button>
            </div>
          </div>

          <div class="wr-card">
            <h4><i class="bi bi-shield-fill-check"></i> Defence Gear (Block Boss Shocks)</h4>
            <div class="wr-btn-grid">
              <button type="button" class="wr-upgrade-btn" data-wr-buy="shield" ${game.shield || game.cash < costs.shield ? 'disabled' : ''}>
                <div><strong>🛡 Emergency Shield</strong><small>Cuts Layoff &amp; Repair shocks by 75%</small></div>
                <span class="tag ${game.shield ? 'tag-success' : ''}">${game.shield ? 'Equipped' : C.money(costs.shield)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="helmet" ${game.healthHelmet || game.cash < costs.helmet ? 'disabled' : ''}>
                <div><strong>⛑ Health Insurance Helmet</strong><small>Slashes ICU / Medical Boss dmg by 80%</small></div>
                <span class="tag ${game.healthHelmet ? 'tag-success' : ''}">${game.healthHelmet ? 'Equipped' : C.money(costs.helmet)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="armor" ${game.termArmor || game.cash < costs.armor ? 'disabled' : ''}>
                <div><strong>🦺 Term Life Armor</strong><small>Softens Inflation &amp; family risk by 60%</small></div>
                <span class="tag ${game.termArmor ? 'tag-success' : ''}">${game.termArmor ? 'Equipped' : C.money(costs.armor)}</span>
              </button>
              <button type="button" class="wr-upgrade-btn" data-wr-buy="investAll" ${game.cash < 20000 ? 'disabled' : ''}>
                <div><strong>⚡ Auto-Invest 50% of Cash</strong><small>Fast-track compounding while keeping buffer</small></div>
                <span class="tag tag-success">${C.money(Math.round(game.cash * 0.5))}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="wr-log">${C.esc(game.log)}</div>`;

      C.$('wrWorkBtn').onclick = () => advanceMonth(Math.round(game.monthlyExp * 0.55));
      C.$('wrNextMoBtn').onclick = () => advanceMonth(0);
      C.$('wrResetBtn').onclick = () => renderSetup();

      if (game.activeSiren) {
        C.$('wrResist').onclick = () => {
          const tip = game.activeSiren.tip;
          game.disciplinePts += 1;
          game.peace = Math.min(100, game.peace + 4);
          game.activeSiren = null;
          game.log = `⚔ Parried with Thought Sword! ${tip}`;
          render();
        };
        C.$('wrGiveIn').onclick = () => {
          const s = game.activeSiren;
          if (s.expenseBump) game.monthlyExp += s.expenseBump;
          if (s.cashRisk) game.cash -= s.cashRisk;
          game.peace = Math.min(100, game.peace + 6);
          game.targetCorpus = game.monthlyExp * 12 * game.multiplier;
          game.activeSiren = null;
          game.log = `Gave in to ${s.title}! ${s.tip}`;
          render();
        };
      }

      stage.querySelectorAll('[data-wr-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.wrBuy;
          if (k === 'code' && game.cash >= costs.code) { game.cash -= costs.code; game.codeLvl += 1; game.log = '💻 Code pipeline upgraded! +₹18,000/mo passive income.'; }
          else if (k === 'media' && game.cash >= costs.media) { game.cash -= costs.media; game.mediaLvl += 1; game.log = '🎥 Media engine upgraded! +₹12,000/mo passive income.'; }
          else if (k === 'labor' && game.cash >= costs.labor) { game.cash -= costs.labor; game.laborLvl += 1; game.log = '👥 Team/Labor leverage upgraded! +₹24,000/mo passive income.'; }
          else if (k === 'invest' && game.cash >= costs.invest) { game.cash -= costs.invest; game.corpus += costs.invest; game.log = `📈 Invested ${C.money(costs.invest)} into Index Corpus! Compounding accelerating.`; }
          else if (k === 'investAll' && game.cash >= 20000) { const amt = Math.round(game.cash * 0.5); game.cash -= amt; game.corpus += amt; game.log = `⚡ Auto-invested ${C.money(amt)} while keeping cash buffer!`; }
          else if (k === 'shield' && game.cash >= costs.shield) { game.cash -= costs.shield; game.shield = true; game.log = '🛡 Emergency Shield equipped! Shocks cut by 75%.'; }
          else if (k === 'helmet' && game.cash >= costs.helmet) { game.cash -= costs.helmet; game.healthHelmet = true; game.log = '⛑ Health Insurance Helmet equipped! Medical Boss cut by 80%.'; }
          else if (k === 'armor' && game.cash >= costs.armor) { game.cash -= costs.armor; game.termArmor = true; game.log = '🦺 Term Armor equipped!'; }
          if (autonomyPct() >= 100) {
            game.won = true;
            awardXP(180, ['freedom_runner']);
            C.celebrate();
          }
          render();
        });
      });
    }

    renderSetup();
  }

  function init() {
    refreshHeader();
    const stage = C.$('arcadeStage');
    const tiles = document.querySelectorAll('[data-game]');
    const launch = (id) => {
      tiles.forEach((t) => t.classList.toggle('active', t.dataset.game === id));
      if (id === 'wealth') renderWealthRun(stage);
      else if (id === 'terms') renderTermBlitz(stage);
      else if (id === 'budget') renderBudgetHero(stage);
      else if (id === 'compound') renderCompoundQuest(stage);
      else if (id === 'scam') renderScamDetector(stage);
    };
    tiles.forEach((t) => t.addEventListener('click', () => launch(t.dataset.game)));
    launch('wealth');
  }

  return { init };
})();
