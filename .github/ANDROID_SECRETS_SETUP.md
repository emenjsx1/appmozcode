# Android CI/CD Secrets Setup Guide

This guide explains how to configure GitHub Secrets for automated Android builds with production signing.

## Overview

The Android CI/CD pipeline requires several secrets to be configured in your GitHub repository. These secrets enable automated building, signing, and deployment of your Android app to Google Play Console.

## Required Secrets

### 1. Android Signing Secrets

These secrets are used to sign your Android app with your production keystore.

#### `ANDROID_KEYSTORE_BASE64`

**Description**: Base64-encoded production keystore file

**How to generate**:

```bash
# Navigate to your keystore location
cd ~/.android-keystores

# Encode keystore to base64 (macOS)
base64 -i mozcodes-release.keystore | pbcopy

# OR encode keystore to base64 (Linux)
base64 -w 0 mozcodes-release.keystore | xclip -selection clipboard

# OR encode keystore to base64 (Windows PowerShell)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("mozcodes-release.keystore")) | Set-Clipboard
```

**Value**: Paste the base64-encoded string (will be very long, ~2000+ characters)

---

#### `ANDROID_KEYSTORE_PASSWORD`

**Description**: Password for the keystore file

**How to get**: Retrieve from your password manager where you stored it during keystore generation

**Value**: Your keystore password (e.g., `MyStr0ngK3yst0r3P@ssw0rd!`)

---

#### `ANDROID_KEY_PASSWORD`

**Description**: Password for the key alias within the keystore

**How to get**: Retrieve from your password manager where you stored it during keystore generation

**Value**: Your key password (e.g., `MyStr0ngK3yP@ssw0rd!`)

**Note**: This may be the same as your keystore password if you chose that during generation.

---

#### `ANDROID_KEY_ALIAS`

**Description**: Alias name used when creating the keystore

**How to get**: This is the alias you specified with the `-alias` parameter during keystore generation

**Value**: Your key alias (e.g., `mozcodes-release`)

**To verify your alias**:
```bash
keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
# Enter keystore password when prompted
# Look for "Alias name:" in the output
```

---

### 2. Google Play Console Secrets

These secrets enable automated deployment to Google Play Console.

#### `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`

**Description**: Service account JSON key for Google Play Console API access

**How to generate**:

1. **Create Google Cloud Project** (if not exists):
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing
   - Note the project ID

2. **Enable Google Play Android Developer API**:
   - In Google Cloud Console, go to "APIs & Services" → "Library"
   - Search for "Google Play Android Developer API"
   - Click "Enable"

3. **Create Service Account**:
   - Go to "IAM & Admin" → "Service Accounts"
   - Click "Create Service Account"
   - Name: `github-actions-android-deploy`
   - Description: `Service account for GitHub Actions to deploy Android app`
   - Click "Create and Continue"
   - Grant role: "Service Account User"
   - Click "Continue" → "Done"

4. **Create JSON Key**:
   - Click on the service account you just created
   - Go to "Keys" tab
   - Click "Add Key" → "Create new key"
   - Select "JSON" format
   - Click "Create"
   - A JSON file will be downloaded (e.g., `github-actions-android-deploy-abc123.json`)

