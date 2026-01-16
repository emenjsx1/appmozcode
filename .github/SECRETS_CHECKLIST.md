# GitHub Secrets Configuration Checklist

Use this checklist to ensure all required secrets are configured in your GitHub repository.

**Location**: Repository Settings → Secrets and variables → Actions → New repository secret

## iOS Secrets (10 required)

**📖 Detailed Setup Guide**: See `.github/IOS_SECRETS_SETUP.md` for comprehensive instructions

**✅ Prerequisites**: Complete `ios/App/PRODUCTION_CODE_SIGNING_SETUP.md` first

- [ ] `APPLE_ID`
  - **Description**: Your Apple ID email address
  - **Example**: `developer@example.com`
  - **Where to get**: Your Apple Developer account email

- [ ] `APPLE_APP_SPECIFIC_PASSWORD`
  - **Description**: App-specific password for App Store uploads
  - **Where to get**: Generate at https://appleid.apple.com → Security → App-Specific Passwords
  - **Format**: 16-character password (e.g., `xxxx-xxxx-xxxx-xxxx`)

- [ ] `APPLE_TEAM_ID`
  - **Description**: Your Apple Developer Team ID
  - **Where to get**: App Store Connect → Membership → Team ID
  - **Format**: 10-character alphanumeric (e.g., `ABC123XYZ9`)

- [ ] `APPLE_CERTIFICATES_P12`
  - **Description**: Base64-encoded distribution certificate
  - **How to create**:
    ```bash
    # Export from Keychain as .p12, then:
    base64 -i Certificates.p12 | pbcopy
    ```
  - **Format**: Long base64 string

- [ ] `APPLE_CERTIFICATES_PASSWORD`
  - **Description**: Password used when exporting the .p12 certificate
  - **Format**: Your chosen password

- [ ] `APPLE_PROVISIONING_PROFILE`
  - **Description**: Base64-encoded provisioning profile
  - **How to create**:
    ```bash
    # Download from Apple Developer, then:
    base64 -i YourProfile.mobileprovision | pbcopy
    ```
  - **Format**: Long base64 string

- [ ] `APPLE_PROVISIONING_PROFILE_NAME`
  - **Description**: Name of the provisioning profile
  - **Example**: `MozCodes App Store`
  - **Where to get**: Apple Developer Portal → Provisioning Profile name

- [ ] `KEYCHAIN_PASSWORD`
  - **Description**: Password for temporary build keychain
  - **Format**: Any strong password (e.g., generate with password manager)
  - **Note**: This is just for CI/CD, not your actual keychain

## Android Secrets (5 required)

- [ ] `ANDROID_KEYSTORE_BASE64`
  - **Description**: Base64-encoded release keystore
  - **How to create**:
    ```bash
    # Generate keystore (if needed):
    keytool -genkey -v -keystore release-key.keystore -alias release-key \
      -keyalg RSA -keysize 2048 -validity 10000
    
    # Then encode:
    base64 -i release-key.keystore | pbcopy  # macOS
    base64 -w 0 release-key.keystore  # Linux
    ```
  - **Format**: Long base64 string

- [ ] `ANDROID_KEYSTORE_PASSWORD`
  - **Description**: Password for the keystore
  - **Format**: Password you set when creating keystore
  - **⚠️ CRITICAL**: Store this securely! Cannot recover if lost.

- [ ] `ANDROID_KEY_PASSWORD`
  - **Description**: Password for the key alias
  - **Format**: Password you set when creating keystore
  - **Note**: Often same as keystore password

- [ ] `ANDROID_KEY_ALIAS`
  - **Description**: Alias name used when creating keystore
  - **Example**: `release-key`
  - **Format**: The alias you specified in keytool command

- [ ] `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
  - **Description**: Service account JSON for Play Console API
  - **How to create**:
    1. Go to Google Cloud Console
    2. Create service account
    3. Download JSON key
    4. Copy entire JSON content
  - **Format**: Complete JSON object (starts with `{`, ends with `}`)

## Environment Variables (2 required for both)

- [ ] `VITE_SUPABASE_URL`
  - **Description**: Your Supabase project URL
  - **Example**: `https://xxxxx.supabase.co`
  - **Where to get**: Supabase Dashboard → Project Settings → API

- [ ] `VITE_SUPABASE_ANON_KEY`
  - **Description**: Your Supabase anonymous/public key
  - **Example**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
  - **Where to get**: Supabase Dashboard → Project Settings → API

## Verification

**iOS Validation Script**: Run `bash .github/scripts/validate-ios-secrets.sh` for iOS checklist

After adding all secrets, verify:

1. **Count**: You should have 15 total secrets configured (10 iOS + 5 Android)
2. **Names**: Secret names must match exactly (case-sensitive)
3. **Values**: No extra spaces or newlines
4. **Base64**: Encoded values should be single-line strings

## Testing

To test if secrets are configured correctly:

1. Push a commit to `develop` branch
2. Go to Actions tab
3. Watch the workflow run
4. Check for any "secret not found" errors

## Security Reminders

- ✅ Never commit secrets to the repository
- ✅ Store keystore and certificates in secure backup
- ✅ Use different keystores for different apps
- ✅ Rotate service account keys periodically
- ✅ Review who has access to repository secrets
- ❌ Never share secrets in plain text
- ❌ Never screenshot or email secrets
- ❌ Never commit `.env` files with secrets

## Quick Setup Commands

### Generate Android Keystore
```bash
keytool -genkey -v -keystore release-key.keystore -alias release-key \
  -keyalg RSA -keysize 2048 -validity 10000
```

### Encode to Base64 (macOS)
```bash
base64 -i file.keystore | pbcopy
base64 -i file.p12 | pbcopy
base64 -i file.mobileprovision | pbcopy
```

### Encode to Base64 (Linux)
```bash
base64 -w 0 file.keystore
base64 -w 0 file.p12
base64 -w 0 file.mobileprovision
```

### Encode to Base64 (Windows PowerShell)
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("file.keystore"))
```

## Need Help?

See detailed setup guides:
- **iOS Production Setup**: `ios/App/PRODUCTION_CODE_SIGNING_SETUP.md`
- **iOS Secrets Setup**: `.github/IOS_SECRETS_SETUP.md`
- **iOS CI/CD**: `ios/App/CI_CD_SETUP.md`
- **Android CI/CD**: `android/CI_CD_SETUP.md`
- **Overview**: `.github/CI_CD_OVERVIEW.md`

## Validation Scripts

- **iOS Code Signing**: `bash ios/App/scripts/validate-code-signing.sh`
- **iOS Secrets**: `bash .github/scripts/validate-ios-secrets.sh`
