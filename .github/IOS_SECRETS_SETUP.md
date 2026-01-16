# iOS GitHub Secrets Setup Guide

This guide explains how to configure GitHub Secrets for automated iOS builds and TestFlight deployment.

## Prerequisites

Before configuring GitHub Secrets, you must complete:
1. ✅ Task 23.1: Set up production certificates and provisioning profiles
2. ✅ Have certificate exported as .p12 with password
3. ✅ Have provisioning profile encoded to base64
4. ✅ Have Apple Team ID from Developer Portal

## Required GitHub Secrets

The iOS build workflow requires the following secrets to be configured in your GitHub repository.

### How to Add Secrets

1. Go to your GitHub repository
2. Click `Settings` → `Secrets and variables` → `Actions`
3. Click `New repository secret`
4. Enter the name and value
5. Click `Add secret`

## Secret Configuration

### 1. APPLE_ID

**Description:** Your Apple ID email address used for App Store Connect

**How to get it:**
- This is the email you use to sign in to Apple Developer Portal
- Usually your personal or company Apple ID

**Example:**
```
developer@mozcodes.space
```

**To add:**
- Name: `APPLE_ID`
- Value: Your Apple ID email

---

### 2. APPLE_APP_SPECIFIC_PASSWORD

**Description:** App-specific password for App Store Connect API access

