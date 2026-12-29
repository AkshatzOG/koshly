"""Koshly V12 Smart Financial Analysis Engine.

Multi-signal categorization (user rules + weighted brand/noun lexicon +
fuzzy typo matching + payment/mandate/amount heuristics) paired with
statistical per-category anomaly detection (IQR/median), ±1-day
near-duplicate detection, weekend vs. weekday behavior ratios,
essential vs. discretionary splits, and budget exhaustion forecasting.

Pure Python stdlib — O(n) single-pass aggregations built to handle
10,000+ transactions in milliseconds.
"""
from collections import defaultdict
from datetime import date, datetime, timedelta
from difflib import SequenceMatcher
from functools import lru_cache
import math
import re

# Global multilingual + Hinglish + MCC-style suffix & brand lexicon.
# Handles English, Hindi/Hinglish, Spanish, French, German, Portuguese,
# and global bank statement tokens — even for brands never seen before.
LEXICON = {
    'Food': [
        ('swiggy', 3), ('zomato', 3), ('ubereats', 3), ('doordash', 3),
        ('deliveroo', 3), ('grubhub', 3), ('justeat', 3), ('talabat', 3),
        ('blinkit', 3), ('zepto', 3), ('instamart', 3), ('bigbasket', 3),
        ('dmart', 3), ('walmart', 2.4), ('costco', 2.4), ('aldi', 3),
        ('lidl', 3), ('carrefour', 3), ('tesco', 3), ('sainsburys', 3),
        ('whole foods', 3.2), ('trader joes', 3.2), ('starbucks', 3),
        ('third wave', 3), ('blue tokai', 3), ('dunkin', 3), ('tim hortons', 3),
        ('dominos', 3), ('mcdonalds', 3), ('kfc', 3), ('burger king', 3),
        ('chipotle', 3), ('haldiram', 3), ('chai point', 3), ('barbeque nation', 3),
        ('subway', 2), ('restaurant', 2.2), ('restaurante', 2.4), ('cafe', 2),
        ('bistro', 2.5), ('diner', 2.4), ('bakery', 2.2), ('boulangerie', 2.8),
        ('pizzeria', 2.8), ('roasters', 2.6), ('coffee', 2), ('espresso', 2.4),
        ('grocery', 2.5), ('groceries', 2.5), ('supermarket', 2.5),
        ('supermercado', 2.8), ('supermarkt', 2.8), ('mercado', 2.4),
        ('kirana', 2.8), ('sabzi', 2.8), ('mandi', 2.6), ('dhaba', 2.8),
        ('khana', 2.5), ('nashta', 2.6), ('tiffin', 2.4), ('canteen', 2.2),
        ('breakfast', 2), ('lunch', 2), ('dinner', 2), ('brunch', 2),
        ('biryani', 2.5), ('pizza', 2.2), ('burger', 2.2), ('pasta', 2.2),
        ('noodles', 2.2), ('ramen', 2.5), ('sushi', 2.5), ('tacos', 2.4),
        ('boba', 2.4), ('momos', 2.4), ('dosa', 2.4), ('paratha', 2.4),
        ('thali', 2.4), ('sweets', 2.2), ('dairy', 2.2), ('dessert', 2),
        ('cake', 2), ('ice cream', 2.2), ('juice', 1.8), ('snack', 1.8),
        ('snacks', 1.8), ('chai', 1.8), ('tea', 1.5), ('milk', 1.6),
        ('vegetables', 2), ('fruits', 2), ('food', 1.8), ('meal', 1.8),
        ('grocer', 2.4), ('foods', 2), ('eats', 2), ('kitchen', 1.9),
        ('rest', 1.2), ('groc', 2.2), ('supermkt', 2.4),
    ],
    'Travel': [
        ('makemytrip', 3), ('goibibo', 3), ('redbus', 3), ('irctc', 3),
        ('airbnb', 3), ('booking.com', 3.2), ('expedia', 3), ('skyscanner', 3),
        ('indigo', 3), ('air india', 3), ('vistara', 3), ('emirates', 3),
        ('ryanair', 3), ('delta', 2.5), ('lufthansa', 3), ('uber', 2.8),
        ('ola', 2.6), ('rapido', 3), ('indrive', 3), ('blablacar', 3),
        ('lyft', 2.8), ('grab', 2.8), ('bolt', 2.6), ('oyo', 2.8),
        ('fastag', 3), ('shell', 2.4), ('bpcl', 2.8), ('hpcl', 2.8),
        ('iocl', 2.8), ('exxon', 2.8), ('chevron', 2.8),
        ('flight', 2.5), ('vuelo', 2.8), ('airport', 2.3), ('airlines', 2.8),
        ('airways', 2.8), ('train', 2.2), ('metro', 2.2), ('rail', 2.2),
        ('transit', 2.3), ('petrol', 2.6), ('petrol pump', 3), ('diesel', 2.6),
        ('fuel', 2.4), ('gasolina', 2.8), ('gasoline', 2.6), ('essence', 2.6),
        ('tankstelle', 2.8), ('rickshaw', 2.5), ('auto', 1.8), ('cab', 2.2),
        ('taxi', 2.2), ('bus', 2), ('toll', 2.3), ('parking', 2.2),
        ('hotel', 2.4), ('motel', 2.4), ('resort', 2.4), ('hostel', 2.2),
        ('suites', 2), ('stay', 1.6), ('ticket', 1.8), ('trip', 1.8),
        ('tour', 1.8), ('tours', 2), ('holidays', 2), ('visa', 1.6),
        ('luggage', 2), ('commute', 2.4), ('travels', 2.2), ('trans', 1.3),
    ],
    'Shopping': [
        ('souled store', 3.5), ('the souled store', 3.8), ('bewakoof', 3),
        ('snitch', 3), ('myntra', 3), ('ajio', 3), ('meesho', 3),
        ('amazon', 2.8), ('flipkart', 3), ('ebay', 2.8), ('etsy', 2.8),
        ('shein', 3), ('temu', 3), ('aliexpress', 3), ('target', 2.4),
        ('bestbuy', 3), ('best buy', 3.2), ('nykaa', 3), ('sephora', 3),
        ('mamaearth', 3), ('decathlon', 3), ('ikea', 3), ('croma', 3),
        ('reliance digital', 3.5), ('vijay sales', 3.5), ('uniqlo', 3),
        ('zara', 3), ('h&m', 3), ('nike', 2.8), ('adidas', 2.8),
        ('puma', 2.8), ('apple store', 3.2), ('bazaar', 2.2), ('dukaan', 2.4),
        ('tshirt', 2.6), ('t-shirt', 2.6), ('tee', 2), ('shirt', 2.3),
        ('jeans', 2.5), ('trousers', 2.4), ('hoodie', 2.6), ('jacket', 2.5),
        ('kurta', 2.6), ('saree', 2.6), ('lehenga', 2.8), ('dress', 2.4),
        ('shorts', 2.2), ('sneakers', 2.6), ('footwear', 2.6), ('kicks', 2.2),
        ('shoes', 2.5), ('sandals', 2.4), ('apparel', 2.6), ('wear', 2),
        ('threads', 2), ('clothes', 2.5), ('clothing', 2.5), ('fashion', 2.4),
        ('boutique', 2.6), ('emporium', 2.6), ('outlet', 2.2),
        ('perfume', 2.4), ('skincare', 2.5), ('makeup', 2.5), ('cosmetics', 2.5),
        ('watch', 2.2), ('wallet', 2.2), ('bag', 2), ('backpack', 2.4),
        ('laptop', 2.5), ('phone', 2.2), ('smartphone', 2.5), ('earbuds', 2.5),
        ('headphones', 2.5), ('charger', 2.3), ('keyboard', 2.4), ('mouse', 2),
        ('monitor', 2.3), ('gadget', 2.4), ('electronics', 2.5), ('furniture', 2.5),
        ('shopping', 2.2), ('shop', 1.7), ('store', 1.7), ('mart', 1.9),
        ('mall', 2), ('gift', 2), ('decor', 2), ('retail', 1.9), ('ecom', 1.8),
    ],
    'Entertainment': [
        ('netflix', 3.2), ('spotify', 3.2), ('hotstar', 3.2), ('jiocinema', 3.2),
        ('sonyliv', 3.2), ('disney+', 3.2), ('hbo', 3), ('hulu', 3),
        ('bookmyshow', 3.2), ('ticketmaster', 3.2), ('playstation', 3.2),
        ('ps5', 3.2), ('xbox', 3.2), ('nintendo', 3.2), ('gta', 3.2),
        ('gta6', 3.5), ('valorant', 3.2), ('fifa', 3.2), ('steam', 3),
        ('epic games', 3.2), ('twitch', 3), ('prime video', 3.2),
        ('prime', 2.2), ('youtube', 2.5), ('movie', 2.5), ('movies', 2.5),
        ('cinema', 2.6), ('cinemas', 2.6), ('theatre', 2.4), ('theatres', 2.4),
        ('concert', 2.8), ('festival', 2.2), ('bowling', 2.6), ('arcade', 2.6),
        ('game', 2.2), ('games', 2.2), ('gaming', 2.6), ('esports', 2.6),
        ('music', 2), ('streaming', 2.4), ('stream', 1.8), ('club', 1.8),
        ('lounge', 2), ('pub', 2), ('bar', 1.6), ('amc', 2.6), ('pvr', 3),
        ('inox', 3), ('multiplex', 2.8),
    ],
    'Bills': [
        ('credit card', 3.2), ('electricity', 3), ('electric', 2.6),
        ('bijli', 3), ('strom', 2.8), ('kiraya', 3), ('alquiler', 3),
        ('loyer', 3), ('miete', 3), ('aluguel', 3), ('mortgage', 3.2),
        ('broadband', 3), ('fiber', 2.6), ('wifi', 2.8), ('internet', 2.6),
        ('telecom', 2.8), ('wireless', 2.4), ('airtel', 2.8), ('jio', 2.8),
        ('bsnl', 2.8), ('vodafone', 2.8), ('verizon', 3), ('t-mobile', 3),
        ('at&t', 3), ('recharge', 2.8), ('rent', 3), ('maintenance', 2.8),
        ('lease', 2.8), ('leasing', 2.6), ('insurance', 3), ('assurance', 2.8),
        ('premium', 2.2), ('water bill', 3), ('gas cylinder', 3.2),
        ('cylinder', 2.6), ('water', 1.8), ('gas', 2), ('power', 1.9),
        ('energy', 2.1), ('municipal', 2.6), ('emi', 3), ('loan', 2.6),
        ('tax', 2.4), ('tds', 2.5), ('gst', 2.4), ('irs', 2.5),
        ('utility', 2.6), ('utilities', 2.6), ('util', 2), ('bill', 2.4),
        ('bills', 2.4), ('subscription', 2.4), ('autopay', 2.4),
        ('mandate', 2.5), ('nach', 2.6), ('sepa', 2), ('ach', 1.8),
        ('hosting', 2.5), ('domain', 2.5), ('icloud', 2.8), ('google one', 2.8),
        ('aws', 2.6), ('vercel', 2.6), ('github', 2.6), ('openai', 2.6),
        ('chatgpt', 2.8), ('saas', 2.4), ('cloud', 2), ('software', 2.1),
    ],
    'Health': [
        ('apollo', 3), ('pharmeasy', 3), ('1mg', 3), ('netmeds', 3),
        ('practo', 3), ('cvs', 2.8), ('walgreens', 3), ('boots', 2.4),
        ('cult fit', 3.2), ('cult', 2.5), ('gold gym', 3), ('planet fitness', 3),
        ('hospital', 3), ('doctor', 2.8), ('clinic', 2.8), ('dentist', 3),
        ('dental', 2.8), ('pharmacy', 3), ('farmacia', 3), ('pharmacie', 3),
        ('apotheke', 3), ('dawai', 3), ('meds', 2.6), ('medicine', 2.8),
        ('medicines', 2.8), ('tablets', 2.6), ('prescription', 2.8),
        ('blood test', 3.2), ('lab test', 3), ('diagnostic', 2.8),
        ('diagnostics', 2.8), ('optics', 2.4), ('optical', 2.4),
        ('checkup', 2.6), ('medical', 2.6), ('health', 2.2), ('wellness', 2.2),
        ('gym', 2.8), ('fitness', 2.6), ('yoga', 2.4), ('protein', 2.4),
        ('supplement', 2.5), ('salon', 2.5), ('parlour', 2.6), ('haircut', 2.6),
        ('spa', 2.4), ('therapy', 2.8), ('pharma', 2.6),
    ],
    'Education': [
        ('udemy', 3.2), ('coursera', 3.2), ('edx', 3), ('physics wallah', 3.2),
        ('unacademy', 3.2), ('khan academy', 3), ('leetcode', 3),
        ('brilliant', 2.4), ('duolingo', 3), ('tuition', 2.8),
        ('coaching', 2.8), ('classes', 2.2), ('academy', 2.4),
        ('institute', 2.4), ('college', 2.8), ('school', 2.6),
        ('school fees', 3.2), ('university', 2.8), ('course', 2.6),
        ('bootcamp', 2.8), ('certification', 2.8), ('workshop', 2.4),
        ('exam', 2.6), ('education', 2.6), ('book', 2.2), ('books', 2.2),
        ('bookstore', 2.8), ('textbook', 2.8), ('notebook', 2.4),
        ('stationery', 2.6), ('fees', 2.2), ('seminar', 2.4),
        ('research', 2), ('library', 2.4), ('kindle', 2.6),
    ],
}

