# iOS Production Code Signing Setup Guide

This guide provides step-by-step instructions for setting up production certificates and provisioning profiles for App Store distribution.

## Prerequisites

- Active Apple Developer Program membership ($99/year)
- Admin access to your Apple Developer account
- Access to App Store Connect
- Xcode 15+ installed on macOS
- Bundle ID: `space.mozcodes.app` (already configured)

## Overview

iOS code signing requires two main components:
1. **Distribution Certificate**: Identifies you as a trusted developer
2. **Provisioning Profile**: Links your app, certificate, and devices/distribution method

## Part 1: Create Distribution Certificate

### Option A: Using Xcode (Recommended for First-Time Setup)

1. **Open Xcode Preferences**
   - Launch Xcode
   - Go to `Xcode → Settings` (or `Preferences` on older versions)
   - Click on the `Accounts` tab

2. **Add Your Apple ID**
   - Click the `+` button in the bottom left
   - Select `Apple ID`
   - Sign in with your Apple Developer account credentials
   - Your account should appear in the list

3. **Manage Certificates**
   - Select your Apple ID from the list
   - Select your team (if you have multiple teams)
   - Click `Manage Certificates...` button
   - Click the `+` button in the bottom left
   - Select `Apple Distribution`
   - Xcode will create and download the certificate automatically

4. **Verify Certificate in Keychain**
   - Open `Keychain Access` app
   - Select `login` keychain and `My Certificates` category
   - You should see "Apple Distribution: [Your Name] ([Team ID])"
   - Expand the certificate to verify it has a private key

### Option B: Using Apple Developer Portal (Manual Method)

1. **Generate Certificate Signing Request (CSR)**
   - Open `Keychain Access` app
   - Go to `Keychain Access → Certificate Assistant → Request a Certificate from a Certificate Authority`
   - Enter your email address
   - Enter your name
   - Select `Saved to disk`
   - Click `Continue` and save the CSR file

