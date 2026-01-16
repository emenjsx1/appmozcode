# Android CI/CD Secrets Setup Checklist

Use this checklist to ensure all required GitHub Secrets are properly configured for Android production builds.

## Prerequisites

- [ ] Production keystore generated (see `android/PRODUCTION_KEYSTORE_SETUP.md`)
- [ ] Google Play Console account created
- [ ] App registered in Play Console with package name: `space.mozcodes.app`
- [ ] Supabase project created and configured

## GitHub Secrets Setup

### Android Signing Secrets

- [ ] **ANDROID_KEYSTORE_BASE64**
  - [ ] Keystore file encoded to base64
  - [ ] Base64 string copied to clipboard
  - [ ] Secret added to GitHub repository
  - [ ] Secret value is 1000+ characters long
  - [ ] No line breaks in the base64 string

- [ ] **ANDROID_KEYSTORE_PASSWORD**
  - [ ] Password retrieved from password manager
  - [ ] Secret added to GitHub repository
  - [ ] Password is 6+ characters
  - [ ] No placeholder text (e.g., "YOUR_PASSWORD_HERE")

- [ ] **ANDROID_KEY_PASSWORD**
  - [ ] Password retrieved from password manager
  - [ ] Secret added to GitHub repository
  - [ ] Password is 6+ characters
  - [ ] No placeholder text

- [ ] **ANDROID_KEY_ALIAS**
  - [ ] Alias name verified with `keytool -list`
  - [ ] Secret added to GitHub repository
  - [ ] Alias matches keystore (e.g., "mozcodes-release")

### Google Play Console Secrets

- [ ] **GOOGLE_PLAY_SERVICE_ACCOUNT_JSON**
  - [ ] Google Cloud project created
  - [ ] Google Play Android Developer API enabled
  - [ ] Service account created in Google Cloud Console
  - [ ] JSON key downloaded
  - [ ] Service account linked to Play Console
  - [ ] Permissions granted in Play Console:
    - [ ] View app information and download bulk reports
    - [ ] Manage production releases
    - [ ] Manage testing track releases
    - [ ] Manage store presence
  - [ ] Entire JSON content copied
  - [ ] Secret added to GitHub repository
  - [ ] JSON is valid (contains "type", "private_key", "client_email")

### Environment Variables

- [ ] **VITE_SUPABASE_URL**
  - [ ] Supabase project URL copied from dashboard
  - [ ] Secret added to GitHub repository
  - [ ] URL starts with "https://"
  - [ ] URL ends with ".supabase.co"

- [ ] **VITE_SUPABASE_ANON_KEY**
  - [ ] Supabase anon key copied from dashboard
  - [ ] Secret added to GitHub repository
  - [ ] Key is 100+ characters
  - [ ] Key starts with "eyJ" (JWT format)

## Validation

### Local Validation

- [ ] Run validation script locally:
  ```bash
  # Set environment variables
  export ANDROID_KEYSTORE_BASE64="..."
  export ANDROID_KEYSTORE_PASSWORD="..."
  export ANDROID_KEY_PASSWORD="..."
  export ANDROID_KEY_ALIAS="..."
  export GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='...'
  export VITE_SUPABASE_URL="..."
  export VITE_SUPABASE_ANON_KEY="..."
  
  # Run validation
  ./.github/scripts/validate-android-secrets.sh
  ```

- [ ] All validation checks pass
- [ ] Keystore access successful
- [ ] Certificate information displayed
- [ ] Certificate is valid (not expired)

### GitHub Actions Validation

- [ ] Navigate to repository Settings → Secrets and variables → Actions
- [ ] Verify all 7 secrets are listed
- [ ] Trigger workflow manually:
  - [ ] Go to Actions tab
  - [ ] Select "Android Build and Deploy" workflow
  - [ ] Click "Run workflow"
  - [ ] Select branch: `develop`
  - [ ] Select environment: `internal`
  - [ ] Click "Run workflow"

