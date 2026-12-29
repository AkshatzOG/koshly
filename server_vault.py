"""Zero-knowledge encrypted vault & account storage (SQLite).

Stores ONLY:
- user accounts (email, display_name, scrypt password hash)
- opaque client-side AES-256-GCM encrypted vault blobs (server NEVER sees plaintext!)
- brute-force rate-limit timestamps per IP/email
"""
from contextlib import contextmanager
import hashlib
import os
import re
import sqlite3
import sys
import time
from pathlib import Path
from werkzeug.security import check_password_hash, generate_password_hash

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
MAX_VAULT_BYTES = 5 * 1024 * 1024  # 5 MB encrypted blob cap
MAX_FAILS = 6
LOCK_WINDOW_SEC = 300  # 5 minutes


def get_data_dir():
    custom_dir = os.environ.get('KOSHLY_DATA_DIR')
    if custom_dir:
        path = Path(custom_dir)
    elif getattr(sys, 'frozen', False):
        base = os.environ.get('LOCALAPPDATA') or os.environ.get('XDG_DATA_HOME')
        path = (Path(base) / 'Koshly') if base else (Path.home() / '.koshly')
    else:
        path = Path(__file__).resolve().parent / 'instance'
    path.mkdir(parents=True, exist_ok=True)
    return path


def get_db_path():
    custom = os.environ.get('EA_VAULT_DB')
    if custom:
        return Path(custom)
    return get_data_dir() / 'vault.sqlite3'


@contextmanager
def _connect():
    conn = sqlite3.connect(str(get_db_path()), timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    conn.execute('PRAGMA journal_mode = WAL')
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with _connect() as conn:
        conn.executescript(
            '''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                display_name TEXT NOT NULL DEFAULT '',
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS encrypted_vaults (
                user_id INTEGER PRIMARY KEY,
                envelope_json TEXT NOT NULL,
                blob_sha256 TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS login_attempts (
                key TEXT NOT NULL,
                attempted_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_attempts_key ON login_attempts(key, attempted_at);
            '''
        )


def _norm_email(email):
    return str(email or '').strip().lower()


def is_rate_limited(attempt_key):
    cutoff = int(time.time()) - LOCK_WINDOW_SEC
    with _connect() as conn:
        conn.execute('DELETE FROM login_attempts WHERE attempted_at < ?', (cutoff,))
        row = conn.execute(
            'SELECT COUNT(*) AS cnt FROM login_attempts WHERE key = ? AND attempted_at >= ?',
            (attempt_key, cutoff),
        ).fetchone()
        return (row['cnt'] if row else 0) >= MAX_FAILS


def record_failed_attempt(attempt_key):
    with _connect() as conn:
        conn.execute(
            'INSERT INTO login_attempts(key, attempted_at) VALUES (?, ?)',
            (attempt_key, int(time.time())),
        )


def clear_attempts(attempt_key):
    with _connect() as conn:
        conn.execute('DELETE FROM login_attempts WHERE key = ?', (attempt_key,))


def create_user(email, password, display_name=''):
    clean_email = _norm_email(email)
    if not EMAIL_RE.match(clean_email) or len(clean_email) > 160:
        raise ValueError('Enter a valid email address.')
    if not password or len(password) < 8:
        raise ValueError('Account password must be at least 8 characters.')
    clean_name = ' '.join(str(display_name or '').strip().split())[:60] or clean_email.split('@')[0]
    pw_hash = generate_password_hash(password, method='scrypt')
    now = int(time.time())
    try:
        with _connect() as conn:
            cur = conn.execute(
                'INSERT INTO users(email, display_name, password_hash, created_at) VALUES (?, ?, ?, ?)',
                (clean_email, clean_name, pw_hash, now),
            )
            return {'id': cur.lastrowid, 'email': clean_email, 'display_name': clean_name, 'created_at': now}
    except sqlite3.IntegrityError:
        raise ValueError('An account with this email already exists.')


def authenticate_user(email, password):
    clean_email = _norm_email(email)
    if not clean_email or not password:
        return None
    with _connect() as conn:
        row = conn.execute(
            'SELECT id, email, display_name, password_hash, created_at FROM users WHERE email = ?',
            (clean_email,),
        ).fetchone()
    if not row or not check_password_hash(row['password_hash'], password):
        return None
    return {
        'id': row['id'],
        'email': row['email'],
        'display_name': row['display_name'],
        'created_at': row['created_at'],
    }


def get_user(user_id):
    with _connect() as conn:
        row = conn.execute(
            'SELECT id, email, display_name, created_at FROM users WHERE id = ?',
            (int(user_id),),
        ).fetchone()
    return dict(row) if row else None


def save_encrypted_vault(user_id, envelope_json_str):
    if not isinstance(envelope_json_str, str):
        raise ValueError('Encrypted vault payload must be a JSON string.')
    raw_bytes = envelope_json_str.encode('utf-8')
    if len(raw_bytes) > MAX_VAULT_BYTES:
        raise ValueError('Encrypted vault exceeds the 5 MB limit.')
    digest = hashlib.sha256(raw_bytes).hexdigest()
    now = int(time.time())
    with _connect() as conn:
        conn.execute(
            '''
            INSERT INTO encrypted_vaults(user_id, envelope_json, blob_sha256, size_bytes, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                envelope_json = excluded.envelope_json,
                blob_sha256 = excluded.blob_sha256,
                size_bytes = excluded.size_bytes,
                updated_at = excluded.updated_at
            ''',
            (int(user_id), envelope_json_str, digest, len(raw_bytes), now),
        )
    return {'sha256': digest, 'size_bytes': len(raw_bytes), 'updated_at': now}


def load_encrypted_vault(user_id):
    with _connect() as conn:
        row = conn.execute(
            'SELECT envelope_json, blob_sha256, size_bytes, updated_at FROM encrypted_vaults WHERE user_id = ?',
            (int(user_id),),
        ).fetchone()
    if not row:
        return None
    return {
        'envelope_json': row['envelope_json'],
        'sha256': row['blob_sha256'],
        'size_bytes': row['size_bytes'],
        'updated_at': row['updated_at'],
    }


def get_vault_meta(user_id):
    with _connect() as conn:
        row = conn.execute(
            'SELECT blob_sha256, size_bytes, updated_at FROM encrypted_vaults WHERE user_id = ?',
            (int(user_id),),
        ).fetchone()
    if not row:
        return None
    return {'sha256': row['blob_sha256'], 'size_bytes': row['size_bytes'], 'updated_at': row['updated_at']}


def delete_user_account(user_id):
    with _connect() as conn:
        conn.execute('DELETE FROM users WHERE id = ?', (int(user_id),))
