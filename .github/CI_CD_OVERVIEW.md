# CI/CD Overview for Mobile App Deployment

This document provides an overview of the CI/CD setup for automated iOS and Android builds.

## What Was Implemented

### 1. iOS Build Pipeline (`.github/workflows/ios-build.yml`)

Automated workflow that:
- Builds the React web app
- Syncs with Capacitor for iOS
- Sets up code signing with certificates and provisioning profiles
- Archives the iOS app using Xcode
- Exports IPA file
- Uploads to TestFlight for beta testing
- Stores IPA as GitHub artifact

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests (build only, no upload)
- Manual dispatch with environment selection

### 2. Android Build Pipeline (`.github/workflows/android-build.yml`)

Automated workflow that:
- Builds the React web app
- Syncs with Capacitor for Android
- Sets up Android signing with keystore
- Builds Android App Bundle (AAB) for Play Store
- Builds signed APK for direct distribution
- Uploads to Play Console for internal testing
- Stores AAB and APK as GitHub artifacts

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests (build only, no upload)
- Manual dispatch with environment selection (internal/production)

### 3. Configuration Files

**iOS:**
- `ios/App/exportOptions.plist` - Export configuration for IPA
- `ios/App/CI_CD_SETUP.md` - Detailed setup instructions

**Android:**
- `android/app/build.gradle` - Updated with signing configuration
- `android/release-notes/` - Release notes directory
- `android/CI_CD_SETUP.md` - Detailed setup instructions

### 4. Integration Tests

Three comprehensive test suites:
- `src/test/ci-cd-ios-build.test.ts` - Validates iOS workflow configuration
- `src/test/ci-cd-android-build.test.ts` - Validates Android workflow configuration
- `src/test/ci-cd-configuration.test.ts` - Validates general CI/CD setup

**Test Coverage:**
- Workflow file existence and structure
- Build steps and dependencies
- Code signing configuration
- Artifact uploads
- Security (no hardcoded secrets)
- Documentation completeness

## Setup Required

### For iOS Deployment

You need to configure these GitHub Secrets:

1. `APPLE_ID` - Your Apple ID email
2. `APPLE_APP_SPECIFIC_PASSWORD` - App-specific password from appleid.apple.com
3. `APPLE_TEAM_ID` - Your Apple Developer Team ID
4. `APPLE_CERTIFICATES_P12` - Base64-encoded distribution certificate
5. `APPLE_CERTIFICATES_PASSWORD` - Certificate password
6. `APPLE_PROVISIONING_PROFILE` - Base64-encoded provisioning profile
7. `APPLE_PROVISIONING_PROFILE_NAME` - Name of provisioning profile
8. `KEYCHAIN_PASSWORD` - Password for temporary build keychain
9. `VITE_SUPABASE_URL` - Your Supabase project URL
10. `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

**See `ios/App/CI_CD_SETUP.md` for detailed instructions.**

### For Android Deployment

You need to configure these GitHub Secrets:

1. `ANDROID_KEYSTORE_BASE64` - Base64-encoded release keystore
2. `ANDROID_KEYSTORE_PASSWORD` - Keystore password
3. `ANDROID_KEY_PASSWORD` - Key password
4. `ANDROID_KEY_ALIAS` - Key alias name
5. `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` - Service account JSON for Play Console API
6. `VITE_SUPABASE_URL` - Your Supabase project URL
7. `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

**See `android/CI_CD_SETUP.md` for detailed instructions.**

## How to Use

### Automatic Deployment

1. **Develop Branch**: Push commits to trigger builds for testing
2. **Main Branch**: Push commits to trigger builds and upload to stores
3. **Pull Requests**: Automatically build to verify changes

### Manual Deployment

1. Go to GitHub Actions tab
2. Select the workflow (iOS or Android)
3. Click "Run workflow"
4. Choose the branch and environment
5. Click "Run workflow" button

### Monitoring Builds

1. Go to GitHub Actions tab
2. Click on the running workflow
3. View real-time logs for each step
4. Download artifacts if needed

### Accessing Builds

**iOS:**
- TestFlight: Check App Store Connect after ~10 minutes
- Artifact: Download IPA from GitHub Actions artifacts

**Android:**
- Play Console: Check Internal Testing track
- Artifact: Download AAB or APK from GitHub Actions artifacts

## Security Best Practices

✅ **Implemented:**
- All secrets stored in GitHub Secrets (encrypted)
- Sensitive files excluded from git (`.gitignore`)
- Temporary keychains/keystores cleaned up after builds
- No hardcoded credentials in workflows
- Artifact retention limited to 30 days

⚠️ **Important:**
- Never commit keystore, certificates, or provisioning profiles
- Rotate app-specific passwords and service account keys periodically
- Keep backup of signing materials in secure location
- Review workflow logs for any exposed secrets

## Troubleshooting

### Build Failures

1. Check GitHub Actions logs for specific errors
2. Verify all secrets are configured correctly
3. Ensure version numbers are incremented
4. Test local builds first

### Upload Failures

**iOS:**
- Verify Apple ID and app-specific password
- Check App Store Connect for compliance issues
- Ensure certificate and provisioning profile are valid

**Android:**
- Verify service account has correct permissions
- Check Play Console for app registration
- Ensure version code is incremented

### Common Issues

See detailed troubleshooting sections in:
- `ios/App/CI_CD_SETUP.md`
- `android/CI_CD_SETUP.md`

## Next Steps

1. **Configure Secrets**: Add all required GitHub Secrets
2. **Update Versions**: Set initial version numbers in build configs
3. **Test Workflow**: Push to develop branch to test builds
4. **Review Builds**: Check artifacts and store uploads
5. **Promote to Production**: Use manual dispatch or promote from internal testing

## Support

For detailed setup instructions, see:
- iOS: `ios/App/CI_CD_SETUP.md`
- Android: `android/CI_CD_SETUP.md`

For workflow configuration, see:
- iOS: `.github/workflows/ios-build.yml`
- Android: `.github/workflows/android-build.yml`
