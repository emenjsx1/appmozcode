# Android Production Signing Summary

This document provides a quick reference for Android production signing setup and usage.

## Quick Links

- **Setup Guide**: [PRODUCTION_KEYSTORE_SETUP.md](PRODUCTION_KEYSTORE_SETUP.md) - Complete keystore generation instructions
- **Secrets Guide**: [../.github/ANDROID_SECRETS_SETUP.md](../.github/ANDROID_SECRETS_SETUP.md) - GitHub Secrets configuration
- **Testing Guide**: [CI_CD_TESTING_GUIDE.md](CI_CD_TESTING_GUIDE.md) - CI/CD pipeline testing
- **Checklist**: [PRODUCTION_KEYSTORE_CHECKLIST.md](PRODUCTION_KEYSTORE_CHECKLIST.md) - Step-by-step checklist

## Files Created

### Documentation
- `PRODUCTION_KEYSTORE_SETUP.md` - Comprehensive keystore generation guide
- `PRODUCTION_KEYSTORE_CHECKLIST.md` - Complete setup checklist
- `CI_CD_TESTING_GUIDE.md` - CI/CD testing procedures
- `../.github/ANDROID_SECRETS_SETUP.md` - GitHub Secrets setup guide

### Templates
- `key.properties.template` - Template for local signing configuration

### Scripts
- `scripts/generate-keystore.sh` - Automated keystore generation
- `scripts/validate-keystore.sh` - Keystore validation
- `../.github/scripts/validate-android-secrets.sh` - GitHub Secrets validation

### Workflows
- `../.github/workflows/android-build.yml` - Main build and deploy workflow (updated)
- `../.github/workflows/test-android-signing.yml` - Signing validation workflow

### Configuration
- `.gitignore` - Updated to exclude keystore files and key.properties

## Setup Overview

### 1. Generate Production Keystore

**Option A: Using Script (Recommended)**
```bash
cd android
./scripts/generate-keystore.sh
```

**Option B: Manual**
```bash
keytool -genkey -v -keystore mozcodes-release.keystore \
  -alias mozcodes-release \
  -keyalg RSA -keysize 2048 -validity 10000
```

### 2. Configure Local Signing

```bash
# Copy template
cp key.properties.template key.properties

# Edit with actual values
vim key.properties

# Set restrictive permissions
chmod 600 key.properties
```

### 3. Validate Keystore

```bash
./scripts/validate-keystore.sh
```

### 4. Create Backups

- Encrypted cloud storage (Google Drive, Dropbox)
- Encrypted USB drive in safe
- Password manager

### 5. Configure GitHub Secrets

Add these secrets in GitHub repository settings:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

See [ANDROID_SECRETS_SETUP.md](../.github/ANDROID_SECRETS_SETUP.md) for details.

### 6. Test CI/CD Pipeline

```bash
# Trigger validation workflow
# Go to Actions → Test Android Signing Configuration → Run workflow

# Or test full build
git checkout -b test/android-ci-cd
git push origin test/android-ci-cd
# Create PR to trigger build
```

## Common Commands

### Local Build

```bash
cd android

# Build release APK
./gradlew assembleRelease

# Build release AAB
./gradlew bundleRelease

# Verify signature
jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
```

### Keystore Management

```bash
# List keystore contents
keytool -list -v -keystore ~/.android-keystores/mozcodes-release.keystore

# Check certificate expiration
keytool -list -v -keystore ~/.android-keystores/mozcodes-release.keystore | grep "Valid from"

# Export certificate (for Play Console)
keytool -export -keystore ~/.android-keystores/mozcodes-release.keystore \
  -alias mozcodes-release -file certificate.der
```

### CI/CD

```bash
# Encode keystore for GitHub Secret
base64 -i ~/.android-keystores/mozcodes-release.keystore | pbcopy  # macOS
base64 -w 0 ~/.android-keystores/mozcodes-release.keystore  # Linux

# Test secrets validation
# Go to Actions → Test Android Signing Configuration → Run workflow
```

## Security Checklist

- [ ] Keystore file NOT in version control
- [ ] key.properties NOT in version control
- [ ] *.keystore in .gitignore
- [ ] key.properties in .gitignore
- [ ] Keystore file permissions: 600
- [ ] key.properties permissions: 600
- [ ] Passwords stored in password manager
- [ ] 3 encrypted backups created
- [ ] GitHub Secrets configured
- [ ] Service account permissions verified

## Troubleshooting

### "Keystore was tampered with, or password was incorrect"
→ Verify password is correct, test locally with `keytool -list`

### "Certificate chain not found for: alias"
→ Verify alias name with `keytool -list -keystore your-keystore.keystore`

### "The caller does not have permission"
→ Grant service account permissions in Play Console → API access

### "Version code X has already been used"
→ Increment versionCode in android/app/build.gradle

### "Package not found"
→ Create app in Play Console with matching package name

## Version Information

| Component | Version | Notes |
|-----------|---------|-------|
| Keystore Algorithm | RSA | 2048-bit |
| Keystore Validity | 10,000 days | ~27 years |
| Key Alias | mozcodes-release | Default |
| Package Name | space.mozcodes.app | Must match Play Console |
| Min SDK | 24 | Android 7.0+ |
| Target SDK | 36 | Android 14+ |

## Important Notes

### Keystore Loss
⚠️ **CRITICAL**: If you lose your keystore, you CANNOT update your app!
- You would need to publish a new app with a different package name
- All existing users would need to uninstall and reinstall
- You would lose all reviews, ratings, and download history

### Keystore Security
🔒 **SECURITY**: Treat your keystore like a password
- Never commit to version control
- Never share via email or chat
- Store in secure, encrypted locations
- Limit access to authorized personnel only

### Keystore Expiration
📅 **EXPIRATION**: Monitor keystore expiration
- Set calendar reminder for 1 year before expiration
- Plan migration if expiration is approaching
- Test keystore recovery annually

## Next Steps

After completing setup:

1. **Test locally**: Build and sign APK/AAB
2. **Validate secrets**: Run test-android-signing.yml workflow
3. **Test CI/CD**: Create PR to trigger build
4. **Upload to internal**: Merge to develop branch
5. **Test internal release**: Install from Play Store
6. **Deploy to production**: Merge to main branch

## Support

For questions or issues:
- **Documentation**: Review guides in this directory
- **DevOps Team**: devops@mozcodes.space
- **Engineering Team**: engineering@mozcodes.space
- **Security Team**: security@mozcodes.space

## Related Documentation

- [iOS Production Signing](../ios/App/PRODUCTION_CODE_SIGNING_SETUP.md)
- [CI/CD Overview](../.github/CI_CD_OVERVIEW.md)
- [Play Store Assets Guide](PLAY_STORE_ASSETS_GUIDE.md)
- [Play Store Texts](PLAY_STORE_TEXTS.md)

---

**Document Version**: 1.0
**Last Updated**: January 16, 2026
**Status**: ✅ Complete and Ready for Use
