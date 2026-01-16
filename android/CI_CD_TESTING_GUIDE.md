# Android CI/CD Testing Guide

This guide provides step-by-step instructions for testing your Android CI/CD pipeline before production deployment.

## Overview

Before deploying to production, it's critical to test that your CI/CD pipeline can successfully:
1. Build the Android app
2. Sign it with your production keystore
3. Upload to Google Play Console

## Prerequisites

- [ ] Production keystore generated (see PRODUCTION_KEYSTORE_SETUP.md)
- [ ] All GitHub Secrets configured (see .github/ANDROID_SECRETS_SETUP.md)
- [ ] Google Play Console app created
- [ ] Service account linked to Play Console

## Testing Phases

### Phase 1: Local Validation

Test signing locally before pushing to CI/CD.

#### 1.1 Validate Keystore Locally

```bash
cd android
./scripts/validate-keystore.sh
```

**Expected output**: All checks pass ✓

**If validation fails**:
- Review error messages
- Check PRODUCTION_KEYSTORE_SETUP.md
- Verify key.properties is correct

#### 1.2 Build Signed APK Locally

```bash
cd android
./gradlew assembleRelease
```

**Expected output**: 
```
BUILD SUCCESSFUL in Xs
```

**Verify APK location**:
```bash
ls -lh app/build/outputs/apk/release/app-release.apk
```

#### 1.3 Verify APK Signature

```bash
jarsigner -verify -verbose -certs app/build/outputs/apk/release/app-release.apk
```

**Expected output**:
```
jar verified.
```

#### 1.4 Build Signed AAB Locally

```bash
./gradlew bundleRelease
```

**Expected output**:
```
BUILD SUCCESSFUL in Xs
```

**Verify AAB location**:
```bash
ls -lh app/build/outputs/bundle/release/app-release.aab
```

---

### Phase 2: GitHub Secrets Validation

Test that GitHub Secrets are properly configured.

#### 2.1 Trigger Validation Workflow

1. Go to your GitHub repository
2. Click "Actions" tab
3. Select "Test Android Signing Configuration" workflow
4. Click "Run workflow"
5. Select branch (e.g., `develop`)
6. Click "Run workflow"

#### 2.2 Monitor Workflow Execution

Watch each step:
- [ ] Checkout repository
- [ ] Setup Java
- [ ] Validate Android Secrets
- [ ] Test Keystore Decoding
- [ ] Test Keystore Access
- [ ] Test Service Account JSON
- [ ] Test Environment Variables

**Expected result**: All steps pass ✓

#### 2.3 Review Validation Output

Check the workflow logs for:
- ✓ All secrets are set
- ✓ Keystore decoded successfully
- ✓ Successfully accessed keystore
- ✓ Valid JSON format
- ✓ Valid service account type
- ✓ Contains private_key
- ✓ VITE_SUPABASE_URL is HTTPS
- ✓ VITE_SUPABASE_ANON_KEY length looks valid

**If any step fails**:
1. Review the error message
2. Check .github/ANDROID_SECRETS_SETUP.md
3. Update the failing secret
4. Re-run the validation workflow

---

### Phase 3: Test Build Workflow (No Upload)

Test the full build process without uploading to Play Console.

#### 3.1 Create Test Branch

```bash
git checkout -b test/android-ci-cd
```

#### 3.2 Trigger Build on Pull Request

```bash
# Make a small change (e.g., update README)
echo "Testing CI/CD" >> README.md
git add README.md
git commit -m "test: Trigger Android CI/CD test"
git push origin test/android-ci-cd
```

#### 3.3 Create Pull Request

1. Go to GitHub repository
2. Click "Pull requests"
3. Click "New pull request"
4. Base: `develop`, Compare: `test/android-ci-cd`
5. Click "Create pull request"

#### 3.4 Monitor Build Workflow

The "Android Build and Deploy" workflow should trigger automatically.

