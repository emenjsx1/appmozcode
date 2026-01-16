# iOS Production Code Signing Checklist

Use this checklist to ensure all steps for production code signing are completed correctly.

## Prerequisites

- [ ] Active Apple Developer Program membership ($99/year)
- [ ] Admin access to Apple Developer account
- [ ] Access to App Store Connect
- [ ] Xcode 15+ installed on macOS
- [ ] macOS with Keychain Access

## Part 1: Distribution Certificate

### Create Certificate

- [ ] Open Xcode → Settings → Accounts
- [ ] Add Apple ID and select team
- [ ] Click "Manage Certificates"
- [ ] Create "Apple Distribution" certificate
- [ ] Verify certificate appears in Keychain Access
- [ ] Confirm certificate has private key (expand in Keychain)

### Verify Certificate

- [ ] Certificate name: "Apple Distribution: [Your Name] ([Team ID])"
- [ ] Certificate is in "login" keychain
- [ ] Certificate is in "My Certificates" category
- [ ] Private key is present under certificate
- [ ] Certificate is valid (not expired)

## Part 2: App Store Provisioning Profile

### Verify App ID

- [ ] Go to Apple Developer Portal
- [ ] Navigate to Certificates, Identifiers & Profiles
- [ ] Verify App ID exists: `space.mozcodes.app`
- [ ] Verify required capabilities are enabled:
  - [ ] Push Notifications
  - [ ] Associated Domains
  - [ ] Sign in with Apple (if needed)

### Create Provisioning Profile

- [ ] Go to Profiles in Developer Portal
- [ ] Click "+" to create new profile
- [ ] Select "App Store" distribution
- [ ] Select App ID: `space.mozcodes.app`
- [ ] Select Distribution Certificate
- [ ] Name profile: "MozCodes App Store"
- [ ] Download provisioning profile
- [ ] Double-click to install profile

### Verify Profile Installation

- [ ] Profile appears in Xcode → Settings → Accounts
- [ ] Profile is in `~/Library/MobileDevice/Provisioning Profiles/`
- [ ] Profile name matches: "MozCodes App Store"
- [ ] Profile includes correct certificate
- [ ] Profile is valid (not expired)

## Part 3: Xcode Project Configuration

### Update Signing Settings

- [ ] Open `ios/App/App.xcworkspace` in Xcode
- [ ] Select App target
- [ ] Go to Signing & Capabilities tab
- [ ] Uncheck "Automatically manage signing"
- [ ] Select correct Team
- [ ] Select Provisioning Profile: "MozCodes App Store"
- [ ] Verify Signing Certificate: "Apple Distribution"

### Update Build Settings

- [ ] Go to Build Settings tab
- [ ] Search for "Code Signing Identity"
- [ ] Set Release to "Apple Distribution"
- [ ] Search for "Provisioning Profile"
- [ ] Set Release to "MozCodes App Store"
- [ ] Verify Bundle Identifier: `space.mozcodes.app`

### Update exportOptions.plist

- [ ] Open `ios/App/exportOptions.plist`
- [ ] Get Team ID from Apple Developer Portal → Membership
- [ ] Replace `YOUR_TEAM_ID` with actual Team ID
- [ ] Replace `YOUR_PROVISIONING_PROFILE_NAME` with "MozCodes App Store"
- [ ] Verify Bundle ID matches: `space.mozcodes.app`
- [ ] Save file

## Part 4: Export for CI/CD

### Export Certificate

- [ ] Open Keychain Access
- [ ] Find "Apple Distribution" certificate
- [ ] Right-click → Export as .p12
- [ ] Save as `Certificates.p12`
- [ ] Set strong password (save securely)
- [ ] Encode to base64: `base64 -i Certificates.p12 | pbcopy`
- [ ] Save base64 string securely

### Export Provisioning Profile

- [ ] Navigate to `~/Library/MobileDevice/Provisioning Profiles/`
- [ ] Find profile matching "MozCodes App Store"
- [ ] Encode to base64: `base64 -i [profile].mobileprovision | pbcopy`
- [ ] Save base64 string securely

### Secure Storage

- [ ] Store .p12 password in password manager
- [ ] Store certificate base64 string securely
- [ ] Store profile base64 string securely
- [ ] Store Team ID securely
- [ ] **Never commit these to version control**

## Part 5: Validation

### Run Validation Script

- [ ] Run: `bash ios/App/scripts/validate-code-signing.sh`
- [ ] All checks pass (green checkmarks)
- [ ] Fix any errors or warnings
- [ ] Re-run until all checks pass

### Test Local Build

- [ ] Open `ios/App/App.xcworkspace` in Xcode
- [ ] Select "Any iOS Device (arm64)" as destination
- [ ] Go to Product → Archive
- [ ] Wait for archive to complete
- [ ] Organizer window opens with archive

### Validate Archive

- [ ] In Organizer, select your archive
- [ ] Click "Validate App"
- [ ] Select Distribution certificate
- [ ] Select "MozCodes App Store" profile
- [ ] Click "Validate"
- [ ] Validation succeeds with no errors

### Test Export (Optional)

- [ ] Click "Distribute App"
- [ ] Select "App Store Connect"
- [ ] Select "Upload"
- [ ] Follow prompts (don't actually upload yet)
- [ ] Export succeeds with no errors

## Part 6: Documentation

### Update Documentation

- [ ] Document Team ID in secure location
- [ ] Document certificate expiration date (1 year from creation)
- [ ] Set calendar reminder 1 month before expiration
- [ ] Document provisioning profile name
- [ ] Document Bundle ID: `space.mozcodes.app`

### Team Communication

- [ ] Inform team that production signing is configured
- [ ] Share access to secure credential storage
- [ ] Document who has access to certificates
- [ ] Establish certificate renewal process

## Final Verification

### Configuration Files

- [ ] `ios/App/exportOptions.plist` has correct Team ID
- [ ] `ios/App/exportOptions.plist` has correct profile name
- [ ] `ios/App/App.xcodeproj/project.pbxproj` has correct Bundle ID
- [ ] `ios/App/App/Info.plist` has required privacy descriptions

### Certificates and Profiles

- [ ] Distribution certificate in Keychain with private key
- [ ] Provisioning profile installed and visible in Xcode
- [ ] Certificate exported as .p12 with password
- [ ] Certificate and profile encoded to base64
- [ ] All credentials stored securely

### Build Verification

- [ ] Archive builds successfully in Xcode
- [ ] Archive validates without errors
- [ ] No code signing errors in build log
- [ ] Validation script passes all checks

## Next Steps

After completing this checklist:

1. ✅ Task 23.1 is complete
2. ➡️ Proceed to Task 23.2: Configure automatic code signing in CI/CD
3. ➡️ Add secrets to GitHub repository
4. ➡️ Test automated builds

## Troubleshooting

If any checklist item fails, refer to:
- `PRODUCTION_CODE_SIGNING_SETUP.md` - Detailed setup instructions
- `CI_CD_SETUP.md` - CI/CD configuration guide
- Apple Developer documentation
- Xcode build logs for specific errors

## Security Reminders

- ⚠️ Never commit certificates or profiles to git
- ⚠️ Never share .p12 files or passwords publicly
- ⚠️ Use secure password manager for credentials
- ⚠️ Limit access to production certificates
- ⚠️ Rotate certificates before expiration
- ⚠️ Review GitHub Actions logs for exposed secrets

## Completion

Date completed: _______________

Completed by: _______________

Team ID: _______________

Certificate expiration: _______________

Profile name: _______________

Notes:
_______________________________________________
_______________________________________________
_______________________________________________
