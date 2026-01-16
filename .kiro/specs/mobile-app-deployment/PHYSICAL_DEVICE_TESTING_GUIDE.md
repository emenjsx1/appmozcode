# Physical Device Testing Guide
## Mobile App Deployment - Manual Testing Procedures

**Purpose:** This guide provides step-by-step instructions for testing the mobile app on physical iOS and Android devices before store submission.

**Prerequisites:**
- App built and installed on test devices
- Test devices with different OS versions
- Access to push notification backend
- Test accounts with various data states
- Network connectivity controls (WiFi on/off)

---

## Testing Environment Setup

### iOS Devices Required
- iPhone 12 or newer (iOS 15+)
- iPad (any recent model)
- Devices with Face ID and Touch ID

### Android Devices Required
- Samsung device (One UI)
- Google Pixel (Stock Android)
- OnePlus or other manufacturer (OxygenOS/ColorOS)

### Test Accounts
- Fresh account (no data)
- Account with orders
- Account with cart items
- Admin account

---

## Task 22.1: iOS Device Testing

### Test 1: Initial Installation & Setup
**Device:** iPhone 12+
**Steps:**
1. Install app from TestFlight
2. Launch app for first time
3. Observe splash screen
4. Note app launch time

**Expected Results:**
- App launches within 3 seconds
- Splash screen displays correctly
- No crashes on first launch

**Pass/Fail:** ___________
**Notes:** ___________


### Test 2: Face ID Authentication
**Device:** iPhone with Face ID
**Steps:**
1. Navigate to login screen
2. Enable biometric login option
3. Trigger Face ID authentication
4. Verify successful login

**Expected Results:**
- Face ID prompt appears
- Authentication succeeds with valid face
- User logged in successfully
- Fallback to password if Face ID fails

**Pass/Fail:** ___________
**Notes:** ___________

### Test 3: Touch ID Authentication
**Device:** iPhone with Touch ID
**Steps:**
1. Navigate to login screen
2. Enable biometric login option
3. Trigger Touch ID authentication
4. Verify successful login

**Expected Results:**
- Touch ID prompt appears
- Authentication succeeds with valid fingerprint
- User logged in successfully
- Fallback to password if Touch ID fails

**Pass/Fail:** ___________
**Notes:** ___________

### Test 4: Push Notifications (End-to-End)
**Device:** iPhone 12+
**Steps:**
1. Grant notification permission
2. Verify device token registered in backend
3. Send test notification from backend
4. Receive notification (app in background)
5. Tap notification
6. Verify navigation to correct content

**Expected Results:**
- Permission prompt appears
- Token saved to device_registrations table
- Notification displays with correct title/body
- Tapping opens correct screen
- Deep link data processed correctly

**Pass/Fail:** ___________
**Notes:** ___________

### Test 5: Deep Linking from Safari
**Device:** iPhone 12+
**Steps:**
1. Open Safari browser
2. Navigate to test deep link URL
3. Tap link to product/category/order
4. Verify app opens to correct screen

**Expected Results:**
- App opens automatically
- Navigates to correct content
- No errors or crashes

**Pass/Fail:** ___________
**Notes:** ___________


### Test 6: Deep Linking from Email
**Device:** iPhone 12+
**Steps:**
1. Open Mail app
2. Open test email with deep link
3. Tap link in email
4. Verify app opens to correct screen

**Expected Results:**
- App opens from email link
- Navigates to correct content
- Universal links working

**Pass/Fail:** ___________
**Notes:** ___________

### Test 7: Offline Mode
**Device:** iPhone 12+
**Steps:**
1. Browse products while online
2. Turn off WiFi and cellular data
3. Navigate to previously viewed products
4. Verify cached data displays
5. Attempt to add item to cart
6. Turn network back on
7. Verify sync occurs

**Expected Results:**
- Offline indicator appears
- Cached products display correctly
- Cart actions queued when offline
- Sync completes when online
- No data loss

