"""In-memory bank PDF statement parser for Indian & international banks.

Supports password-protected PDFs (e.g. HDFC, ICICI, SBI, Axis, Kotak)
via `pypdf` without writing uploaded files to disk.
"""
import io
import re
from datetime import datetime

DATE_RX = re.compile(
    r'^(?P<date>\d{2}[-/]\d{2}[-/]\d{2,4}|\d{4}[-/]\d{2}[-/]\d{2}|\d{2}\s+[A-Za-z]{3}\s+\d{2,4})\b'
)
AMOUNT_RX = re.compile(r'(?<!\d)(?:\d{1,3}(?:,\d{2,3})+|\d+)\.\d{2}(?!\d)')
DR_CR_RX = re.compile(r'\b(dr|cr|debit|credit|withdrawal|deposit)\b', re.I)

BANK_PATTERNS = (
    ('HDFC Bank', re.compile(r'\bhdfc\b', re.I)),
    ('ICICI Bank', re.compile(r'\bicici\b', re.I)),
    ('State Bank of India', re.compile(r'\b(?:state bank of india|\bsbi\b)\b', re.I)),
    ('Axis Bank', re.compile(r'\baxis bank\b', re.I)),
    ('Kotak Mahindra Bank', re.compile(r'\bkotak\b', re.I)),
    ('Yes Bank', re.compile(r'\byes bank\b', re.I)),
    ('IDFC FIRST Bank', re.compile(r'\bidfc\b', re.I)),
    ('Bank of Baroda', re.compile(r'\bbank of baroda\b', re.I)),
    ('Punjab National Bank', re.compile(r'\bpunjab national|\bpnb\b', re.I)),
)

SKIP_LINE_RX = re.compile(
    r'(opening balance|closing balance|statement of account|account number|branch code|'
    r'page\s+\d+\s+of|date\s+narration|value date|chq\.?\s*/?\s*ref|generated on|'
    r'total\s+debit|total\s+credit|brought forward|carried forward)',
    re.I,
)


def detect_bank(text):
    for name, rx in BANK_PATTERNS:
        if rx.search(text or ''):
            return name
    return 'Generic Bank Statement'


def normalize_date(raw):
    raw = str(raw or '').strip()
    for fmt in ('%d/%m/%Y', '%d-%m-%Y', '%d/%m/%y', '%d-%m-%y', '%Y-%m-%d', '%Y/%m/%d', '%d %b %Y', '%d %b %y'):
        try:
            return datetime.strptime(raw, fmt).strftime('%Y-%m-%d')
        except ValueError:
            continue
    return None


def _parse_amount(token):
    try:
        val = float(str(token).replace(',', ''))
        return val if val > 0 else None
    except ValueError:
        return None


def _infer_tx_type(line, amounts):
    lower = line.lower()
    if re.search(r'\b(cr|credit|credited|salary|refund|interest\s+paid|neft\s+cr|imps\s+cr|upi\s+cr|deposit)\b', lower):
        return 'income'
    if re.search(r'\b(dr|debit|debited|withdrawal|upi/|pos\s|atm\s|emi\s|paid\s+to)\b', lower):
        return 'expense'
    # Heuristic: if last word is Cr/Dr
    if lower.endswith(' cr'):
        return 'income'
    return 'expense'


