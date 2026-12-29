/* =========================================================================
   KOSHLY V12 — Global Multi-Language Support (8 Languages + RTL for Arabic)
   English, हिन्दी, Español, Français, Deutsch, Português, 日本語, العربية
   ========================================================================= */
window.EA_I18N = (() => {
  const LANG_KEY = 'koshly_lang';
  const DICTS = {
    en: {
      dir: 'ltr', label: 'English',
      nav_overview: 'Overview', nav_tx: 'Transactions', nav_budgets: 'Budgets', nav_goals: 'Savings Goals',
      nav_portfolio: 'Portfolio', nav_family: 'Family & Splits', nav_import: 'Import Hub',
      nav_analytics: 'Analytics', nav_forecast: 'Weather Radar', nav_insights: 'Smart Insights',
      nav_lab: 'Money Lab', nav_pulse: 'Money Pulse', nav_news: 'Live News', nav_arcade: 'Arcade',
      nav_shield: 'Scam Shield', nav_notifs: 'Notifications', nav_ask: 'Ask Koshly', nav_settings: 'Vault & Settings',
      grp_core: 'Core', grp_wealth: 'Wealth & Family', grp_plan: 'Plan & Insights', grp_discover: 'Discover & Tools', grp_system: 'System',
      add_btn: 'Add', search_ph: 'Search or log...',
      hero_title: 'Your money, clarified.',
      qa_add: 'Add Expense / Income', qa_split: 'Split Bill', qa_import: 'Import Statement', qa_radar: 'Weather Radar', qa_news: "Today's News", qa_alerts: 'Alerts',
    },
    hi: {
      dir: 'ltr', label: 'हिन्दी',
      nav_overview: 'अवलोकन', nav_tx: 'लेन-देन', nav_budgets: 'बजट', nav_goals: 'बचत लक्ष्य',
      nav_portfolio: 'पोर्टफोलियो', nav_family: 'परिवार और बंटवारा', nav_import: 'इंपोर्ट हब',
      nav_analytics: 'विश्लेषण', nav_forecast: 'वेदर रडार', nav_insights: 'स्मार्ट सुझाव',
      nav_lab: 'मनी लैब', nav_pulse: 'मनी पल्स', nav_news: 'ताज़ा खबरें', nav_arcade: 'आर्केड',
      nav_shield: 'स्कैम शील्ड', nav_notifs: 'सूचनाएं', nav_ask: 'कोशली से पूछें', nav_settings: 'वॉल्ट और सेटिंग्स',
      grp_core: 'मुख्य', grp_wealth: 'संपत्ति और परिवार', grp_plan: 'योजना और विश्लेषण', grp_discover: 'खोज और टूल्स', grp_system: 'सिस्टम',
      add_btn: 'जोड़ें', search_ph: 'खोजें या लिखें...',
      hero_title: 'आपका पैसा, बिल्कुल साफ।',
      qa_add: 'खर्च / आय जोड़ें', qa_split: 'बिल बाँटें', qa_import: 'स्टेटमेंट इंपोर्ट', qa_radar: 'वेदर रडार', qa_news: 'आज की खबरें', qa_alerts: 'अलर्ट',
    },
    es: {
      dir: 'ltr', label: 'Español',
      nav_overview: 'Resumen', nav_tx: 'Movimientos', nav_budgets: 'Presupuestos', nav_goals: 'Metas',
      nav_portfolio: 'Portafolio', nav_family: 'Familia y Gastos', nav_import: 'Importar',
      nav_analytics: 'Análisis', nav_forecast: 'Pronóstico', nav_insights: 'Ideas',
      nav_lab: 'Laboratorio', nav_pulse: 'Pulso', nav_news: 'Noticias', nav_arcade: 'Juegos',
      nav_shield: 'Antifraude', nav_notifs: 'Alertas', nav_ask: 'Pregunta', nav_settings: 'Bóveda y Ajustes',
      grp_core: 'Principal', grp_wealth: 'Riqueza y Familia', grp_plan: 'Planificar', grp_discover: 'Descubrir', grp_system: 'Sistema',
      add_btn: 'Añadir', search_ph: 'Buscar o anotar...',
      hero_title: 'Tu dinero, más claro.',
      qa_add: 'Añadir Gasto / Ingreso', qa_split: 'Dividir Cuenta', qa_import: 'Importar CSV', qa_radar: 'Pronóstico 90d', qa_news: 'Noticias Hoy', qa_alerts: 'Alertas',
    },
    fr: {
      dir: 'ltr', label: 'Français',
      nav_overview: 'Aperçu', nav_tx: 'Transactions', nav_budgets: 'Budgets', nav_goals: 'Objectifs',
      nav_portfolio: 'Portefeuille', nav_family: 'Famille & Partage', nav_import: 'Importer',
      nav_analytics: 'Analytique', nav_forecast: 'Radar Météo', nav_insights: 'Conseils',
      nav_lab: 'Labo Argent', nav_pulse: 'Pouls', nav_news: 'Actualités', nav_arcade: 'Arcade',
      nav_shield: 'Bouclier', nav_notifs: 'Notifications', nav_ask: 'Demander', nav_settings: 'Coffre & Réglages',
      grp_core: 'Essentiel', grp_wealth: 'Patrimoine', grp_plan: 'Prévision', grp_discover: 'Découvrir', grp_system: 'Système',
      add_btn: 'Ajouter', search_ph: 'Rechercher...',
      hero_title: 'Votre argent, en clair.',
      qa_add: 'Ajouter', qa_split: 'Partager', qa_import: 'Importer', qa_radar: 'Prévision', qa_news: 'Actus', qa_alerts: 'Alertes',
    },
    de: {
      dir: 'ltr', label: 'Deutsch',
      nav_overview: 'Übersicht', nav_tx: 'Umsätze', nav_budgets: 'Budgets', nav_goals: 'Sparziele',
      nav_portfolio: 'Portfolio', nav_family: 'Familie', nav_import: 'Import',
      nav_analytics: 'Analyse', nav_forecast: 'Prognose', nav_insights: 'Einblicke',
      nav_lab: 'Geld-Labor', nav_pulse: 'Puls', nav_news: 'Nachrichten', nav_arcade: 'Arcade',
      nav_shield: 'Betrugsschutz', nav_notifs: 'Mitteilungen', nav_ask: 'Frag Koshly', nav_settings: 'Tresor & Setup',
      grp_core: 'Kern', grp_wealth: 'Vermögen', grp_plan: 'Planung', grp_discover: 'Entdecken', grp_system: 'System',
      add_btn: 'Neu', search_ph: 'Suchen...',
      hero_title: 'Dein Geld, klar im Blick.',
      qa_add: 'Ausgabe / Einnahme', qa_split: 'Teilen', qa_import: 'Importieren', qa_radar: 'Wetterradar', qa_news: 'News', qa_alerts: 'Warnungen',
    },
    pt: {
      dir: 'ltr', label: 'Português',
      nav_overview: 'Visão Geral', nav_tx: 'Transações', nav_budgets: 'Orçamentos', nav_goals: 'Metas',
      nav_portfolio: 'Portfólio', nav_family: 'Família', nav_import: 'Importar',
      nav_analytics: 'Análises', nav_forecast: 'Previsão', nav_insights: 'Insights',
      nav_lab: 'Laboratório', nav_pulse: 'Pulso', nav_news: 'Notícias', nav_arcade: 'Arcade',
      nav_shield: 'Proteção', nav_notifs: 'Alertas', nav_ask: 'Perguntar', nav_settings: 'Cofre e Ajustes',
      grp_core: 'Principal', grp_wealth: 'Patrimônio', grp_plan: 'Plano', grp_discover: 'Descobrir', grp_system: 'Sistema',
      add_btn: 'Adicionar', search_ph: 'Buscar...',
      hero_title: 'Seu dinheiro, bem claro.',
      qa_add: 'Adicionar', qa_split: 'Dividir Conta', qa_import: 'Importar', qa_radar: 'Previsão', qa_news: 'Notícias', qa_alerts: 'Alertas',
    },
    ja: {
      dir: 'ltr', label: '日本語',
      nav_overview: '概要', nav_tx: '取引履歴', nav_budgets: '予算', nav_goals: '貯蓄目標',
      nav_portfolio: '資産', nav_family: '家族・割り勘', nav_import: 'インポート',
      nav_analytics: '分析', nav_forecast: '収支予報', nav_insights: 'インサイト',
      nav_lab: 'マネーラボ', nav_pulse: 'パルス', nav_news: 'ニュース', nav_arcade: 'ゲーム',
      nav_shield: '詐欺防止', nav_notifs: '通知', nav_ask: '質問する', nav_settings: '設定・金庫',
      grp_core: '基本', grp_wealth: '資産・家族', grp_plan: '計画', grp_discover: 'ツール', grp_system: 'システム',
      add_btn: '追加', search_ph: '検索・入力...',
      hero_title: 'あなたのお金を、もっと明確に。',
      qa_add: '取引を追加', qa_split: '割り勘', qa_import: '取り込み', qa_radar: '収支予報', qa_news: 'ニュース', qa_alerts: '通知',
    },
    ar: {
      dir: 'rtl', label: 'العربية',
      nav_overview: 'نظرة عامة', nav_tx: 'المعاملات', nav_budgets: 'الميزانية', nav_goals: 'أهداف التوفير',
      nav_portfolio: 'المحفظة', nav_family: 'العائلة والمشاركة', nav_import: 'استيراد',
      nav_analytics: 'التحليلات', nav_forecast: 'رادار السيولة', nav_insights: 'رؤى ذكية',
      nav_lab: 'مختبر المال', nav_pulse: 'نبض المال', nav_news: 'الأخبار', nav_arcade: 'ألعاب',
      nav_shield: 'درع الحماية', nav_notifs: 'الإشعارات', nav_ask: 'اسأل كوشلي', nav_settings: 'الخزنة والإعدادات',
      grp_core: 'الأساسيات', grp_wealth: 'الثروة والعائلة', grp_plan: 'التخطيط', grp_discover: 'أدوات', grp_system: 'النظام',
      add_btn: 'إضافة', search_ph: 'بحث أو تسجيل...',
      hero_title: 'أموالك بوضوح تام.',
      qa_add: 'إضافة معاملة', qa_split: 'تقسيم فاتورة', qa_import: 'استيراد كشف', qa_radar: 'التوقعات', qa_news: 'الأخبار', qa_alerts: 'التنبيهات',
    },
  };

  function getLang() {
    try {
      const l = localStorage.getItem(LANG_KEY) || 'en';
      return DICTS[l] ? l : 'en';
    } catch { return 'en'; }
  }

  function apply(lang) {
    const code = DICTS[lang] ? lang : getLang();
    const d = DICTS[code];
    document.documentElement.lang = code;
    document.documentElement.dir = d.dir || 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (d[k]) el.textContent = d[k];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
      const k = el.dataset.i18nPh;
      if (d[k]) el.placeholder = d[k];
    });
    try { localStorage.setItem(LANG_KEY, code); } catch {}
  }

  function mountPicker() {
    const sel = document.getElementById('langSelect');
    if (!sel) return;
    sel.value = getLang();
    sel.addEventListener('change', () => {
      apply(sel.value);
      window.EA_CORE?.toast(`Language switched to ${DICTS[sel.value].label}`);
    });
  }

  return { DICTS, getLang, apply, mountPicker };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.EA_I18N.apply();
  window.EA_I18N.mountPicker();
});
