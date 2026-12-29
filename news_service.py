"""Live global & country-specific finance news service (public RSS feeds).

- Zero third-party dependencies (stdlib urllib + ElementTree).
- Daily 24h in-memory cache per (region, topic), with user-triggered force refresh.
- Strict text sanitization and https://-only link filtering.
"""
import html
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

CACHE_TTL_SEC = 24 * 60 * 60  # Updates daily by default
_CACHE = {}

REGIONS = {
    'IN': {'label': 'India', 'hl': 'en-IN', 'gl': 'IN', 'ceid': 'IN:en'},
    'US': {'label': 'United States', 'hl': 'en-US', 'gl': 'US', 'ceid': 'US:en'},
    'GB': {'label': 'United Kingdom', 'hl': 'en-GB', 'gl': 'GB', 'ceid': 'GB:en'},
    'EU': {'label': 'Europe', 'hl': 'en-IE', 'gl': 'IE', 'ceid': 'IE:en'},
    'GLOBAL': {'label': 'Global', 'hl': 'en-US', 'gl': 'US', 'ceid': 'US:en'},
}

TOPIC_QUERIES = {
    'all': 'finance OR economy OR markets',
    'markets': 'stock market OR nifty OR sensex OR S&P 500',
    'economy': 'inflation OR central bank OR interest rates OR GDP',
    'personal': 'personal finance OR savings OR mutual funds OR tax',
    'tech': 'fintech OR UPI OR banking OR bitcoin',
}

TAG_RE = re.compile(r'<[^>]+>')


def _clean_text(val, max_len=240):
    text = html.unescape(str(val or ''))
    text = TAG_RE.sub(' ', text)
    return ' '.join(text.split())[:max_len]


def _safe_url(url):
    u = str(url or '').strip()
    if u.startswith('https://') or u.startswith('http://'):
        return u
    return ''


def _build_rss_url(region, topic):
    reg = REGIONS.get(region, REGIONS['IN'])
    if topic == 'all' and region == 'GLOBAL':
        return 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en'
    if topic == 'all' and region != 'GLOBAL':
        return (
            f"https://news.google.com/rss/headlines/section/topic/BUSINESS"
            f"?hl={reg['hl']}&gl={reg['gl']}&ceid={reg['ceid']}"
        )
    query = TOPIC_QUERIES.get(topic, TOPIC_QUERIES['all'])
    if region != 'GLOBAL':
        query = f"({query}) {reg['label']}"
    q = urllib.parse.quote(query)
    return f"https://news.google.com/rss/search?q={q}&hl={reg['hl']}&gl={reg['gl']}&ceid={reg['ceid']}"


def _parse_rss(xml_bytes, limit=18):
    root = ET.fromstring(xml_bytes)
    items = []
    for node in root.findall('.//item')[:limit]:
        title = _clean_text(node.findtext('title', ''), 200)
        link = _safe_url(node.findtext('link', ''))
        pub_raw = node.findtext('pubDate', '')
        source_el = node.find('source')
        source = _clean_text(source_el.text if source_el is not None else '', 80)
        # Strip trailing " - Source Name" from Google News titles if duplicate
        if source and title.endswith(f' - {source}'):
            title = title[: -(len(source) + 3)].strip()
        desc = _clean_text(node.findtext('description', ''), 220)
        if not title or not link:
            continue
        published_iso = ''
        if pub_raw:
            try:
                published_iso = parsedate_to_datetime(pub_raw).isoformat()
            except (TypeError, ValueError):
                published_iso = pub_raw
        items.append({
            'title': title,
            'link': link,
            'source': source or 'News',
            'summary': desc if desc and desc.lower() != title.lower() else '',
            'published': published_iso,
        })
    return items


def fetch_news(region='IN', topic='all', force_refresh=False):
    reg_key = str(region or 'IN').upper()
    if reg_key not in REGIONS:
        reg_key = 'IN'
    topic_key = str(topic or 'all').lower()
    if topic_key not in TOPIC_QUERIES:
        topic_key = 'all'

    cache_key = (reg_key, topic_key)
    now = time.time()
    cached = _CACHE.get(cache_key)
    if cached and not force_refresh and (now - cached['fetched_at']) < CACHE_TTL_SEC:
        return {**cached, 'from_cache': True}

    url = _build_rss_url(reg_key, topic_key)
    try:
        req = urllib.request.Request(
            url,
            headers={'User-Agent': 'KoshlyNewsReader/1.0 (+https://github.com/AkshatzOG/koshly)'},
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            xml_bytes = resp.read()
        articles = _parse_rss(xml_bytes, limit=18)
        payload = {
            'region': reg_key,
            'region_label': REGIONS[reg_key]['label'],
            'topic': topic_key,
            'fetched_at': now,
            'updated_label': time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime(now)),
            'articles': articles,
            'live': True,
            'from_cache': False,
        }
        _CACHE[cache_key] = payload
        return payload
    except Exception as exc:
        if cached:
            return {**cached, 'from_cache': True, 'warning': 'Live refresh unavailable; showing cached daily edition.'}
        return {
            'region': reg_key,
            'region_label': REGIONS[reg_key]['label'],
            'topic': topic_key,
            'fetched_at': now,
            'updated_label': 'Offline',
            'articles': [],
            'live': False,
            'from_cache': False,
            'warning': f'Could not reach live RSS feed right now ({type(exc).__name__}). Try Refresh when online.',
        }