2. **Create Certificate in Developer Portal**
   - Go to [Apple Developer Portal](https://developer.apple.com/account)
   - Navigate to `Certificates, Identifiers & Profiles`
   - Click `Certificates` in the sidebar
   - Click the `+` button to create a new certificate
   - Select `Apple Distribution` under `Software`
   - Click `Continue`
   - Upload your CSR file
   - Click `Continue`
   - Download the certificate (.cer file)

3. **Install Certificate**
   - Double-click the downloaded .cer file
   - It will be added to your Keychain
   - Verify it appears in `Keychain Access → My Certificates`

## Part 2: Create App Store Provisioning Profile

### Using Apple Developer Portal

1. **Verify App ID Exists**
   - Go to [Apple Developer Portal](https://developer.apple.com/account)
   - Navigate to `Certificates, Identifiers & Profiles`
   - Click `Identifiers` in the sidebar
   - Verify `space.mozcodes.app` exists
   - If not, create it:
     - Click `+` button
     - Select `App IDs` → `Continue`
     - Select `App` → `Continue`
     - Enter description: "MozCodes Marketplace"
     - Enter Bundle ID: `space.mozcodes.app`
     - Select required capabilities:
       - Push Notifications
       - Associated Domains (for Universal Links)
       - Sign in with Apple (if needed)
     - Click `Continue` → `Register`

2. **Create Provisioning Profile**
   - In the Developer Portal, click `Profiles` in the sidebar
   - Click the `+` button
   - Select `App Store` under `Distribution`
   - Click `Continue`
   - Select your App ID: `space.mozcodes.app`
   - Click `Continue`
   - Select your Distribution Certificate
   - Click `Continue`
   - Enter Profile Name: `MozCodes App Store`
   - Click `Generate`
   - Download the provisioning profile (.mobileprovision file)

3. **Install Provisioning Profile**
   - Double-click the downloaded .mobileprovision file
   - It will be installed automatically
   - Verify in Xcode: `Settings → Accounts → [Your Account] → Manage Certificates`

## Part 3: Configure Xcode Project for Production

### Update Build Settings

1. **Open Project in Xcode**
   ```bash
   cd ios/App
   open App.xcworkspace
   ```

2. **Select the App Target**
   - Click on the `App` project in the navigator
   - Select the `App` target
   - Go to `Signing & Capabilities` tab

3. **Configure Signing for Release**
   - Uncheck `Automatically manage signing` (for production control)
   - Select your Team from the dropdown
   - For `Provisioning Profile`, select `MozCodes App Store`
   - Verify `Signing Certificate` shows your Distribution certificate

4. **Update Build Configuration**
   - Go to `Build Settings` tab
   - Search for "Code Signing Identity"
   - For `Release` configuration, set to `Apple Distribution`
   - Search for "Provisioning Profile"
   - For `Release` configuration, select `MozCodes App Store`

### Update exportOptions.plist

The `exportOptions.plist` file needs your actual Team ID and provisioning profile name:

1. **Find Your Team ID**
   - Go to [Apple Developer Portal](https://developer.apple.com/account)
   - Click on `Membership` in the sidebar
   - Copy your `Team ID` (10-character alphanumeric)

2. **Update exportOptions.plist**
   - Open `ios/App/exportOptions.plist`
   - Replace `YOUR_TEAM_ID` with your actual Team ID
   - Replace `YOUR_PROVISIONING_PROFILE_NAME` with `MozCodes App Store`

   Example:
   ```xml
   <key>teamID</key>
   <string>ABCD123456</string>
   <key>provisioningProfiles</key>
   <dict>
       <key>space.mozcodes.app</key>
       <string>MozCodes App Store</string>
   </dict>
   ```

## Part 4: Export Certificate for CI/CD

To use your certificate in GitHub Actions, you need to export it as a .p12 file:

1. **Export Certificate from Keychain**
   - Open `Keychain Access`
   - Select `login` keychain
   - Select `My Certificates` category
   - Find your "Apple Distribution" certificate
   - Right-click → `Export "Apple Distribution: [Your Name]"`
   - Choose file format: `Personal Information Exchange (.p12)`
   - Save as `Certificates.p12`
   - Enter a strong password (you'll need this for CI/CD)
   - Enter your Mac login password to allow export

2. **Encode Certificate to Base64**
   ```bash
   base64 -i Certificates.p12 | pbcopy
   ```
   This copies the base64-encoded certificate to your clipboard

3. **Encode Provisioning Profile to Base64**
   ```bash
   # Find the provisioning profile
   cd ~/Library/MobileDevice/Provisioning\ Profiles
   ls -la
   
   # Find the one matching "MozCodes App Store" (check creation date)
   # Or use this command to find it:
   grep -l "MozCodes App Store" *.mobileprovision
   
   # Encode it
   base64 -i [profile-uuid].mobileprovision | pbcopy
   ```

4. **Store Securely**
   - Save these base64 strings securely (you'll add them to GitHub Secrets)
   - Save the .p12 password securely
   - **Never commit these to version control**

## Part 5: Verify Setup

### Test Local Build

1. **Build Archive in Xcode**
   ```bash
   cd ios/App
   open App.xcworkspace
   ```
   - Select `Any iOS Device (arm64)` as the destination
   - Go to `Product → Archive`
   - Wait for the archive to complete
   - The Organizer window should open

2. **Validate Archive**
   - In Organizer, select your archive
   - Click `Validate App`
   - Select your Distribution certificate
   - Select `MozCodes App Store` provisioning profile
   - Click `Validate`
   - Fix any issues that appear

3. **Test Export**
   - Click `Distribute App`
   - Select `App Store Connect`
   - Click `Next`
   - Select `Upload`
   - Follow the prompts
   - This tests the full export process without actually uploading

### Verify Configuration Files

Run this checklist:

- [ ] Distribution certificate exists in Keychain with private key
- [ ] Provisioning profile is installed and visible in Xcode
- [ ] `exportOptions.plist` has correct Team ID
- [ ] `exportOptions.plist` has correct provisioning profile name
- [ ] Xcode project uses manual signing for Release
- [ ] Archive builds successfully
- [ ] Archive validates without errors
- [ ] Certificate exported as .p12 with password
- [ ] Certificate and profile encoded to base64

## Troubleshooting

### "No signing certificate found"

**Solution:**
- Verify certificate is in `login` keychain, not `System`
- Ensure certificate has a private key (expand it in Keychain Access)
- Try creating a new certificate if the private key is missing

### "Provisioning profile doesn't match"

**Solution:**
- Verify Bundle ID matches exactly: `space.mozcodes.app`
- Ensure provisioning profile includes your Distribution certificate
- Regenerate provisioning profile if needed

### "Certificate expired"

**Solution:**
- Distribution certificates are valid for 1 year
- Create a new certificate before expiration
- Update provisioning profiles to use new certificate
- Update CI/CD secrets with new certificate

### "Unable to export archive"

**Solution:**
- Check `exportOptions.plist` syntax
- Verify Team ID is correct (10 characters)
- Ensure provisioning profile name matches exactly
- Try exporting with Xcode GUI first to identify issues

## Security Best Practices

1. **Protect Private Keys**
   - Never share your .p12 file or password
   - Store passwords in a secure password manager
   - Use different passwords for different certificates

2. **Certificate Management**
   - Keep track of expiration dates (1 year for Distribution)
   - Set calendar reminders 1 month before expiration
   - Have a backup certificate ready

3. **Access Control**
   - Limit who has access to certificates
   - Use separate certificates for CI/CD vs local development
   - Revoke certificates if compromised

4. **Provisioning Profile Updates**
   - Update profiles when adding new capabilities
   - Update profiles when certificates change
   - Keep profiles in sync between local and CI/CD

## Next Steps

After completing this setup:

1. ✅ Certificates and profiles are configured locally
2. ➡️ Configure CI/CD with GitHub Secrets (see task 23.2)
3. ➡️ Test automated builds in GitHub Actions
4. ➡️ Submit to App Store Connect

## Reference Links

- [Apple Developer Portal](https://developer.apple.com/account)
- [App Store Connect](https://appstoreconnect.apple.com)
- [Code Signing Guide](https://developer.apple.com/support/code-signing/)
- [Xcode Help - Signing](https://help.apple.com/xcode/mac/current/#/dev60b6fbbc7)

## Support

If you encounter issues:
1. Check the Troubleshooting section above
2. Review Xcode build logs for specific errors
3. Verify all prerequisites are met
4. Consult Apple Developer documentation
