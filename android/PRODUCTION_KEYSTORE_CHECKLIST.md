# Android Production Keystore Checklist

Use this checklist to ensure your production keystore is properly generated, configured, and secured.

## Pre-Generation

- [ ] Java Development Kit (JDK) 8+ installed
- [ ] `keytool` command available in PATH
- [ ] Password manager ready for storing credentials
- [ ] Secure backup locations identified
- [ ] Read PRODUCTION_KEYSTORE_SETUP.md documentation

## Keystore Generation

- [ ] Run keystore generation script: `./scripts/generate-keystore.sh`
  - OR manually: `keytool -genkey -v -keystore mozcodes-release.keystore -alias mozcodes-release -keyalg RSA -keysize 2048 -validity 10000`
- [ ] Choose strong keystore password (20+ characters)
- [ ] Choose strong key password (20+ characters)
- [ ] Provide accurate Distinguished Name information:
  - [ ] First and Last Name (or Company Name)
  - [ ] Organizational Unit
  - [ ] Organization
  - [ ] City or Locality
  - [ ] State or Province
  - [ ] Two-letter Country Code
- [ ] Verify keystore was created successfully
- [ ] Extract and save certificate fingerprints (SHA1, SHA256)

## Documentation

- [ ] Create secure document with keystore details:
  - [ ] Keystore filename
  - [ ] Keystore password (in password manager)
  - [ ] Key alias
  - [ ] Key password (in password manager)
  - [ ] Distinguished Name fields
  - [ ] SHA1 fingerprint
  - [ ] SHA256 fingerprint
  - [ ] Creation date
  - [ ] Expiration date
  - [ ] Backup locations
- [ ] Store document in password manager
- [ ] Share access with authorized team members only

## Local Configuration

- [ ] Move keystore to secure location:
  ```bash
  mkdir -p ~/.android-keystores
  mv mozcodes-release.keystore ~/.android-keystores/
  ```
- [ ] Set restrictive permissions:
  ```bash
  chmod 600 ~/.android-keystores/mozcodes-release.keystore
  ```
- [ ] Copy template: `cp key.properties.template key.properties`
- [ ] Edit `key.properties` with actual values:
  - [ ] `storeFile` path
  - [ ] `storePassword`
  - [ ] `keyAlias`
  - [ ] `keyPassword`
- [ ] Set restrictive permissions: `chmod 600 key.properties`
- [ ] Verify `key.properties` is in `.gitignore`

## Backup Creation

### Backup 1: Encrypted Cloud Storage
- [ ] Encrypt keystore: `gpg --symmetric --cipher-algo AES256 mozcodes-release.keystore`
- [ ] Upload encrypted file to:
  - [ ] Google Drive (restricted access)
  - [ ] Dropbox (restricted access)
  - [ ] Company cloud storage
- [ ] Document backup location
- [ ] Test decryption: `gpg --decrypt mozcodes-release.keystore.gpg > test.keystore`
- [ ] Verify decrypted keystore works

### Backup 2: Offline Storage
- [ ] Copy keystore to encrypted USB drive
- [ ] Store USB drive in:
  - [ ] Company safe
  - [ ] Bank safety deposit box
  - [ ] Secure offsite location
- [ ] Document storage location
- [ ] Set calendar reminder to verify backup annually

### Backup 3: Password Manager
- [ ] Upload keystore file to password manager (if supported)
- [ ] Attach to secure note with keystore details
- [ ] Verify file can be downloaded

## Security Verification

- [ ] Run validation script: `./scripts/validate-keystore.sh`
- [ ] Verify keystore is NOT in version control:
  ```bash
  git ls-files | grep -i keystore
  # Should return nothing
  ```
- [ ] Verify `key.properties` is NOT in version control:
  ```bash
  git ls-files | grep key.properties
  # Should return nothing
  ```
- [ ] Verify `.gitignore` contains:
  - [ ] `*.keystore`
  - [ ] `*.jks`
  - [ ] `key.properties`
- [ ] Verify file permissions:
  - [ ] Keystore: `600` (read/write owner only)
  - [ ] key.properties: `600` (read/write owner only)

## Build Testing

- [ ] Build signed release APK:
  ```bash
  cd android
  ./gradlew assembleRelease
  ```
- [ ] Verify APK was signed:
  ```bash
  jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
  ```
- [ ] Expected output: "jar verified."
- [ ] Check APK signature details:
  ```bash
  keytool -printcert -jarfile app/build/outputs/apk/release/app-release.apk
  ```
- [ ] Verify certificate matches keystore certificate

## CI/CD Configuration

- [ ] Encode keystore to base64:
  ```bash
  base64 -i ~/.android-keystores/mozcodes-release.keystore | pbcopy  # macOS
  # OR
  base64 -w 0 ~/.android-keystores/mozcodes-release.keystore | xclip -selection clipboard  # Linux
  ```
- [ ] Add GitHub Secrets:
  - [ ] `ANDROID_KEYSTORE_BASE64` (base64-encoded keystore)
  - [ ] `ANDROID_KEYSTORE_PASSWORD` (keystore password)
  - [ ] `ANDROID_KEY_PASSWORD` (key password)
  - [ ] `ANDROID_KEY_ALIAS` (key alias name)
- [ ] Verify secrets are properly configured
- [ ] Test CI/CD build workflow
- [ ] Verify CI/CD produces signed APK/AAB

## Play Console Configuration

- [ ] Log in to Google Play Console
- [ ] Navigate to app settings
- [ ] Add SHA1 fingerprint for:
  - [ ] Google Sign-In (if used)
  - [ ] Google Play App Signing
  - [ ] Firebase (if used)
- [ ] Add SHA256 fingerprint for:
  - [ ] App Links verification
  - [ ] Advanced security features
- [ ] Enable Google Play App Signing (recommended)
- [ ] Upload app signing key if using Play App Signing

## Team Access

- [ ] Document who has access to:
  - [ ] Keystore file
  - [ ] Keystore passwords
  - [ ] Backup locations
  - [ ] GitHub Secrets
  - [ ] Play Console
- [ ] Ensure minimum necessary access (principle of least privilege)
- [ ] Set up access review schedule (quarterly recommended)

## Maintenance Schedule

- [ ] Set calendar reminder: Check keystore expiration (annually)
- [ ] Set calendar reminder: Verify backups (annually)
- [ ] Set calendar reminder: Review access list (quarterly)
- [ ] Set calendar reminder: Rotate passwords (annually, optional)
- [ ] Document maintenance schedule in team wiki

## Emergency Procedures

- [ ] Document keystore recovery procedure
- [ ] Document emergency contacts:
  - [ ] Security team
  - [ ] Engineering lead
  - [ ] DevOps team
- [ ] Test keystore recovery from backup (annually)
- [ ] Document what to do if keystore is lost:
  - [ ] Cannot update existing app
  - [ ] Must publish new app with different package name
  - [ ] Must migrate users to new app

## Final Verification

- [ ] All checklist items completed
- [ ] Keystore generates valid signatures
- [ ] Backups created and verified
- [ ] Documentation complete and accessible
- [ ] Team members trained on procedures
- [ ] CI/CD pipeline working
- [ ] Play Console configured
- [ ] Maintenance schedule set

## Sign-Off

- [ ] Reviewed by: _________________ Date: _________
- [ ] Approved by: _________________ Date: _________
- [ ] Security review: _____________ Date: _________

---

**Document Version**: 1.0
**Last Updated**: January 16, 2026
**Next Review**: January 16, 2027
