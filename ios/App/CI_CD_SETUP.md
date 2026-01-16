# iOS CI/CD Setup Guide

This guide explains how to configure GitHub Actions for automated iOS builds and TestFlight deployment.

## Prerequisites

1. Apple Developer Account with Admin access
2. App Store Connect access
3. Xcode installed locally (for initial certificate generation)

## Required GitHub Secrets

Configure the following secrets in your GitHub repository (Settings → Secrets and variables → Actions):

### Apple Account Credentials

- `APPLE_ID`: Your Apple ID email address
- `APPLE_APP_SPECIFIC_PASSWORD`: App-specific password generated from appleid.apple.com
- `APPLE_TEAM_ID`: Your Apple Developer Team ID (found in App Store Connect)

### Code Signing

- `APPLE_CERTIFICATES_P12`: Base64-encoded .p12 certificate file
  ```bash
  # Export certificate from Keychain as .p12, then encode:
  base64 -i Certificates.p12 | pbcopy
  ```

- `APPLE_CERTIFICATES_PASSWORD`: Password used when exporting the .p12 certificate

- `APPLE_PROVISIONING_PROFILE`: Base64-encoded provisioning profile
  ```bash
  # Download provisioning profile from Apple Developer, then encode:
  base64 -i YourProfile.mobileprovision | pbcopy
  ```

- `APPLE_PROVISIONING_PROFILE_NAME`: Name of the provisioning profile (e.g., "MozCodes App Store")

### Keychain

- `KEYCHAIN_PASSWORD`: A secure password for the temporary build keychain (can be any strong password)

### Environment Variables

- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key

## Setup Steps

### 1. Generate Certificates and Provisioning Profiles

**⚠️ Important:** Before proceeding with CI/CD setup, you must first complete the production code signing setup locally.

**Follow these guides in order:**
1. **`PRODUCTION_CODE_SIGNING_SETUP.md`** - Detailed step-by-step instructions
2. **`PRODUCTION_CODE_SIGNING_CHECKLIST.md`** - Verification checklist
3. Run validation script: `bash ios/App/scripts/validate-code-signing.sh`

**Quick Summary (see full guide for details):**
1. Open Xcode and go to Preferences → Accounts
2. Add your Apple ID
3. Select your team and click "Manage Certificates"
4. Create a new "Apple Distribution" certificate
5. Go to Apple Developer Portal → Certificates, Identifiers & Profiles
6. Create an App Store provisioning profile for your app ID

### 2. Export Certificate

1. Open Keychain Access
2. Find your "Apple Distribution" certificate
3. Right-click → Export "Apple Distribution: Your Name"
4. Save as .p12 with a strong password
5. Encode to base64 and add to GitHub secrets

### 3. Download Provisioning Profile

1. Download the provisioning profile from Apple Developer Portal
2. Encode to base64 and add to GitHub secrets

### 4. Update exportOptions.plist

Edit `ios/App/exportOptions.plist` and replace:
- `YOUR_TEAM_ID` with your Apple Team ID
- `YOUR_PROVISIONING_PROFILE_NAME` with your provisioning profile name

### 5. Configure App Store Connect

1. Create your app in App Store Connect
2. Set up TestFlight for beta testing
3. Add internal or external testers

## Workflow Triggers

The iOS build workflow runs on:

- **Push to main/develop**: Builds and uploads to TestFlight
- **Pull requests**: Builds only (no upload)
- **Manual dispatch**: Allows choosing environment (testflight/production)

## Testing the Workflow

1. Push a commit to the `develop` branch
2. Go to Actions tab in GitHub
3. Monitor the "iOS Build and Deploy" workflow
4. Check TestFlight for the new build (takes 5-10 minutes after upload)

## Troubleshooting

### Code Signing Errors

- Verify certificate and provisioning profile are valid and not expired
- Ensure the bundle ID matches in Xcode, provisioning profile, and App Store Connect
- Check that the certificate is a Distribution certificate, not Development

### Upload Errors

- Verify Apple ID and app-specific password are correct
- Ensure the app version/build number is incremented
- Check App Store Connect for any compliance issues

### Build Failures

- Review the workflow logs in GitHub Actions
- Ensure all secrets are properly configured
- Verify the Xcode project builds locally first

## Manual Upload (Fallback)

If CI/CD fails, you can manually upload:

```bash
# Build locally
npm run build
npx cap sync ios
cd ios/App

# Open in Xcode
open App.xcworkspace

# Archive and upload through Xcode
# Product → Archive → Distribute App → App Store Connect
```

## Security Notes

- Never commit certificates or provisioning profiles to the repository
- Rotate app-specific passwords periodically
- Use separate certificates for CI/CD vs local development
- Review GitHub Actions logs for any exposed secrets
