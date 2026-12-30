/* =========================================================================
   KOSHLY — Honest Native Bridge (Capacitor Android/iOS + Web/Desktop)
   Uses REAL Capacitor plugins when packaged natively:
   - @capacitor/filesystem + @capacitor/share  (save to Documents/Share sheet)
   - @capgo/capacitor-native-biometric         (Fingerprint / Face ID)
   - @capacitor/camera                         (Real camera QR/receipt photo)
   Gracefully degrades on browser/desktop — never simulates fake biometrics.
   ========================================================================= */
window.EA_NATIVE = (() => {
  const cap = () => window.Capacitor || null;
  const plugins = () => cap()?.Plugins || {};

  function isNative() {
    const c = cap();
    if (!c) return false;
    try { return Boolean(c.isNativePlatform ? c.isNativePlatform() : c.isNative); }
    catch { return false; }
  }

  function capabilities() {
    const p = plugins();
    return {
      native: isNative(),
      platform: cap()?.getPlatform ? cap().getPlatform() : 'web',
      filesystem: Boolean(p.Filesystem),
      share: Boolean(p.Share),
      biometric: Boolean(p.NativeBiometric),
      camera: Boolean(p.Camera),
    };
  }

  function utf8ToBase64(text) {
    const bytes = new TextEncoder().encode(String(text));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function exportFile(filename, content, mime = 'application/octet-stream') {
    const p = plugins();
    if (isNative() && p.Filesystem) {
      try {
        const res = await p.Filesystem.writeFile({
          path: filename,
          data: utf8ToBase64(content),
          directory: 'CACHE',
        });
        if (p.Share && res?.uri) {
          await p.Share.share({
            title: filename,
            url: res.uri,
            dialogTitle: `Save or share ${filename}`,
          });
          return { ok: true, method: 'native-share', uri: res.uri };
        }
        return { ok: true, method: 'native-filesystem', uri: res?.uri };
      } catch (err) {
        return { ok: false, cancelled: /cancel/i.test(String(err?.message || '')), error: String(err?.message || err) };
      }
    }

    // Standard browser / desktop WebView download fallback
    const url = URL.createObjectURL(new Blob([content], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 600);
    return { ok: true, method: 'browser-download' };
  }

  async function biometricAvailable() {
    const p = plugins();
    if (!isNative() || !p.NativeBiometric) return false;
    try {
      const res = await p.NativeBiometric.isAvailable();
      return Boolean(res?.isAvailable);
    } catch {
      return false;
    }
  }

  async function authenticateBiometric(reason = 'Unlock your Koshly vault') {
    const p = plugins();
    if (!isNative() || !p.NativeBiometric) {
      return { ok: false, unsupported: true, message: 'Biometric unlock is only available inside the native Android/iOS app.' };
    }
    try {
      const avail = await p.NativeBiometric.isAvailable();
      if (!avail?.isAvailable) {
        return { ok: false, unsupported: true, message: 'No fingerprint or Face ID is enrolled on this device.' };
      }
      await p.NativeBiometric.verifyIdentity({
        reason,
        title: 'Koshly Biometric Lock',
        subtitle: 'Verify your identity to access your money workspace',
        description: reason,
        useFallback: true,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, message: String(err?.message || 'Biometric verification cancelled.') };
    }
  }

  async function captureQrPhoto() {
    const p = plugins();
    if (isNative() && p.Camera) {
      try {
        const photo = await p.Camera.getPhoto({
          resultType: 'dataUrl',
          source: 'PROMPT',
          quality: 85,
          allowEditing: false,
        });
        if (photo?.dataUrl) return { ok: true, dataUrl: photo.dataUrl, method: 'native-camera' };
        return { ok: false, message: 'No photo captured.' };
      } catch (err) {
        return { ok: false, cancelled: /cancel/i.test(String(err?.message || '')), message: String(err?.message || err) };
      }
    }
    return { ok: false, unsupported: true, message: 'Camera scanner requires the native Android/iOS app — upload a QR image on web/desktop.' };
  }

  // Optional native biometric lock prompt on app resume if user opted in
  async function checkBiometricLock() {
    try {
      if (localStorage.getItem('koshly_biometric_enabled') !== '1') return;
      if (sessionStorage.getItem('koshly_bio_ok') === '1') return;
      const avail = await biometricAvailable();
      if (!avail) return;
      const res = await authenticateBiometric('Unlock Koshly');
      if (res.ok) sessionStorage.setItem('koshly_bio_ok', '1');
    } catch {}
  }

  return {
    isNative,
    capabilities,
    exportFile,
    biometricAvailable,
    authenticateBiometric,
    captureQrPhoto,
    checkBiometricLock,
  };
})();
