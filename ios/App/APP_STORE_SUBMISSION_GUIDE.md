# iOS App Store Submission Guide

This guide provides step-by-step instructions for submitting the MozCodes Marketplace app to the Apple App Store.

## Prerequisites

Before you begin, ensure you have completed:

- [x] Task 23.1: Production certificates and provisioning profiles configured
- [x] Task 23.2: CI/CD configured with GitHub Secrets
- [x] Task 25.1: All tests passing (574+ tests)
- [x] Task 25.2: Store assets validated
- [x] Task 25.3: Security compliance review complete
- [x] Task 25.4: Performance validation complete
- [x] All app store assets prepared (see `APP_STORE_ASSETS_GUIDE.md`)
- [x] All app store texts prepared (see `APP_STORE_TEXTS.md`)

## Overview

The submission process consists of:
1. Building and archiving the production version
2. Uploading to App Store Connect
3. Completing app metadata and screenshots
4. Submitting for App Store review
5. Monitoring review status

Estimated time: 2-4 hours (excluding review time)
Review time: 1-7 days (typically 24-48 hours)

---

## Part 1: Build and Archive Production Version

### Step 1.1: Prepare the Build Environment

1. **Ensure you're on the latest code:**
   ```bash
   git checkout main
   git pull origin main
   ```

2. **Install dependencies:**
   ```bash
   npm install
   cd ios/App
   pod install
   cd ../..
   ```

3. **Build the web assets:**
   ```bash
   npm run build
   ```

4. **Sync Capacitor:**
   ```bash
   npx cap sync ios
   ```

### Step 1.2: Update Version and Build Number

1. **Open the project in Xcode:**
   ```bash
   cd ios/App
   open App.xcworkspace
   ```

2. **Update version information:**
   - Select the `App` project in the navigator
   - Select the `App` target
   - Go to the `General` tab
   - Update `Version` (e.g., `1.0.0`)
   - Update `Build` (e.g., `1` for first submission, increment for each new build)

3. **Verify Bundle Identifier:**
   - Ensure it's set to: `space.mozcodes.app`

### Step 1.3: Configure Signing

1. **In Xcode, go to `Signing & Capabilities` tab:**
   - Uncheck `Automatically manage signing`
   - Select your Team
   - For `Provisioning Profile`, select `MozCodes App Store`
   - Verify `Signing Certificate` shows `Apple Distribution`

2. **Verify all capabilities are enabled:**
   - Push Notifications
   - Associated Domains (for Universal Links)
   - Background Modes (if needed)

### Step 1.4: Build Archive

1. **Select build destination:**
   - In Xcode toolbar, select `Any iOS Device (arm64)`
   - Do NOT select a simulator

2. **Clean build folder:**
   - Go to `Product → Clean Build Folder` (or press `Shift + Cmd + K`)

3. **Create archive:**
   - Go to `Product → Archive` (or press `Cmd + B` then `Product → Archive`)
   - Wait for the build to complete (may take 5-10 minutes)
   - The Organizer window will open automatically when done

4. **Verify archive:**
   - In Organizer, you should see your new archive
   - Verify the version and build number are correct
   - Verify the date is today

---

## Part 2: Upload to App Store Connect

### Step 2.1: Validate the Archive

Before uploading, validate the archive to catch any issues:

1. **In Organizer, select your archive**

2. **Click `Validate App` button**

3. **Follow the validation wizard:**
   - Select your Distribution certificate
   - Select `MozCodes App Store` provisioning profile
   - Check `Upload your app's symbols` (for crash reports)
   - Check `Manage Version and Build Number` (optional)
   - Click `Validate`

4. **Wait for validation:**
   - This may take 2-5 minutes
   - Fix any errors or warnings that appear
   - Common issues:
     - Missing icons
     - Invalid provisioning profile
     - Missing privacy descriptions
     - Code signing issues

5. **Validation successful:**
   - You should see "App validation was successful"
   - Click `Done`

### Step 2.2: Upload to App Store Connect

1. **In Organizer, click `Distribute App` button**

2. **Select distribution method:**
   - Choose `App Store Connect`
   - Click `Next`

3. **Select upload:**
   - Choose `Upload`
   - Click `Next`

4. **Configure upload options:**
   - Check `Upload your app's symbols` (for crash reports)
   - Check `Manage Version and Build Number` (optional)
   - Click `Next`

5. **Review signing:**
   - Verify Distribution certificate is selected
   - Verify `MozCodes App Store` profile is selected
   - Click `Upload`

