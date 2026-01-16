# Android CI/CD Production Signing - Complete Setup

This document provides a comprehensive overview of the Android production signing configuration in the CI/CD pipeline.

## Overview

The Android CI/CD pipeline is fully configured to build, sign, and deploy production-ready Android apps to Google Play Console. All sensitive credentials are stored as GitHub Secrets and never committed to the repository.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    GitHub Actions Workflow                   │
│                                                              │
│  1. Checkout Code                                           │
│  2. Setup Node.js & Java                                    │
│  3. Install Dependencies                                     │
│  4. Build Web App (Vite)                                    │
│  5. Sync Capacitor                                          │
│  6. Validate Secrets ────────────┐                         │
│  7. Setup Signing ───────────────┤                         │
│     - Decode Keystore            │                         │
│     - Create key.properties      │                         │
│  8. Verify Keystore Access       │                         │
│  9. Build AAB & APK              │                         │
│ 10. Sign APK                     │                         │
│ 11. Upload Artifacts             │                         │
│ 12. Deploy to Play Console       │                         │
│ 13. Cleanup Sensitive Files ─────┘                         │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │   GitHub Secrets      │
              ├───────────────────────┤
              │ ANDROID_KEYSTORE_     │
              │   BASE64              │
              │ ANDROID_KEYSTORE_     │
              │   PASSWORD            │
              │ ANDROID_KEY_PASSWORD  │
              │ ANDROID_KEY_ALIAS     │
              │ GOOGLE_PLAY_SERVICE_  │
              │   ACCOUNT_JSON        │
              │ VITE_SUPABASE_URL     │
              │ VITE_SUPABASE_ANON_   │
              │   KEY                 │
              └───────────────────────┘
```

## Required GitHub Secrets

### 1. Android Signing Secrets

| Secret Name | Description | Example | Required |
|------------|-------------|---------|----------|
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded keystore file | `MIIKpAIBAzCCCl4GCSqGSIb3...` | ✅ |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password | `MyStr0ngP@ssw0rd!` | ✅ |
| `ANDROID_KEY_PASSWORD` | Key alias password | `MyK3yP@ssw0rd!` | ✅ |
| `ANDROID_KEY_ALIAS` | Key alias name | `mozcodes-release` | ✅ |

### 2. Google Play Console Secrets

| Secret Name | Description | Required |
|------------|-------------|----------|
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Service account JSON for Play Console API | ✅ |

### 3. Environment Variables

| Secret Name | Description | Required |
|------------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | ✅ |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key | ✅ |

## Setup Instructions

### Step 1: Generate Production Keystore

If you haven't already generated a production keystore, follow the instructions in:
- **[PRODUCTION_KEYSTORE_SETUP.md](./PRODUCTION_KEYSTORE_SETUP.md)**

This will create:
- `mozcodes-release.keystore` - Your production keystore file
- Keystore password
- Key alias password
- Key alias name

### Step 2: Encode Keystore to Base64

```bash
# macOS
base64 -i ~/.android-keystores/mozcodes-release.keystore | pbcopy

# Linux
base64 -w 0 ~/.android-keystores/mozcodes-release.keystore | xclip -selection clipboard

# Windows PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("mozcodes-release.keystore")) | Set-Clipboard
```

### Step 3: Create Google Play Service Account

Follow the instructions in:
- **[.github/ANDROID_SECRETS_SETUP.md](../.github/ANDROID_SECRETS_SETUP.md)**

This will create:
- Service account in Google Cloud Console
- Service account JSON key
- Linked service account in Play Console

### Step 4: Add Secrets to GitHub

1. Go to your GitHub repository
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add each secret from the table above

### Step 5: Validate Secrets

The workflow includes automatic validation of all secrets. You can also run the validation script manually:

```bash
# Set environment variables (for testing only)
export ANDROID_KEYSTORE_BASE64="your_base64_keystore"
export ANDROID_KEYSTORE_PASSWORD="your_password"
export ANDROID_KEY_PASSWORD="your_key_password"
export ANDROID_KEY_ALIAS="mozcodes-release"
export GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
export VITE_SUPABASE_URL="https://your-project.supabase.co"
export VITE_SUPABASE_ANON_KEY="your_anon_key"