# Open-world suffix patterns for brand-new unseen merchant names!
SUFFIX_HINTS = [
    (re.compile(r'\b\w*(?:foods|kitchen|bistro|bakery|eats|grill|roasters|brews|dhaba|cafe|mart|fresh|sweets|dairy)\b'), 'Food', 1.8),
    (re.compile(r'\b\w*(?:airways|airlines|travels|tours|motel|suites|fuels|petro|expressway)\b'), 'Travel', 1.8),
    (re.compile(r'\b\w*(?:store|shop|wear|apparel|fashion|footwear|boutique|bazaar|dukaan|electronics|gadgets)\b'), 'Shopping', 1.8),
    (re.compile(r'\b\w*(?:cinema|theatres|games|gaming|studios|stream|tickets)\b'), 'Entertainment', 1.8),
    (re.compile(r'\b\w*(?:telecom|broadband|fiber|energy|power|insurance|assurance|hosting|cloud)\b'), 'Bills', 1.8),
    (re.compile(r'\b\w*(?:pharma|clinic|hospital|dental|meds|optics|labs|diagnostic|wellness|fitness)\b'), 'Health', 1.8),
    (re.compile(r'\b\w*(?:academy|institute|school|college|tuition|coaching|university|\.edu)\b'), 'Education', 1.8),
]

