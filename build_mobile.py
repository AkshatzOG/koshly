"""Export Koshly's 22 Jinja pages + offline static assets into mobile_dist/
for packaging as an Android APK / iOS IPA (via Capacitor) or Tauri desktop app.

The exported bundle runs 100% locally offline inside WebView using IndexedDB,
Web Crypto AES-256-GCM, all 8 themes, 8 languages, Arcade, UPI QR, etc.
Injects mobile-offline.js ONLY into the exported copy so /api/* requests
fail cleanly and instantly without noisy network errors inside native WebViews.
"""
import re
import shutil
from pathlib import Path

from app import app

ROUTES = {
    '/': 'index.html',
    '/transactions': 'transactions.html',
    '/import': 'import.html',
    '/analytics': 'analytics.html',
    '/forecast': 'forecast.html',
    '/lab': 'lab.html',
    '/pulse': 'pulse.html',
    '/shield': 'shield.html',
    '/news': 'news.html',
    '/notifications': 'notifications.html',
    '/budgets': 'budgets.html',
    '/goals': 'goals.html',
    '/family': 'family.html',
    '/portfolio': 'portfolio.html',
    '/insights': 'insights.html',
    '/assistant': 'assistant.html',
    '/arcade': 'arcade.html',
    '/settings': 'settings.html',
    '/privacy': 'privacy.html',
    '/terms': 'terms.html',
    '/guidelines': 'guidelines.html',
    '/security': 'security.html',
}

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'mobile_dist'

_ROUTE_KEYS = sorted((r for r in ROUTES if r != '/'), key=len, reverse=True)

_OFFLINE_SHIM_JS = """/* Injected only inside offline mobile/native WebView exports (build_mobile.py). */
(function () {
  window.KOSHLY_OFFLINE_APP = true;
  if (typeof window.fetch !== 'function') return;
  const origFetch = window.fetch.bind(window);
  function jsonResp(body, status) {
    return new Response(JSON.stringify(body), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  window.fetch = function (input, init) {
    const raw = typeof input === 'string' ? input : (input && input.url) || '';
    let path = '';
    try {
      const u = new URL(raw, window.location.origin);
      if (u.origin === window.location.origin) path = u.pathname;
    } catch (_) {
      path = raw;
    }
    if (!path.startsWith('/api/')) return origFetch(input, init);
    if (path === '/api/auth/me') {
      return Promise.resolve(jsonResp({ authenticated: false, user: null, vault: null, offline: true }, 200));
    }
    if (path === '/api/fx') {
      return Promise.resolve(jsonResp({ live: false, base: 'INR', rates: {}, offline: true, message: 'Live FX requires an internet-connected Koshly server.' }, 200));
    }
    if (path === '/api/news') {
      return Promise.resolve(jsonResp({ region: 'IN', topic: 'all', articles: [], offline: true, message: 'Live news feed requires a Koshly backend server.' }, 200));
    }
    if (path === '/api/assistant') {
      return Promise.resolve(jsonResp({ configured: false, offline: true, message: 'Using private on-device Koshly Assistant.' }, 200));
    }
    if (path === '/api/import/pdf') {
      return Promise.resolve(jsonResp({ error: 'Password-protected PDF parsing runs on the desktop app or web backend. Use CSV/SMS paste on offline Android.', offline: true }, 503));
    }
    return Promise.resolve(jsonResp({ error: 'Offline app mode — use encrypted .eavault backups or local engine.', offline: true }, 503));
  };
})();
"""


def _rewrite_html(html):
    # Static asset URLs -> relative
    html = html.replace('href="/static/', 'href="static/')
    html = html.replace('src="/static/', 'src="static/')

    # Known page links with optional query/hash
    for route in _ROUTE_KEYS:
        target = ROUTES[route]
        html = re.sub(
            rf'href="{re.escape(route)}(\?[^"#]*|#[^"]*)?"',
            lambda m, t=target: f'href="{t}{m.group(1) or ""}"',
            html,
        )
    html = re.sub(r'href="/(\?[^"#]*|#[^"]*)?"', lambda m: f'href="index.html{m.group(1) or ""}"', html)

    # Inject offline API shim before the first app script
    shim_tag = '<script src="static/js/mobile-offline.js"></script>\n  '
    if '<script src="static/libs/' in html:
        html = html.replace('<script src="static/libs/', shim_tag + '<script src="static/libs/', 1)
    elif '</body>' in html:
        html = html.replace('</body>', shim_tag + '</body>', 1)
    return html


def _rewrite_js(text):
    # Update internal route redirects inside exported mobile bundle copy only
    for route in _ROUTE_KEYS:
        target = ROUTES[route]
        text = re.sub(
            rf"(['\"]){re.escape(route)}(\?[^'\"#]*|#[^'\"]*)?\1",
            lambda m, t=target: f"{m.group(1)}{t}{m.group(2) or ''}{m.group(1)}",
            text,
        )
    text = re.sub(r"location\.href\s*=\s*'/'", "location.href = 'index.html'", text)
    return text


def build_mobile_bundle(output_dir=None):
    dest = Path(output_dir) if output_dir else OUT
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True, exist_ok=True)

    # Copy all offline static assets
    shutil.copytree(ROOT / 'static', dest / 'static')

    # Write offline shim inside exported copy only
    (dest / 'static' / 'js' / 'mobile-offline.js').write_text(_OFFLINE_SHIM_JS, encoding='utf-8')

    # Rewrite JS navigation strings inside the exported copy only
    for js_file in (dest / 'static' / 'js').glob('*.js'):
        if js_file.name == 'mobile-offline.js':
            continue
        content = js_file.read_text(encoding='utf-8')
        updated = _rewrite_js(content)
        if updated != content:
            js_file.write_text(updated, encoding='utf-8')

    # Disable service worker cache conflicts inside native WebView containers
    (dest / 'static' / 'sw.js').write_text(
        "// Native app container loads assets directly from the local package.\n",
        encoding='utf-8',
    )

    client = app.test_client()
    for route, filename in ROUTES.items():
        resp = client.get(route)
        if resp.status_code != 200:
            raise RuntimeError(f'Failed to export {route}: HTTP {resp.status_code}')
        html = _rewrite_html(resp.get_data(as_text=True))
        (dest / filename).write_text(html, encoding='utf-8')

    return dest


if __name__ == '__main__':
    out = build_mobile_bundle()
    print(f'Exported {len(ROUTES)} offline pages to {out}')
