/* =========================================================================
   KOSHLY V12 — Workspace Mode Switcher (All / Personal / Family / Business),
   Persistent Sidebar Scroll, Collapsible Groups, Mobile Nav, and Glossary.
   ========================================================================= */
window.EA_UX = (() => {
  const WS_KEY = 'koshly_workspace_mode';
  const WS_MAP = {
    all: null, // show everything
    personal: new Set(['/', '/transactions', '/budgets', '/goals', '/portfolio', '/analytics', '/forecast', '/insights', '/lab', '/pulse', '/news', '/arcade', '/shield', '/notifications', '/assistant', '/settings']),
    family: new Set(['/', '/family', '/budgets', '/goals', '/transactions', '/import', '/shield', '/notifications', '/news', '/assistant', '/settings']),
    business: new Set(['/', '/transactions', '/import', '/analytics', '/forecast', '/insights', '/notifications', '/assistant', '/settings']),
  };

  function getWorkspace() {
    try {
      const m = localStorage.getItem(WS_KEY) || 'all';
      return Object.prototype.hasOwnProperty.call(WS_MAP, m) ? m : 'all';
    } catch {
      return 'all';
    }
  }

  function applyWorkspace(mode) {
    const clean = Object.prototype.hasOwnProperty.call(WS_MAP, mode) ? mode : 'all';
    const allow = WS_MAP[clean];
    document.documentElement.dataset.workspace = clean;

    document.querySelectorAll('.ws-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ws === clean);
    });

    document.querySelectorAll('.sidebar-scroll .nav-link').forEach((link) => {
      const href = link.getAttribute('href') || '';
      const norm = href.replace(/\.html($|\?)/, '$1').replace(/\/index$/, '/');
      const key = norm === 'index' ? '/' : norm;
      const isCurrent = link.classList.contains('active');
      const show = !allow || isCurrent || allow.has(key);
      link.classList.toggle('ws-hidden', !show);
    });

    // Hide empty sidebar groups (except ones containing the active page)
    document.querySelectorAll('[data-nav-group]').forEach((sec) => {
      const visible = sec.querySelectorAll('.nav-link:not(.ws-hidden)').length;
      sec.classList.toggle('ws-group-empty', visible === 0);
      if (visible > 0 && clean !== 'all') sec.classList.remove('is-collapsed');
    });

    const heroBadge = document.getElementById('heroWorkspaceBadge');
    if (heroBadge) {
      const labels = { all: 'All Mode', personal: 'Personal Mode', family: 'Family Mode', business: 'Business Mode' };
      const icons = { all: 'bi-grid-3x3-gap', personal: 'bi-person-fill', family: 'bi-people-fill', business: 'bi-briefcase-fill' };
      heroBadge.innerHTML = `<i class="bi ${icons[clean]}"></i> ${labels[clean]}`;
    }
  }

  function setWorkspace(mode) {
    const clean = Object.prototype.hasOwnProperty.call(WS_MAP, mode) ? mode : 'all';
    try { localStorage.setItem(WS_KEY, clean); } catch {}
    applyWorkspace(clean);
    window.dispatchEvent(new CustomEvent('ea:workspacechange', { detail: { mode: clean } }));
  }

  return { getWorkspace, setWorkspace, applyWorkspace };
})();

document.addEventListener('DOMContentLoaded', () => {
  const GROUP_KEY = 'koshly_nav_collapsed_v1';
  const SCROLL_KEY = 'koshly_sidebar_scroll_v1';
  const scroller = document.querySelector('.sidebar-scroll');

  // 1. Collapsible sidebar groups (always keep active page's group open)
  let collapsed = {};
  try { collapsed = JSON.parse(localStorage.getItem(GROUP_KEY) || '{}') || {}; } catch {}

  document.querySelectorAll('[data-nav-group]').forEach((section) => {
    const id = section.dataset.navGroup;
    const toggle = section.querySelector('.nav-group-toggle');
    const linksWrap = section.querySelector('.nav-group-links');
    if (!toggle || !linksWrap) return;

    const hasActive = !!linksWrap.querySelector('.nav-link.active');
    const isCollapsed = hasActive ? false : (collapsed[id] !== undefined ? !!collapsed[id] : section.dataset.defaultCollapsed === 'true');
    section.classList.toggle('is-collapsed', isCollapsed);

    toggle.addEventListener('click', () => {
      const next = !section.classList.contains('is-collapsed');
      section.classList.toggle('is-collapsed', next);
      collapsed[id] = next;
      try { localStorage.setItem(GROUP_KEY, JSON.stringify(collapsed)); } catch {}
    });
  });

  // 1B. Workspace Mode Switcher (All / Personal / Family / Business)
  document.querySelectorAll('.ws-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.EA_UX.setWorkspace(btn.dataset.ws);
      window.EA_CORE?.toast?.(`Workspace: ${btn.textContent} mode`);
    });
  });
  window.EA_UX.applyWorkspace(window.EA_UX.getWorkspace());

  // 2. Persist sidebar scroll position across page navigation
  if (scroller) {
    try {
      const savedTop = Number(sessionStorage.getItem(SCROLL_KEY));
      if (Number.isFinite(savedTop) && savedTop > 0) {
        requestAnimationFrame(() => {
          scroller.scrollTop = savedTop;
        });
      }
    } catch {}

    const saveScroll = () => {
      try { sessionStorage.setItem(SCROLL_KEY, String(scroller.scrollTop)); } catch {}
    };
    scroller.addEventListener('scroll', saveScroll, { passive: true });
    window.addEventListener('beforeunload', saveScroll);
    scroller.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', saveScroll);
    });
  }

  // 3. Mobile bottom bar "More" opens drawer
  document.getElementById('mobileMoreBtn')?.addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar?.classList.toggle('open');
    overlay?.classList.toggle('show', sidebar?.classList.contains('open'));
  });

  // 4. Interactive Plain-English Finance Glossary Tooltips
  let tipPop = null;
  document.addEventListener('click', (e) => {
    const trg = e.target.closest('[data-tip]');
    if (!trg) {
      tipPop?.remove();
      tipPop = null;
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    tipPop?.remove();
    const key = trg.dataset.tip.toLowerCase();
    const text = (window.EA_AGENT?.GLOSSARY?.[key]) || trg.dataset.tip;
    tipPop = document.createElement('div');
    tipPop.className = 'gloss-pop';
    tipPop.textContent = text;
    document.body.appendChild(tipPop);
    const rect = trg.getBoundingClientRect();
    tipPop.style.top = `${Math.min(window.innerHeight - 120, rect.bottom + 8)}px`;
    tipPop.style.left = `${Math.max(12, Math.min(window.innerWidth - 312, rect.left - 10))}px`;
  });
});