# Run validation
./.github/scripts/validate-android-secrets.sh
```

### Step 6: Test the Workflow

1. Go to **Actions** tab in GitHub
2. Select **Android Build and Deploy** workflow
3. Click **Run workflow**
4. Select branch: `develop`
5. Select environment: `internal`
6. Click **Run workflow**

Monitor the workflow execution and verify:
- ✅ All secrets are validated
- ✅ Keystore is decoded successfully
- ✅ AAB and APK are built and signed
- ✅ Artifacts are uploaded
- ✅ App is deployed to Play Console (internal testing)

## Workflow Triggers

The workflow runs automatically on:

### Push Events
```yaml
on:
  push:
    branches:
      - main      # Production releases
      - develop   # Development builds
```

### Pull Request Events
```yaml
  pull_request:
    branches:
      - main      # PR to main
      - develop   # PR to develop
```

### Manual Trigger
```yaml
  workflow_dispatch:
    inputs:
      environment:
        description: 'Deployment environment'
        required: true
        default: 'internal'
        type: choice
        options:
          - internal    # Internal testing track
          - production  # Production track
```

## Build Outputs

### Artifacts

The workflow produces two artifacts:

1. **android-aab** (App Bundle)
   - Path: `android/app/build/outputs/bundle/release/*.aab`
   - Used for: Play Console upload
   - Retention: 30 days

2. **android-apk** (APK)
   - Path: `android/app/build/outputs/apk/release/app-release-signed.apk`
   - Used for: Direct installation, testing
   - Retention: 30 days

### Play Console Deployment

#### Internal Testing Track
- Triggered on: Push to `main` or manual trigger with `environment: internal`
- Track: `internal`
- Status: `completed`
- Priority: `2`

#### Production Track
- Triggered on: Manual trigger with `environment: production`
- Track: `production`
- Status: `completed`
- Priority: `3`

## Security Features

### 1. Secret Validation

The workflow validates all secrets before building:

```yaml
- name: Validate Android Secrets
  env:
    ANDROID_KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
    ANDROID_KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
    ANDROID_KEY_PASSWORD: ${{ secrets.ANDROID_KEY_PASSWORD }}
    ANDROID_KEY_ALIAS: ${{ secrets.ANDROID_KEY_ALIAS }}
  run: |
    # Check if secrets are set
    # Validate secret lengths
    # Verify no placeholder text
```

### 2. Keystore Verification

The workflow verifies keystore access before building:

```yaml
- name: Verify Keystore Access
  run: |
    keytool -list \
      -keystore app/mozcodes-release.keystore \
      -storepass "${{ secrets.ANDROID_KEYSTORE_PASSWORD }}" \
      -alias "${{ secrets.ANDROID_KEY_ALIAS }}"
```

### 3. Automatic Cleanup

Sensitive files are always cleaned up, even if the build fails:

```yaml
- name: Cleanup
  if: always()
  run: |
    rm -f android/app/mozcodes-release.keystore
    rm -f android/key.properties
```

### 4. No Hardcoded Credentials

All credentials are stored as GitHub Secrets and referenced via `${{ secrets.* }}`. The workflow never contains hardcoded passwords or keys.

## Build Process

### 1. Web App Build

```bash
npm ci
npm run build
```

Builds the React/Vite web app with environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### 2. Capacitor Sync

```bash
npx cap sync android
```

Copies web assets to Android project and updates native dependencies.

### 3. Keystore Setup

```bash
# Decode keystore from base64
echo "$ANDROID_KEYSTORE_BASE64" | base64 --decode > android/app/mozcodes-release.keystore

# Create key.properties
cat > android/key.properties << EOF
storeFile=mozcodes-release.keystore
storePassword=${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
keyAlias=${{ secrets.ANDROID_KEY_ALIAS }}
keyPassword=${{ secrets.ANDROID_KEY_PASSWORD }}
EOF
```

### 4. Build AAB

```bash
cd android
./gradlew bundleRelease
```

Builds the Android App Bundle (AAB) for Play Console upload.

### 5. Build and Sign APK

```bash
# Build APK
./gradlew assembleRelease

# Sign APK
jarsigner -verbose \
  -sigalg SHA256withRSA \
  -digestalg SHA-256 \
  -keystore app/mozcodes-release.keystore \
  -storepass "${{ secrets.ANDROID_KEYSTORE_PASSWORD }}" \
  -keypass "${{ secrets.ANDROID_KEY_PASSWORD }}" \
  app-release-unsigned.apk \
  "${{ secrets.ANDROID_KEY_ALIAS }}"

# Align APK
zipalign -v 4 \
  app-release-unsigned.apk \
  app-release-signed.apk
```

### 6. Upload to Play Console

```yaml
- name: Upload to Play Console (Internal Testing)
  uses: r0adkll/upload-google-play@v1
  with:
    serviceAccountJsonPlainText: ${{ secrets.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON }}
    packageName: space.mozcodes.app
    releaseFiles: android/app/build/outputs/bundle/release/*.aab
    track: internal
    status: completed
    inAppUpdatePriority: 2
    whatsNewDirectory: android/release-notes
```

## Troubleshooting

### Build Fails: "Keystore was tampered with, or password was incorrect"

**Cause**: Incorrect keystore password or corrupted keystore

**Solution**:
1. Verify `ANDROID_KEYSTORE_PASSWORD` is correct
2. Test keystore locally:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
3. Re-encode and re-upload keystore if corrupted

### Build Fails: "Certificate chain not found for: alias"

**Cause**: Incorrect key alias name

**Solution**:
1. Verify `ANDROID_KEY_ALIAS` matches your keystore:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
2. Update secret with correct alias

### Build Fails: "Invalid base64 string"

**Cause**: Keystore base64 encoding is incorrect

**Solution**:
1. Re-encode keystore without line breaks:
   ```bash
   base64 -w 0 ~/.android-keystores/mozcodes-release.keystore > keystore.txt
   ```
2. Copy contents of keystore.txt
3. Update `ANDROID_KEYSTORE_BASE64` secret

### Upload Fails: "The caller does not have permission"

**Cause**: Service account lacks permissions in Play Console

**Solution**:
1. Go to Play Console → Setup → API access
2. Find your service account
3. Grant required permissions:
   - Release to production
   - Release apps to testing tracks
   - View app information

### Upload Fails: "Package not found: space.mozcodes.app"

**Cause**: App not registered in Play Console

**Solution**:
1. Go to Play Console
2. Create new app if not exists
3. Ensure package name matches: `space.mozcodes.app`
4. Complete app setup (store listing, content rating, etc.)

## Testing

### Unit Tests

Run the CI/CD configuration tests:

```bash
npm test -- src/test/ci-cd-android-build.test.ts --run
```

This validates:
- ✅ Workflow file exists and is valid
- ✅ Node.js and Java setup is correct
- ✅ Android signing is configured
- ✅ AAB and APK builds are configured
- ✅ Play Console upload is configured
- ✅ Cleanup is configured
- ✅ Secrets are used (not hardcoded)

### Integration Tests

Test the complete workflow:

1. **Local Build Test**:
   ```bash
   cd android
   ./gradlew bundleRelease
   ./gradlew assembleRelease
   ```

2. **Workflow Test**:
   - Trigger workflow manually
   - Monitor execution
   - Download artifacts
   - Verify Play Console upload

## Maintenance

### Regular Tasks

**Monthly**:
- [ ] Review workflow execution logs
- [ ] Check for failed builds
- [ ] Verify Play Console uploads

**Quarterly**:
- [ ] Review service account permissions
- [ ] Audit secret access logs
- [ ] Update documentation if needed

**Annually**:
- [ ] Rotate service account keys
- [ ] Review and update keystore passwords
- [ ] Verify keystore expiration date (should be valid for 27 years)
- [ ] Test keystore recovery from backup

## Related Documentation

- **[PRODUCTION_KEYSTORE_SETUP.md](./PRODUCTION_KEYSTORE_SETUP.md)** - Keystore generation guide
- **[.github/ANDROID_SECRETS_SETUP.md](../.github/ANDROID_SECRETS_SETUP.md)** - Secrets setup guide
- **[CI_CD_SETUP.md](./CI_CD_SETUP.md)** - General CI/CD setup
- **[PRODUCTION_SIGNING_SUMMARY.md](./PRODUCTION_SIGNING_SUMMARY.md)** - Quick reference

## Support

For questions or issues:
- **Engineering Team**: engineering@mozcodes.space
- **DevOps Team**: devops@mozcodes.space
- **Security Team**: security@mozcodes.space

---

**Document Version**: 1.0
**Last Updated**: January 16, 2026
**Maintained By**: DevOps Team
