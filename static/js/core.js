/* =========================================================================
   KOSHLY V10 — Core Engine (IndexedDB v4, Themes, Local Analyzer,
   Privacy Mask, ApexCharts wrappers, Confetti, Command Palette, Lock)
   ========================================================================= */
window.EA_CORE = (() => {
  const DB = 'ExpenseAnalyzerV5';
  const VER = 8; // Upgrades v3..v7 -> v8 adding 30-day Trash Bin store
  const TRASH_DAYS = 30;
  const STORES = {
    tx: 'transactions',
    settings: 'settings',
    budgets: 'budgets',
    goals: 'goals',
    portfolio: 'portfolio',
    arcade: 'arcade',
    family: 'family',
    cooloff: 'cooloff',
    locker: 'locker',
    trash: 'trash',
  };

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

  const CATEGORIES = Object.keys(DEFAULT_BUDGETS);
  const SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AED: 'AED ', SGD: 'S$', CAD: 'C$', AUD: 'A$', CHF: 'CHF ', BRL: 'R$', ZAR: 'R ' };
  const LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB', JPY: 'ja-JP', AED: 'en-AE', SGD: 'en-SG', CAD: 'en-CA', AUD: 'en-AU', CHF: 'de-CH', BRL: 'pt-BR', ZAR: 'en-ZA' };
  const THEMES = ['forest', 'ivory', 'mint', 'ocean'];

  const KEYWORDS = {
    Food: ['food', 'swiggy', 'zomato', 'restaurant', 'pizza', 'cafe', 'coffee', 'blinkit', 'zepto', 'instamart', 'bigbasket', 'dmart', 'grocery', 'groceries', 'lunch', 'dinner', 'breakfast', 'snack', 'bakery', 'tea', 'chai', 'starbucks', 'third wave', 'dominos', 'mcdonalds', 'kfc', 'burger', 'biryani', 'pasta', 'noodles', 'dessert', 'cake', 'thali', 'dosa', 'paratha', 'juice', 'ice cream', 'haldiram', 'chai point', 'milk', 'vegetables', 'fruits', 'meal', 'brunch'],
    Travel: ['uber', 'ola', 'rapido', 'indrive', 'blablacar', 'bus', 'train', 'irctc', 'redbus', 'makemytrip', 'goibibo', 'airbnb', 'oyo', 'hotel', 'petrol', 'fuel', 'flight', 'rickshaw', 'auto', 'metro', 'cab', 'taxi', 'diesel', 'toll', 'parking', 'fastag', 'ticket', 'trip', 'stay'],
    Shopping: ['amazon', 'flipkart', 'myntra', 'mall', 'shopping', 'ajio', 'meesho', 'souled store', 'the souled store', 'bewakoof', 'snitch', 'zara', 'h&m', 'uniqlo', 'nike', 'adidas', 'puma', 'nykaa', 'mamaearth', 'croma', 'reliance digital', 'vijay sales', 'decathlon', 'ikea', 'apple', 'clothes', 'clothing', 'electronics', 'shoes', 'sneakers', 'tshirt', 't-shirt', 'tee', 'shirt', 'jeans', 'hoodie', 'jacket', 'kurta', 'saree', 'dress', 'shorts', 'apparel', 'watch', 'bag', 'wallet', 'perfume', 'skincare', 'makeup', 'laptop', 'phone', 'mobile', 'earbuds', 'headphones', 'charger', 'keyboard', 'gadget', 'furniture', 'accessories', 'gift'],
    Entertainment: ['movie', 'movies', 'netflix', 'spotify', 'game', 'gaming', 'gta', 'gta6', 'gta 6', 'ps5', 'xbox', 'nintendo', 'valorant', 'minecraft', 'roblox', 'fortnite', 'fifa', 'cyberpunk', 'elden ring', 'dlc', 'prime', 'youtube', 'concert', 'cinema', 'hotstar', 'jiocinema', 'sonyliv', 'bookmyshow', 'theatre', 'event', 'playstation', 'steam', 'bowling'],
    Bills: ['bill', 'bills', 'electricity', 'rent', 'wifi', 'recharge', 'internet', 'broadband', 'jio', 'airtel', 'bsnl', 'insurance', 'water', 'gas', 'cylinder', 'maintenance', 'subscription', 'credit card', 'emi', 'tax', 'premium', 'utility', 'utilities'],
    Health: ['hospital', 'doctor', 'medicine', 'medicines', 'pharmacy', 'apollo', 'pharmeasy', '1mg', 'netmeds', 'practo', 'tablets', 'health', 'gym', 'cult', 'clinic', 'medical', 'fitness', 'dentist', 'dental', 'blood test', 'checkup', 'protein', 'supplement', 'salon', 'haircut'],
    Education: ['course', 'book', 'books', 'college', 'school', 'tuition', 'education', 'exam', 'workshop', 'udemy', 'coursera', 'physics wallah', 'notes', 'certification', 'notebook', 'stationery', 'fees'],
  };

  const KNOWN_MERCHANTS = {
    swiggy: 'Swiggy', zomato: 'Zomato', uber: 'Uber', ola: 'Ola', rapido: 'Rapido',
    amazon: 'Amazon', flipkart: 'Flipkart', myntra: 'Myntra', ajio: 'Ajio', meesho: 'Meesho',
    'souled store': 'The Souled Store', bewakoof: 'Bewakoof', snitch: 'Snitch',
    zara: 'Zara', uniqlo: 'Uniqlo', nike: 'Nike', adidas: 'Adidas', nykaa: 'Nykaa',
    decathlon: 'Decathlon', ikea: 'IKEA', croma: 'Croma', bookmyshow: 'BookMyShow',
    netflix: 'Netflix', spotify: 'Spotify', prime: 'Prime', hotstar: 'Hotstar',
    blinkit: 'Blinkit', zepto: 'Zepto', instamart: 'Instamart', bigbasket: 'BigBasket',
    starbucks: 'Starbucks', dominos: 'Dominos', mcdonalds: 'McDonalds', kfc: 'KFC',
    youtube: 'YouTube', jio: 'Jio', airtel: 'Airtel', irctc: 'IRCTC', apollo: 'Apollo',
    '1mg': 'Tata 1mg', pharmeasy: 'PharmEasy', udemy: 'Udemy', coursera: 'Coursera',
  };

  const DEFAULT_ARCADE = {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    badges: [],
    quizHigh: 0,
    budgetBest: 0,
    scamBest: 0,
  };

  const state = {
    transactions: [],
    goals: [],
    portfolio: [],
    family: [],
    cooloff: [],
    trash: [],
    fxRates: null,
    fxBase: 'INR',
    arcade: { ...DEFAULT_ARCADE },
    settings: {
      currency: 'INR',
      appearance: 'forest', // 'forest' | 'ivory' | 'mint' | 'ocean'
      colorMode: 'light', // 'light' | 'dark' (every theme has its own light AND dark mode!)
      privacyMasked: false,
      lifeHoursMode: false,
      hourlyRate: 500,
      engine: 'local', // 'local' (zero network) | 'server' (Flask /api/analyze)
      passcodeHash: '',
    },
    budgets: { ...DEFAULT_BUDGETS },
    analysis: null,
    loaded: false,
  };

  const charts = new Map();
  const $ = (id) => document.getElementById(id);

  // ------------------------------------------------------------------
  // IndexedDB Helpers
  // ------------------------------------------------------------------
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORES.tx)) {
          const s = db.createObjectStore(STORES.tx, { keyPath: 'id' });
          s.createIndex('date', 'date');
          s.createIndex('type', 'type');
          s.createIndex('category', 'category');
          s.createIndex('merchant', 'merchant');
        } else {
          const s = req.transaction.objectStore(STORES.tx);
          if (!s.indexNames.contains('merchant')) s.createIndex('merchant', 'merchant');
        }
        if (!db.objectStoreNames.contains(STORES.settings)) db.createObjectStore(STORES.settings, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(STORES.budgets)) db.createObjectStore(STORES.budgets, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(STORES.goals)) db.createObjectStore(STORES.goals, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORES.portfolio)) db.createObjectStore(STORES.portfolio, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORES.arcade)) db.createObjectStore(STORES.arcade, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(STORES.family)) db.createObjectStore(STORES.family, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORES.cooloff)) db.createObjectStore(STORES.cooloff, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORES.locker)) db.createObjectStore(STORES.locker, { keyPath: 'key' });
        if (!db.objectStoreNames.contains(STORES.trash)) db.createObjectStore(STORES.trash, { keyPath: 'id' });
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

  async function idbReplaceVault({ transactions, budgets, settings, goals, portfolio, family, cooloff, arcade, replaceGoals, replacePortfolio, replaceFamily, replaceCooloff }) {
    const db = await openDB();
    const list = [STORES.tx, STORES.settings, STORES.budgets, STORES.arcade];
    if (replaceGoals) list.push(STORES.goals);
    if (replacePortfolio) list.push(STORES.portfolio);
    if (replaceFamily) list.push(STORES.family);
    if (replaceCooloff) list.push(STORES.cooloff);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(list, 'readwrite');
      const txStore = tx.objectStore(STORES.tx);
      txStore.clear();
      for (const row of transactions) txStore.put(row);

      if (budgets) tx.objectStore(STORES.budgets).put({ key: 'budgets', value: budgets });
      if (settings) tx.objectStore(STORES.settings).put({ key: 'workspace', value: settings });
      if (arcade) tx.objectStore(STORES.arcade).put({ key: 'progress', value: arcade });

      if (replaceGoals) {
        const gs = tx.objectStore(STORES.goals);
        gs.clear();
        for (const g of goals) gs.put(g);
      }
      if (replacePortfolio) {
        const ps = tx.objectStore(STORES.portfolio);
        ps.clear();
        for (const p of portfolio) ps.put(p);
      }
      if (replaceFamily) {
        const fs = tx.objectStore(STORES.family);
        fs.clear();
        for (const f of family) fs.put(f);
      }
      if (replaceCooloff) {
        const cs = tx.objectStore(STORES.cooloff);
        cs.clear();
        for (const c of cooloff) cs.put(c);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Restore aborted'));
    });
  }

  async function loadState() {
    const [txs, goals, portfolio, family, cooloff, trashRows, settingsRows, budgetRows, arcadeRows] = await Promise.all([
      idbAll(STORES.tx),
      idbAll(STORES.goals),
      idbAll(STORES.portfolio),
      idbAll(STORES.family),
      idbAll(STORES.cooloff),
      idbAll(STORES.trash),
      idbAll(STORES.settings),
      idbAll(STORES.budgets),
      idbAll(STORES.arcade),
    ]);
    state.transactions = txs;
    state.goals = goals;
    state.portfolio = portfolio;
    state.family = family;
    state.cooloff = cooloff;
    // Purge Trash Bin entries older than 30 days
    const cutoff = Date.now() - TRASH_DAYS * 86400 * 1000;
    const keepTrash = [];
    for (const tr of trashRows) {
      if ((Number(tr.deletedAtMs) || 0) < cutoff) {
        idbDelete(STORES.trash, tr.id).catch(() => {});
      } else {
        keepTrash.push(tr);
      }
    }
    state.trash = keepTrash.sort((a, b) => (b.deletedAtMs || 0) - (a.deletedAtMs || 0));

    const ss = settingsRows.find((x) => x.key === 'workspace');
    if (ss && ss.value) {
      const merged = { ...state.settings, ...ss.value };
      // Normalize legacy theme names ('light'/'dark'/'system')
      if (merged.appearance === 'obsidian') { merged.appearance = 'forest'; merged.colorMode = 'dark'; }
      else if (merged.appearance === 'dark') { merged.appearance = 'forest'; merged.colorMode = 'dark'; }
      else if (merged.appearance === 'light' || merged.appearance === 'system') { merged.appearance = 'forest'; merged.colorMode = 'light'; }
      if (!THEMES.includes(merged.appearance)) merged.appearance = 'forest';
      if (merged.colorMode !== 'dark' && merged.colorMode !== 'light') merged.colorMode = 'light';
      state.settings = merged;
    }
    const bb = budgetRows.find((x) => x.key === 'budgets');
    if (bb && bb.value) state.budgets = { ...DEFAULT_BUDGETS, ...bb.value };
    const aa = arcadeRows.find((x) => x.key === 'progress');
    if (aa && aa.value) state.arcade = { ...DEFAULT_ARCADE, ...aa.value };

    // Load cached real FX rates (never fabricated)
    try {
      const fxRaw = localStorage.getItem('koshly_fx_cache');
      if (fxRaw) {
        const fx = JSON.parse(fxRaw);
        if (fx && fx.base && fx.rates && typeof fx.rates === 'object') {
          state.fxBase = fx.base;
          state.fxRates = fx.rates;
        }
      }
    } catch {}
    state.loaded = true;
  }

  function setFxCache(base, rates) {
    if (!base || !rates || typeof rates !== 'object') return;
    state.fxBase = String(base).toUpperCase();
    state.fxRates = rates;
    try {
      localStorage.setItem('koshly_fx_cache', JSON.stringify({ base: state.fxBase, rates, ts: Date.now() }));
    } catch {}
  }

  // Honest currency conversion: returns { value, converted, missingRate }
  function convertAmount(amount, fromCurrency) {
    const val = Number(amount) || 0;
    const target = (state.settings.currency || 'INR').toUpperCase();
    const src = (fromCurrency || target).toUpperCase();
    if (src === target) return { value: val, converted: false, missingRate: false };
    const rates = state.fxRates;
    if (rates) {
      if (state.fxBase === target && rates[src]) {
        return { value: val / Number(rates[src]), converted: true, missingRate: false };
      }
      if (state.fxBase === src && rates[target]) {
        return { value: val * Number(rates[target]), converted: true, missingRate: false };
      }
      if (rates[src] && rates[target]) {
        return { value: (val / Number(rates[src])) * Number(rates[target]), converted: true, missingRate: false };
      }
    }
    return { value: val, converted: false, missingRate: true };
  }

  async function softDelete(store, item, label = '') {
    if (!item || !item.id) return null;
    const entry = {
      id: `tr_${uid()}`,
      store,
      originalId: item.id,
      label: label || item.description || item.name || item.title || store,
      item,
      deletedAtMs: Date.now(),
      deletedAt: new Date().toISOString(),
    };
    await idbDelete(store, item.id);
    await idbPut(STORES.trash, entry);
    state.trash.unshift(entry);
    if (store === STORES.tx) state.transactions = state.transactions.filter((x) => x.id !== item.id);
    if (store === STORES.goals) state.goals = state.goals.filter((x) => x.id !== item.id);
    if (store === STORES.portfolio) state.portfolio = state.portfolio.filter((x) => x.id !== item.id);
    if (store === STORES.family) state.family = state.family.filter((x) => x.id !== item.id);
    return entry;
  }

  async function restoreFromTrash(trashId) {
    const entry = state.trash.find((x) => x.id === trashId);
    if (!entry) return null;
    await idbPut(entry.store, entry.item);
    await idbDelete(STORES.trash, entry.id);
    state.trash = state.trash.filter((x) => x.id !== trashId);
    if (entry.store === STORES.tx) state.transactions.push(entry.item);
    if (entry.store === STORES.goals) state.goals.push(entry.item);
    if (entry.store === STORES.portfolio) state.portfolio.push(entry.item);
    if (entry.store === STORES.family) state.family.push(entry.item);
    return entry;
  }

  async function deleteTrashItem(trashId) {
    await idbDelete(STORES.trash, trashId);
    state.trash = state.trash.filter((x) => x.id !== trashId);
  }

  async function emptyTrash() {
    await idbClear(STORES.trash);
    state.trash = [];
  }

  async function persistSettings() {
    await idbPut(STORES.settings, { key: 'workspace', value: state.settings });
  }
  async function persistBudgets() {
    await idbPut(STORES.budgets, { key: 'budgets', value: state.budgets });
  }
  async function persistArcade() {
    await idbPut(STORES.arcade, { key: 'progress', value: state.arcade });
  }

  // ------------------------------------------------------------------
  // Formatting & Utilities
  // ------------------------------------------------------------------
  function uid() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function todayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function shiftISO(baseISO, deltaDays) {
    const d = new Date(`${baseISO}T00:00:00`);
    d.setDate(d.getDate() + deltaDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function currencySymbol() { return SYMBOLS[state.settings.currency] || '₹'; }
  function currencyLocale() { return LOCALES[state.settings.currency] || 'en-IN'; }

  function hourlyRate() {
    const r = Number(state.settings.hourlyRate) || 500;
    return r > 0 ? r : 500;
  }

  function money(v) {
    const num = Number(v || 0);
    if (state.settings.lifeHoursMode) {
      const hrs = num / hourlyRate();
      return `${hrs >= 100 ? hrs.toFixed(0) : hrs.toFixed(1)}h`;
    }
    return currencySymbol() + num.toLocaleString(currencyLocale(), { maximumFractionDigits: 0 });
  }

  function exact(v) {
    const num = Number(v || 0);
    if (state.settings.lifeHoursMode) {
      const hrs = num / hourlyRate();
      return `${hrs >= 100 ? hrs.toFixed(0) : hrs.toFixed(1)} hrs`;
    }
    return currencySymbol() + num.toLocaleString(currencyLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  async function toggleLifeHours() {
    if (!state.loaded) await loadState();
    state.settings.lifeHoursMode = !state.settings.lifeHoursMode;
    await persistSettings();
    const btn = $('lifeHoursToggle');
    if (btn) btn.classList.toggle('active', !!state.settings.lifeHoursMode);
    toast(state.settings.lifeHoursMode
      ? `⏳ Life-Hours Mode ON (₹${hourlyRate()}/hr) — reloading view.`
      : 'Currency Mode restored — reloading view.');
    setTimeout(() => location.reload(), 420);
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
    }[c]));
  }

  function normText(v) {
    return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__eaToast);
    window.__eaToast = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function toastUndo(msg, onUndo) {
    const el = $('toast');
    if (!el) return;
    el.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = msg;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo-btn';
    btn.textContent = 'Undo';
    btn.addEventListener('click', async () => {
      el.classList.remove('show');
      clearTimeout(window.__eaToast);
      if (typeof onUndo === 'function') await onUndo();
    });
    el.appendChild(span);
    el.appendChild(btn);
    el.classList.add('show');
    clearTimeout(window.__eaToast);
    window.__eaToast = setTimeout(() => el.classList.remove('show'), 5500);
  }

  // ------------------------------------------------------------------
  // Themes & Privacy Mask
  // ------------------------------------------------------------------
  function cssVar(name, fallback = '') {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function applyTheme(name, modeOverride) {
    const themeName = THEMES.includes(name) ? name : (state.settings.appearance || 'forest');
    const mode = (modeOverride === 'dark' || modeOverride === 'light') ? modeOverride : (state.settings.colorMode || 'light');
    document.documentElement.dataset.theme = themeName;
    document.documentElement.dataset.mode = mode;
    try {
      localStorage.setItem('ea_theme', themeName);
      localStorage.setItem('ea_mode', mode);
    } catch {}
    document.body.classList.toggle('privacy-masked', !!state.settings.privacyMasked);
    const privBtn = $('privacyToggle');
    if (privBtn) {
      privBtn.classList.toggle('active', !!state.settings.privacyMasked);
      privBtn.innerHTML = state.settings.privacyMasked ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
      privBtn.title = state.settings.privacyMasked ? 'Show balances' : 'Hide balances (Privacy mode)';
    }
    const themeBtn = $('themeToggle');
    if (themeBtn) {
      themeBtn.innerHTML = mode === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon-stars"></i>';
      themeBtn.title = mode === 'dark' ? `Switch ${themeName} to Light` : `Switch ${themeName} to Dark`;
    }
    window.dispatchEvent(new CustomEvent('ea:themechange', { detail: { theme: themeName, mode } }));
  }

  async function setTheme(themeName, modeOverride) {
    if (!state.loaded) await loadState();
    state.settings.appearance = themeName;
    if (modeOverride === 'dark' || modeOverride === 'light') state.settings.colorMode = modeOverride;
    applyTheme(themeName, state.settings.colorMode);
    await persistSettings();
  }

  async function toggleColorMode() {
    if (!state.loaded) await loadState();
    const next = state.settings.colorMode === 'dark' ? 'light' : 'dark';
    state.settings.colorMode = next;
    applyTheme(state.settings.appearance, next);
    await persistSettings();
    toast(`${state.settings.appearance[0].toUpperCase() + state.settings.appearance.slice(1)} · ${next === 'dark' ? 'Dark' : 'Light'} mode`);
  }

  async function togglePrivacy() {
    if (!state.loaded) await loadState();
    state.settings.privacyMasked = !state.settings.privacyMasked;
    applyTheme(state.settings.appearance);
    await persistSettings();
    toast(state.settings.privacyMasked ? 'Privacy mask ON (hover any number to peek).' : 'Balances visible.');
  }

  function chartPalette() {
    return [1, 2, 3, 4, 5, 6, 7, 8].map((i) => cssVar(`--chart-${i}`, '#072F1F'));
  }

  // ------------------------------------------------------------------
  // ApexCharts Helpers (Offline-bundled!)
  // ------------------------------------------------------------------
  function renderChart(elOrId, options) {
    const el = typeof elOrId === 'string' ? $(elOrId) : elOrId;
    if (!el || typeof ApexCharts === 'undefined') return null;
    if (charts.has(el)) {
      try { charts.get(el).destroy(); } catch {}
      charts.delete(el);
    }
    el.innerHTML = '';
    const apexMode = cssVar('--apex-mode', 'light') === 'dark' ? 'dark' : 'light';
    const textColor = cssVar('--text', apexMode === 'dark' ? '#E8F0EC' : '#0B130F');
    const mutedColor = cssVar('--muted', apexMode === 'dark' ? '#9CB0A6' : '#5F7268');
    const merged = {
      ...options,
      theme: { mode: apexMode, ...(options.theme || {}) },
      chart: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        background: 'transparent',
        foreColor: mutedColor,
        toolbar: { show: false },
        animations: { enabled: true, speed: 420 },
        ...options.chart,
      },
      legend: {
        labels: { colors: textColor },
        ...options.legend,
      },
      tooltip: {
        theme: apexMode,
        ...options.tooltip,
      },
      grid: {
        borderColor: cssVar('--border', '#E4ECE7'),
        strokeDashArray: 4,
        ...options.grid,
      },
    };
    const instance = new ApexCharts(el, merged);
    instance.render();
    charts.set(el, instance);
    return instance;
  }

  // ------------------------------------------------------------------
  // Confetti Celebration (Santa Tracker Delight!)
  // ------------------------------------------------------------------
  function celebrate() {
    const canvas = $('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const palette = [cssVar('--accent', '#B4F105'), '#16A34A', '#F97316', '#38BDF8', '#FACC15', '#FFFFFF'];
    const particles = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.28,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 11 - 4,
      size: Math.random() * 7 + 4,
      color: palette[Math.floor(Math.random() * palette.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      alpha: 1,
    }));

    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vrot;
        p.alpha -= 0.012;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      frames++;
      if (frames < 95) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  // ------------------------------------------------------------------
  // Client-Side Categorizer & Analyzer (100% Zero-Network Option!)
  // ------------------------------------------------------------------
  function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function categorizeLocal(description) {
    const text = normText(description);
    // Layer 0: User-learned custom rules always win!
    const rules = state.settings.customRules || {};
    for (const [pat, target] of Object.entries(rules)) {
      const pNorm = normText(pat);
      if (pNorm && text.includes(pNorm) && CATEGORIES.includes(target)) return target;
    }
    // Layer 1+2: Brand + Product-noun scoring (e.g. "souled store tshirt" -> Shopping!)
    let bestCat = 'Other';
    let bestScore = 0;
    for (const [cat, words] of Object.entries(KEYWORDS)) {
      const score = words.reduce((sum, w) => (
        new RegExp(`\\b${escapeRegex(w)}\\b`).test(text) ? sum + (w.includes(' ') ? 2 : 1) : sum
      ), 0);
      if (score > bestScore) { bestScore = score; bestCat = cat; }
    }
    return bestCat;
  }

  async function learnCategoryRule(merchantOrDesc, category) {
    if (!merchantOrDesc || !CATEGORIES.includes(category) || category === 'Other') return;
    const key = normText(merchantOrDesc).slice(0, 40);
    if (!key) return;
    state.settings.customRules = { ...(state.settings.customRules || {}), [key]: category };
    await persistSettings();
  }

  function inferMerchantLocal(description) {
    const text = normText(description);
    for (const [w, name] of Object.entries(KNOWN_MERCHANTS)) {
      if (new RegExp(`\\b${escapeRegex(w)}\\b`).test(text)) return name;
    }
    return '';
  }

  function findDuplicates(list) {
    const seen = new Set();
    const dups = [];
    for (const x of (list || []).filter((r) => r.type === 'expense')) {
      const key = `${x.type}|${Number(x.amount).toFixed(2)}|${normText(x.description)}|${String(x.category || '').toLowerCase()}|${x.date}`;
      if (seen.has(key)) dups.push(x);
      else seen.add(key);
    }
    return dups;
  }

  function daysBetween(startISO, endISO) {
    const s = new Date(`${startISO}T00:00:00`);
    const e = new Date(`${endISO}T00:00:00`);
    return Math.round((e - s) / 86400000);
  }

  function analyzeLocal(expenses, budgets, startDate, endDate) {
    const items = (expenses || []).filter((x) => x && Number(x.amount) > 0 && x.description && /^\d{4}-\d{2}-\d{2}$/.test(x.date));
    const skipped = Math.max(0, (expenses || []).length - items.length);
    const dates = items.map((x) => x.date).sort();
    const dataStart = dates[0] || todayISO();
    const dataEnd = dates[dates.length - 1] || todayISO();
    let start = /^\d{4}-\d{2}-\d{2}$/.test(startDate || '') ? startDate : dataStart;
    let end = /^\d{4}-\d{2}-\d{2}$/.test(endDate || '') ? endDate : dataEnd;
    if (start > end) [start, end] = [end, start];

    const cleanBudgets = { ...DEFAULT_BUDGETS, ...(budgets || {}) };
    const periodMetrics = (s, e) => {
      const selected = items.filter((x) => x.date >= s && x.date <= e);
      const exps = selected.filter((x) => x.type !== 'income');
      const incs = selected.filter((x) => x.type === 'income');
      const total = exps.reduce((sum, x) => sum + Number(x.amount), 0);
      const incomeTotal = incs.reduce((sum, x) => sum + Number(x.amount), 0);
      const cats = {};
      const daily = {};
      const monthly = {};
      const weekdays = {};
      const pay = {};
      const merchants = {};
      const wdNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

      for (const x of exps) {
        const amt = Number(x.amount);
        const c = x.category || 'Other';
        cats[c] = (cats[c] || 0) + amt;
        daily[x.date] = (daily[x.date] || 0) + amt;
        const m = x.date.slice(0, 7);
        monthly[m] = (monthly[m] || 0) + amt;
        const wd = wdNames[new Date(`${x.date}T00:00:00`).getDay()];
        weekdays[wd] = (weekdays[wd] || 0) + amt;
        const pm = x.paymentMethod || 'Not specified';
        pay[pm] = (pay[pm] || 0) + amt;
        const merch = x.merchant || inferMerchantLocal(x.description) || x.description;
        merchants[merch] = (merchants[merch] || 0) + amt;
      }

      const days = Math.max(1, daysBetween(s, e) + 1);
      const today = todayISO();
      const effectiveDays = (s <= today && today <= e) ? Math.max(1, daysBetween(s, today) + 1) : days;
      const velocity = total / effectiveDays;
      const projected = velocity * days;
      const savingsRate = incomeTotal > 0 ? ((incomeTotal - total) / incomeTotal) * 100 : 0;
      const topMerchants = Object.fromEntries(Object.entries(merchants).sort((a, b) => b[1] - a[1]).slice(0, 10));
      const budgetStatus = Object.entries(cleanBudgets).map(([category, limit]) => {
        const lim = Math.max(0, Number(limit) || 0);
        const spent = cats[category] || 0;
        const pct = lim > 0 ? (spent / lim) * 100 : (spent ? 100 : 0);
        return { category, budget: lim, spent, remaining: lim - spent, percent: Math.round(pct * 10) / 10 };
      });
      const topCategory = Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0] || '';

      return {
        start: s, end: e, days, effective_days: effectiveDays,
        total: Math.round(total * 100) / 100,
        income_total: Math.round(incomeTotal * 100) / 100,
        net_total: Math.round((incomeTotal - total) * 100) / 100,
        average: exps.length ? Math.round((total / exps.length) * 100) / 100 : 0,
        expense_count: exps.length,
        income_count: incs.length,
        transaction_count: selected.length,
        savings_rate: Math.round(savingsRate * 10) / 10,
        velocity: Math.round(velocity * 100) / 100,
        projected_total: Math.round(projected * 100) / 100,
        top_category: topCategory,
        category_totals: cats,
        daily_totals: Object.fromEntries(Object.entries(daily).sort()),
        monthly_totals: Object.fromEntries(Object.entries(monthly).sort()),
        weekday_totals: weekdays,
        payment_method_totals: pay,
        merchant_totals: topMerchants,
        budget_status: budgetStatus,
      };
    };

    const current = periodMetrics(start, end);
    const len = daysBetween(start, end) + 1;
    const prevEnd = shiftISO(start, -1);
    const prevStart = shiftISO(prevEnd, -(len - 1));
    const previous = periodMetrics(prevStart, prevEnd);

    const periodExps = items.filter((x) => x.type !== 'income' && x.date >= start && x.date <= end);
    const recurring = periodExps.filter((x) => x.recurring);
    const recurringTotal = recurring.reduce((s, x) => s + Number(x.amount), 0);

    // Consistent recurring detection
    const groups = new Map();
    for (const x of periodExps) {
      const k = normText(x.merchant || inferMerchantLocal(x.description) || x.description);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(x);
    }
    const detectedRecurring = [];
    for (const rows of groups.values()) {
      const uDays = [...new Set(rows.map((r) => r.date))].sort();
      if (uDays.length < 2) continue;
      const amounts = rows.map((r) => Number(r.amount));
      const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const marked = rows.some((r) => r.recurring);
      const consistent = avg > 0 && amounts.every((a) => Math.abs(a - avg) / avg <= 0.25);
      if (!marked && !consistent) continue;
      let totalGap = 0;
      for (let i = 1; i < uDays.length; i++) totalGap += daysBetween(uDays[i - 1], uDays[i]);
      const avgGap = totalGap / Math.max(1, uDays.length - 1);
      const cadence = avgGap >= 25 && avgGap <= 35 ? 'monthly' : avgGap >= 12 && avgGap <= 16 ? 'biweekly' : avgGap >= 5 && avgGap <= 9 ? 'weekly' : 'repeated';
      detectedRecurring.push({
        name: rows[0].merchant || rows[0].description,
        count: rows.length,
        average: Math.round(avg * 100) / 100,
        total: Math.round(amounts.reduce((a, b) => a + b, 0) * 100) / 100,
        cadence,
        avg_interval_days: Math.round(avgGap * 10) / 10,
      });
    }
    detectedRecurring.sort((a, b) => b.total - a.total);

    const dups = findDuplicates(items).filter((x) => x.date >= start && x.date <= end);
    const alerts = [];
    const insights = [];

    for (const b of current.budget_status) {
      if (b.budget > 0 && b.spent > b.budget) {
        alerts.push({ type: 'danger', title: `${b.category} is over budget`, message: `You are ${money(b.spent - b.budget)} above your limit.` });
        insights.push({ type: 'warning', title: `Trim ${b.category} spending`, message: `Cutting around ${money(b.spent - b.budget)} brings you back inside budget.` });
      } else if (b.budget > 0 && b.percent >= 80) {
        alerts.push({ type: 'warning', title: `${b.category} is nearing its limit`, message: `${b.percent.toFixed(0)}% of your category budget is used.` });
      }
    }
    if (current.top_category) {
      insights.push({ type: 'info', title: `${current.top_category} leads spending`, message: `${money(current.category_totals[current.top_category])} went here in this period.` });
    }
    if (previous.total > 0 && current.total > previous.total) {
      const pct = ((current.total - previous.total) / previous.total) * 100;
      if (pct >= 10) insights.push({ type: 'warning', title: 'Spending increased', message: `Outflow is ${pct.toFixed(0)}% higher than the previous period.` });
    } else if (previous.total > 0 && current.total < previous.total) {
      const pct = ((previous.total - current.total) / previous.total) * 100;
      if (pct >= 10) insights.push({ type: 'positive', title: 'Spending improved', message: `Outflow is down ${pct.toFixed(0)}% versus the previous period.` });
    }
    if (current.velocity > 0 && current.days >= 7) {
      insights.push({ type: 'info', title: 'Spending velocity', message: `Averaging ${money(current.velocity)} per active day in this period.` });
    }
    const largest = [...periodExps].sort((a, b) => Number(b.amount) - Number(a.amount))[0];
    if (largest && Number(largest.amount) > Math.max(current.average * 2, 1000)) {
      alerts.push({ type: 'warning', title: 'Large transaction detected', message: `${largest.description} was ${money(largest.amount)}, well above your average.` });
    }
    if (dups.length) {
      alerts.push({ type: 'danger', title: `${dups.length} possible duplicate(s)`, message: 'Review matching amount, date, description, and category.' });
    }

    // Health Score (0-100)
    let health = { score: 0, label: 'No data yet', breakdown: { savings: 0, budget_discipline: 0, hygiene: 0, recurring_balance: 0 } };
    if (current.transaction_count > 0) {
      const sPts = current.income_total > 0 ? Math.max(0, Math.min(35, (current.savings_rate / 25) * 35)) : 10;
      const activeB = current.budget_status.filter((b) => b.budget > 0);
      let bPts = 20;
      if (activeB.length) {
        const over = activeB.filter((b) => b.spent > b.budget).length;
        const near = activeB.filter((b) => b.spent >= b.budget * 0.8 && b.spent <= b.budget).length;
        bPts = Math.max(0, 35 * (1 - (over + near * 0.25) / activeB.length));
      }
      const hPts = Math.max(0, 15 - dups.length * 5);
      const rRatio = current.total > 0 ? recurringTotal / current.total : 0;
      const rPts = rRatio <= 0.5 ? 15 : Math.max(0, 15 * (1 - (rRatio - 0.5) / 0.5));
      const score = Math.max(0, Math.min(100, Math.round(sPts + bPts + hPts + rPts)));
      health = {
        score,
        label: score >= 80 ? 'Strong' : score >= 60 ? 'Steady' : score >= 40 ? 'Watchlist' : 'Needs focus',
        breakdown: { savings: Math.round(sPts), budget_discipline: Math.round(bPts), hygiene: Math.round(hPts), recurring_balance: Math.round(rPts) },
      };
    }

    // Monthly surplus (last 3 active months)
    const monthlyNet = {};
    for (const x of items) {
      const m = x.date.slice(0, 7);
      monthlyNet[m] = (monthlyNet[m] || 0) + (x.type === 'income' ? Number(x.amount) : -Number(x.amount));
    }
    const mKeys = Object.keys(monthlyNet).sort().slice(-3);
    const avgSurplus = mKeys.length ? mKeys.reduce((s, k) => s + monthlyNet[k], 0) / mKeys.length : 0;

    const allCats = new Set([...Object.keys(current.category_totals), ...Object.keys(previous.category_totals)]);
    const categoryChanges = [...allCats].map((cat) => {
      const nowV = current.category_totals[cat] || 0;
      const preV = previous.category_totals[cat] || 0;
      const pct = preV > 0 ? ((nowV - preV) / preV) * 100 : (nowV > 0 ? 100 : 0);
      return { category: cat, current: nowV, previous: preV, change_percent: Math.round(pct * 10) / 10 };
    }).sort((a, b) => b.current - a.current);

    return {
      ...current,
      previous,
      currency_symbol: currencySymbol(),
      skipped_count: skipped,
      avg_monthly_surplus: Math.round(avgSurplus * 100) / 100,
      surplus_months: mKeys.length,
      health_score: health,
      period_change_percent: previous.total ? Math.round(((current.total - previous.total) / previous.total) * 1000) / 10 : 0,
      income_change_percent: previous.income_total ? Math.round(((current.income_total - previous.income_total) / previous.income_total) * 1000) / 10 : 0,
      category_changes: categoryChanges,
      recurring_total: recurringTotal,
      recurring_count: recurring.length,
      detected_recurring: detectedRecurring,
      duplicates: dups,
      alerts,
      insights: insights.length ? insights : [{ type: 'info', title: 'Start tracking your money', message: 'Add income and expenses to unlock trends, health score, and insights.' }],
      engine_used: 'local',
    };
  }

  async function analyze(range = {}) {
    if (state.settings.engine === 'local') {
      state.analysis = analyzeLocal(state.transactions, state.budgets, range.startDate, range.endDate);
      return state.analysis;
    }
    try {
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
      if (!res.ok) throw new Error('Server analysis failed');
      const data = await res.json();
      data.engine_used = 'server';
      state.analysis = data;
      return data;
    } catch {
      // Seamless offline fallback
      state.analysis = analyzeLocal(state.transactions, state.budgets, range.startDate, range.endDate);
      state.analysis.engine_used = 'local-fallback';
      return state.analysis;
    }
  }

  async function categorize(description) {
    if (state.settings.engine === 'local') return categorizeLocal(description);
    try {
      const r = await fetch('/api/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });
      if (!r.ok) throw new Error();
      return (await r.json()).category || 'Other';
    } catch {
      return categorizeLocal(description);
    }
  }

  // ------------------------------------------------------------------
  // Portfolio Helpers
  // ------------------------------------------------------------------
  function computePortfolioTotals() {
    let assets = 0;
    let costBasis = 0;
    let liabilities = 0;
    let unconvertedCount = 0;
    const currencies = new Set();
    const byClass = {};
    const targetCur = (state.settings.currency || 'INR').toUpperCase();
    for (const h of state.portfolio) {
      const hCur = (h.currency || targetCur).toUpperCase();
      currencies.add(hCur);
      const qty = Math.max(0, Number(h.quantity) || 0);
      const buy = Math.max(0, Number(h.buyPrice) || 0);
      const cur = Math.max(0, Number(h.currentPrice) || 0);
      const convVal = convertAmount(qty * cur, hCur);
      const convCost = convertAmount(qty * buy, hCur);
      if (convVal.missingRate) unconvertedCount++;
      const val = convVal.value;
      const cost = convCost.value;
      if (h.kind === 'liability') {
        liabilities += val;
      } else {
        assets += val;
        costBasis += cost;
        const cls = h.assetClass || 'Other';
        byClass[cls] = (byClass[cls] || 0) + val;
      }
    }
    const netWorth = assets - liabilities;
    const pnl = assets - costBasis;
    const pnlPct = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
    return {
      assets,
      costBasis,
      liabilities,
      netWorth,
      pnl,
      pnlPct,
      byClass,
      mixedCurrencies: currencies.size > 1,
      unconvertedCount,
    };
  }

  // ------------------------------------------------------------------
  // Demo Dataset Loader (Safe & Rich)
  // ------------------------------------------------------------------
  async function loadDemoDataset({ force = false } = {}) {
    if (!force && state.transactions.length > 0) {
      const ok = confirm(
        `Replace your ${state.transactions.length} existing transaction(s) with rich V6 sample data?\n\nTip: Export an encrypted .eavault backup in Settings first.`
      );
      if (!ok) return false;
    }
    const base = todayISO();
    const nowISO = new Date().toISOString();
    const txSeed = [
      { description: 'Monthly salary', amount: 85000, type: 'income', category: 'Other', daysAgo: 2, merchant: 'Employer', paymentMethod: 'Bank transfer', recurring: true },
      { description: 'Freelance UI project', amount: 18500, type: 'income', category: 'Other', daysAgo: 18, merchant: 'Client Studio', paymentMethod: 'Bank transfer', recurring: false },
      { description: 'Apartment rent', amount: 18000, type: 'expense', category: 'Bills', daysAgo: 3, merchant: 'Landlord', paymentMethod: 'Bank transfer', recurring: true },
      { description: 'Swiggy dinner', amount: 740, type: 'expense', category: 'Food', daysAgo: 1, merchant: 'Swiggy', paymentMethod: 'UPI', recurring: false },
      { description: 'Zepto groceries', amount: 1620, type: 'expense', category: 'Food', daysAgo: 4, merchant: 'Zepto', paymentMethod: 'UPI', recurring: false },
      { description: 'Uber airport ride', amount: 980, type: 'expense', category: 'Travel', daysAgo: 5, merchant: 'Uber', paymentMethod: 'UPI', recurring: false },
      { description: 'Amazon desk lamp', amount: 2499, type: 'expense', category: 'Shopping', daysAgo: 6, merchant: 'Amazon', paymentMethod: 'Card', recurring: false },
      { description: 'Netflix subscription', amount: 649, type: 'expense', category: 'Entertainment', daysAgo: 7, merchant: 'Netflix', paymentMethod: 'Card', recurring: true },
      { description: 'Electricity bill', amount: 2150, type: 'expense', category: 'Bills', daysAgo: 9, merchant: 'PowerGrid', paymentMethod: 'UPI', recurring: true },
      { description: 'Zomato team lunch', amount: 1120, type: 'expense', category: 'Food', daysAgo: 11, merchant: 'Zomato', paymentMethod: 'UPI', recurring: false },
      { description: 'Petrol refill', amount: 1800, type: 'expense', category: 'Travel', daysAgo: 13, merchant: 'HPCL Fuel', paymentMethod: 'Card', recurring: false },
      { description: 'Myntra jacket', amount: 3299, type: 'expense', category: 'Shopping', daysAgo: 15, merchant: 'Myntra', paymentMethod: 'Card', recurring: false },
      { description: 'Gym membership', amount: 1499, type: 'expense', category: 'Health', daysAgo: 16, merchant: 'Cult Fit', paymentMethod: 'UPI', recurring: true },
      { description: 'Python course book', amount: 899, type: 'expense', category: 'Education', daysAgo: 20, merchant: 'Amazon', paymentMethod: 'Card', recurring: false },
      { description: 'Spotify family', amount: 179, type: 'expense', category: 'Entertainment', daysAgo: 22, merchant: 'Spotify', paymentMethod: 'Card', recurring: true },
      // Previous month data for rich comparisons
      { description: 'Monthly salary', amount: 85000, type: 'income', category: 'Other', daysAgo: 32, merchant: 'Employer', paymentMethod: 'Bank transfer', recurring: true },
      { description: 'Apartment rent', amount: 18000, type: 'expense', category: 'Bills', daysAgo: 33, merchant: 'Landlord', paymentMethod: 'Bank transfer', recurring: true },
      { description: 'Netflix subscription', amount: 649, type: 'expense', category: 'Entertainment', daysAgo: 37, merchant: 'Netflix', paymentMethod: 'Card', recurring: true },
      { description: 'Swiggy weekend feast', amount: 1420, type: 'expense', category: 'Food', daysAgo: 35, merchant: 'Swiggy', paymentMethod: 'UPI', recurring: false },
      { description: 'Flight ticket', amount: 6400, type: 'expense', category: 'Travel', daysAgo: 40, merchant: 'IndiGo', paymentMethod: 'Card', recurring: false },
      { description: 'Electricity bill', amount: 1980, type: 'expense', category: 'Bills', daysAgo: 39, merchant: 'PowerGrid', paymentMethod: 'UPI', recurring: true },
      { description: 'Gym membership', amount: 1499, type: 'expense', category: 'Health', daysAgo: 46, merchant: 'Cult Fit', paymentMethod: 'UPI', recurring: true },
      { description: 'Blinkit essentials', amount: 2350, type: 'expense', category: 'Food', daysAgo: 42, merchant: 'Blinkit', paymentMethod: 'UPI', recurring: false },
    ].map((x) => ({
      id: uid(),
      type: x.type,
      amount: x.amount,
      description: x.description,
      category: x.category,
      date: shiftISO(base, -x.daysAgo),
      merchant: x.merchant,
      paymentMethod: x.paymentMethod,
      notes: '',
      recurring: x.recurring,
      createdAt: nowISO,
      updatedAt: nowISO,
    }));

    await idbClear(STORES.tx);
    for (const tx of txSeed) await idbPut(STORES.tx, tx);
    state.transactions = txSeed;

    if (!state.goals.length) {
      const sixMo = shiftISO(base, 180);
      const yr = shiftISO(base, 365);
      const demoGoals = [
        { id: uid(), name: 'Emergency fund (6 mo)', target: 150000, saved: 68000, deadline: yr, createdAt: nowISO, updatedAt: nowISO },
        { id: uid(), name: 'New MacBook / Laptop', target: 95000, saved: 34000, deadline: sixMo, createdAt: nowISO, updatedAt: nowISO },
      ];
      for (const g of demoGoals) await idbPut(STORES.goals, g);
      state.goals = demoGoals;
    }

    if (!state.portfolio.length) {
      const demoPortfolio = [
        { id: uid(), name: 'Nifty 50 Index Fund', kind: 'asset', assetClass: 'Mutual Funds', quantity: 420, buyPrice: 210, currentPrice: 248, notes: 'Long-term SIP', updatedAt: nowISO },
        { id: uid(), name: 'Emergency Savings FD', kind: 'asset', assetClass: 'Fixed Deposit', quantity: 1, buyPrice: 120000, currentPrice: 128400, notes: '7% annual', updatedAt: nowISO },
        { id: uid(), name: 'Sovereign Gold Bond', kind: 'asset', assetClass: 'Gold', quantity: 10, buyPrice: 6200, currentPrice: 7450, notes: '2.5% coupon', updatedAt: nowISO },
        { id: uid(), name: 'Tech Equity Basket', kind: 'asset', assetClass: 'Stocks', quantity: 25, buyPrice: 1450, currentPrice: 1710, notes: 'Direct equity', updatedAt: nowISO },
        { id: uid(), name: 'Cash Checking Buffer', kind: 'asset', assetClass: 'Cash', quantity: 1, buyPrice: 45000, currentPrice: 45000, notes: 'Liquid cash', updatedAt: nowISO },
        { id: uid(), name: 'Credit Card Balance', kind: 'liability', assetClass: 'Credit Card', quantity: 1, buyPrice: 8200, currentPrice: 8200, notes: 'Pay in full before due date', updatedAt: nowISO },
      ];
      for (const p of demoPortfolio) await idbPut(STORES.portfolio, p);
      state.portfolio = demoPortfolio;
    }

    if (!state.family.length) {
      const demoFamily = [
        { id: uid(), kind: 'split', title: 'Family Sunday Dinner', amount: 3600, paidBy: 'You', participants: ['You', 'Mom', 'Dad', 'Sister'], settled: false, date: shiftISO(base, -2) },
        { id: uid(), kind: 'split', title: 'Weekend Goa Trip Fuel', amount: 4200, paidBy: 'Rahul', participants: ['You', 'Rahul', 'Aman'], settled: false, date: shiftISO(base, -9) },
        { id: uid(), kind: 'iou', person: 'Rohan (Friend)', amount: 2500, direction: 'lent', dueDate: shiftISO(base, 14), notes: 'Concert tickets', settled: false, date: shiftISO(base, -5) },
        { id: uid(), kind: 'reminder', title: 'Home Broadband Bill', amount: 999, dueDate: shiftISO(base, 4), cadence: 'monthly', done: false },
        { id: uid(), kind: 'reminder', title: 'Health Insurance Renewal', amount: 14500, dueDate: shiftISO(base, 21), cadence: 'yearly', done: false },
      ];
      for (const f of demoFamily) await idbPut(STORES.family, f);
      state.family = demoFamily;
    }

    if (!state.cooloff.length) {
      const demoCool = [
        { id: uid(), title: 'Wireless Noise-Canceling Headphones', price: 14999, category: 'Shopping', expiresAt: Date.now() + 36 * 3600 * 1000, status: 'cooling', createdAt: nowISO },
        { id: uid(), title: 'Limited-Edition Sneakers (FOMO Sale)', price: 6499, category: 'Shopping', expiresAt: Date.now() - 4 * 3600 * 1000, status: 'saved', createdAt: nowISO },
      ];
      for (const c of demoCool) await idbPut(STORES.cooloff, c);
      state.cooloff = demoCool;
    }

    toast('Sample workspace loaded across Dashboard, Goals, Portfolio & Family Hub.');
    celebrate();
    return true;
  }

  // ------------------------------------------------------------------
  // Command Palette (Ctrl+K / Cmd+K)
  // ------------------------------------------------------------------
  function initCommandPalette() {
    const actions = [
      { icon: 'bi-grid-1x2-fill', label: 'Go to Dashboard', hint: '/', run: () => { location.href = '/'; } },
      { icon: 'bi-arrow-left-right', label: 'Add New Transaction', hint: '/transactions', run: () => { location.href = '/transactions?add=1'; } },
      { icon: 'bi-cloud-arrow-up-fill', label: 'Import Bank / UPI / Broker Data', hint: '/import', run: () => { location.href = '/import'; } },
      { icon: 'bi-people-fill', label: 'Family Hub, Splits & IOUs', hint: '/family', run: () => { location.href = '/family'; } },
      { icon: 'bi-chat-dots-fill', label: 'Ask Koshly', hint: '/assistant', run: () => { location.href = '/assistant'; } },
      { icon: 'bi-graph-up-arrow', label: 'Open Analytics', hint: '/analytics', run: () => { location.href = '/analytics'; } },
      { icon: 'bi-cloud-sun-fill', label: 'Cashflow Weather Radar (90d)', hint: '/forecast', run: () => { location.href = '/forecast'; } },
      { icon: 'bi-hourglass-split', label: 'Money Lab (Life-Hours & Cool-Off)', hint: '/lab', run: () => { location.href = '/lab'; } },
      { icon: 'bi-activity', label: 'Money Pulse, Audio & Wrapped PNG', hint: '/pulse', run: () => { location.href = '/pulse'; } },
      { icon: 'bi-shield-exclamation', label: 'Scam Firewall & Vampire Hunter', hint: '/shield', run: () => { location.href = '/shield'; } },
      { icon: 'bi-newspaper', label: 'Global Finance News (Live)', hint: '/news', run: () => { location.href = '/news'; } },
      { icon: 'bi-bell-fill', label: 'Notifications & Statement Alerts', hint: '/notifications', run: () => { location.href = '/notifications'; } },
      { icon: 'bi-clock-history', label: 'Toggle Life-Hours View (₹ ↔ hrs)', hint: 'Lens', run: () => toggleLifeHours() },
      { icon: 'bi-wallet2', label: 'Manage Budgets', hint: '/budgets', run: () => { location.href = '/budgets'; } },
      { icon: 'bi-bullseye', label: 'Savings Goals', hint: '/goals', run: () => { location.href = '/goals'; } },
      { icon: 'bi-pie-chart-fill', label: 'Portfolio & Net Worth', hint: '/portfolio', run: () => { location.href = '/portfolio'; } },
      { icon: 'bi-stars', label: 'Smart Insights & Health Score', hint: '/insights', run: () => { location.href = '/insights'; } },
      { icon: 'bi-controller', label: 'Finance Arcade (Mini-Games)', hint: '/arcade', run: () => { location.href = '/arcade'; } },
      { icon: 'bi-gear-fill', label: 'Settings & Encrypted Vault', hint: '/settings', run: () => { location.href = '/settings'; } },
      { icon: 'bi-eye-slash', label: 'Toggle Privacy Mask', hint: 'Hide ₹/$', run: () => togglePrivacy() },
      { icon: 'bi-palette', label: 'Theme: Forest Spark', hint: 'Palette', run: () => setTheme('forest') },
      { icon: 'bi-sun', label: 'Theme: Editorial Ivory', hint: 'Palette', run: () => setTheme('ivory') },
      { icon: 'bi-droplet', label: 'Theme: Mint Studio', hint: 'Palette', run: () => setTheme('mint') },
      { icon: 'bi-water', label: 'Theme: Ocean Sapphire', hint: 'Palette', run: () => setTheme('ocean') },
      { icon: 'bi-moon-stars', label: 'Toggle Light / Dark Mode', hint: 'Active Theme', run: () => toggleColorMode() },
    ];

    function open() {
      let backdrop = $('cmdModal');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'cmdModal';
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
          <div class="modal-card" role="dialog" aria-label="Command palette">
            <input id="cmdSearch" type="search" placeholder="Jump to page, switch theme, toggle privacy..." autocomplete="off">
            <div id="cmdList" class="cmd-list"></div>
          </div>`;
        document.body.appendChild(backdrop);
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) backdrop.classList.add('hidden');
        });
      }
      backdrop.classList.remove('hidden');
      const input = $('cmdSearch');
      const list = $('cmdList');
      input.value = '';
      const renderList = () => {
        const rawQ = input.value.trim();
        const q = rawQ.toLowerCase();
        const quickMatch = rawQ.match(/^(spent|paid|bought|got|received|earned)\s+([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:on|for|from|at)?\s*(.*)$/i);
        let quickAction = null;
        if (quickMatch) {
          const isInc = /^(got|received|earned)$/i.test(quickMatch[1]);
          const amt = parseFloat(quickMatch[2].replace(/,/g, ''));
          const desc = (quickMatch[3] || (isInc ? 'Quick Income' : 'Quick Expense')).trim();
          if (amt > 0) {
            quickAction = {
              icon: isInc ? 'bi-plus-circle-fill' : 'bi-lightning-charge-fill',
              label: `Quick-log ${isInc ? 'Income' : 'Expense'}: ${money(amt)} — "${desc}"`,
              hint: categorizeLocal(desc),
              run: async () => {
                if (!state.loaded) await loadState();
                const nowISO = new Date().toISOString();
                const tx = {
                  id: uid(), type: isInc ? 'income' : 'expense', amount: amt, description: desc,
                  category: categorizeLocal(desc), date: todayISO(), merchant: inferMerchantLocal(desc),
                  paymentMethod: 'UPI', notes: 'Quick-logged via Ctrl+K', recurring: false,
                  createdAt: nowISO, updatedAt: nowISO,
                };
                await idbPut(STORES.tx, tx);
                state.transactions.push(tx);
                toast(`Logged ${tx.type}: ${desc} (${tx.category})!`);
                setTimeout(() => location.reload(), 400);
              },
            };
          }
        }
        const filtered = actions.filter((a) => !q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q));
        const items = quickAction ? [quickAction, ...filtered] : filtered;
        list.innerHTML = items.map((a, idx) => `
          <button type="button" class="cmd-item" data-cmd-idx="${idx}">
            <i class="bi ${a.icon}"></i>
            <span>${esc(a.label)}</span>
            <span class="cmd-hint">${esc(a.hint)}</span>
          </button>`).join('') || '<p class="muted" style="padding:12px;">No matching commands. Try: "spent 450 on swiggy"</p>';
        list.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            backdrop.classList.add('hidden');
            items[Number(btn.dataset.cmdIdx)].run();
          });
        });
      };
      input.oninput = renderList;
      renderList();
      setTimeout(() => input.focus(), 20);
    }

    $('cmdTrigger')?.addEventListener('click', open);
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      } else if (e.key === 'Escape') {
        $('cmdModal')?.classList.add('hidden');
      }
    });
  }

  // ------------------------------------------------------------------
  // App Lock Screen (Client-side Shield)
  // ------------------------------------------------------------------
  function enforceLockIfNeeded() {
    if (!state.settings.passcodeHash) return;
    if (sessionStorage.getItem('ea_unlocked') === '1') return;

    const overlay = document.createElement('div');
    overlay.id = 'eaLockOverlay';
    overlay.className = 'lock-overlay';
    overlay.innerHTML = `
      <form class="lock-box" id="lockForm">
        <div class="brand-mark" style="margin:auto;width:52px;height:52px;font-size:24px;"><i class="bi bi-shield-lock-fill"></i></div>
        <h2>Vault Locked</h2>
        <p>Enter your local passcode to unlock your finance workspace.</p>
        <input id="lockInput" type="password" placeholder="••••••" autocomplete="current-password" required autofocus>
        <button type="submit" class="btn-accent full">Unlock Workspace</button>
        <p id="lockErr" style="color:#F87171;margin:10px 0 0;min-height:18px;"></p>
      </form>`;
    document.body.appendChild(overlay);
    $('lockForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await window.EA_CRYPTO.verifyPasscode($('lockInput').value, state.settings.passcodeHash);
      if (ok) {
        sessionStorage.setItem('ea_unlocked', '1');
        overlay.remove();
      } else {
        $('lockErr').textContent = 'Incorrect passcode. Try again.';
        $('lockInput').value = '';
      }
    });
  }

  // ------------------------------------------------------------------
  // Shared Shell Boot
  // ------------------------------------------------------------------
  function initShell() {
    // Instant theme paint from localStorage to prevent flash
    try {
      const saved = localStorage.getItem('ea_theme');
      const savedMode = localStorage.getItem('ea_mode');
      if (THEMES.includes(saved)) document.documentElement.dataset.theme = saved;
      if (savedMode === 'dark' || savedMode === 'light') document.documentElement.dataset.mode = savedMode;
    } catch {}

    const sidebar = $('sidebar');
    const overlay = $('sidebarOverlay');
    $('mobileMenu')?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      overlay?.classList.toggle('show', sidebar?.classList.contains('open'));
    });
    overlay?.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('show');
    });

    $('desktopCollapse')?.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-minimized');
      const icon = $('desktopCollapse').querySelector('i');
      if (icon) {
        icon.className = document.body.classList.contains('sidebar-minimized')
          ? 'bi bi-chevron-bar-right' : 'bi bi-chevron-bar-left';
      }
      setTimeout(() => window.dispatchEvent(new Event('resize')), 280);
    });

    $('privacyToggle')?.addEventListener('click', togglePrivacy);
    $('lifeHoursToggle')?.addEventListener('click', toggleLifeHours);
    $('themeToggle')?.addEventListener('click', toggleColorMode);
    $('fullscreenBtn')?.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    initCommandPalette();
    window.EA_NATIVE?.checkBiometricLock?.();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/static/sw.js').catch(() => {});
      });
    }
  }

  return {
    STORES,
    DEFAULT_BUDGETS,
    CATEGORIES,
    SYMBOLS,
    THEMES,
    DEFAULT_ARCADE,
    state,
    $,
    openDB,
    idbAll,
    idbPut,
    idbDelete,
    idbClear,
    idbReplaceVault,
    loadState,
    persistSettings,
    persistBudgets,
    persistArcade,
    uid,
    todayISO,
    shiftISO,
    currencySymbol,
    money,
    exact,
    esc,
    normText,
    toast,
    toastUndo,
    setFxCache,
    convertAmount,
    softDelete,
    restoreFromTrash,
    deleteTrashItem,
    emptyTrash,
    cssVar,
    applyTheme,
    setTheme,
    togglePrivacy,
    toggleLifeHours,
    hourlyRate,
    chartPalette,
    renderChart,
    celebrate,
    categorize,
    categorizeLocal,
    learnCategoryRule,
    inferMerchantLocal,
    findDuplicates,
    analyze,
    computePortfolioTotals,
    loadDemoDataset,
    enforceLockIfNeeded,
    initShell,
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.EA_CORE.initShell();
});