5. **Link Service Account to Play Console**:
   - Go to [Google Play Console](https://play.google.com/console)
   - Select your app (or create it if not exists)
   - Go to "Setup" → "API access"
   - Click "Link" next to your service account
   - Grant permissions:
     - ✅ View app information and download bulk reports
     - ✅ Manage production releases
     - ✅ Manage testing track releases
     - ✅ Manage store presence
   - Click "Invite user" → "Send invite"

6. **Copy JSON Content**:
   - Open the downloaded JSON file
   - Copy the ENTIRE contents
   - This is your secret value

**Value**: Paste the entire JSON content (should look like):
```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "abc123...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "github-actions-android-deploy@your-project.iam.gserviceaccount.com",
  "client_id": "123456789",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

---

### 3. Environment Variables

These are used during the build process.

#### `VITE_SUPABASE_URL`

**Description**: Your Supabase project URL

**How to get**:
- Go to [Supabase Dashboard](https://app.supabase.com)
- Select your project
- Go to "Settings" → "API"
- Copy "Project URL"

**Value**: Your Supabase URL (e.g., `https://abcdefghijklmnop.supabase.co`)

---

#### `VITE_SUPABASE_ANON_KEY`

**Description**: Your Supabase anonymous/public key

**How to get**:
- Go to [Supabase Dashboard](https://app.supabase.com)
- Select your project
- Go to "Settings" → "API"
- Copy "anon public" key

**Value**: Your Supabase anon key (e.g., `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)

---

## Adding Secrets to GitHub

### Step-by-Step Instructions

1. **Navigate to Repository Settings**:
   - Go to your GitHub repository
   - Click "Settings" tab
   - Click "Secrets and variables" → "Actions" in the left sidebar

2. **Add New Secret**:
   - Click "New repository secret"
   - Enter the secret name (exactly as shown above)
   - Paste the secret value
   - Click "Add secret"

3. **Repeat for All Secrets**:
   - Add all 7 secrets listed above
   - Double-check spelling and values

### Verification Checklist

After adding all secrets, verify:

- [ ] `ANDROID_KEYSTORE_BASE64` - Base64-encoded keystore
- [ ] `ANDROID_KEYSTORE_PASSWORD` - Keystore password
- [ ] `ANDROID_KEY_PASSWORD` - Key password
- [ ] `ANDROID_KEY_ALIAS` - Key alias name
- [ ] `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` - Service account JSON
- [ ] `VITE_SUPABASE_URL` - Supabase project URL
- [ ] `VITE_SUPABASE_ANON_KEY` - Supabase anon key

---

## Testing the Configuration

### 1. Test Workflow Manually

Trigger the workflow manually to test:

1. Go to "Actions" tab in GitHub
2. Select "Android Build and Deploy" workflow
3. Click "Run workflow"
4. Select branch: `develop` or `main`
5. Select environment: `internal`
6. Click "Run workflow"

### 2. Monitor Workflow Execution

Watch the workflow run:

1. Click on the running workflow
2. Monitor each step for errors
3. Check for successful completion

### 3. Verify Build Artifacts

After successful run:

1. Scroll to bottom of workflow run page
2. Download "android-aab" artifact
3. Download "android-apk" artifact
4. Verify files are not corrupted

### 4. Verify Play Console Upload

If deploying to internal testing:

1. Go to Google Play Console
2. Navigate to "Testing" → "Internal testing"
3. Verify new release appears
4. Check release notes are correct

---

## Troubleshooting

### Error: "Keystore was tampered with, or password was incorrect"

**Cause**: Incorrect keystore password or corrupted keystore

**Solution**:
1. Verify `ANDROID_KEYSTORE_PASSWORD` is correct
2. Test keystore locally:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
3. Re-encode and re-upload keystore if corrupted

---

### Error: "Certificate chain not found for: alias"

**Cause**: Incorrect key alias name

**Solution**:
1. Verify `ANDROID_KEY_ALIAS` matches your keystore:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
2. Update secret with correct alias

---

### Error: "Invalid base64 string"

**Cause**: Keystore base64 encoding is incorrect

**Solution**:
1. Re-encode keystore:
   ```bash
   base64 -i ~/.android-keystores/mozcodes-release.keystore > keystore.txt
   ```
2. Copy contents of keystore.txt (no line breaks)
3. Update `ANDROID_KEYSTORE_BASE64` secret

---

### Error: "The caller does not have permission"

**Cause**: Service account lacks permissions in Play Console

**Solution**:
1. Go to Play Console → Setup → API access
2. Find your service account
3. Click "Manage Play Console permissions"
4. Grant required permissions:
   - Release to production, exclude devices, and use Play App Signing
   - Release apps to testing tracks
   - View app information and download bulk reports

---

### Error: "Package not found: space.mozcodes.app"

**Cause**: App not registered in Play Console

**Solution**:
1. Go to Play Console
2. Create new app if not exists
3. Ensure package name matches: `space.mozcodes.app`
4. Complete app setup (store listing, content rating, etc.)

---

## Security Best Practices

### DO:
✅ Use GitHub's encrypted secrets (never plain text in workflow files)
✅ Rotate service account keys annually
✅ Limit service account permissions to minimum required
✅ Use separate service accounts for different environments
✅ Monitor workflow logs for exposed secrets
✅ Enable branch protection rules
✅ Require code review before merging to main

### DON'T:
❌ Commit secrets to repository
❌ Share secrets via email or chat
❌ Use personal Google accounts for service accounts
❌ Grant excessive permissions to service accounts
❌ Disable secret scanning in GitHub
❌ Use the same secrets across multiple repositories
❌ Log secret values in workflow outputs

---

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
- [ ] Verify keystore expiration date
- [ ] Test keystore recovery from backup

---

## Additional Resources

- [GitHub Actions Secrets Documentation](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [Google Play Console API Documentation](https://developers.google.com/android-publisher)
- [Android App Signing Documentation](https://developer.android.com/studio/publish/app-signing)
- [Capacitor Android Documentation](https://capacitorjs.com/docs/android)

---

## Support

For questions or issues:
- **Engineering Team**: engineering@mozcodes.space
- **DevOps Team**: devops@mozcodes.space
- **Security Team**: security@mozcodes.space

---

**Document Version**: 1.0
**Last Updated**: January 16, 2026
**Maintained By**: DevOps Team
