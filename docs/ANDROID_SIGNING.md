# Android Release Keystore & Signing Guide

Signing your Android APK with a **release keystore** guarantees that future updates (e.g. `v12.2` → `v12.3`) install **directly over** existing installs without signature errors or wiping user data.

> **CRITICAL:** If you lose your release keystore or passwords, you **cannot** publish updates to the same app ID (`com.koshly.moneyos`) on Google Play or over existing APKs. Always keep **at least 2 offline backups**.

---

## 1. Generate a Release Keystore (One Time)

Run this in a private terminal (never inside the Git repo folder!):

```bash
keytool -genkeypair -v \
  -keystore koshly-release.jks \
  -alias koshly \
  -keyalg RSA -keysize 2048 \
  -validity 10000
```

Save **3 things** immediately into a password manager + 2 offline backups (e.g. encrypted USB drive + offline backup copy):
1. `koshly-release.jks` file
2. Keystore password (`ANDROID_KEYSTORE_PASSWORD`)
3. Key alias (`koshly`) and key password (`ANDROID_KEY_PASSWORD`)

> **Never commit `koshly-release.jks` to GitHub.**

---

## 2. Base64-Encode the Keystore for GitHub Secrets

**Windows (PowerShell):**
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("koshly-release.jks")) | Set-Clipboard
```

**macOS / Linux:**
```bash
base64 -w0 koshly-release.jks | pbcopy   # or xclip / print to terminal
```

---

## 3. Add the 4 Secrets in GitHub

Go to **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret Name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64 string of `koshly-release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Your keystore password |
| `ANDROID_KEY_ALIAS` | `koshly` (or the alias you chose) |
| `ANDROID_KEY_PASSWORD` | Your key password |

Once these 4 secrets are set, `.github/workflows/build-apps.yml` automatically builds and publishes **`Koshly-android-release.apk`** instead of an unsigned debug APK on every tag push or manual workflow run.

---

## 4. Two-Backup Safety Rule Checklist
- [ ] Copy #1 stored in an encrypted password manager (Bitwarden / 1Password / KeePassXC)
- [ ] Copy #2 stored offline on a USB drive / printed recovery sheet in a safe place
- [ ] Verified you can decrypt/read `koshly-release.jks` with `keytool -list -v -keystore koshly-release.jks`
- [ ] Same rule applies to your personal Koshly **Vault Passphrase** (lost passphrases cannot be recovered by design)