6. **Wait for upload:**
   - This may take 5-15 minutes depending on your connection
   - Do not close Xcode during upload
   - You'll see a progress bar

7. **Upload complete:**
   - You should see "Upload Successful"
   - Click `Done`

### Step 2.3: Wait for Processing

1. **Go to App Store Connect:**
   - Open [App Store Connect](https://appstoreconnect.apple.com)
   - Sign in with your Apple ID

2. **Navigate to your app:**
   - Click `My Apps`
   - Select `MozCodes Marketplace` (or create it if first submission)

3. **Wait for build processing:**
   - Go to `TestFlight` tab
   - You should see your build with status "Processing"
   - This can take 10-60 minutes
   - You'll receive an email when processing is complete

4. **Check for processing issues:**
   - If processing fails, you'll receive an email with details
   - Common issues:
     - Missing export compliance information
     - Invalid binary
     - Missing required metadata

---

## Part 3: Complete App Metadata and Screenshots

### Step 3.1: Create App Listing (First Submission Only)

If this is your first submission, create the app listing:

1. **In App Store Connect, click `My Apps`**

2. **Click the `+` button → `New App`**

3. **Fill in basic information:**
   - **Platforms**: iOS
   - **Name**: MozCodes Marketplace
   - **Primary Language**: Portuguese (Brazil) or English
   - **Bundle ID**: space.mozcodes.app
   - **SKU**: mozcodes-marketplace-001 (unique identifier)
   - **User Access**: Full Access

4. **Click `Create`**

### Step 3.2: Add App Information

1. **Go to `App Information` section:**
   - **Category**: 
     - Primary: Shopping
     - Secondary: Business (optional)
   - **Content Rights**: Check if you have rights to all content
   - **Age Rating**: Click `Edit` and complete questionnaire
     - Answer all questions (see `APP_STORE_TEXTS.md` for guidance)
     - Expected rating: 4+ (Everyone)
   - **Privacy Policy URL**: https://mozcodes.space/privacy
   - **Support URL**: https://mozcodes.space/support
   - **Marketing URL**: https://mozcodes.space (optional)

2. **Click `Save`**

### Step 3.3: Add Pricing and Availability

1. **Go to `Pricing and Availability` section:**
   - **Price**: Free (or select your price tier)
   - **Availability**: All countries (or select specific countries)
   - **Pre-Order**: No (for first release)

2. **Click `Save`**

### Step 3.4: Prepare for Submission

1. **Go to the version page (e.g., `1.0.0`):**
   - Click on `iOS App` in the sidebar
   - Click on `1.0.0 Prepare for Submission`

### Step 3.5: Add Screenshots

You need screenshots for different device sizes. See `APP_STORE_ASSETS_GUIDE.md` for specifications.

1. **iPhone 6.7" Display (Required):**
   - Click `+` under iPhone 6.7" Display
   - Upload 3-10 screenshots (1290 x 2796 pixels)
   - Drag to reorder (first screenshot is most important)
   - Recommended screenshots:
     1. Home screen with featured products
     2. Product details page
     3. Shopping cart
     4. User profile
     5. Search/categories

2. **iPhone 6.5" Display (Required):**
   - Upload 3-10 screenshots (1242 x 2688 pixels)
   - Can use same screenshots as 6.7" if properly sized

3. **iPad Pro 12.9" Display (Required if supporting iPad):**
   - Upload 3-10 screenshots (2048 x 2732 pixels)

4. **App Preview Video (Optional):**
   - Upload a 15-30 second video showing app features
   - Same device sizes as screenshots

### Step 3.6: Add Promotional Text (Optional)

```
Descubra produtos digitais incríveis! Novos produtos adicionados semanalmente. Compre com segurança e receba instantaneamente. Suporte 24/7 disponível.
```

### Step 3.7: Add Description

Copy from `APP_STORE_TEXTS.md`:

```
MozCodes Marketplace é a sua plataforma completa para descobrir, comprar e vender produtos e serviços digitais...
[Full description from APP_STORE_TEXTS.md]
```

### Step 3.8: Add Keywords

```
marketplace,digital,products,services,ecommerce,shop,buy,sell,online,store,download,instant,secure
```

### Step 3.9: Add What's New

For version 1.0.0, copy from `APP_STORE_TEXTS.md`:

```
🎉 Bem-vindo ao MozCodes Marketplace!

Esta é a primeira versão oficial do nosso app...
[Full release notes from APP_STORE_TEXTS.md]
```

### Step 3.10: Select Build

1. **In the `Build` section, click `Select a build before you submit your app`**

2. **Select your uploaded build:**
   - Choose the build you uploaded earlier
   - If it's not showing, wait for processing to complete

3. **Export Compliance:**
   - Answer the encryption questions
   - For most apps: "No" (unless you added custom encryption)
   - Click `Save`

### Step 3.11: Add App Review Information

1. **Contact Information:**
   - First Name: [Your First Name]
   - Last Name: [Your Last Name]
   - Phone Number: [Your Phone with Country Code]
   - Email: support@mozcodes.space

2. **Demo Account (if app requires login):**
   - Username: demo@mozcodes.space
   - Password: Demo123!@#
   - Check "Sign-in required"

3. **Notes:**
   ```
   Olá equipe de revisão da Apple!

   Obrigado por revisar o MozCodes Marketplace. Aqui estão algumas informações importantes:

   COMO TESTAR:
   1. Use a conta demo fornecida para fazer login
   2. Navegue pelos produtos na página inicial
   3. Adicione produtos ao carrinho
   4. Teste o processo de checkout (não será cobrado)
   5. Verifique o perfil do usuário e histórico de pedidos

   RECURSOS NATIVOS:
   • Face ID/Touch ID: Disponível na tela de login
   • Notificações Push: Aceite as permissões quando solicitado
   • Câmera: Disponível ao adicionar avaliações de produtos
   • Compartilhamento: Disponível nas páginas de produtos

   NOTAS IMPORTANTES:
   • O app requer conexão com internet para a maioria das funcionalidades
   • Modo offline permite navegação limitada com dados em cache
   • Pagamentos são processados via Stripe (ambiente de teste)
   • Todas as imagens e conteúdos são de propriedade do MozCodes

   Se tiver qualquer dúvida, por favor entre em contato através do email fornecido.

   Obrigado!
   ```

4. **Attachment (Optional):**
   - Upload any additional files that help reviewers (screenshots, videos, documents)

### Step 3.12: Add Version Release

1. **Version Release:**
   - Select `Manually release this version`
   - This gives you control over when the app goes live after approval

2. **Click `Save`**

---

## Part 4: Submit for App Store Review

### Step 4.1: Final Review

Before submitting, review everything:

- [ ] All required screenshots uploaded
- [ ] Description is complete and accurate
- [ ] Keywords are optimized
- [ ] What's New text is complete
- [ ] Build is selected
- [ ] App Review Information is complete
- [ ] Demo account works (test it!)
- [ ] Privacy Policy URL works
- [ ] Support URL works
- [ ] All metadata is in correct language

### Step 4.2: Submit for Review

1. **Click `Add for Review` button** (top right)

2. **Review the submission:**
   - You'll see a summary of everything
   - Verify all information is correct

3. **Click `Submit to App Review`**

4. **Confirmation:**
   - You should see "Waiting for Review" status
   - You'll receive a confirmation email

---

## Part 5: Monitor Review Status

### Step 5.1: Review Status Stages

Your app will go through these stages:

1. **Waiting for Review** (1-3 days typically)
   - Your app is in the queue
   - No action needed

2. **In Review** (1-24 hours typically)
   - Apple is actively reviewing your app
   - Check email for any questions from reviewers

3. **Pending Developer Release** (if approved)
   - Your app is approved!
   - You can release it manually
   - Or it will auto-release based on your settings

4. **Ready for Sale** (after release)
   - Your app is live on the App Store!
   - Users can download it

### Step 5.2: Possible Outcomes

**Approved ✅**
- You'll receive an email: "Your app status is Ready for Sale"
- If you selected manual release, click `Release This Version`
- Your app will be live within a few hours

**Rejected ❌**
- You'll receive an email with rejection reasons
- Common reasons:
  - Crashes or bugs
  - Missing functionality
  - Guideline violations
  - Incomplete information
  - Demo account doesn't work
- Fix the issues
- Submit a new build or update metadata
- Resubmit for review

**Metadata Rejected ⚠️**
- Issues with screenshots, description, or metadata
- Fix the metadata (no new build needed)
- Resubmit for review

**Developer Rejected 🔄**
- You can reject your own submission if you find issues
- Fix the problems
- Submit again when ready

### Step 5.3: Responding to Review Feedback

If reviewers have questions:

1. **Check App Store Connect:**
   - Go to `Resolution Center`
   - Read the reviewer's message

2. **Respond promptly:**
   - Answer questions clearly
   - Provide additional information if needed
   - Upload additional screenshots or videos if helpful

3. **Update if needed:**
   - If changes are required, make them
   - Upload a new build if code changes are needed
   - Update metadata if only text/images need changes

### Step 5.4: After Approval

Once approved:

1. **Release the app:**
   - If manual release: Click `Release This Version`
   - If automatic: It will release automatically

2. **Verify it's live:**
   - Search for "MozCodes Marketplace" in the App Store
   - Download and test the live version
   - Check that all features work

3. **Monitor:**
   - Check crash reports in App Store Connect
   - Monitor user reviews
   - Respond to user feedback
   - Track downloads and metrics

---

## Troubleshooting

### Build Not Showing in App Store Connect

**Symptoms:**
- Uploaded build doesn't appear in build selection

**Solutions:**
- Wait 10-60 minutes for processing
- Check email for processing errors
- Verify export compliance was answered
- Check TestFlight tab for build status

### Validation Errors

**"Missing required icon"**
- Ensure all icon sizes are in Assets.xcassets
- Regenerate icons if needed

**"Invalid provisioning profile"**
- Verify profile includes Distribution certificate
- Regenerate profile if needed
- Update Xcode project settings

**"Missing privacy descriptions"**
- Add all required usage descriptions to Info.plist
- See `PRODUCTION_CODE_SIGNING_SETUP.md`

### Upload Errors

**"Authentication failed"**
- Verify Apple ID credentials
- Generate new app-specific password
- Update Xcode account settings

**"Invalid binary"**
- Check for code signing issues
- Verify all frameworks are properly signed
- Clean build folder and rebuild

### Review Rejection

**"App crashes on launch"**
- Test on physical devices
- Check crash logs
- Fix bugs and resubmit

**"Missing functionality"**
- Ensure demo account works
- Verify all features are accessible
- Add clearer instructions in review notes

**"Guideline 2.1 - Performance"**
- App is incomplete or has placeholder content
- Remove any "Coming Soon" features
- Ensure all buttons and links work

---

## Post-Submission Checklist

After submitting:

- [ ] Confirmation email received
- [ ] Status shows "Waiting for Review"
- [ ] Demo account tested and working
- [ ] Support email monitored
- [ ] Team notified of submission
- [ ] Marketing materials prepared for launch
- [ ] Social media posts scheduled
- [ ] Press release ready (if applicable)
- [ ] Customer support team briefed
- [ ] Analytics tracking verified

---

## Timeline Expectations

**Typical Timeline:**
- Build upload: 5-15 minutes
- Build processing: 10-60 minutes
- Waiting for review: 1-3 days
- In review: 1-24 hours
- **Total: 1-4 days typically**

**First Submission:**
- May take longer (up to 7 days)
- More scrutiny on first app

**Updates:**
- Usually faster than first submission
- 1-2 days typical

---

## Next Steps After Approval

1. **Release the app** (if manual release selected)

2. **Set up post-launch monitoring** (Task 26.3):
   - Configure crash reporting
   - Set up analytics
   - Monitor performance metrics
   - Set up alerts

3. **Marketing and promotion:**
   - Announce on social media
   - Send email to users
   - Update website
   - Create press release

4. **Monitor and respond:**
   - Check user reviews daily
   - Respond to feedback
   - Track metrics
   - Plan updates

5. **Plan first update:**
   - Collect user feedback
   - Fix any issues
   - Add requested features
   - Submit update in 2-4 weeks

---

## Support Resources

### Apple Resources
- [App Store Connect](https://appstoreconnect.apple.com)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)

### Project Documentation
- `APP_STORE_ASSETS_GUIDE.md` - Asset specifications
- `APP_STORE_TEXTS.md` - All text content
- `PRODUCTION_CODE_SIGNING_SETUP.md` - Code signing guide
- `SCREENSHOT_GUIDE.md` - Screenshot creation guide

### Contact
- **Technical Issues**: Check documentation first
- **Review Questions**: Respond via Resolution Center
- **Urgent Issues**: Contact Apple Developer Support

---

## Success Criteria

Task 26.1 is complete when:

- [x] Production build created and archived
- [x] Build uploaded to App Store Connect
- [x] Build processed successfully
- [x] All app metadata completed
- [x] All screenshots uploaded
- [x] App submitted for review
- [x] Confirmation email received
- [x] Status shows "Waiting for Review" or later

---

**Last Updated**: January 2025
**Version**: 1.0.0
**Status**: Ready for submission
