"""Live currency exchange rate service (zero fake/hardcoded fallback rates).

Uses open.er-api.com (no API key required) with a 6-hour cache per base currency.
If unreachable, honestly returns live=False with zero fabricated rates.
"""
import json
import time
import urllib.request

CACHE_TTL_SEC = 6 * 60 * 60
_CACHE = {}

SUPPORTED_CURRENCIES = {
    'INR': {'symbol': '₹', 'name': 'Indian Rupee', 'locale': 'en-IN'},
    'USD': {'symbol': '$', 'name': 'US Dollar', 'locale': 'en-US'},
    'EUR': {'symbol': '€', 'name': 'Euro', 'locale': 'en-IE'},
    'GBP': {'symbol': '£', 'name': 'British Pound', 'locale': 'en-GB'},
    'JPY': {'symbol': '¥', 'name': 'Japanese Yen', 'locale': 'ja-JP'},
    'AED': {'symbol': 'AED ', 'name': 'UAE Dirham', 'locale': 'en-AE'},
    'SGD': {'symbol': 'S$', 'name': 'Singapore Dollar', 'locale': 'en-SG'},
    'CAD': {'symbol': 'C$', 'name': 'Canadian Dollar', 'locale': 'en-CA'},
    'AUD': {'symbol': 'A$', 'name': 'Australian Dollar', 'locale': 'en-AU'},
    'CHF': {'symbol': 'CHF ', 'name': 'Swiss Franc', 'locale': 'de-CH'},
    'BRL': {'symbol': 'R$', 'name': 'Brazilian Real', 'locale': 'pt-BR'},
    'ZAR': {'symbol': 'R ', 'name': 'South African Rand', 'locale': 'en-ZA'},
}


def get_rates(base='INR', force=False):
    base_code = str(base or 'INR').upper()
    if base_code not in SUPPORTED_CURRENCIES:
        base_code = 'INR'

    now = time.time()
    cached = _CACHE.get(base_code)
    if cached and not force and (now - cached['fetched_at']) < CACHE_TTL_SEC:
        return {**cached, 'from_cache': True}

    url = f'https://open.er-api.com/v6/latest/{base_code}'
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'KoshlyFX/1.0'})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode('utf-8'))
        if data.get('result') != 'success' or not isinstance(data.get('rates'), dict):
            raise ValueError('Unexpected FX response')
        filtered = {code: data['rates'][code] for code in SUPPORTED_CURRENCIES if code in data['rates']}
        payload = {
            'base': base_code,
            'rates': filtered,
            'live': True,
            'from_cache': False,
            'fetched_at': now,
            'updated_label': str(data.get('time_last_update_utc') or time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime(now))),
            'source': 'open.er-api.com',
        }
        _CACHE[base_code] = payload
        return payload
    except Exception as exc:
        if cached:
            return {**cached, 'from_cache': True, 'warning': 'Could not refresh FX rates; showing last verified snapshot.'}
        return {
            'base': base_code,
            'rates': {},
            'live': False,
            'from_cache': False,
            'fetched_at': now,
            'updated_label': 'Offline',
            'source': 'open.er-api.com',
            'warning': f'Live FX rates unavailable ({type(exc).__name__}). Refusing to display guessed rates.',
        }
