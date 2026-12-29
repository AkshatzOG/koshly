/* =========================================================================
   KOSHLY V12 — AES-256-GCM Encrypted Credential Locker (Optional)
   Stores saved logins ONLY as encrypted ciphertext in IndexedDB `locker`.
   Plaintext passwords are NEVER written to storage or sent to any server.
   ========================================================================= */
window.EA_LOCKER = (() => {
  const C = window.EA_CORE;
  const $ = C.$;
  let unlockedItems = null;
  let sessionPass = '';

  async function saveLocked() {
    if (!sessionPass) throw new Error('Unlock your locker first.');
    const envelope = await window.EA_CRYPTO.encryptVault(unlockedItems || [], sessionPass);
    await C.idbPut(C.STORES.locker, { key: 'vault', envelope });
  }

  function render() {
    const status = $('lockerStatus');
    const body = $('lockerBody');
    const unlockBox = $('lockerUnlockBox');
    if (!status || !body || !unlockBox) return;

    const isOpen = Array.isArray(unlockedItems);
    status.textContent = isOpen ? `Unlocked (${unlockedItems.length} saved)` : 'Locked (AES-256-GCM)';
    status.className = `tag ${isOpen ? 'tag-success' : 'tag-accent'}`;
    body.classList.toggle('hidden', !isOpen);
    unlockBox.classList.toggle('hidden', isOpen);

    if (!isOpen) return;
    $('lockerList').innerHTML = unlockedItems.length ? unlockedItems.map((item, idx) => `
      <div class="settlement-card">
        <div>
          <strong>${C.esc(item.site)}</strong>
          <small class="muted block">${C.esc(item.username)}${item.note ? ` · ${C.esc(item.note)}` : ''}</small>
        </div>
        <div class="row-actions">
          <button type="button" data-copy-pw="${idx}" title="Copy password"><i class="bi bi-clipboard"></i> Copy</button>
          <button type="button" class="del" data-del-cred="${idx}">Delete</button>
        </div>
      </div>`).join('') : '<p class="muted">No credentials saved yet. Everything added here is AES-256-GCM encrypted before touching browser storage.</p>';
  }

  async function mount() {
    if (!$('lockerUnlockBtn')) return;
    render();

    $('lockerUnlockBtn').addEventListener('click', async () => {
      const pass = $('lockerPass').value.trim();
      if (pass.length < 4) return C.toast('Use at least 4 characters for your Locker passphrase.');
      try {
        const rows = await C.idbAll(C.STORES.locker);
        const rec = rows.find((r) => r.key === 'vault');
        if (rec && rec.envelope) {
          unlockedItems = await window.EA_CRYPTO.decryptVault(rec.envelope, pass);
          if (!Array.isArray(unlockedItems)) unlockedItems = [];
        } else {
          unlockedItems = [];
        }
        sessionPass = pass;
        $('lockerPass').value = '';
        render();
        C.toast('🔓 Credential Locker unlocked locally.');
      } catch {
        C.toast('Incorrect Locker passphrase.');
      }
    });

    $('lockerLockBtn')?.addEventListener('click', () => {
      unlockedItems = null;
      sessionPass = '';
      render();
      C.toast('Locker locked.');
    });

    $('lockerForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const site = $('credSite').value.trim();
      const username = $('credUser').value.trim();
      const password = $('credPass').value;
      if (!site || !username || !password) return C.toast('Fill site, username, and password.');
      unlockedItems.push({ site, username, password, note: $('credNote').value.trim(), updatedAt: new Date().toISOString() });
      await saveLocked();
      e.target.reset();
      render();
      C.toast('🔒 Credential encrypted & saved locally.');
    });

    $('lockerList')?.addEventListener('click', async (e) => {
      const cp = e.target.closest('[data-copy-pw]');
      const dl = e.target.closest('[data-del-cred]');
      if (cp) {
        try {
          await navigator.clipboard.writeText(unlockedItems[Number(cp.dataset.copyPw)].password);
          C.toast('Password copied to clipboard.');
        } catch { C.toast('Clipboard unavailable.'); }
      }
      if (dl && confirm('Delete this saved credential?')) {
        unlockedItems.splice(Number(dl.dataset.delCred), 1);
        await saveLocked();
        render();
      }
    });
  }

  return { mount };
})();