INCOME_SIGNALS = re.compile(
    r'\b(salary|payroll|stipend|pension|dividend|refund|cashback|reimbursement|interest credit|bonus|credited|\bcr\b)\b',
    re.I,
)

CATEGORIES = list(LEXICON.keys()) + ['Other']
KEYWORDS = {cat: [w for w, _ in pairs] for cat, pairs in LEXICON.items()}
ESSENTIAL_CATEGORIES = {'Food', 'Travel', 'Bills', 'Health', 'Education'}

KNOWN_MERCHANTS = {
    'swiggy': 'Swiggy', 'zomato': 'Zomato', 'uber': 'Uber', 'ola': 'Ola',
    'rapido': 'Rapido', 'amazon': 'Amazon', 'flipkart': 'Flipkart',
    'myntra': 'Myntra', 'ajio': 'Ajio', 'meesho': 'Meesho',
    'souled store': 'The Souled Store', 'bewakoof': 'Bewakoof', 'snitch': 'Snitch',
    'zara': 'Zara', 'uniqlo': 'Uniqlo', 'nike': 'Nike', 'adidas': 'Adidas',
    'nykaa': 'Nykaa', 'decathlon': 'Decathlon', 'ikea': 'IKEA', 'croma': 'Croma',
    'bookmyshow': 'BookMyShow', 'netflix': 'Netflix', 'spotify': 'Spotify',
    'prime': 'Prime', 'hotstar': 'Hotstar', 'jiocinema': 'JioCinema',
    'blinkit': 'Blinkit', 'zepto': 'Zepto', 'instamart': 'Instamart',
    'bigbasket': 'BigBasket', 'dmart': 'DMart', 'starbucks': 'Starbucks',
    'dominos': 'Dominos', 'mcdonalds': 'McDonalds', 'kfc': 'KFC',
    'youtube': 'YouTube', 'jio': 'Jio', 'airtel': 'Airtel', 'irctc': 'IRCTC',
    'makemytrip': 'MakeMyTrip', 'apollo': 'Apollo', '1mg': 'Tata 1mg',
    'pharmeasy': 'PharmEasy', 'udemy': 'Udemy', 'coursera': 'Coursera',
}

