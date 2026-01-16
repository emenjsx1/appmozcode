# Physical Device Testing Checklist
## Quick Reference for Manual Testing

---

## Pre-Testing Setup

### Required Devices
- [ ] iPhone 12 or newer (iOS 15+)
- [ ] iPad (any recent model)
- [ ] Samsung Galaxy device
- [ ] Google Pixel device
- [ ] OnePlus or other Android manufacturer

### Required Accounts
- [ ] Fresh test account (no data)
- [ ] Account with existing orders
- [ ] Account with cart items
- [ ] Admin test account

### Required Tools
- [ ] Access to push notification backend
- [ ] Test deep link URLs prepared
- [ ] Network connectivity controls
- [ ] Screen recording capability
- [ ] Bug tracking system access

---

## iOS Testing Checklist (Task 22.1)

### Basic Functionality
- [ ] App installs from TestFlight
- [ ] App launches within 3 seconds
- [ ] Splash screen displays correctly
- [ ] No crashes on first launch

### Authentication
- [ ] Face ID authentication works
- [ ] Touch ID authentication works
- [ ] Biometric fallback to password works
- [ ] Login persists across app restarts

### Push Notifications
- [ ] Permission prompt appears
- [ ] Device token registered in backend
- [ ] Notification received (app background)
- [ ] Notification received (app closed)
- [ ] Notification received (app foreground)
- [ ] Tapping notification navigates correctly
- [ ] Deep link data processed correctly

### Deep Linking
- [ ] Deep link from Safari works
- [ ] Deep link from Mail works
- [ ] Deep link from Messages works
- [ ] Invalid deep links handled gracefully
- [ ] Universal links working

### Offline Mode
- [ ] Offline indicator appears when offline
- [ ] Cached products display offline
- [ ] Cart actions queued when offline
- [ ] Sync occurs when back online
- [ ] No data loss during offline/online transition

### Native Features
- [ ] Camera permission prompt works
- [ ] Camera captures photos correctly
- [ ] Photo library permission prompt works
- [ ] Photo library selection works
- [ ] Native share sheet appears
- [ ] Share to Messages works
- [ ] Share to Mail works

### UI/UX
- [ ] Safe area handling (notch) correct
- [ ] Status bar styled correctly
- [ ] Navigation smooth and responsive
- [ ] Animations perform well
- [ ] No UI clipping or overlap

### Privacy & Security
- [ ] Sensitive screens blurred in app switcher
- [ ] Privacy overlay applied when backgrounded
- [ ] Data intact when foregrounded
- [ ] No sensitive data visible in switcher

### App Updates
- [ ] Update prompt appears for new version
- [ ] "Update Now" opens App Store
- [ ] "Later" dismisses (optional updates)
- [ ] Critical updates block app usage

### iPad Specific
- [ ] App scales correctly for iPad
- [ ] Portrait orientation works
- [ ] Landscape orientation works
- [ ] All features functional on iPad

---

## Android Testing Checklist (Task 22.2)

### Basic Functionality (Test on 3 devices)
- [ ] App installs from Play Console
- [ ] App launches within 3 seconds (Samsung)
- [ ] App launches within 3 seconds (Pixel)
- [ ] App launches within 3 seconds (Other)
- [ ] Splash screen displays correctly
- [ ] No crashes on first launch

### Authentication
- [ ] Fingerprint authentication works
- [ ] Biometric fallback to password works
- [ ] Login persists across app restarts

### Push Notifications
- [ ] Permission prompt appears (Android 13+)
- [ ] Device token registered in backend
- [ ] Notification received (app background)
- [ ] Notification received (app closed)
- [ ] Notification received (app foreground)
- [ ] Tapping notification navigates correctly
- [ ] Deep link data processed correctly

### Deep Linking
- [ ] Deep link from Chrome works
- [ ] Deep link from Gmail works
- [ ] Deep link from Messages works
- [ ] Invalid deep links handled gracefully
- [ ] App Links working

### Offline Mode
- [ ] Offline indicator appears when offline
- [ ] Cached products display offline
- [ ] Cart actions queued when offline
- [ ] Sync occurs when back online
- [ ] No data loss during offline/online transition

