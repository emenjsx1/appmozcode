# Android Production Keystore Setup Guide

This guide provides step-by-step instructions for generating and managing the production keystore for Android app signing.

## Overview

Android requires all apps to be digitally signed with a certificate before they can be installed. For production releases, you need a **release keystore** that will be used to sign all versions of your app. This keystore must be kept secure and backed up, as losing it means you cannot update your app.

## Prerequisites

- Java Development Kit (JDK) 8 or higher installed
- Access to a secure password manager
- Secure backup location (encrypted cloud storage or hardware security module)

## Step 1: Generate Production Keystore

### Using keytool (Recommended)

Run the following command to generate a new keystore:

```bash
keytool -genkey -v -keystore mozcodes-release.keystore \
  -alias mozcodes-release \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### Command Explanation

- `-genkey`: Generate a new key pair
- `-v`: Verbose output
- `-keystore mozcodes-release.keystore`: Output filename
- `-alias mozcodes-release`: Alias name for the key (used to reference it)
- `-keyalg RSA`: Use RSA algorithm
- `-keysize 2048`: 2048-bit key size (minimum recommended)
- `-validity 10000`: Valid for 10,000 days (~27 years)

### Interactive Prompts

You'll be asked to provide the following information:

1. **Keystore password**: Choose a strong password (minimum 6 characters)
   - Example: Use a password manager to generate a 20+ character password
   - Store this securely - you'll need it for every release

2. **Key password**: Choose a strong password (can be same as keystore password)
   - Store this securely as well

3. **Distinguished Name (DN) fields**:
   - **First and last name**: Your name or company name
   - **Organizational unit**: Your department (e.g., "Engineering")
   - **Organization**: Your company name (e.g., "MozCodes")
   - **City or Locality**: Your city
   - **State or Province**: Your state/province
   - **Country Code**: Two-letter country code (e.g., "US")

### Example Session

```
Enter keystore password: [enter strong password]
Re-enter new password: [re-enter password]
What is your first and last name?
  [Unknown]:  MozCodes Inc
What is the name of your organizational unit?
  [Unknown]:  Engineering
What is the name of your organization?
  [Unknown]:  MozCodes
What is the name of your City or Locality?
  [Unknown]:  San Francisco
What is the name of your State or Province?
  [Unknown]:  California
What is the two-letter country code for this unit?
  [Unknown]:  US
Is CN=MozCodes Inc, OU=Engineering, O=MozCodes, L=San Francisco, ST=California, C=US correct?
  [no]:  yes

Enter key password for <mozcodes-release>
        (RETURN if same as keystore password): [press RETURN or enter different password]
```

## Step 2: Verify Keystore

After generation, verify the keystore was created successfully:

```bash
keytool -list -v -keystore mozcodes-release.keystore
```

You should see output similar to:

```
Keystore type: PKCS12
Keystore provider: SUN

Your keystore contains 1 entry

Alias name: mozcodes-release
Creation date: Jan 16, 2026
Entry type: PrivateKeyEntry
Certificate chain length: 1
Certificate[1]:
Owner: CN=MozCodes Inc, OU=Engineering, O=MozCodes, L=San Francisco, ST=California, C=US
Issuer: CN=MozCodes Inc, OU=Engineering, O=MozCodes, L=San Francisco, ST=California, C=US
Serial number: 5a3b2c1d
Valid from: Thu Jan 16 10:00:00 PST 2026 until: Sat Jun 03 10:00:00 PDT 2053
Certificate fingerprints:
         SHA1: 12:34:56:78:90:AB:CD:EF:12:34:56:78:90:AB:CD:EF:12:34:56:78
         SHA256: 12:34:56:78:90:AB:CD:EF:12:34:56:78:90:AB:CD:EF:12:34:56:78:90:AB:CD:EF:12:34:56:78:90:AB:CD:EF
Signature algorithm name: SHA256withRSA
Subject Public Key Algorithm: 2048-bit RSA key
Version: 3
```

**Important**: Save the SHA1 and SHA256 fingerprints - you'll need them for:
- Google Play Console app signing
- Firebase configuration
- Google Sign-In configuration
- Facebook Login configuration

## Step 3: Document Keystore Details

Create a secure document with the following information:

```
=== Android Production Keystore Details ===

Keystore File: mozcodes-release.keystore
Keystore Password: [REDACTED - Store in password manager]
Key Alias: mozcodes-release
Key Password: [REDACTED - Store in password manager]

Distinguished Name:
  CN: MozCodes Inc
  OU: Engineering
  O: MozCodes
  L: San Francisco
  ST: California
  C: US

Certificate Fingerprints:
  SHA1: [Copy from keytool output]
  SHA256: [Copy from keytool output]

Creation Date: January 16, 2026
Expiration Date: June 3, 2053
Validity: 10,000 days

Backup Locations:
  1. [Encrypted cloud storage location]
  2. [Hardware security module location]
  3. [Offline backup location]

