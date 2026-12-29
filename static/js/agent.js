/* =========================================================================
   KOSHLY V12 — True Agentic Assistant Engine
   Actually EXECUTES user commands on IndexedDB instead of repeating snapshots!
   Supports: add expenses/income, set/auto-tune budgets, create goals,
   log IOUs, explain finance terms clearly, and honest empty-state guidance.
   ========================================================================= */
window.EA_AGENT = (() => {
  const C = window.EA_CORE;

  const GLOSSARY = {
    swr: 'Safe Withdrawal Rate (SWR): The % of your investments you can withdraw yearly without running out of money (e.g. 4% = 25× annual spend; 2.5% = 40× for extra inflation safety).',
    runway: 'Runway: How many months you could pay essential bills using only your emergency cash if income suddenly stopped.',
    velocity: 'Spending Velocity: Your average money spent per day during the selected period.',
    'cost basis': 'Cost Basis: The original total amount you paid when buying an asset (used to calculate profit or loss).',
    'unrealized p&l': 'Unrealized P&L: Paper profit or loss on investments you still hold (before selling).',
    cagr: 'CAGR (Compound Annual Growth Rate): Your smoothed average yearly return percentage over time.',
    sip: 'SIP (Systematic Investment Plan): Investing a fixed amount automatically every month (e.g. into a mutual fund or index ETF).',
    'rule of 72': 'Rule of 72: Divide 72 by your yearly return % to estimate how many years it takes for your money to double.',
    inflation: 'Inflation: General rise in prices over time, meaning the same ₹100 buys less next year.',
    'emergency fund': 'Emergency Fund: 3–6 months of must-pay expenses parked in safe, instant-access cash or FD.',
    'zero-knowledge': 'Zero-Knowledge Encryption: Your data is locked with your password inside your browser BEFORE upload. Even the server sees only unreadable gibberish.',
    'aes-256-gcm': 'AES-256-GCM: Bank/military-grade authenticated encryption used to lock your .eavault backups and saved credentials.',
    pbkdf2: 'PBKDF2: Turns your readable password into a strong encryption key using 210,000 rounds so guessing attacks are painfully slow.',
    liquidity: 'Liquidity: How quickly you can turn something into usable cash without losing value (cash is high; property is low).',
    diversification: 'Diversification: Spreading money across different types of assets so one drop does not sink everything.',
  };

  function cleanAmount(raw) {
    const val = parseFloat(String(raw || '').replace(/,/g, ''));
    return Number.isFinite(val) && val > 0 ? val : null;
  }

  function prettyDesc(str) {
    return String(str || '').replace(/^(for|on|at|to|from|in)\s+/i, '').replace(/\s+/g, ' ').trim();
  }

  async function execute(rawInput) {
    if (!C.state.loaded) await C.loadState();
    const text = String(rawInput || '').trim();
    const lower = text.toLowerCase();
    const today = C.todayISO();

    // 1. ACTION: Add / Log Expense or Income (e.g., "add 1000 rupees spent on gta6", "spent 450 on swiggy", "got 50000 salary")
    const addExpenseMatch = text.match(/^(?:add|log|record|put|i\s+)?\s*(?:spent|paid|bought|expense|cost)?\s*(?:rs\.?|inr|₹|\$|€|£)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:rs\.?|rupees?|inr|dollars?|usd|eur|gbp|bucks)?\s*(?:spent|paid|bought)?\s*(?:on|for|at|to)?\s*(.+)$/i);
    const addIncomeMatch = text.match(/^(?:add|log|record|i\s+)?\s*(?:got|received|earned|income|salary|credited)\s*(?:rs\.?|inr|₹|\$|€|£)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:rs\.?|rupees?|inr|dollars?|usd)?\s*(?:from|for|as)?\s*(.*)$/i);
    const explicitIncome = /\b(got|received|earned|salary|credited|income|bonus|refund)\b/i.test(lower);
    const explicitExpense = /\b(add|log|record|spent|paid|bought|purchase|expense|cost)\b/i.test(lower);

    if (explicitIncome && addIncomeMatch) {
      const amt = cleanAmount(addIncomeMatch[1]);
      if (amt) {
        const desc = prettyDesc(addIncomeMatch[2]) || 'Income';
        const nowISO = new Date().toISOString();
        const tx = {
          id: C.uid(), type: 'income', amount: amt, description: desc,
          category: 'Other', date: today, merchant: '', paymentMethod: 'Bank transfer',
          notes: 'Added via Ask Koshly', recurring: /salary/i.test(desc),
          createdAt: nowISO, updatedAt: nowISO,
        };
        await C.idbPut(C.STORES.tx, tx);
        C.state.transactions.push(tx);
        return `Done! Added income:\n• +${C.money(amt)} — "${desc}" (${today})\n\nYour ledger now has ${C.state.transactions.length} record(s). Refresh or open Transactions to inspect it!`;
      }
    }

    if (explicitExpense && addExpenseMatch && !/\b(budget|goal|limit|owe)\b/i.test(lower)) {
      const amt = cleanAmount(addExpenseMatch[1]);
      const desc = prettyDesc(addExpenseMatch[2]);
      if (amt && desc) {
        const cat = C.categorizeLocal(desc);
        const merch = C.inferMerchantLocal(desc);
        const nowISO = new Date().toISOString();
        const tx = {
          id: C.uid(), type: 'expense', amount: amt, description: desc,
          category: cat, date: today, merchant: merch, paymentMethod: 'UPI',
          notes: 'Added via Ask Koshly', recurring: false,
          createdAt: nowISO, updatedAt: nowISO,
        };
        await C.idbPut(C.STORES.tx, tx);
        C.state.transactions.push(tx);
        return `Logged! Here's what I saved to your ledger:\n• −${C.money(amt)} — "${desc}"\n• Category: ${cat}${merch ? ` (${merch})` : ''}\n• Date: ${today}\n\nWrong category? Reply like "set ${desc} category to Shopping" or edit it on /transactions.`;
      }
    }

    // 2. ACTION: Set specific category budget ("set food budget to 6000")
    const singleBudget = text.match(/set\s+([a-z]+)\s+budget\s+(?:to|as|=)?\s*(?:rs\.?|₹|\$|€|£)?\s*([0-9][0-9,]*)/i);
    if (singleBudget) {
      const catName = C.CATEGORIES.find((c) => c.toLowerCase() === singleBudget[1].toLowerCase());
      const amt = cleanAmount(singleBudget[2]);
      if (catName && amt) {
        C.state.budgets[catName] = amt;
        await C.persistBudgets();
        return `Updated! Your monthly ${catName} budget is now ${C.money(amt)}.`;
      }
    }

    // 3. ACTION: Auto-set budget according to salary & spending!
    if (/budget/.test(lower) && /(salary|income|auto|according|suggest|set|plan|make|create)/.test(lower)) {
      const numMatch = text.match(/(?:rs\.?|inr|₹|\$|€|£)?\s*([0-9][0-9,]{3,})/);
      const monthStart = `${today.slice(0, 7)}-01`;
      const month = await C.analyze({ startDate: monthStart, endDate: today });
      const salary = (numMatch && cleanAmount(numMatch[1])) || month.income_total || 0;

      if (salary <= 0) {
        return `I don't see any salary/income logged yet, so I don't want to guess!\n\nJust tell me your monthly income like:\n• "set budget for 60000 salary"\nor log your paycheck first:\n• "received 60000 salary"`;
      }

      // Smart 50/30/20 allocation blended with actual spending where available
      const needsPool = salary * 0.50;
      const wantsPool = salary * 0.30;
      const plan = {
        Bills: Math.round((needsPool * 0.52) / 500) * 500,
        Food: Math.round((needsPool * 0.28) / 500) * 500,
        Travel: Math.round((needsPool * 0.12) / 500) * 500,
        Health: Math.round((needsPool * 0.08) / 500) * 500,
        Shopping: Math.round((wantsPool * 0.45) / 500) * 500,
        Entertainment: Math.round((wantsPool * 0.25) / 500) * 500,
        Education: Math.round((wantsPool * 0.15) / 500) * 500,
        Other: Math.round((wantsPool * 0.15) / 500) * 500,
      };
      C.state.budgets = { ...C.state.budgets, ...plan };
      await C.persistBudgets();
      const totalLim = Object.values(plan).reduce((s, v) => s + v, 0);
      const saveTarget = Math.max(0, salary - totalLim);
      return `Done! I updated your monthly budgets based on ${C.money(salary)} income (50/30/20 rule):\n${Object.entries(plan).map(([k, v]) => `• ${k}: ${C.money(v)}`).join('\n')}\n\nTarget Monthly Savings: ${C.money(saveTarget)} (~${((saveTarget / salary) * 100).toFixed(0)}%).\nOpen /budgets anytime to fine-tune.`;
    }

    // 4. ACTION: Create a Savings Goal ("create goal laptop 80000")
    const goalMatch = text.match(/(?:create|add|new)\s+(?:savings\s+)?goal\s+([a-z0-9\s]+?)\s+(?:for\s+|of\s+|target\s+)?(?:rs\.?|₹|\$|€|£)?\s*([0-9][0-9,]{2,})/i);
    if (goalMatch) {
      const name = goalMatch[1].trim();
      const target = cleanAmount(goalMatch[2]);
      if (name && target) {
        const nowISO = new Date().toISOString();
        const g = { id: C.uid(), name, target, saved: 0, deadline: '', createdAt: nowISO, updatedAt: nowISO };
        await C.idbPut(C.STORES.goals, g);
        C.state.goals.push(g);
        return `Goal created! "${name}" — target ${C.money(target)}. Head to /goals to add contributions or set a target date.`;
      }
    }

    // 5. ACTION: Log an IOU ("rahul owes me 500 for dinner")
    const oweMe = text.match(/^([a-z][a-z\s]{1,25})\s+owes?\s+me\s+(?:rs\.?|₹|\$|€|£)?\s*([0-9][0-9,]*)\s*(?:for\s+)?(.*)$/i);
    if (oweMe) {
      const person = oweMe[1].trim();
      const amt = cleanAmount(oweMe[2]);
      if (person && amt) {
        const item = { id: C.uid(), kind: 'iou', person, amount: amt, direction: 'lent', dueDate: '', notes: oweMe[3].trim(), settled: false, date: today };
        await C.idbPut(C.STORES.family, item);
        C.state.family.push(item);
        return `Saved IOU! ${person} owes you ${C.money(amt)}${item.notes ? ` (${item.notes})` : ''}. Track it inside /family.`;
      }
    }

    // 6. Glossary / Plain-English Definitions
    if (/(what is|explain|meaning of|define|tell me about)\b/i.test(lower)) {
      for (const [term, def] of Object.entries(GLOSSARY)) {
        if (lower.includes(term)) return def;
      }
    }
    for (const [term, def] of Object.entries(GLOSSARY)) {
      if (lower === term) return def;
    }

    // 7. Data Queries (honest empty-state handling!)
    const monthStart = `${today.slice(0, 7)}-01`;
    const month = await C.analyze({ startDate: monthStart, endDate: today });
    const pf = C.computePortfolioTotals();

    if (/owe|split|family|iou/.test(lower)) {
      const ious = C.state.family.filter((x) => x.kind === 'iou' && !x.settled);
      const lent = ious.filter((x) => x.direction === 'lent').reduce((s, x) => s + Number(x.amount), 0);
      const borrowed = ious.filter((x) => x.direction === 'borrowed').reduce((s, x) => s + Number(x.amount), 0);
      if (!C.state.family.length) return `No shared splits or IOUs yet. Try typing: "Rahul owes me 500 for dinner" or visit /family!`;
      return `Family & Splits:\n• Others owe you: ${C.money(lent)}\n• You owe others: ${C.money(borrowed)}\n• Total items tracked: ${C.state.family.length}`;
    }

    if (/net worth|portfolio|stock|asset|debt|liabilit/.test(lower)) {
      if (!C.state.portfolio.length) return `Your portfolio is empty right now. Add holdings on /portfolio (or import a broker CSV on /import).`;
      return `Portfolio Snapshot:\n• Net Worth: ${C.money(pf.netWorth)}\n• Assets: ${C.money(pf.assets)}\n• Liabilities: ${C.money(pf.liabilities)}\n• P&L: ${pf.pnl >= 0 ? '+' : ''}${C.money(pf.pnl)} (${pf.pnlPct.toFixed(1)}%)`;
    }

    if (/goal|target/.test(lower)) {
      if (!C.state.goals.length) return `No savings goals yet! Try typing: "create goal laptop 80000" or visit /goals.`;
      return `Your Goals:\n${C.state.goals.map((g) => `• ${g.name}: ${C.money(g.saved)} / ${C.money(g.target)} (${Math.min(100, (Number(g.saved) / Math.max(1, Number(g.target))) * 100).toFixed(0)}%)`).join('\n')}`;
    }

    if (/budget|over|limit/.test(lower)) {
      if (month.transaction_count === 0) {
        return `You haven't logged any transactions this month yet, so I can't check budget pressure.\n\nTry:\n• "received 60000 salary"\n• "set budget for 60000 salary"\n• "spent 1000 on gta6"`;
      }
      const over = month.budget_status.filter((b) => b.budget > 0 && b.spent > b.budget);
      return over.length
        ? `Over-budget alerts this month:\n${over.map((b) => `• ${b.category}: ${C.money(b.spent)} / ${C.money(b.budget)} (+${C.money(b.spent - b.budget)})`).join('\n')}`
        : `Every category budget is under its limit this month! Health Score: ${month.health_score?.score ?? 0}/100.`;
    }

    if (/how.*month|summary|summarize|overview|snapshot|status/.test(lower)) {
      if (month.transaction_count === 0) {
        return `Clean slate this month — 0 transactions logged so far.\n\nYou can start right here in chat:\n• "received 75000 salary"\n• "spent 450 on souled store tshirt"\n• "set budget for 75000 salary"\n• "create goal laptop 90000"`;
      }
      return `This month so far:\n• Spent: ${C.money(month.total)} (${month.expense_count} expenses)\n• Income: ${C.money(month.income_total)}\n• Net Flow: ${C.money(month.net_total)}\n• Savings Rate: ${month.savings_rate}% · Health: ${month.health_score?.score ?? 0}/100\n• Top Category: ${month.top_category || '—'}`;
    }

    for (const cat of C.CATEGORIES) {
      if (lower.includes(cat.toLowerCase())) {
        return `${cat} this month: ${C.money(month.category_totals[cat] || 0)} out of ${C.money(C.state.budgets[cat] || 0)} budget.`;
      }
    }

    return `I'm your hands-on Koshly Agent! I can actually DO things directly in your workspace:\n• "spent 1000 on gta6"\n• "received 60000 salary"\n• "set budget for 60000 salary"\n• "set food budget to 6000"\n• "create goal macbook 95000"\n• "Rahul owes me 500 for dinner"\n• "what is SWR?" / "explain SIP"\n\nOr toggle "Opt-in Cloud AI" above for open-ended conversation!`;
  }

  return { GLOSSARY, execute };
})();
