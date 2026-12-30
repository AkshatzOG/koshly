from collections import defaultdict
import json
import os
import secrets
import sys
import time
from pathlib import Path

from flask import Flask, jsonify, render_template, request, session
from analyzer import analyze_expenses, categorize_description
import fx_service
import news_service
import server_vault as vault

_AI_RATE_BUCKETS = defaultdict(list)
AI_RATE_LIMIT = 12
AI_RATE_WINDOW = 60


def _resource_root():
    if getattr(sys, 'frozen', False) and hasattr(sys, '_MEIPASS'):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent


def _load_or_create_secret_key():
    env_key = os.environ.get('FLASK_SECRET_KEY') or os.environ.get('SECRET_KEY')
    if env_key:
        return env_key
    instance_dir = vault.get_data_dir()
    instance_dir.mkdir(parents=True, exist_ok=True)
    key_file = instance_dir / '.secret_key'
    if key_file.exists():
        return key_file.read_text(encoding='utf-8').strip()
    new_key = secrets.token_hex(32)
    key_file.write_text(new_key, encoding='utf-8')
    return new_key


_ROOT = _resource_root()
app = Flask(
    __name__,
    template_folder=str(_ROOT / 'templates'),
    static_folder=str(_ROOT / 'static'),
)
app.config.update(
    SECRET_KEY=_load_or_create_secret_key(),
    MAX_CONTENT_LENGTH=10 * 1024 * 1024,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=os.environ.get('FLASK_SECURE_COOKIES') == '1',
)

vault.init_db()


