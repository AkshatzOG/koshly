/* =========================================================================
   KOSHLY V12 — Persistent Sidebar Scroll, Collapsible Groups, Mobile Nav,
   and Plain-English Finance Glossary Tooltips (`[data-tip]`).
   ========================================================================= */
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

  // 2. PERSIST SIDEBAR SCROLL POSITION ACROSS PAGE NAVIGATION!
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