**Pass/Fail:** ___________
**Notes:** ___________

### Test 8: Camera Access
**Device:** iPhone 12+
**Steps:**
1. Navigate to review form
2. Tap "Add Photo" button
3. Select "Take Photo"
4. Grant camera permission
5. Take photo
6. Verify photo appears in form

**Expected Results:**
- Camera permission prompt appears
- Native camera opens
- Photo captured successfully
- Photo displays in form

**Pass/Fail:** ___________
**Notes:** ___________

### Test 9: Photo Library Access
**Device:** iPhone 12+
**Steps:**
1. Navigate to review form
2. Tap "Add Photo" button
3. Select "Choose from Library"
4. Grant photo library permission
5. Select photo
6. Verify photo appears in form

**Expected Results:**
- Photo library permission prompt appears
- Native photo picker opens
- Photo selected successfully
- Photo displays in form

**Pass/Fail:** ___________
**Notes:** ___________


### Test 10: Native Share
**Device:** iPhone 12+
**Steps:**
1. Navigate to product page
2. Tap share button
3. Verify native share sheet appears
4. Share to Messages/Mail
5. Verify link works in recipient app

**Expected Results:**
- Native iOS share sheet appears
- Product URL and title included
- Share completes successfully
- Recipient can open link

**Pass/Fail:** ___________
**Notes:** ___________

### Test 11: Safe Area Handling (Notch)
**Device:** iPhone with notch (12+)
**Steps:**
1. Navigate through all screens
2. Verify content not hidden by notch
3. Check status bar area
4. Verify bottom safe area respected

**Expected Results:**
- No content hidden by notch
- Status bar styled correctly
- Bottom navigation respects safe area
- No UI clipping

**Pass/Fail:** ___________
**Notes:** ___________

### Test 12: App Backgrounding/Foregrounding
**Device:** iPhone 12+
**Steps:**
1. Open app to sensitive screen (orders, profile)
2. Press home button to background app
3. Open app switcher
4. Verify screen is blurred/hidden
5. Tap app to foreground
6. Verify content restored

**Expected Results:**
- Sensitive content hidden in app switcher
- App resumes correctly when foregrounded
- No data loss
- State preserved

**Pass/Fail:** ___________
**Notes:** ___________

### Test 13: Privacy Protection in App Switcher
**Device:** iPhone 12+
**Steps:**
1. Navigate to checkout page with payment info
2. Background the app
3. Open app switcher
4. Verify payment info not visible
5. Return to app
6. Verify data still present

**Expected Results:**
- Payment info obscured in switcher
- Privacy overlay applied
- Data intact when returning
- No security issues

**Pass/Fail:** ___________
**Notes:** ___________


### Test 14: App Updates
**Device:** iPhone 12+
**Steps:**
1. Launch app with older version number
2. Verify update prompt appears
3. Test "Update Now" button
4. Test "Later" button (if optional update)
5. Verify critical update blocks usage

**Expected Results:**
- Update dialog appears
- Update button opens App Store
- Later button dismisses (optional updates)
- Critical updates block app usage
- Version check works correctly

**Pass/Fail:** ___________
**Notes:** ___________

### Test 15: iPad Testing
**Device:** iPad
**Steps:**
1. Install and launch app
2. Test in portrait orientation
3. Test in landscape orientation
4. Verify UI adapts correctly
5. Test all core features

**Expected Results:**
- App scales correctly for iPad
- Both orientations work
- UI elements properly sized
- All features functional

**Pass/Fail:** ___________
**Notes:** ___________

---

## Task 22.2: Android Device Testing

### Test 1: Initial Installation & Setup (Samsung)
**Device:** Samsung Galaxy
**Steps:**
1. Install app from Play Console internal testing
2. Launch app for first time
3. Observe splash screen
4. Note app launch time

**Expected Results:**
- App launches within 3 seconds
- Splash screen displays correctly
- No crashes on first launch
- Material Design UI elements