**How to generate:**
1. Go to [appleid.apple.com](https://appleid.apple.com)
2. Sign in with your Apple ID
3. Go to `Security` section
4. Under `App-Specific Passwords`, click `Generate Password`
5. Enter label: "GitHub Actions iOS Build"
6. Click `Create`
7. Copy the generated password (format: xxxx-xxxx-xxxx-xxxx)
8. **Save it immediately** - you won't be able to see it again

**Example format:**
```
abcd-efgh-ijkl-mnop
```

**To add:**
- Name: `APPLE_APP_SPECIFIC_PASSWORD`
- Value: The generated app-specific password

**Important:**
- This is NOT your Apple ID password
- This is a special password for API access
- You can revoke and regenerate it anytime

---

### 3. APPLE_TEAM_ID

**Description:** Your Apple Developer Team ID (10-character alphanumeric)

**How to get it:**
1. Go to [Apple Developer Portal](https://developer.apple.com/account)
2. Sign in
3. Click `Membership` in the sidebar
4. Copy your `Team ID`

**Example:**
```
ABCD123456
```

**To add:**
- Name: `APPLE_TEAM_ID`
- Value: Your 10-character Team ID

---

### 4. APPLE_CERTIFICATES_P12

**Description:** Base64-encoded .p12 certificate file

**How to generate:**

If you completed Task 23.1, you should already have this. If not:

1. **Export certificate from Keychain:**
   ```bash
   # Open Keychain Access
   # Find "Apple Distribution" certificate
   # Right-click → Export as .p12
   # Save as Certificates.p12 with a strong password
   ```

2. **Encode to base64:**
   ```bash
   base64 -i Certificates.p12 | pbcopy
   ```
   This copies the base64 string to your clipboard

3. **Verify encoding:**
   ```bash
   # The output should be a long string starting with something like:
   # MIIKvAIBAzCCCngGCSqGSIb3DQEHAaCCCmkEggplMIIKYTCCBW8GCSqGSIb...
   ```

**To add:**
- Name: `APPLE_CERTIFICATES_P12`
- Value: The entire base64-encoded string (paste from clipboard)

**Important:**
- This is a very long string (several thousand characters)
- Make sure you copy the entire string
- Do not add line breaks or spaces

---

### 5. APPLE_CERTIFICATES_PASSWORD

**Description:** Password used when exporting the .p12 certificate

**How to get it:**
- This is the password you set when exporting the certificate in Keychain Access
- If you don't remember it, you'll need to export the certificate again

**Example:**
```
MySecureP12Password123!
```

**To add:**
- Name: `APPLE_CERTIFICATES_PASSWORD`
- Value: Your .p12 export password

**Important:**
- Use a strong password
- Store this password securely in a password manager
- Never commit this to version control

---

### 6. APPLE_PROVISIONING_PROFILE

**Description:** Base64-encoded provisioning profile

**How to generate:**

If you completed Task 23.1, you should already have this. If not:

1. **Find the provisioning profile:**
   ```bash
   cd ~/Library/MobileDevice/Provisioning\ Profiles
   ls -la
   ```

2. **Identify the correct profile:**
   ```bash
   # Find the one matching "MozCodes App Store"
   grep -l "MozCodes App Store" *.mobileprovision
   ```

3. **Encode to base64:**
   ```bash
   # Replace [profile-uuid] with the actual filename
   base64 -i [profile-uuid].mobileprovision | pbcopy
   ```
   This copies the base64 string to your clipboard

**To add:**
- Name: `APPLE_PROVISIONING_PROFILE`
- Value: The entire base64-encoded string (paste from clipboard)

**Important:**
- This is a long string (several hundred to thousand characters)
- Make sure you copy the entire string
- The profile must match your certificate and Bundle ID

---

### 7. APPLE_PROVISIONING_PROFILE_NAME

**Description:** The exact name of your provisioning profile

**How to get it:**
- This is the name you gave the profile in Apple Developer Portal
- From Task 23.1, this should be: `MozCodes App Store`

**Example:**
```
MozCodes App Store
```

**To add:**
- Name: `APPLE_PROVISIONING_PROFILE_NAME`
- Value: `MozCodes App Store`

**Important:**
- Must match exactly (case-sensitive)
- Must match the name in `exportOptions.plist`

---

### 8. KEYCHAIN_PASSWORD

**Description:** Password for the temporary build keychain created during CI/CD

**How to generate:**
- Create a strong random password
- This is only used during the build process
- It doesn't need to match any existing password

**Example:**
```
TempBuildKeychain2024!SecureRandom
```

**To add:**
- Name: `KEYCHAIN_PASSWORD`
- Value: A strong random password

**Important:**
- Use a password generator for a strong password
- This is temporary and only exists during the build
- Store it securely in case you need to debug builds

---

### 9. VITE_SUPABASE_URL

**Description:** Your Supabase project URL

**How to get it:**
1. Go to your Supabase project dashboard
2. Click `Settings` → `API`
3. Copy the `Project URL`

**Example:**
```
https://weguvybnxlujnopqrvsd.supabase.co
```

**To add:**
- Name: `VITE_SUPABASE_URL`
- Value: Your Supabase project URL

---

### 10. VITE_SUPABASE_ANON_KEY

**Description:** Your Supabase anonymous/public API key

**How to get it:**
1. Go to your Supabase project dashboard
2. Click `Settings` → `API`
3. Copy the `anon` `public` key

**Example:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ3V2eWJueGx1am5vcHFydnNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE2ODk1MjE2MDAsImV4cCI6MjAwNTA5NzYwMH0.abc123def456
```

**To add:**
- Name: `VITE_SUPABASE_ANON_KEY`
- Value: Your Supabase anon key

**Important:**
- This is the public key (safe to use in client-side code)
- Do not use the service_role key here

---

## Verification Checklist

After adding all secrets, verify:

- [ ] All 10 secrets are added to GitHub repository
- [ ] Secret names match exactly (case-sensitive)
- [ ] No extra spaces in secret values
- [ ] Base64 strings are complete (not truncated)
- [ ] Passwords are stored securely in password manager
- [ ] Team ID is 10 characters
- [ ] Provisioning profile name matches exactly

## Testing the Configuration

### 1. Trigger a Test Build

**Option A: Push to develop branch**
```bash
git checkout develop
git commit --allow-empty -m "Test iOS build"
git push origin develop
```

**Option B: Manual workflow dispatch**
1. Go to `Actions` tab in GitHub
2. Select `iOS Build and Deploy` workflow
3. Click `Run workflow`
4. Select branch: `develop`
5. Select environment: `testflight`
6. Click `Run workflow`

### 2. Monitor the Build

1. Go to `Actions` tab
2. Click on the running workflow
3. Click on the `build-ios` job
4. Watch the logs for each step

### 3. Check for Errors

**Common issues:**

**"No signing certificate found"**
- Verify `APPLE_CERTIFICATES_P12` is complete
- Verify `APPLE_CERTIFICATES_PASSWORD` is correct
- Check that certificate is not expired

**"Provisioning profile doesn't match"**
- Verify `APPLE_PROVISIONING_PROFILE` is complete
- Verify `APPLE_PROVISIONING_PROFILE_NAME` matches exactly
- Check that profile includes the correct certificate

**"Authentication failed"**
- Verify `APPLE_ID` is correct
- Verify `APPLE_APP_SPECIFIC_PASSWORD` is valid
- Check that app-specific password hasn't been revoked

**"Team ID not found"**
- Verify `APPLE_TEAM_ID` is exactly 10 characters
- Check that you have access to the team

### 4. Verify Success

A successful build should:
- ✅ Complete all steps without errors
- ✅ Generate an IPA file
- ✅ Upload IPA as artifact
- ✅ Upload to TestFlight (if on main branch)
- ✅ Clean up keychain

## Security Best Practices

### Protecting Secrets

1. **Never commit secrets to git**
   - Check `.gitignore` includes certificate and profile files
   - Never log secret values in workflows

2. **Limit access**
   - Only repository admins should have access to secrets
   - Use separate certificates for CI/CD vs local development

3. **Rotate regularly**
   - Rotate app-specific passwords every 6 months
   - Update certificates before expiration (1 year)
   - Update provisioning profiles when certificates change

4. **Monitor usage**
   - Review GitHub Actions logs regularly
   - Check for any exposed secrets in logs
   - Set up alerts for failed builds

### Secret Rotation Schedule

| Secret | Rotation Frequency | Next Action |
|--------|-------------------|-------------|
| APPLE_APP_SPECIFIC_PASSWORD | Every 6 months | Regenerate in Apple ID |
| APPLE_CERTIFICATES_P12 | Before expiration (1 year) | Create new certificate |
| APPLE_PROVISIONING_PROFILE | When certificate changes | Download new profile |
| KEYCHAIN_PASSWORD | Optional | Generate new password |
| Supabase keys | When compromised | Rotate in Supabase dashboard |

## Troubleshooting

### Secrets Not Working

1. **Verify secret names are exact**
   - Names are case-sensitive
   - No extra spaces or characters

2. **Check secret values**
   - No line breaks in base64 strings
   - No truncation of long strings
   - Passwords don't contain special characters that need escaping

3. **Verify workflow syntax**
   - Check `.github/workflows/ios-build.yml`
   - Ensure secrets are referenced correctly: `${{ secrets.SECRET_NAME }}`

### Build Failures

1. **Check workflow logs**
   - Go to Actions → Failed workflow → build-ios job
   - Expand each step to see detailed logs
   - Look for specific error messages

2. **Verify local setup**
   - Ensure local build works: `cd ios/App && xcodebuild archive`
   - Run validation script: `bash ios/App/scripts/validate-code-signing.sh`

3. **Test certificate and profile**
   - Decode base64 strings locally to verify they're valid
   - Check certificate expiration in Keychain
   - Check profile expiration in Developer Portal

## Support Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Apple Developer Documentation](https://developer.apple.com/documentation/)
- [Xcode Build Settings Reference](https://developer.apple.com/documentation/xcode/build-settings-reference)
- Repository CI/CD guides:
  - `ios/App/CI_CD_SETUP.md`
  - `ios/App/PRODUCTION_CODE_SIGNING_SETUP.md`
  - `.github/CI_CD_OVERVIEW.md`

## Completion Checklist

- [ ] All 10 secrets added to GitHub
- [ ] Secrets verified with checklist above
- [ ] Test build triggered successfully
- [ ] Build completes without errors
- [ ] IPA artifact uploaded
- [ ] TestFlight upload succeeds (if applicable)
- [ ] Secrets documented in secure location
- [ ] Rotation schedule established
- [ ] Team members informed of setup

## Next Steps

After completing this setup:

1. ✅ Task 23.2 is complete
2. ✅ CI/CD is configured for iOS
3. ➡️ Test production build in CI/CD pipeline
4. ➡️ Monitor builds and fix any issues
5. ➡️ Set up similar configuration for Android (Task 24)