Watch these steps:
- [ ] Checkout repository
- [ ] Setup Node.js
- [ ] Setup Java
- [ ] Install dependencies
- [ ] Build web app
- [ ] Sync Capacitor
- [ ] Validate Android Secrets
- [ ] Setup Android signing
- [ ] Verify Keystore Access
- [ ] Grant execute permission for gradlew
- [ ] Build Android App Bundle (AAB)
- [ ] Build Android APK
- [ ] Sign APK
- [ ] Upload AAB artifact
- [ ] Upload APK artifact
- [ ] Cleanup

**Expected result**: All steps pass ✓ (except Play Console upload, which is skipped for PRs)

#### 3.5 Download and Verify Artifacts

1. Scroll to bottom of workflow run page
2. Download "android-aab" artifact
3. Download "android-apk" artifact
4. Extract and verify files:

```bash
# Verify AAB
unzip android-aab.zip
ls -lh app-release.aab

# Verify APK
unzip android-apk.zip
ls -lh app-release-signed.apk

# Verify APK signature
jarsigner -verify -verbose -certs app-release-signed.apk
```

**Expected output**: `jar verified.`

---

### Phase 4: Test Internal Testing Upload

Test uploading to Play Console internal testing track.

#### 4.1 Merge to Develop Branch

```bash
# After PR is approved
git checkout develop
git merge test/android-ci-cd
git push origin develop
```

#### 4.2 Monitor Upload Workflow

The workflow should trigger automatically and include the upload step.

Watch for:
- [ ] All build steps pass
- [ ] "Upload to Play Console (Internal Testing)" step runs
- [ ] Upload completes successfully

**Expected output in logs**:
```
✓ Successfully uploaded to Play Console
Track: internal
Status: completed
```

#### 4.3 Verify in Play Console