**Pass/Fail:** ___________
**Notes:** ___________

### Test 2: Initial Installation & Setup (Pixel)
**Device:** Google Pixel
**Steps:**
1. Install app from Play Console internal testing
2. Launch app for first time
3. Observe splash screen
4. Note app launch time

**Expected Results:**
- App launches within 3 seconds
- Splash screen displays correctly
- No crashes on first launch
- Stock Android UI

**Pass/Fail:** ___________
**Notes:** ___________


### Test 3: Initial Installation & Setup (Other Manufacturer)
**Device:** OnePlus/Xiaomi/Other
**Steps:**
1. Install app from Play Console internal testing
2. Launch app for first time
3. Observe splash screen
4. Note app launch time

**Expected Results:**
- App launches within 3 seconds
- Splash screen displays correctly
- No crashes on first launch
- Manufacturer UI works

**Pass/Fail:** ___________
**Notes:** ___________

### Test 4: Fingerprint Authentication
**Device:** Any Android with fingerprint
**Steps:**
1. Navigate to login screen
2. Enable biometric login option
3. Trigger fingerprint authentication
4. Verify successful login

**Expected Results:**
- Fingerprint prompt appears
- Authentication succeeds with valid fingerprint
- User logged in successfully
- Fallback to password if fingerprint fails

**Pass/Fail:** ___________
**Notes:** ___________

### Test 5: Push Notifications (End-to-End)
**Device:** Samsung/Pixel/Other
**Steps:**
1. Grant notification permission
2. Verify device token registered in backend
3. Send test notification from backend
4. Receive notification (app in background)
5. Tap notification
6. Verify navigation to correct content

**Expected Results:**
- Permission prompt appears (Android 13+)
- Token saved to device_registrations table
- Notification displays with correct title/body
- Tapping opens correct screen
- Deep link data processed correctly

**Pass/Fail:** ___________
**Notes:** ___________

### Test 6: Deep Linking from Chrome
**Device:** Any Android
**Steps:**
1. Open Chrome browser
2. Navigate to test deep link URL
3. Tap link to product/category/order
4. Verify app opens to correct screen

**Expected Results:**
- App opens automatically
- Navigates to correct content
- No errors or crashes
- App Links working

**Pass/Fail:** ___________
**Notes:** ___________


### Test 7: Deep Linking from Email
**Device:** Any Android
**Steps:**
1. Open Gmail/Email app
2. Open test email with deep link
3. Tap link in email
4. Verify app opens to correct screen

**Expected Results:**
- App opens from email link
- Navigates to correct content
- App Links working

**Pass/Fail:** ___________
**Notes:** ___________

### Test 8: Offline Mode
**Device:** Any Android
**Steps:**
1. Browse products while online
2. Turn off WiFi and mobile data
3. Navigate to previously viewed products
4. Verify cached data displays
5. Attempt to add item to cart
6. Turn network back on
7. Verify sync occurs

**Expected Results:**
- Offline indicator appears
- Cached products display correctly
- Cart actions queued when offline
- Sync completes when online
- No data loss

**Pass/Fail:** ___________
**Notes:** ___________

### Test 9: Camera Access
**Device:** Any Android
**Steps:**
1. Navigate to review form
2. Tap "Add Photo" button
3. Select "Take Photo"
4. Grant camera permission
5. Take photo
6. Verify photo appears in form

**Expected Results:**
- Camera permission prompt appears
- Native camera opens
- Photo captured successfully
- Photo displays in form

**Pass/Fail:** ___________
**Notes:** ___________

### Test 10: Photo Library Access
**Device:** Any Android
**Steps:**
1. Navigate to review form
2. Tap "Add Photo" button
3. Select "Choose from Library"
4. Grant storage permission
5. Select photo
6. Verify photo appears in form

**Expected Results:**
- Storage permission prompt appears
- Native photo picker opens
- Photo selected successfully
- Photo displays in form