@app.after_request
def add_security_headers(response):
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'DENY')
    response.headers.setdefault('Referrer-Policy', 'same-origin')
    response.headers.setdefault('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
    response.headers.setdefault('Cross-Origin-Opener-Policy', 'same-origin')
    if request.path.startswith('/api/'):
        response.headers.setdefault('Cache-Control', 'no-store')
    elif request.path == '/static/sw.js' or response.mimetype == 'text/html':
        response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
    return response


# ---------------------------------------------------------------------
# Page routes
# ---------------------------------------------------------------------
@app.route('/')
def dashboard():
    return render_template('dashboard.html', page='dashboard')


@app.route('/transactions')
def transactions():
    return render_template('transactions.html', page='transactions')


@app.route('/import')
def import_hub():
    return render_template('import.html', page='import')


@app.route('/analytics')
def analytics():
    return render_template('analytics.html', page='analytics')


@app.route('/forecast')
def forecast():
    return render_template('forecast.html', page='forecast')


@app.route('/lab')
def lab():
    return render_template('lab.html', page='lab')


@app.route('/pulse')
def pulse():
    return render_template('pulse.html', page='pulse')


@app.route('/shield')
def shield():
    return render_template('shield.html', page='shield')


@app.route('/news')
def news():
    return render_template('news.html', page='news')


@app.route('/notifications')
def notifications():
    return render_template('notifications.html', page='notifications')


@app.route('/budgets')
def budgets():
    return render_template('budgets.html', page='budgets')


@app.route('/goals')
def goals():
    return render_template('goals.html', page='goals')


@app.route('/family')
def family():
    return render_template('family.html', page='family')


@app.route('/portfolio')
def portfolio():
    return render_template('portfolio.html', page='portfolio')


@app.route('/insights')
def insights():
    return render_template('insights.html', page='insights')


@app.route('/assistant')
def assistant():
    return render_template('assistant.html', page='assistant')


@app.route('/arcade')
def arcade():
    return render_template('arcade.html', page='arcade')


@app.route('/settings')
def settings():
    return render_template('settings.html', page='settings')


@app.route('/privacy')
def privacy():
    return render_template('privacy.html', page='privacy')


@app.route('/terms')
def terms():
    return render_template('terms.html', page='terms')


@app.route('/guidelines')
def guidelines():
    return render_template('guidelines.html', page='guidelines')


@app.route('/security')
def security():
    return render_template('security.html', page='security')


@app.get('/health')
def health():
    return jsonify({
        'status': 'ok',
        'version': '12.0',
        'brand': 'Koshly',
        'ai_configured': bool(os.environ.get('GEMINI_API_KEY')),
    })


@app.get('/api/fx')
def api_fx():
    base = request.args.get('base', 'INR')
    force = request.args.get('refresh') == '1'
    return jsonify(fx_service.get_rates(base=base, force=force))


@app.get('/api/news')
def api_news():
    region = request.args.get('region', 'IN')
    topic = request.args.get('topic', 'all')
    force = request.args.get('refresh') == '1'
    return jsonify(news_service.fetch_news(region=region, topic=topic, force_refresh=force))


# ---------------------------------------------------------------------
# Analysis & Categorization API
# ---------------------------------------------------------------------
@app.post('/api/analyze')
def api_analyze():
    data = request.get_json(silent=True) or {}
    currency_symbol = str(data.get('currencySymbol', '₹') or '₹').strip()[:4]
    try:
        return jsonify(analyze_expenses(
            data.get('expenses', []),
            data.get('budgets', {}),
            data.get('startDate'),
            data.get('endDate'),
            currency_symbol=currency_symbol,
        ))
    except Exception as exc:
        return jsonify({'error': str(exc)}), 400


@app.post('/api/categorize')
def api_categorize():
    data = request.get_json(silent=True) or {}
    from analyzer import categorize_with_confidence
    result = categorize_with_confidence(
        str(data.get('description', '')),
        amount=data.get('amount'),
        payment_method=str(data.get('paymentMethod', '')),
        custom_rules=data.get('customRules'),
    )
    return jsonify(result)


@app.post('/api/import/pdf')
def api_import_pdf():
    """Parse an uploaded (optionally password-protected) bank PDF in memory."""
    f = request.files.get('file')
    if not f or not f.filename:
        return jsonify({'error': 'Select a PDF bank statement to upload.'}), 400
    if not f.filename.lower().endswith('.pdf'):
        return jsonify({'error': 'Only .pdf files are accepted.'}), 400
    pdf_bytes = f.read(10 * 1024 * 1024 + 1)
    if len(pdf_bytes) > 10 * 1024 * 1024:
        return jsonify({'error': 'PDF exceeds the 10 MB limit.'}), 400

    password = str(request.form.get('password', '') or '')
    from analyzer import categorize_with_confidence, infer_merchant
    import pdf_statement

    try:
        parsed = pdf_statement.parse_pdf_bytes(
            pdf_bytes,
            password=password,
            categorize_fn=categorize_with_confidence,
            merchant_fn=infer_merchant,
        )
        return jsonify(parsed)
    except PermissionError as exc:
        return jsonify({'error': str(exc), 'needs_password': True}), 401
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except RuntimeError as exc:
        return jsonify({'error': str(exc)}), 503


# ---------------------------------------------------------------------
# Zero-Knowledge Account & Encrypted Cloud Sync API
# ---------------------------------------------------------------------
def _client_key(email=''):
    ip = request.headers.get('X-Forwarded-For', request.remote_addr or 'local').split(',')[0].strip()
    return f'{ip}:{str(email).strip().lower()}'


@app.get('/api/auth/me')
def api_auth_me():
    uid = session.get('user_id')
    if not uid:
        return jsonify({'authenticated': False, 'user': None, 'vault': None})
    user = vault.get_user(uid)
    if not user:
        session.pop('user_id', None)
        return jsonify({'authenticated': False, 'user': None, 'vault': None})
    return jsonify({'authenticated': True, 'user': user, 'vault': vault.get_vault_meta(uid)})


@app.post('/api/auth/register')
def api_auth_register():
    data = request.get_json(silent=True) or {}
    try:
        user = vault.create_user(data.get('email'), data.get('password'), data.get('displayName'))
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    session.clear()
    session['user_id'] = user['id']
    return jsonify({'authenticated': True, 'user': user, 'vault': None}), 201


@app.post('/api/auth/login')
def api_auth_login():
    data = request.get_json(silent=True) or {}
    email = data.get('email', '')
    key = _client_key(email)
    if vault.is_rate_limited(key):
        return jsonify({'error': 'Too many failed attempts. Please wait 5 minutes and try again.'}), 429
    user = vault.authenticate_user(email, data.get('password'))
    if not user:
        vault.record_failed_attempt(key)
        return jsonify({'error': 'Invalid email or password.'}), 401
    vault.clear_attempts(key)
    session.clear()
    session['user_id'] = user['id']
    return jsonify({'authenticated': True, 'user': user, 'vault': vault.get_vault_meta(user['id'])})


@app.post('/api/auth/logout')
def api_auth_logout():
    session.clear()
    return jsonify({'authenticated': False})


@app.delete('/api/auth/account')
def api_auth_delete():
    uid = session.get('user_id')
    if not uid:
        return jsonify({'error': 'Authentication required.'}), 401
    vault.delete_user_account(uid)
    session.clear()
    return jsonify({'deleted': True})


@app.get('/api/vault/sync')
def api_vault_pull():
    uid = session.get('user_id')
    if not uid:
        return jsonify({'error': 'Sign in to pull your encrypted cloud vault.'}), 401
    row = vault.load_encrypted_vault(uid)
    if not row:
        return jsonify({'exists': False, 'envelope': None})
    try:
        envelope = json.loads(row['envelope_json'])
    except ValueError:
        return jsonify({'error': 'Stored encrypted vault is unreadable.'}), 500
    return jsonify({
        'exists': True,
        'envelope': envelope,
        'meta': {'sha256': row['sha256'], 'size_bytes': row['size_bytes'], 'updated_at': row['updated_at']},
    })


@app.put('/api/vault/sync')
def api_vault_push():
    uid = session.get('user_id')
    if not uid:
        return jsonify({'error': 'Sign in to sync your encrypted cloud vault.'}), 401
    data = request.get_json(silent=True) or {}
    envelope = data.get('envelope')
    # STRICT ZERO-KNOWLEDGE ENFORCEMENT: refuse plaintext vaults!
    if not isinstance(envelope, dict) or envelope.get('encrypted') is not True:
        return jsonify({'error': 'Refusing plaintext upload. Only AES-256-GCM encrypted envelopes are accepted.'}), 400
    for field in ('ciphertext', 'iv', 'salt', 'cipher'):
        if not envelope.get(field):
            return jsonify({'error': f'Encrypted envelope missing required field: {field}.'}), 400
    try:
        meta = vault.save_encrypted_vault(uid, json.dumps(envelope))
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    return jsonify({'synced': True, 'meta': meta})


# ---------------------------------------------------------------------
# Embedded AI Assistant Proxy (Click-Book pattern: server secret key,
# per-IP rate limit, multi-turn history, Gemini -> opt-in keyless fallback)
# ---------------------------------------------------------------------
def _ai_rate_ok():
    ip = request.headers.get('X-Forwarded-For', request.remote_addr or 'local').split(',')[0].strip()
    now = time.time()
    recent = [t for t in _AI_RATE_BUCKETS[ip] if (now - t) < AI_RATE_WINDOW]
    _AI_RATE_BUCKETS[ip] = recent
    if len(recent) >= AI_RATE_LIMIT:
        return False
    recent.append(now)
    return True


@app.post('/api/assistant')
def api_assistant():
    if not _ai_rate_ok():
        return jsonify({'configured': False, 'error': 'Too many questions. Wait a minute and try again.'}), 429

    data = request.get_json(silent=True) or {}
    question = str(data.get('question', '')).strip()[:1200]
    context_summary = str(data.get('contextSummary', '')).strip()[:2500]
    allow_keyless = bool(data.get('allowKeyless', False))
    history = data.get('history') if isinstance(data.get('history'), list) else []
    clean_history = [
        {'role': 'assistant' if m.get('role') == 'assistant' else 'user', 'content': str(m.get('content', ''))[:1000]}
        for m in history[-6:]
        if isinstance(m, dict) and isinstance(m.get('content'), str)
    ]

    if not question:
        return jsonify({'error': 'Question is required.'}), 400

    system_prompt = (
        'You are Koshly Assistant, a friendly, concise, brutally honest personal finance companion '
        'embedded inside the Koshly app. Answer based on the provided summary context when relevant, '
        'keep explanations crisp and readable on mobile, use plain English (or Hinglish if asked), '
        'and never promise guaranteed investment returns.'
    )

    import urllib.request
    # Tier 1: Gemini API using server-side secret header (x-goog-api-key)
    api_key = os.environ.get('GEMINI_API_KEY')
    if api_key:
        try:
            model = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash')
            contents = [
                {'role': 'model' if m['role'] == 'assistant' else 'user', 'parts': [{'text': m['content']}]}
                for m in clean_history
            ]
            contents.append({'role': 'user', 'parts': [{'text': f'Context:\n{context_summary}\n\nQuestion:\n{question}'}]})
            payload = json.dumps({
                'systemInstruction': {'parts': [{'text': system_prompt}]},
                'contents': contents,
                'generationConfig': {'maxOutputTokens': 700, 'temperature': 0.4},
            }).encode('utf-8')
            url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
            req = urllib.request.Request(
                url, data=payload, method='POST',
                headers={'Content-Type': 'application/json', 'x-goog-api-key': api_key},
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                body = json.loads(resp.read().decode('utf-8'))
                parts = body['candidates'][0]['content']['parts']
                text = ''.join(p.get('text', '') for p in parts).strip()
            if text:
                return jsonify({'configured': True, 'provider': 'gemini', 'reply': text})
        except Exception:
            pass

    # Tier 2: Opt-in keyless text provider (same fallback idea as click-book!)
    if allow_keyless:
        messages = [
            {'role': 'system', 'content': f'{system_prompt}\n\nContext:\n{context_summary}'},
            *clean_history,
            {'role': 'user', 'content': question},
        ]
        try:
            payload = json.dumps({'model': 'openai-fast', 'messages': messages}).encode('utf-8')
            req = urllib.request.Request(
                'https://text.pollinations.ai/openai',
                data=payload, method='POST',
                headers={'Content-Type': 'application/json'},
            )
            with urllib.request.urlopen(req, timeout=18) as resp:
                body = json.loads(resp.read().decode('utf-8'))
                text = str(body['choices'][0]['message']['content'] or '').strip()
            if text:
                return jsonify({'configured': True, 'provider': 'pollinations', 'reply': text})
        except Exception:
            pass

    return jsonify({
        'configured': False,
        'message': 'Using private local Koshly engine (enable Cloud AI or set GEMINI_API_KEY for LLM replies).',
    }), 200


if __name__ == '__main__':
    app.run(debug=os.environ.get('FLASK_DEBUG') == '1')