# Precompiled regex table for speed on 10k+ row datasets
_COMPILED_LEXICON = {
    cat: [(word, weight, re.compile(r'\b' + re.escape(word) + r'\b')) for word, weight in pairs]
    for cat, pairs in LEXICON.items()
}
_SINGLE_WORDS = [
    (cat, word, weight)
    for cat, pairs in LEXICON.items()
    for word, weight in pairs
    if ' ' not in word and len(word) >= 5
]


def _normalize_text(value):
    return ' '.join(str(value or '').strip().lower().split())


def _tokenize(value):
    return [t for t in re.findall(r'[a-z0-9]+', _normalize_text(value)) if len(t) >= 2]


def _fuzzy_score(tokens, text):
    """Lightweight typo tolerance for words >= 5 chars (e.g. 'swigy', 'amazn', 'netflx')."""
    best = {}
    for tok in tokens:
        if len(tok) < 4:
            continue
        for cat, word, weight in _SINGLE_WORDS:
            if tok[0] != word[0] or abs(len(tok) - len(word)) > 2:
                continue
            ratio = SequenceMatcher(None, tok, word).ratio()
            if ratio >= 0.80:
                best[cat] = max(best.get(cat, 0.0), weight * 0.72 * ratio)
    return best


def categorize_with_confidence(description, amount=None, payment_method='', custom_rules=None):
    """Multi-signal categorizer returning {category, confidence, reason}."""
    text = _normalize_text(description)
    if not text:
        return {'category': 'Other', 'confidence': 0.0, 'reason': 'empty description'}

    # Layer 0: User-learned custom rules always win
    if isinstance(custom_rules, dict):
        for pattern, target_cat in custom_rules.items():
            p_norm = _normalize_text(pattern)
            if p_norm and p_norm in text and target_cat in CATEGORIES:
                return {'category': target_cat, 'confidence': 1.0, 'reason': f'learned rule "{pattern}"'}

    # Layer 1 & 2: Weighted exact brand + product-noun lexicon
    scores = defaultdict(float)
    hits = defaultdict(list)
    for cat, entries in _COMPILED_LEXICON.items():
        for word, weight, rx in entries:
            if rx.search(text):
                scores[cat] += weight
                hits[cat].append(word)

    # Layer 3: Open-world morphological suffix match for brand-new unseen global brands!
    if not scores:
        for rx, cat, weight in SUFFIX_HINTS:
            if rx.search(text):
                scores[cat] += weight
                hits[cat].append('open-world suffix')

    # Layer 4: Typo-tolerant fuzzy fallback only if no exact/suffix hit
    if not scores:
        tokens = _tokenize(text)
        fuzzy = _fuzzy_score(tokens, text)
        for cat, sc in fuzzy.items():
            scores[cat] += sc
            hits[cat].append('fuzzy match')

    # Layer 4: Contextual payment & amount sanity hints
    pay_lower = _normalize_text(payment_method)
    amt_val = None
    try:
        if amount is not None:
            amt_val = float(amount)
    except (TypeError, ValueError):
        amt_val = None

    if 'autopay' in text or 'nach' in text or 'mandate' in text:
        scores['Bills'] += 1.4
        hits['Bills'].append('autopay/mandate')
    if amt_val is not None:
        if amt_val >= 8000 and ('monthly' in text or 'flat' in text or 'deposit' in text):
            scores['Bills'] += 1.2
            hits['Bills'].append('large monthly pattern')
        elif amt_val in (149, 179, 199, 299, 499, 649, 999) and ('plan' in text or 'monthly' in text or 'sub' in text):
            scores['Entertainment'] += 1.1
            hits['Entertainment'].append('subscription price tier')
        elif 'upi' in pay_lower and 10 <= amt_val <= 120 and not scores:
            # Small everyday UPI transfers often represent snacks/chai/local transit
            scores['Food'] += 0.45
            hits['Food'].append('small UPI heuristic')

    suggested_type = 'income' if INCOME_SIGNALS.search(text) else 'expense'
    if not scores:
        return {'category': 'Other', 'confidence': 0.2, 'reason': 'no matching brand, noun, or context', 'suggested_type': suggested_type}

    best_cat, best_score = max(scores.items(), key=lambda kv: kv[1])
    total_score = sum(scores.values())
    dominance = best_score / total_score if total_score > 0 else 0
    confidence = min(0.99, round(0.42 + min(0.38, best_score * 0.11) + dominance * 0.20, 2))
    reason = ', '.join(hits[best_cat][:3])
    return {'category': best_cat, 'confidence': confidence, 'reason': reason, 'suggested_type': suggested_type}