### Native Features
- [ ] Camera permission prompt works
- [ ] Camera captures photos correctly
- [ ] Storage permission prompt works
- [ ] Photo library selection works
- [ ] Native share sheet appears
- [ ] Share to Messages works
- [ ] Share to Gmail works

### Android-Specific
- [ ] Back button navigates correctly
- [ ] Back button exits at root screen
- [ ] Material Design UI elements correct
- [ ] Navigation drawer works (if applicable)

### Privacy & Security
- [ ] Sensitive screens hidden in recent apps
- [ ] Privacy overlay applied when backgrounded
- [ ] Data intact when foregrounded
- [ ] No sensitive data visible in recent apps

### App Updates
- [ ] Update prompt appears for new version
- [ ] "Update Now" opens Play Store
- [ ] "Later" dismisses (optional updates)
- [ ] Critical updates block app usage

---

## Cross-Platform Testing Checklist (Task 22.3)

### Feature Parity
- [ ] All features available on both platforms
- [ ] UI consistent (platform-appropriate)
- [ ] Same functionality on iOS and Android
- [ ] No missing features on either platform

### User Flows
- [ ] Browse → Add to Cart → Checkout (iOS)
- [ ] Browse → Add to Cart → Checkout (Android)
- [ ] Login → View Orders → Details (iOS)
- [ ] Login → View Orders → Details (Android)
- [ ] Upload Review → Add Photo → Submit (iOS)
- [ ] Upload Review → Add Photo → Submit (Android)

### Data Synchronization
- [ ] Cart syncs between iOS and Android
- [ ] Orders sync between devices
- [ ] Profile data syncs between devices
- [ ] Real-time or near-real-time sync

### Offline Persistence
- [ ] Cart persists offline (iOS)
- [ ] Cart persists offline (Android)
- [ ] Cart survives app restart (iOS)
- [ ] Cart survives app restart (Android)

### Push Notifications
- [ ] Notifications work on iOS
- [ ] Notifications work on Android
- [ ] Navigation works from notifications (iOS)
- [ ] Navigation works from notifications (Android)

### Network Changes
- [ ] WiFi to cellular transition smooth (iOS)
- [ ] WiFi to cellular transition smooth (Android)
- [ ] Offline mode activates correctly (iOS)
- [ ] Offline mode activates correctly (Android)
- [ ] Sync occurs when reconnected (iOS)
- [ ] Sync occurs when reconnected (Android)

### Performance
- [ ] Cold start < 3 seconds (iOS)
- [ ] Cold start < 3 seconds (Android)
- [ ] Page load < 2 seconds (iOS)
- [ ] Page load < 2 seconds (Android)
- [ ] Smooth animations (iOS)
- [ ] Smooth animations (Android)

### Memory Usage
- [ ] No excessive memory usage (iOS)
- [ ] No excessive memory usage (Android)
- [ ] No crashes on older devices (iOS 8/X)
- [ ] No crashes on budget Android devices

---

## Issue Severity Guidelines

### Critical
- App crashes
- Data loss
- Security vulnerabilities
- Core features completely broken
- Store rejection risks

### Major
- Features partially broken
- Poor performance (> 5s load times)
- UI significantly broken
- Inconsistent behavior between platforms

### Minor
- UI cosmetic issues
- Minor performance issues
- Edge case bugs
- Non-critical feature issues

---

## Completion Criteria

### Task 22.1 Complete When:
- [ ] All 15 iOS tests executed
- [ ] Results documented
- [ ] Issues logged
- [ ] Screenshots/videos captured

### Task 22.2 Complete When:
- [ ] All 15 Android tests executed on 3 devices
- [ ] Results documented
- [ ] Issues logged
- [ ] Screenshots/videos captured

### Task 22.3 Complete When:
- [ ] All 10 cross-platform tests executed
- [ ] Feature parity verified
- [ ] Performance metrics recorded
- [ ] Results documented

### Overall Task 22 Complete When:
- [ ] All sub-tasks complete
- [ ] Test report filled out
- [ ] All critical issues fixed or documented
- [ ] Sign-off obtained
- [ ] Ready for store submission decision

