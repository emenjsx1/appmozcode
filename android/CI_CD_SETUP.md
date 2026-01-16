# Android CI/CD Setup Guide

This guide explains how to configure GitHub Actions for automated Android builds and Play Console deployment.

## Prerequisites

1. Google Play Console account with Admin access
2. Android Studio installed locally (for initial keystore generation)
3. Google Cloud project with Play Console API enabled

## Required GitHub Secrets

Configure the following secrets in your GitHub repository (Settings → Secrets and variables → Actions):

### Android Signing

- `ANDROID_KEYSTORE_BASE64`: Base64-encoded keystore file
  ```bash
  # Generate keystore (if you don't have one):
  keytool -genkey -v -keystore release-key.keystore -alias release-key \
    -keyalg RSA -keysize 2048 -validity 10000
  
  # Encode to base64:
  base64 -i release-key.keystore | pbcopy  # macOS
  base64 -w 0 release-key.keystore | xclip -selection clipboard  # Linux
  ```

- `ANDROID_KEYSTORE_PASSWORD`: Password for the keystore
- `ANDROID_KEY_PASSWORD`: Password for the key alias
- `ANDROID_KEY_ALIAS`: Alias name used when creating the keystore (e.g., "release-key")

### Google Play Console

- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`: Service account JSON for Play Console API
  
  To create this:
  1. Go to Google Cloud Console
  2. Create a new service account or use existing
  3. Grant "Service Account User" role
  4. Go to Play Console → Settings → API access
  5. Link the service account
  6. Grant "Release Manager" permissions
  7. Download the JSON key file
  8. Copy the entire JSON content as the secret value

### Environment Variables

- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key

## Setup Steps

### 1. Generate Release Keystore

If you don't already have a release keystore:

```bash
keytool -genkey -v -keystore release-key.keystore -alias release-key \
  -keyalg RSA -keysize 2048 -validity 10000

# You'll be prompted for:
# - Keystore password (save this!)
# - Key password (save this!)
# - Your name, organization, etc.
```

**IMPORTANT**: Store the keystore file and passwords securely. If you lose them, you cannot update your app!

### 2. Configure Play Console API

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable "Google Play Android Developer API"
4. Create a service account:
   - Go to IAM & Admin → Service Accounts
   - Click "Create Service Account"
   - Name it (e.g., "github-actions-deploy")
   - Grant "Service Account User" role
   - Create and download JSON key

5. Link service account to Play Console:
   - Go to Play Console → Settings → API access
   - Click "Link" next to your service account
   - Grant "Release Manager" permissions

### 3. Update Build Configuration

The `android/app/build.gradle` file is already configured to use the signing configuration from `key.properties`. The CI/CD workflow will create this file automatically.

### 4. Configure Release Notes

Edit release notes in `android/release-notes/en-US/default.txt` before each release. You can also add localized versions:

```
android/release-notes/
  ├── en-US/
  │   └── default.txt
  ├── es-ES/
  │   └── default.txt
  └── pt-BR/
      └── default.txt
```

### 5. Update Version Code and Name

Before each release, increment the version in `android/app/build.gradle`:

```groovy
defaultConfig {
    versionCode 2  // Increment this for each release
    versionName "1.1"  // Update semantic version
}
```

## Workflow Triggers

The Android build workflow runs on:

- **Push to main/develop**: Builds and uploads to Play Console (internal testing)
- **Pull requests**: Builds only (no upload)
- **Manual dispatch**: Allows choosing environment (internal/production)

## Testing the Workflow

1. Push a commit to the `develop` branch
2. Go to Actions tab in GitHub
3. Monitor the "Android Build and Deploy" workflow
4. Check Play Console → Internal Testing for the new build

## Promoting to Production

### Option 1: Manual Promotion (Recommended)

1. Test the internal release thoroughly
2. Go to Play Console → Internal Testing
3. Click "Promote release" → Production
4. Fill in release details and submit for review

### Option 2: Direct Production Deploy

Use the manual workflow dispatch:
1. Go to Actions → Android Build and Deploy
2. Click "Run workflow"
3. Select "production" environment
4. Click "Run workflow"

## Troubleshooting

### Signing Errors

- Verify keystore password and key password are correct
- Ensure key alias matches the one used when creating keystore
- Check that keystore file is properly base64 encoded

### Upload Errors

- Verify service account has "Release Manager" permissions
- Ensure the package name matches in Play Console
- Check that version code is incremented from previous release
- Verify the app is properly registered in Play Console

### Build Failures

- Review the workflow logs in GitHub Actions
- Ensure all secrets are properly configured
- Verify the Android project builds locally first:
  ```bash
  cd android
  ./gradlew assembleRelease
  ```

### API Access Issues

- Verify Google Play Android Developer API is enabled
- Check service account permissions in Play Console
- Ensure service account JSON is valid and complete

## Manual Build (Fallback)

If CI/CD fails, you can manually build and upload:

```bash
# Build locally
npm run build
npx cap sync android
cd android

# Build release AAB
./gradlew bundleRelease

# The AAB will be at:
# app/build/outputs/bundle/release/app-release.aab

# Upload manually through Play Console
```

## Security Notes

- Never commit the keystore file to the repository
- Store keystore and passwords in a secure password manager
- Use separate keystores for different apps
- Rotate service account keys periodically
- Review GitHub Actions logs for any exposed secrets
- Keep a backup of your keystore in a secure location

## Release Checklist

Before each release:

- [ ] Increment `versionCode` in build.gradle
- [ ] Update `versionName` in build.gradle
- [ ] Update release notes in `android/release-notes/`
- [ ] Test the app thoroughly on multiple devices
- [ ] Review and merge all pending PRs
- [ ] Create a git tag for the release
- [ ] Monitor the CI/CD workflow
- [ ] Test the internal release in Play Console
- [ ] Promote to production when ready
- [ ] Monitor crash reports and user feedback