def parse_statement_text(full_text, categorize_fn=None, merchant_fn=None):
    """Parse extracted text lines from a bank statement into structured rows."""
    bank = detect_bank(full_text)
    rows = []
    warnings = []
    # Join wrapped narration lines where a date starts a transaction
    raw_lines = [re.sub(r'\s+', ' ', ln).strip() for ln in (full_text or '').splitlines()]
    merged = []
    for ln in raw_lines:
        if not ln or SKIP_LINE_RX.search(ln):
            continue
        if DATE_RX.match(ln):
            merged.append(ln)
        elif merged and len(merged[-1]) < 260 and not AMOUNT_RX.search(merged[-1]):
            merged[-1] = f'{merged[-1]} {ln}'
        elif merged and AMOUNT_RX.search(ln) and not AMOUNT_RX.search(merged[-1]):
            merged[-1] = f'{merged[-1]} {ln}'

    for ln in merged:
        dm = DATE_RX.match(ln)
        if not dm:
            continue
        iso_date = normalize_date(dm.group('date'))
        if not iso_date:
            continue

        amounts = AMOUNT_RX.findall(ln[dm.end():])
        if not amounts:
            continue

        # Bank statements normally have [TxnAmount, RunningBalance] or [Debit/Credit, Balance]
        tx_amt_str = amounts[0] if len(amounts) == 1 else amounts[-2]
        amount = _parse_amount(tx_amt_str)
        if not amount or amount <= 0:
            continue

        rest = ln[dm.end():]
        # Strip trailing amounts and balance tokens to isolate description
        first_amt_pos = rest.find(amounts[0])
        desc = rest[:first_amt_pos] if first_amt_pos > 0 else rest
        desc = re.sub(r'\b\d{2}[-/]\d{2}[-/]\d{2,4}\b', ' ', desc)  # strip value date
        desc = re.sub(r'\b(dr|cr)\b', ' ', desc, flags=re.I)
        desc = re.sub(r'\s+', ' ', desc).strip(' -|:/,')
        if not desc or len(desc) < 2:
            desc = f'{bank} Transaction'
        desc = desc[:120]

        tx_type = _infer_tx_type(ln, amounts)
        pay_method = (
            'UPI' if re.search(r'\bupi\b|@', desc, re.I)
            else 'Card' if re.search(r'\b(pos|card|visa|mastercard|rupay)\b', desc, re.I)
            else 'Bank transfer' if re.search(r'\b(neft|imps|rtgs|ach|ecs|nach)\b', desc, re.I)
            else 'Cash' if re.search(r'\batm\b|cash\s+wdl', desc, re.I)
            else ''
        )
        cat = categorize_fn(desc, amount=amount, payment_method=pay_method) if categorize_fn else 'Other'
        if isinstance(cat, dict):
            if cat.get('suggested_type') == 'income':
                tx_type = 'income'
            cat = cat.get('category', 'Other')
        merchant = merchant_fn(desc) if merchant_fn else ''

        rows.append({
            'date': iso_date,
            'type': tx_type,
            'amount': round(amount, 2),
            'description': desc,
            'category': cat,
            'merchant': merchant,
            'paymentMethod': pay_method,
            'source': bank,
        })

    if not rows:
        warnings.append(
            'No transaction rows could be extracted. Scanned image-only PDFs require OCR or exporting CSV from your bank app.'
        )

    return {'bank': bank, 'rows': rows, 'count': len(rows), 'warnings': warnings}


def parse_pdf_bytes(pdf_bytes, password='', categorize_fn=None, merchant_fn=None, max_pages=60):
    """Decrypt (if needed) and parse a bank statement PDF strictly in memory."""
    try:
        from pypdf import PdfReader
    except ImportError:
        raise RuntimeError('PDF parser dependency (pypdf) is not installed on this server.')

    if not pdf_bytes or not pdf_bytes.startswith(b'%PDF'):
        raise ValueError('Uploaded file is not a valid PDF document.')

    reader = PdfReader(io.BytesIO(pdf_bytes))
    if reader.is_encrypted:
        if not password:
            raise PermissionError('This PDF is password-protected. Enter the statement password (often DOB/PAN/Customer ID).')
        ok = reader.decrypt(password)
        if not ok:
            raise PermissionError('Incorrect PDF password. Please double-check and try again.')

    pages_text = []
    warnings = []
    total_pages = len(reader.pages)
    limit = min(total_pages, max_pages)
    for idx in range(limit):
        try:
            pages_text.append(reader.pages[idx].extract_text() or '')
        except Exception:
            warnings.append(f'Could not extract text from page {idx + 1}.')
    if total_pages > max_pages:
        warnings.append(f'Parsed first {max_pages} of {total_pages} pages for safety.')

    result = parse_statement_text('\n'.join(pages_text), categorize_fn=categorize_fn, merchant_fn=merchant_fn)
    result['pages'] = total_pages
    result['warnings'] = warnings + result['warnings']
    return result