**Pass/Fail:** ___________
**Notes:** ___________


### Test 11: Native Share
**Device:** Any Android
**Steps:**
1. Navigate to product page
2. Tap share button
3. Verify native share sheet appears
4. Share to Messages/Gmail
5. Verify link works in recipient app

**Expected Results:**
- Native Android share sheet appears
- Product URL and title included
- Share completes successfully
- Recipient can open link

**Pass/Fail:** ___________
**Notes:** ___________

### Test 12: Back Button Navigation
**Device:** Any Android
**Steps:**
1. Navigate through multiple screens
2. Press back button at each level
3. Verify navigation stack works
4. Press back at root screen
5. Verify app exits

**Expected Results:**
- Back button navigates to previous screen
- Navigation stack maintained correctly
- App exits at root screen
- No unexpected behavior

**Pass/Fail:** ___________
**Notes:** ___________

### Test 13: App Backgrounding/Foregrounding
**Device:** Any Android
**Steps:**
1. Open app to sensitive screen (orders, profile)
2. Press home button to background app
3. Open recent apps view
4. Verify screen is blurred/hidden
5. Tap app to foreground
6. Verify content restored

**Expected Results:**
- Sensitive content hidden in recent apps
- App resumes correctly when foregrounded
- No data loss
- State preserved

**Pass/Fail:** ___________
**Notes:** ___________

### Test 14: Privacy Protection in Recent Apps
**Device:** Any Android
**Steps:**
1. Navigate to checkout page with payment info
2. Background the app
3. Open recent apps view
4. Verify payment info not visible
5. Return to app
6. Verify data still present

**Expected Results:**
- Payment info obscured in recent apps
- Privacy overlay applied
- Data intact when returning
- No security issues

**Pass/Fail:** ___________
**Notes:** ___________


### Test 15: App Updates
**Device:** Any Android
**Steps:**
1. Launch app with older version number
2. Verify update prompt appears
3. Test "Update Now" button
4. Test "Later" button (if optional update)
5. Verify critical update blocks usage

**Expected Results:**
- Update dialog appears
- Update button opens Play Store
- Later button dismisses (optional updates)
- Critical updates block app usage
- Version check works correctly

**Pass/Fail:** ___________
**Notes:** ___________

---

## Task 22.3: Cross-Platform Feature Parity Testing

### Test 1: Feature Parity Verification
**Devices:** iPhone + Android
**Steps:**
1. Compare all features side-by-side
2. Verify same features available on both
3. Check UI consistency
4. Test same user flows

**Expected Results:**
- All features available on both platforms
- Consistent user experience
- Platform-appropriate UI patterns
- No missing functionality

**Pass/Fail:** ___________
**Notes:** ___________

### Test 2: User Flow - Browse → Add to Cart → Checkout
**Devices:** iPhone + Android
**Steps:**
1. Browse product catalog
2. View product details
3. Add product to cart
4. View cart
5. Proceed to checkout
6. Complete purchase

**Expected Results:**
- Flow works identically on both platforms
- No errors or crashes
- Data syncs correctly
- Payment processing works

**Pass/Fail:** ___________
**Notes:** ___________

### Test 3: User Flow - Login → View Orders → Order Details
**Devices:** iPhone + Android
**Steps:**
1. Login with test account
2. Navigate to orders page
3. View order list
4. Tap order to view details
5. Verify all order information

**Expected Results:**
- Login works on both platforms
- Orders display correctly
- Order details complete
- No data discrepancies

**Pass/Fail:** ___________
**Notes:** ___________


### Test 4: User Flow - Upload Review → Add Photo → Submit
**Devices:** iPhone + Android
**Steps:**
1. Navigate to product page
2. Tap "Write Review"
3. Fill in review form
4. Add photo from camera
5. Add photo from library
6. Submit review
7. Verify review appears