Last Updated: January 16, 2026
Updated By: [Your name]
```

**Store this document in**:
- Company password manager (1Password, LastPass, Bitwarden)
- Encrypted cloud storage (with restricted access)
- Offline backup (encrypted USB drive in safe)

## Step 4: Create key.properties Template

Create a `key.properties.template` file in the `android/` directory:

```properties
# Android Keystore Configuration
# Copy this file to key.properties and fill in the actual values
# NEVER commit key.properties to version control!

storeFile=../mozcodes-release.keystore
storePassword=YOUR_KEYSTORE_PASSWORD_HERE
keyAlias=mozcodes-release
keyPassword=YOUR_KEY_PASSWORD_HERE
```

## Step 5: Configure .gitignore

Ensure the following entries are in `android/.gitignore`:

```
# Keystore files
*.keystore
*.jks
key.properties

# Backup files
*.keystore.bak
*.jks.bak
```

## Step 6: Store Keystore Securely

### Local Development

1. Move the keystore to a secure location:
   ```bash
   mkdir -p ~/.android-keystores
   mv mozcodes-release.keystore ~/.android-keystores/
   chmod 600 ~/.android-keystores/mozcodes-release.keystore
   ```

2. Create `android/key.properties` for local builds:
   ```properties
   storeFile=/Users/yourname/.android-keystores/mozcodes-release.keystore
   storePassword=your_actual_keystore_password
   keyAlias=mozcodes-release
   keyPassword=your_actual_key_password
   ```

3. Set restrictive permissions:
   ```bash
   chmod 600 android/key.properties
   ```

### CI/CD (GitHub Actions)

For CI/CD, the keystore will be stored as a GitHub Secret (base64 encoded). See the CI/CD setup guide for details.

## Step 7: Create Backups

Create multiple backups of your keystore:

### Backup 1: Encrypted Cloud Storage

```bash
# Encrypt the keystore
gpg --symmetric --cipher-algo AES256 mozcodes-release.keystore

# Upload mozcodes-release.keystore.gpg to:
# - Google Drive (restricted access)
# - Dropbox (restricted access)
# - Company cloud storage
```

### Backup 2: Hardware Security Module (HSM)

If your organization uses an HSM, import the keystore:

```bash
# Contact your security team for HSM import procedures
```

### Backup 3: Offline Backup

```bash
# Copy to encrypted USB drive
cp mozcodes-release.keystore /Volumes/EncryptedUSB/

# Store USB drive in:
# - Company safe
# - Bank safety deposit box
# - Secure offsite location
```

## Step 8: Test Signing

Test that the keystore works by building a signed release:

```bash
cd android

# Create key.properties if not exists
cat > key.properties << EOF
storeFile=../mozcodes-release.keystore
storePassword=your_keystore_password
keyAlias=mozcodes-release
keyPassword=your_key_password
EOF

# Build signed release
./gradlew assembleRelease

# Verify the APK is signed
jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
```

Expected output:
```
jar verified.
```

## Security Best Practices

### DO:
✅ Use a strong, unique password (20+ characters)
✅ Store passwords in a password manager
✅ Create multiple encrypted backups
✅ Restrict access to keystore files (chmod 600)
✅ Use different keystores for different apps
✅ Document all keystore details securely
✅ Test the keystore before first production release
✅ Set calendar reminders to verify backups annually

### DON'T:
❌ Commit keystore to version control
❌ Share keystore via email or chat
❌ Use weak or default passwords
❌ Store passwords in plain text
❌ Use the same keystore for multiple apps
❌ Store keystore in public cloud without encryption
❌ Forget to create backups
❌ Share keystore passwords with unauthorized personnel

## Keystore Recovery

If you lose your keystore, you **CANNOT** update your app. You would need to:

1. Publish a new app with a different package name
2. Migrate users to the new app
3. Lose all existing reviews and ratings
4. Lose all existing users (they must uninstall and reinstall)

**This is why backups are critical!**

## Rotating Keystores

You cannot change the keystore for an existing app. However, you should:

1. **Monitor expiration**: Set reminders for 1 year before expiration
2. **Plan migration**: If expiration is approaching, plan app migration
3. **Update documentation**: Keep keystore documentation current

## Troubleshooting

### "Keystore was tampered with, or password was incorrect"

- Verify you're using the correct password
- Check that the keystore file isn't corrupted
- Try restoring from backup

### "Certificate chain not found for: alias"

- Verify the alias name is correct
- Use `keytool -list` to see available aliases

### "jarsigner: unable to sign jar: java.util.zip.ZipException: invalid entry compressed size"

- The APK may be corrupted
- Clean and rebuild: `./gradlew clean assembleRelease`

## Additional Resources

- [Android App Signing Documentation](https://developer.android.com/studio/publish/app-signing)
- [Google Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756)
- [Keystore Security Best Practices](https://developer.android.com/training/articles/keystore)

## Support

For questions or issues with keystore setup:
- Contact: engineering@mozcodes.space
- Internal Wiki: [Link to internal documentation]
- Security Team: security@mozcodes.space

---

**Last Updated**: January 16, 2026
**Document Version**: 1.0
**Maintained By**: Engineering Team