1. Go to [Google Play Console](https://play.google.com/console)
2. Select your app
3. Navigate to "Testing" → "Internal testing"
4. Verify new release appears:
   - [ ] Correct version code
   - [ ] Correct version name
   - [ ] Release notes present
   - [ ] Status: "Available"

#### 4.4 Test Internal Release

1. Add yourself as internal tester:
   - Go to "Internal testing" → "Testers"
   - Add your email address
   - Save changes

2. Accept invitation:
   - Check your email for invitation
   - Click "Accept invitation"
   - Follow link to Play Store

3. Install and test:
   - Install app from Play Store
   - Verify app launches
   - Test core functionality
   - Check for any issues

---

### Phase 5: Test Production Upload (Optional)

**WARNING**: Only do this when ready for production release!

#### 5.1 Trigger Manual Production Deploy

1. Go to "Actions" tab
2. Select "Android Build and Deploy" workflow
3. Click "Run workflow"
4. Select branch: `main`
5. Select environment: `production`
6. Click "Run workflow"

#### 5.2 Monitor Production Upload

Watch for:
- [ ] All build steps pass
- [ ] "Upload to Play Console (Production)" step runs
- [ ] Upload completes successfully

#### 5.3 Verify in Play Console

1. Go to Play Console → "Production"
2. Verify new release appears
3. **DO NOT** submit for review yet if this is just a test

#### 5.4 Rollback Test Release (If Needed)

If you uploaded a test release to production by mistake:

1. Go to Play Console → "Production"
2. Click on the release
3. Click "Halt rollout" or "Delete release"
4. Confirm action

---

## Troubleshooting

### Build Fails: "Keystore was tampered with, or password was incorrect"

**Cause**: Incorrect keystore password

**Solution**:
1. Verify password locally:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
2. Update `ANDROID_KEYSTORE_PASSWORD` secret
3. Re-run workflow

---

### Build Fails: "Certificate chain not found for: alias"

**Cause**: Incorrect key alias

**Solution**:
1. Check correct alias:
   ```bash
   keytool -list -keystore ~/.android-keystores/mozcodes-release.keystore
   ```
2. Update `ANDROID_KEY_ALIAS` secret
3. Re-run workflow

---

### Upload Fails: "The caller does not have permission"

**Cause**: Service account lacks permissions

**Solution**:
1. Go to Play Console → Setup → API access
2. Find your service account
3. Click "Manage Play Console permissions"
4. Grant required permissions:
   - ✅ Release to production
   - ✅ Release apps to testing tracks
   - ✅ View app information
5. Save and wait 5-10 minutes for permissions to propagate
6. Re-run workflow

---

### Upload Fails: "Package not found"

**Cause**: App not registered in Play Console

**Solution**:
1. Go to Play Console
2. Create new app if not exists
3. Complete app setup:
   - Store listing
   - Content rating
   - Target audience
   - Privacy policy
4. Ensure package name matches: `space.mozcodes.app`
5. Re-run workflow

---

### Upload Fails: "Version code X has already been used"

**Cause**: Version code not incremented

**Solution**:
1. Edit `android/app/build.gradle`
2. Increment `versionCode`:
   ```groovy
   versionCode 2  // Was 1
   ```
3. Commit and push
4. Workflow will run with new version

---

## Testing Checklist

Use this checklist to track your testing progress:

### Pre-Testing
- [ ] Production keystore generated
- [ ] Keystore backed up (3 locations)
- [ ] All GitHub Secrets configured
- [ ] Play Console app created
- [ ] Service account linked

### Phase 1: Local Validation
- [ ] Keystore validation passes
- [ ] Local APK build succeeds
- [ ] APK signature verified
- [ ] Local AAB build succeeds

### Phase 2: Secrets Validation
- [ ] Validation workflow triggered
- [ ] All validation steps pass
- [ ] No errors in logs

### Phase 3: Build Workflow
- [ ] Test branch created
- [ ] PR created and workflow triggered
- [ ] All build steps pass
- [ ] AAB artifact downloaded and verified
- [ ] APK artifact downloaded and verified

### Phase 4: Internal Testing
- [ ] Merged to develop
- [ ] Upload workflow triggered
- [ ] Upload to Play Console succeeds
- [ ] Release appears in Play Console
- [ ] Internal testing invitation sent
- [ ] App installed from Play Store
- [ ] App functionality tested

### Phase 5: Production (Optional)
- [ ] Production upload tested
- [ ] Release appears in Play Console
- [ ] Test release rolled back (if needed)

### Post-Testing
- [ ] All tests passed
- [ ] Documentation updated
- [ ] Team notified
- [ ] CI/CD pipeline ready for production

---

## Best Practices

### Before Each Release

1. **Increment version**:
   ```groovy
   versionCode 2  // Increment by 1
   versionName "1.1"  // Update semantic version
   ```

2. **Update release notes**:
   ```bash
   vim android/release-notes/en-US/default.txt
   ```

3. **Test locally first**:
   ```bash
   cd android
   ./gradlew bundleRelease
   ```

4. **Review changes**:
   ```bash
   git diff main..develop
   ```

5. **Create release tag**:
   ```bash
   git tag -a v1.1.0 -m "Release version 1.1.0"
   git push origin v1.1.0
   ```

### Monitoring

- Check workflow runs daily
- Review Play Console crash reports
- Monitor user reviews
- Track download metrics
- Set up alerts for failed builds

### Security

- Rotate service account keys annually
- Review secret access logs monthly
- Audit permissions quarterly
- Keep keystore backups current
- Test keystore recovery annually

---

## Additional Resources

- [Android Build Workflow](.github/workflows/android-build.yml)
- [Secrets Setup Guide](.github/ANDROID_SECRETS_SETUP.md)
- [Keystore Setup Guide](PRODUCTION_KEYSTORE_SETUP.md)
- [CI/CD Setup Guide](CI_CD_SETUP.md)
- [Google Play Console](https://play.google.com/console)

---

## Support

For issues or questions:
- **DevOps Team**: devops@mozcodes.space
- **Engineering Team**: engineering@mozcodes.space
- **Emergency**: Create incident in PagerDuty

---

**Document Version**: 1.0
**Last Updated**: January 16, 2026
**Next Review**: April 16, 2026
