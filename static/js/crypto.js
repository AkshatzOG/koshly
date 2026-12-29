/* =========================================================================
   VAULT CRYPTO — Real Browser-Side E2E Encryption (Web Crypto API)
   PBKDF2 (SHA-256, 210,000 iterations) -> AES-256-GCM with random salt & IV.
   Passphrases never leave the browser.
   ========================================================================= */
window.EA_CRYPTO = (() => {
  const ITERATIONS = 210000;
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function toB64(bytes) {
    let bin = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin);
  }

  function fromB64(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function deriveKey(passphrase, saltBytes, iterations = ITERATIONS) {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptVault(payloadObj, passphrase) {
    if (!passphrase || passphrase.length < 4) {
      throw new Error('Use a passphrase of at least 4 characters.');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt, ITERATIONS);
    const plaintext = enc.encode(JSON.stringify(payloadObj));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

    return {
      format: 'Expense Analyzer Vault',
      encrypted: true,
      version: 6.0,
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      salt: toB64(salt),
      iv: toB64(iv),
      exportedAt: new Date().toISOString(),
      ciphertext: toB64(ciphertext),
    };
  }

  async function decryptVault(envelope, passphrase) {
    if (!envelope || !envelope.encrypted) {
      throw new Error('Not an encrypted vault envelope.');
    }
    if (!passphrase) {
      throw new Error('Passphrase is required to unlock this vault.');
    }
    const salt = fromB64(envelope.salt);
    const iv = fromB64(envelope.iv);
    const ct = fromB64(envelope.ciphertext);
    const iterations = Number(envelope.iterations) || ITERATIONS;
    const key = await deriveKey(passphrase, salt, iterations);

    try {
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
      return JSON.parse(dec.decode(plainBuf));
    } catch {
      throw new Error('Incorrect passphrase or corrupted vault file.');
    }
  }

  async function hashPasscode(code) {
    const salt = toB64(crypto.getRandomValues(new Uint8Array(12)));
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${code}`));
    return `${salt}$${toB64(digest)}`;
  }

  async function verifyPasscode(code, stored) {
    if (!stored || !stored.includes('$')) return false;
    const [salt, expected] = stored.split('$');
    const digest = await crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${code}`));
    return toB64(digest) === expected;
  }

  function passphraseStrength(pw) {
    if (!pw) return { score: 0, label: 'No passphrase (unencrypted JSON)' };
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 1) return { score, label: 'Weak — add length & symbols' };
    if (score <= 3) return { score, label: 'Good — stronger with 10+ chars' };
    return { score, label: 'Strong AES-256 protection' };
  }

  return {
    available: !!(window.crypto && window.crypto.subtle),
    encryptVault,
    decryptVault,
    hashPasscode,
    verifyPasscode,
    passphraseStrength,
  };
})();