- [ ] Monitor workflow execution:
  - [ ] "Validate Android Secrets" step passes
  - [ ] "Setup Android signing" step passes
  - [ ] "Verify Keystore Access" step passes
  - [ ] "Build Android App Bundle (AAB)" step passes
  - [ ] "Build Android APK" step passes
  - [ ] "Sign APK" step passes
  - [ ] "Upload AAB artifact" step passes
  - [ ] "Upload APK artifact" step passes
  - [ ] "Upload to Play Console (Internal Testing)" step passes
  - [ ] "Cleanup" step passes

- [ ] Download and verify artifacts:
  - [ ] Download "android-aab" artifact
  - [ ] Download "android-apk" artifact
  - [ ] Verify files are not corrupted
  - [ ] Verify APK is signed (use `jarsigner -verify`)

- [ ] Verify Play Console upload:
  - [ ] Go to Google Play Console
  - [ ] Navigate to Testing → Internal testing
  - [ ] Verify new release appears
  - [ ] Check release notes are correct
  - [ ] Verify version code/name

## Testing

### Unit Tests

- [ ] Run CI/CD configuration tests:
  ```bash
  npm test -- src/test/ci-cd-android-build.test.ts --run
  ```

- [ ] All 21 tests pass

### Integration Tests

- [ ] Test local build with signing:
  ```bash
  cd android
  
  # Create key.properties for local testing
  cat > key.properties << EOF
  storeFile=/path/to/mozcodes-release.keystore
  storePassword=your_password
  keyAlias=mozcodes-release
  keyPassword=your_key_password
  EOF
  
  # Build signed release
  ./gradlew bundleRelease
  ./gradlew assembleRelease
  ```

- [ ] AAB built successfully
- [ ] APK built successfully
- [ ] APK is signed (verify with `jarsigner -verify`)

## Security Verification

- [ ] No secrets committed to repository
- [ ] `.gitignore` includes:
  - [ ] `*.keystore`
  - [ ] `*.jks`
  - [ ] `key.properties`
- [ ] Workflow uses `${{ secrets.* }}` (not hardcoded values)
- [ ] Cleanup step removes sensitive files
- [ ] Service account has minimum required permissions
- [ ] Keystore backups created and secured

## Documentation

- [ ] Team members know where to find keystore backups
- [ ] Keystore passwords stored in password manager
- [ ] Service account details documented
- [ ] Certificate fingerprints (SHA1, SHA256) documented
- [ ] Keystore expiration date noted (should be ~2053)

## Troubleshooting Reference

If any step fails, refer to:
- **[.github/ANDROID_SECRETS_SETUP.md](./ANDROID_SECRETS_SETUP.md)** - Detailed setup instructions
- **[android/CI_CD_PRODUCTION_SIGNING.md](../android/CI_CD_PRODUCTION_SIGNING.md)** - Complete CI/CD guide
- **[android/PRODUCTION_KEYSTORE_SETUP.md](../android/PRODUCTION_KEYSTORE_SETUP.md)** - Keystore generation guide

## Common Issues

### ❌ "Keystore was tampered with, or password was incorrect"
→ Verify `ANDROID_KEYSTORE_PASSWORD` is correct
→ Test keystore locally with `keytool -list`

### ❌ "Certificate chain not found for: alias"
→ Verify `ANDROID_KEY_ALIAS` matches keystore
→ Run `keytool -list -keystore your-keystore.keystore`

### ❌ "Invalid base64 string"
→ Re-encode keystore without line breaks
→ Use `base64 -w 0` on Linux or `base64 -i` on macOS

### ❌ "The caller does not have permission"
→ Grant permissions to service account in Play Console
→ Go to Setup → API access → Manage permissions

### ❌ "Package not found: space.mozcodes.app"
→ Create app in Play Console
→ Ensure package name matches exactly

## Sign-off

- [ ] All secrets configured and validated
- [ ] Workflow runs successfully
- [ ] Artifacts downloaded and verified
- [ ] Play Console upload confirmed
- [ ] Documentation reviewed
- [ ] Team notified of setup completion

**Setup completed by**: ___________________________

**Date**: ___________________________

**Verified by**: ___________________________

**Date**: ___________________________

---

**Checklist Version**: 1.0
**Last Updated**: January 16, 2026