**Expected Results:**
- Review form works on both platforms
- Camera integration works
- Photo library integration works
- Review submits successfully
- Review displays correctly

**Pass/Fail:** ___________
**Notes:** ___________

### Test 5: Offline Cart Persistence
**Devices:** iPhone + Android
**Steps:**
1. Add items to cart while online
2. Turn off network
3. Close app completely
4. Reopen app
5. Verify cart items still present
6. Turn network back on
7. Verify cart syncs

**Expected Results:**
- Cart persists offline
- Cart survives app restart
- Cart syncs when online
- No data loss

**Pass/Fail:** ___________
**Notes:** ___________

### Test 6: Push Notification Navigation
**Devices:** iPhone + Android
**Steps:**
1. Send notification with deep link
2. Receive notification (app closed)
3. Tap notification
4. Verify correct screen opens
5. Repeat with app in background
6. Repeat with app in foreground

**Expected Results:**
- Notification received on both platforms
- Deep link navigation works in all states
- Correct content displayed
- No crashes

**Pass/Fail:** ___________
**Notes:** ___________

### Test 7: Network Connectivity Changes
**Devices:** iPhone + Android
**Steps:**
1. Start with WiFi on
2. Browse products
3. Switch to cellular data
4. Continue browsing
5. Turn off all network
6. Verify offline mode
7. Turn network back on
8. Verify sync

**Expected Results:**
- Seamless transition between networks
- Offline mode activates correctly
- Sync occurs when reconnected
- No errors or data loss

**Pass/Fail:** ___________
**Notes:** ___________


### Test 8: Data Synchronization
**Devices:** iPhone + Android
**Steps:**
1. Login on iPhone
2. Add item to cart
3. Login on Android with same account
4. Verify cart synced
5. Complete order on Android
6. Check order on iPhone
7. Verify order appears

**Expected Results:**
- Data syncs across devices
- Cart items appear on both
- Orders appear on both
- Real-time or near-real-time sync

**Pass/Fail:** ___________
**Notes:** ___________

### Test 9: App Performance (Load Times)
**Devices:** iPhone + Android
**Steps:**
1. Close app completely
2. Launch app (cold start)
3. Time from tap to interactive
4. Navigate to product page
5. Time page load
6. Repeat 5 times for average

**Expected Results:**
- Cold start < 3 seconds
- Page loads < 2 seconds
- Smooth animations
- No lag or stuttering

**iPhone Results:**
- Cold start: _____ seconds
- Page load: _____ seconds

**Android Results:**
- Cold start: _____ seconds
- Page load: _____ seconds

**Pass/Fail:** ___________
**Notes:** ___________

### Test 10: Memory Usage on Low-End Devices
**Devices:** Older iPhone (8/X) + Budget Android
**Steps:**
1. Install app on older devices
2. Monitor memory usage
3. Browse multiple products
4. Add items to cart
5. Navigate through app
6. Check for crashes or slowdowns

**Expected Results:**
- App runs on older devices
- No excessive memory usage
- No crashes
- Acceptable performance

**Pass/Fail:** ___________
**Notes:** ___________

---

## Test Results Summary

### iOS Testing Results
- Total Tests: 15
- Passed: _____
- Failed: _____
- Notes: _____

### Android Testing Results
- Total Tests: 15
- Passed: _____
- Failed: _____
- Notes: _____

### Cross-Platform Testing Results
- Total Tests: 10
- Passed: _____
- Failed: _____
- Notes: _____

---

## Issues Found

### Critical Issues
1. _____
2. _____

### Major Issues
1. _____
2. _____

### Minor Issues
1. _____
2. _____

---

## Recommendations

### Before Store Submission
- _____
- _____

### Post-Launch Monitoring
- _____
- _____

---

## Sign-Off

**Tester Name:** _____________________
**Date:** _____________________
**Signature:** _____________________

**Status:** ☐ Ready for Store Submission  ☐ Needs Fixes