def categorize_description(description, custom_rules=None):
    """Backward-compatible wrapper returning just the category string."""
    return categorize_with_confidence(description, custom_rules=custom_rules)['category']


_MERCHANT_RX = re.compile(
    r'\b(' + '|'.join(sorted((re.escape(k) for k in KNOWN_MERCHANTS), key=len, reverse=True)) + r')\b'
)
_MERCHANT_FALLBACK_RX = re.compile(r'\b(?:at|from|on|to)\s+([a-z][a-z0-9&\'\s]{1,26})')


@lru_cache(maxsize=4096)
def infer_merchant(description):
    lower = _normalize_text(description)
    hit = _MERCHANT_RX.search(lower)
    if hit:
        return KNOWN_MERCHANTS[hit.group(1)]
    m = _MERCHANT_FALLBACK_RX.search(lower)
    if m:
        candidate = m.group(1).strip()
        stop = {'upi', 'card', 'cash', 'bank', 'netbanking', 'the', 'my', 'for'}
        words = [w for w in candidate.split() if w not in stop][:2]
        if words:
            return ' '.join(w.capitalize() for w in words)
    return ''


@lru_cache(maxsize=8192)
def parse_day(value):
    try:
        return datetime.strptime(str(value), '%Y-%m-%d').date()
    except (ValueError, TypeError):
        return None


def _format_money(amount, symbol):
    return f'{symbol}{amount:,.0f}'


def _median(values):
    s = sorted(values)
    n = len(s)
    if n == 0:
        return 0.0
    mid = n // 2
    return s[mid] if n % 2 == 1 else (s[mid - 1] + s[mid]) / 2.0


def _percentile(sorted_vals, pct):
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * pct
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] * (c - k) + sorted_vals[c] * (k - f)


def clean_expenses(expenses, return_skipped=False):
    cleaned = []
    skipped = 0
    for item in expenses or []:
        if not isinstance(item, dict):
            skipped += 1
            continue
        try:
            amount = float(item.get('amount', 0))
            description = ' '.join(str(item.get('description', '')).strip().split())
            spent_on = str(item.get('date', '')).strip()
            day = parse_day(spent_on)
            if not (amount > 0 and description and day):
                skipped += 1
                continue
            kind = str(item.get('type', 'expense')).lower()
            if kind not in ('income', 'expense'):
                kind = 'expense'
            payment = str(item.get('paymentMethod', '')).strip()
            raw_cat = str(item.get('category', '')).strip()
            category = raw_cat if raw_cat in CATEGORIES else categorize_description(description)
            merchant = str(item.get('merchant', '')).strip() or infer_merchant(description)
            cleaned.append({
                'id': str(item.get('id', '')),
                'amount': amount,
                'description': description,
                'category': category,
                'date': spent_on,
                '_day': day,
                'type': kind,
                'merchant': merchant,
                'paymentMethod': payment,
                'notes': str(item.get('notes', '')).strip(),
                'recurring': bool(item.get('recurring', False)),
                'createdAt': str(item.get('createdAt', '')),
                'updatedAt': str(item.get('updatedAt', '')),
            })
        except (TypeError, ValueError):
            skipped += 1
    if return_skipped:
        return cleaned, skipped
    return cleaned


def _date_bounds(items):
    if not items:
        return date.today(), date.today()
    days = [x['_day'] for x in items]
    return min(days), max(days)


def _strip_internal(row):
    return {k: v for k, v in row.items() if k != '_day'}


def _period_metrics(items, start, end, budgets):
    selected = [x for x in items if start <= x['_day'] <= end]
    expenses = [x for x in selected if x['type'] == 'expense']
    incomes = [x for x in selected if x['type'] == 'income']
    total = sum(x['amount'] for x in expenses)
    income_total = sum(x['amount'] for x in incomes)
    cats = defaultdict(float)
    daily = defaultdict(float)
    monthly = defaultdict(float)
    weekdays = defaultdict(float)
    payment_methods = defaultdict(float)
    merchants = defaultdict(float)
    weekend_spend = 0.0
    weekday_spend = 0.0
    essential_spend = 0.0
    discretionary_spend = 0.0

    for x in expenses:
        d = x['_day']
        amt = x['amount']
        cats[x['category']] += amt
        daily[x['date']] += amt
        monthly[d.strftime('%Y-%m')] += amt
        weekdays[d.strftime('%A')] += amt
        payment_methods[x['paymentMethod'] or 'Not specified'] += amt
        merchants[x['merchant'] or x['description']] += amt
        if d.weekday() >= 5:
            weekend_spend += amt
        else:
            weekday_spend += amt
        if x['category'] in ESSENTIAL_CATEGORIES:
            essential_spend += amt
        else:
            discretionary_spend += amt

    days_elapsed = max(1, (end - start).days + 1)
    today = date.today()
    effective_days = max(1, (today - start).days + 1) if start <= today <= end else days_elapsed
    velocity = total / effective_days if effective_days else 0
    projected = velocity * days_elapsed
    top = max(cats, key=cats.get) if cats else ''
    top_merchant = max(merchants, key=merchants.get) if merchants else ''
    top_payment = max(payment_methods, key=payment_methods.get) if payment_methods else ''
    savings_rate = ((income_total - total) / income_total * 100) if income_total else 0

    # Weekend vs weekday per-day ratio
    weekend_avg = weekend_spend / max(1, days_elapsed * (2 / 7))
    weekday_avg = weekday_spend / max(1, days_elapsed * (5 / 7))
    weekend_multiplier = round(weekend_avg / weekday_avg, 2) if weekday_avg > 0 else 0.0

    # Top-5 merchant concentration %
    sorted_merch = sorted(merchants.items(), key=lambda kv: -kv[1])
    top5_sum = sum(v for _, v in sorted_merch[:5])
    top5_share = round((top5_sum / total * 100), 1) if total > 0 else 0.0

    # Budget status + exhaustion ETA
    budget_status = []
    for category, limit in budgets.items():
        spent = cats.get(category, 0)
        left = limit - spent
        pct = (spent / limit * 100) if limit > 0 else (100 if spent else 0)
        cat_pace = spent / effective_days if effective_days else 0
        days_to_limit = round(left / cat_pace, 1) if (cat_pace > 0 and left > 0 and limit > 0) else None
        budget_status.append({
            'category': category,
            'budget': round(limit, 2),
            'spent': round(spent, 2),
            'remaining': round(left, 2),
            'percent': round(pct, 1),
            'daily_pace': round(cat_pace, 2),
            'days_to_limit': days_to_limit,
        })

    return {
        'start': start.isoformat(),
        'end': end.isoformat(),
        'days': days_elapsed,
        'effective_days': effective_days,
        'total': round(total, 2),
        'income_total': round(income_total, 2),
        'net_total': round(income_total - total, 2),
        'average': round(total / len(expenses), 2) if expenses else 0,
        'median': round(_median([x['amount'] for x in expenses]), 2) if expenses else 0,
        'expense_count': len(expenses),
        'income_count': len(incomes),
        'transaction_count': len(selected),
        'savings_rate': round(savings_rate, 1),
        'velocity': round(velocity, 2),
        'projected_total': round(projected, 2),
        'essential_spend': round(essential_spend, 2),
        'discretionary_spend': round(discretionary_spend, 2),
        'essential_share': round((essential_spend / total * 100), 1) if total > 0 else 0.0,
        'weekend_multiplier': weekend_multiplier,
        'top5_merchant_share': top5_share,
        'top_category': top,
        'top_merchant': top_merchant,
        'top_payment_method': top_payment,
        'category_totals': {k: round(v, 2) for k, v in cats.items()},
        'daily_totals': dict(sorted(daily.items())),
        'monthly_totals': dict(sorted(monthly.items())),
        'weekday_totals': dict(weekdays),
        'payment_method_totals': {k: round(v, 2) for k, v in payment_methods.items()},
        'merchant_totals': {k: round(v, 2) for k, v in sorted_merch[:10]},
        'budget_status': budget_status,
    }


def _previous_period(start, end):
    length = (end - start).days + 1
    prev_end = start - timedelta(days=1)
    return prev_end - timedelta(days=length - 1), prev_end


def _duplicates(items):
    """Strict O(n) exact + fuzzy near-duplicate detector within ±1 day."""
    by_amt_day = defaultdict(list)
    duplicates = []
    for x in items:
        amt_r = round(x['amount'], 2)
        day_ord = x['_day'].toordinal()
        x_norm = _normalize_text(x['description'])
        x_toks = set(_tokenize(x['description']))
        found = False
        for d_off in (-1, 0, 1):
            for prev in by_amt_day[(x['type'], amt_r, day_ord + d_off)]:
                if x_norm == prev['_norm'] and x['date'] == prev['date'] and x['category'].lower() == prev['category'].lower():
                    found = True
                    break
                if x_toks and prev['_toks']:
                    overlap = len(x_toks & prev['_toks']) / max(len(x_toks), len(prev['_toks']))
                    if overlap >= 0.72:
                        found = True
                        break
            if found:
                break
        if found:
            duplicates.append(_strip_internal(x))
        else:
            by_amt_day[(x['type'], amt_r, day_ord)].append({**x, '_norm': x_norm, '_toks': x_toks})
    return duplicates


def _detect_anomalies(period_expenses):
    """O(n log n) category-aware IQR / Median outlier detection."""
    by_cat = defaultdict(list)
    for x in period_expenses:
        by_cat[x['category']].append(x['amount'])

    stats = {}
    for cat, raw_vals in by_cat.items():
        if len(raw_vals) >= 4:
            vals = sorted(raw_vals)
            q1 = _percentile(vals, 0.25)
            q3 = _percentile(vals, 0.75)
            iqr = q3 - q1
            med = _median(vals)
            stats[cat] = (med, max(q3 + 1.8 * iqr, med * 2.5, 1000))

    anomalies = []
    for x in period_expenses:
        st = stats.get(x['category'])
        if not st:
            continue
        med, fence = st
        if x['amount'] > fence:
            ratio = x['amount'] / med if med > 0 else 0
            anomalies.append({
                'id': x['id'],
                'description': x['description'],
                'category': x['category'],
                'amount': round(x['amount'], 2),
                'date': x['date'],
                'category_median': round(med, 2),
                'multiple': round(ratio, 1),
            })
    anomalies.sort(key=lambda r: r['amount'], reverse=True)
    return anomalies[:5]


def _detect_recurring(period_expenses):
    repeated = defaultdict(list)
    for x in period_expenses:
        key = _normalize_text(x['merchant'] or x['description'])
        if key:
            repeated[key].append(x)

    detected = []
    for rows in repeated.values():
        distinct_days = sorted({r['_day'] for r in rows})
        if len(distinct_days) < 2:
            continue
        amounts = [r['amount'] for r in rows]
        avg_amount = sum(amounts) / len(amounts)
        if avg_amount <= 0:
            continue
        marked = any(r.get('recurring') for r in rows)
        consistent = all(abs(a - avg_amount) / avg_amount <= 0.25 for a in amounts)
        if not marked and not consistent:
            continue
        intervals = [(distinct_days[i] - distinct_days[i - 1]).days for i in range(1, len(distinct_days))]
        avg_interval = sum(intervals) / len(intervals) if intervals else 0
        if 25 <= avg_interval <= 35:
            cadence = 'monthly'
        elif 12 <= avg_interval <= 16:
            cadence = 'biweekly'
        elif 5 <= avg_interval <= 9:
            cadence = 'weekly'
        else:
            cadence = 'repeated'
        detected.append({
            'name': rows[0]['merchant'] or rows[0]['description'],
            'count': len(rows),
            'average': round(avg_amount, 2),
            'total': round(sum(amounts), 2),
            'cadence': cadence,
            'avg_interval_days': round(avg_interval, 1),
        })
    detected.sort(key=lambda r: r['total'], reverse=True)
    return detected


def _monthly_surplus(items, lookback_months=3):
    monthly_net = defaultdict(float)
    for x in items:
        key = x['_day'].strftime('%Y-%m')
        monthly_net[key] += x['amount'] if x['type'] == 'income' else -x['amount']
    if not monthly_net:
        return 0.0, 0
    recent_keys = sorted(monthly_net.keys())[-lookback_months:]
    avg = sum(monthly_net[k] for k in recent_keys) / len(recent_keys)
    return round(avg, 2), len(recent_keys)


def _health_score(current, duplicate_count, recurring_total):
    if current['transaction_count'] == 0:
        return {
            'score': 0,
            'label': 'No data yet',
            'breakdown': {'savings': 0, 'budget_discipline': 0, 'hygiene': 0, 'recurring_balance': 0},
        }
    savings_pts = max(0, min(35, (current['savings_rate'] / 25.0) * 35)) if current['income_total'] > 0 else 10
    active_budgets = [b for b in current['budget_status'] if b['budget'] > 0]
    if active_budgets:
        over = sum(1 for b in active_budgets if b['spent'] > b['budget'])
        near = sum(1 for b in active_budgets if b['budget'] * 0.8 <= b['spent'] <= b['budget'])
        budget_pts = max(0, 35 * (1 - (over + near * 0.25) / len(active_budgets)))
    else:
        budget_pts = 20
    hygiene_pts = max(0, 15 - duplicate_count * 5)
    if current['total'] > 0:
        rec_ratio = recurring_total / current['total']
        recurring_pts = 15 if rec_ratio <= 0.5 else max(0, 15 * (1 - (rec_ratio - 0.5) / 0.5))
    else:
        recurring_pts = 15
    score = max(0, min(100, int(round(savings_pts + budget_pts + hygiene_pts + recurring_pts))))
    label = 'Strong' if score >= 80 else ('Steady' if score >= 60 else ('Watchlist' if score >= 40 else 'Needs focus'))
    return {
        'score': score,
        'label': label,
        'breakdown': {
            'savings': int(round(savings_pts)),
            'budget_discipline': int(round(budget_pts)),
            'hygiene': int(round(hygiene_pts)),
            'recurring_balance': int(round(recurring_pts)),
        },
    }


def analyze_expenses(expenses, budgets, start_date=None, end_date=None, currency_symbol='₹'):
    symbol = str(currency_symbol or '₹').strip()[:4] or '₹'
    items, skipped_count = clean_expenses(expenses, return_skipped=True)
    clean_budgets = {}
    for k, v in (budgets or {}).items():
        name = str(k).strip()
        if not name:
            continue
        try:
            clean_budgets[name] = max(0.0, float(v))
        except (TypeError, ValueError):
            clean_budgets[name] = 0.0
    if not clean_budgets:
        clean_budgets = {c: 0.0 for c in CATEGORIES}

    data_start, data_end = _date_bounds(items)
    start = parse_day(start_date) if start_date else data_start
    end = parse_day(end_date) if end_date else data_end
    if not start:
        start = data_start
    if not end:
        end = data_end
    if start > end:
        start, end = end, start

    current = _period_metrics(items, start, end, clean_budgets)
    prev_start, prev_end = _previous_period(start, end)
    previous = _period_metrics(items, prev_start, prev_end, clean_budgets)

    alerts = []
    insights = []
    for row in current['budget_status']:
        if row['spent'] > row['budget'] and row['budget'] > 0:
            extra = row['spent'] - row['budget']
            alerts.append({'type': 'danger', 'title': f"{row['category']} is over budget", 'message': f"You are {_format_money(extra, symbol)} above this category budget."})
            insights.append({'type': 'warning', 'title': f"Reduce {row['category']} spending", 'message': f"Cutting around {_format_money(extra, symbol)} here brings you back inside budget."})
        elif row['budget'] > 0 and row['percent'] >= 80:
            eta_txt = f" (~{row['days_to_limit']:.0f} days left at current pace)" if row['days_to_limit'] else ''
            alerts.append({'type': 'warning', 'title': f"{row['category']} is nearing its limit", 'message': f"{row['percent']:.0f}% used{eta_txt}."})

    if current['top_category']:
        insights.append({'type': 'info', 'title': f"{current['top_category']} is your biggest category", 'message': f"{_format_money(current['category_totals'][current['top_category']], symbol)} spent here ({current['essential_share']:.0f}% essential overall)."})

    if current['weekend_multiplier'] >= 1.5 and current['total'] > 0:
        insights.append({'type': 'warning', 'title': 'Weekend spending spike', 'message': f"You spend {current['weekend_multiplier']:.1f}× more per day on weekends than weekdays."})

    if current['total'] > previous['total'] and previous['total'] > 0:
        change = (current['total'] - previous['total']) / previous['total'] * 100
        if change >= 10:
            insights.append({'type': 'warning', 'title': 'Spending increased', 'message': f"Outflow is {change:.0f}% higher than the previous comparable period."})
    elif previous['total'] > current['total'] and current['total'] > 0:
        change = (previous['total'] - current['total']) / previous['total'] * 100
        if change >= 10:
            insights.append({'type': 'positive', 'title': 'Spending improved', 'message': f"Outflow is down {change:.0f}% versus the previous comparable period."})

    period_expenses = [x for x in items if x['type'] == 'expense' and start <= x['_day'] <= end]
    anomalies = _detect_anomalies(period_expenses)
    for an in anomalies[:2]:
        alerts.append({
            'type': 'warning',
            'title': f"Unusual {an['category']} outlier",
            'message': f"{an['description']} ({_format_money(an['amount'], symbol)}) is {an['multiple']}× your typical {an['category']} spend.",
        })
    if not anomalies:
        largest = max(period_expenses, key=lambda x: x['amount'], default=None)
        if largest and largest['amount'] > max(current['average'] * 2, 1000):
            alerts.append({'type': 'warning', 'title': 'Large transaction detected', 'message': f"{largest['description']} was {_format_money(largest['amount'], symbol)}, well above your average."})

    period_duplicates = [d for d in _duplicates([x for x in items if x['type'] == 'expense']) if start <= parse_day(d['date']) <= end]
    if period_duplicates:
        alerts.append({'type': 'danger', 'title': f"{len(period_duplicates)} possible duplicate(s)", 'message': 'Includes exact and near-duplicates within ±1 day.'})

    recurring = [x for x in items if x.get('recurring') and start <= x['_day'] <= end]
    recurring_total = sum(x['amount'] for x in recurring if x['type'] == 'expense')
    detected_recurring = _detect_recurring(period_expenses)
    avg_monthly_surplus, surplus_months = _monthly_surplus(items)
    health = _health_score(current, len(period_duplicates), recurring_total)

    category_changes = []
    for category in set(current['category_totals']) | set(previous['category_totals']):
        now = current['category_totals'].get(category, 0)
        before = previous['category_totals'].get(category, 0)
        pct = ((now - before) / before * 100) if before > 0 else (100 if now > 0 else 0)
        category_changes.append({'category': category, 'current': round(now, 2), 'previous': round(before, 2), 'change_percent': round(pct, 1)})
    category_changes.sort(key=lambda x: x['current'], reverse=True)

    return {
        **current,
        'previous': previous,
        'currency_symbol': symbol,
        'skipped_count': skipped_count,
        'avg_monthly_surplus': avg_monthly_surplus,
        'surplus_months': surplus_months,
        'health_score': health,
        'anomalies': anomalies,
        'period_change_percent': round(((current['total'] - previous['total']) / previous['total'] * 100), 1) if previous['total'] else 0,
        'income_change_percent': round(((current['income_total'] - previous['income_total']) / previous['income_total'] * 100), 1) if previous['income_total'] else 0,
        'category_changes': category_changes,
        'recurring_total': round(recurring_total, 2),
        'recurring_count': len(recurring),
        'detected_recurring': detected_recurring,
        'duplicates': period_duplicates,
        'alerts': alerts,
        'insights': insights or [{'type': 'info', 'title': 'Start tracking your money', 'message': 'Add income and expenses to unlock anomalies, trends, and recommendations.'}],
        'month_total': current['total'],
        'month_income': current['income_total'],
        'month_net': current['net_total'],
        'week_total': current['total'],
        'week_income': current['income_total'],
        'remaining_budget': round(sum(max(x['remaining'], 0) for x in current['budget_status']), 2),
    }
