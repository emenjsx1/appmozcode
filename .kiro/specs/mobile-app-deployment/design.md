# Design Document: Mobile App Deployment

## Overview

This design document outlines the technical approach for converting the existing React/Vite web application into native mobile applications for iOS and Android. The solution uses Capacitor as the native runtime bridge, maintaining the existing React codebase while adding native mobile capabilities. The apps will be published to both the Apple App Store and Google Play Store.

The current system is a marketplace/e-commerce platform built with:
- React 18 + TypeScript
- Vite as build tool
- Supabase for backend
- Tailwind CSS + shadcn/ui components
- React Router for navigation
- Already has PWA support with service worker

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Mobile Applications                      │
│  ┌────────────────┐              ┌────────────────┐         │
│  │   iOS App      │              │  Android App   │         │
│  │  (App Store)   │              │  (Play Store)  │         │
│  └────────┬───────┘              └────────┬───────┘         │
│           │                               │                  │
│           └───────────┬───────────────────┘                  │
│                       │                                      │
│           ┌───────────▼──────────────┐                      │
│           │   Capacitor Runtime      │                      │
│           │  (Native Bridge Layer)   │                      │
│           └───────────┬──────────────┘                      │
│                       │                                      │
│           ┌───────────▼──────────────┐                      │
│           │   React Application      │                      │
│           │   (Existing Web Code)    │                      │
│           └───────────┬──────────────┘                      │
└───────────────────────┼──────────────────────────────────────┘
                        │
            ┌───────────▼──────────────┐
            │   Supabase Backend       │
            │   (Existing API)         │
            └──────────────────────────┘
```

### Technology Stack

**Core Framework:**
- Capacitor 6.x - Native runtime and bridge
- React 18 - UI framework (existing)
- TypeScript - Type safety (existing)
- Vite - Build tool (existing)

**Native Plugins:**
- @capacitor/push-notifications - Push notification support
- @capacitor/camera - Camera and photo library access
- @capacitor/app - App lifecycle and deep linking
- @capacitor/splash-screen - Native splash screen
- @capacitor/status-bar - Status bar styling
- @capacitor/keyboard - Keyboard behavior
- @capacitor/network - Network status monitoring
- @capacitor/storage - Secure native storage
- @capacitor/share - Native share functionality
- @capacitor/haptics - Haptic feedback
- @capacitor/biometric - Biometric authentication

**Build Tools:**
- Xcode 15+ - iOS development and building
- Android Studio - Android development and building
- Fastlane - Automated deployment pipeline
- CocoaPods - iOS dependency management
- Gradle - Android build system

## Components and Interfaces

### 1. Capacitor Configuration

**capacitor.config.ts:**
```typescript
interface CapacitorConfig {
  appId: string;              // Unique identifier (com.company.app)
  appName: string;            // Display name
  webDir: string;             // Build output directory
  server: {
    url?: string;             // Dev server URL (development only)
    cleartext?: boolean;      // Allow HTTP (development only)
  };
  plugins: {
    PushNotifications: {
      presentationOptions: string[];
    };
    SplashScreen: {
      launchShowDuration: number;
      backgroundColor: string;
      androidScaleType: string;
      showSpinner: boolean;
    };
    StatusBar: {
      style: string;
      backgroundColor: string;
    };
  };
  ios: {
    contentInset: string;
    scheme: string;
  };
  android: {
    buildOptions: {
      keystorePath: string;
      keystorePassword: string;
      keystoreAlias: string;
    };
  };
}
```

### 2. Native Platform Detection

**src/utils/platform.ts:**
```typescript
interface PlatformInfo {
  isNative: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isWeb: boolean;
  platform: 'ios' | 'android' | 'web';
}

function getPlatformInfo(): PlatformInfo;
function isRunningInApp(): boolean;
```

### 3. Push Notification Service

**src/services/pushNotifications.ts:**
```typescript
interface PushNotificationToken {
  value: string;
  platform: 'ios' | 'android';
}

interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  badge?: number;
  sound?: string;
}

interface PushNotificationService {
  initialize(): Promise<void>;
  requestPermission(): Promise<boolean>;
  registerDevice(token: PushNotificationToken): Promise<void>;
  onNotificationReceived(callback: (notification: NotificationPayload) => void): void;
  onNotificationTapped(callback: (notification: NotificationPayload) => void): void;
  getDeliveredNotifications(): Promise<NotificationPayload[]>;
  removeAllDeliveredNotifications(): Promise<void>;
}
```

### 4. Deep Linking Handler

**src/services/deepLinking.ts:**
```typescript
interface DeepLinkData {
  url: string;
  path: string;
  queryParams: Record<string, string>;
}

interface DeepLinkHandler {
  initialize(): void;
  registerHandler(callback: (data: DeepLinkData) => void): void;
  handleDeepLink(url: string): void;
  createDeepLink(path: string, params?: Record<string, string>): string;
}
```

### 5. Offline Storage Manager

**src/services/offlineStorage.ts:**
```typescript
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt?: number;
}

interface OfflineStorageManager {
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  get<T>(key: string): Promise<T | null>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
  has(key: string): Promise<boolean>;
  getAllKeys(): Promise<string[]>;
}
```

### 6. Native Feature Adapter

**src/services/nativeFeatures.ts:**
```typescript
interface CameraOptions {
  quality: number;
  allowEditing: boolean;
  resultType: 'uri' | 'base64' | 'dataUrl';
  source: 'camera' | 'photos' | 'prompt';
}

interface BiometricOptions {
  reason: string;
  title?: string;
  subtitle?: string;
  fallbackTitle?: string;
}

interface NativeFeatures {
  takePicture(options: CameraOptions): Promise<string>;
  authenticateWithBiometrics(options: BiometricOptions): Promise<boolean>;
  share(text: string, url?: string, title?: string): Promise<void>;
  vibrate(duration?: number): Promise<void>;
  getNetworkStatus(): Promise<{ connected: boolean; connectionType: string }>;
}
```

### 7. App Update Manager

**src/services/appUpdate.ts:**
```typescript
interface AppVersion {
  current: string;
  latest: string;
  updateAvailable: boolean;
  forceUpdate: boolean;
}

interface AppUpdateManager {
  checkForUpdates(): Promise<AppVersion>;
  promptUpdate(version: AppVersion): void;
  applyUpdate(): Promise<void>;
}
```

### 8. Build Configuration

**ios/App/App/Info.plist additions:**
```xml
<key>NSCameraUsageDescription</key>
<string>We need camera access to upload product images</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>We need photo library access to select images</string>
<key>NSFaceIDUsageDescription</key>
<string>Use Face ID for secure login</string>
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>myapp</string>
    </array>
  </dict>
</array>
```

**android/app/src/main/AndroidManifest.xml additions:**
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.USE_BIOMETRIC" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

<intent-filter android:autoVerify="true">
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="https" android:host="yourdomain.com" />
</intent-filter>
```

## Data Models

### App Configuration Model

```typescript
interface AppConfig {
  version: string;
  buildNumber: number;
  environment: 'development' | 'staging' | 'production';
  apiBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  deepLinkScheme: string;
  universalLinkDomain: string;
  pushNotificationConfig: {
    ios: {
      apnsEnvironment: 'development' | 'production';
    };
    android: {
      fcmSenderId: string;
    };
  };
}
```

### Device Registration Model

```typescript
interface DeviceRegistration {
  deviceId: string;
  userId: string;
  platform: 'ios' | 'android';
  pushToken: string;
  appVersion: string;
  osVersion: string;
  deviceModel: string;
  registeredAt: Date;
  lastActiveAt: Date;
}
```

### Offline Cache Model

```typescript
interface OfflineCache {
  products: CacheEntry<Product[]>;
  categories: CacheEntry<Category[]>;
  userOrders: CacheEntry<Order[]>;
  userProfile: CacheEntry<UserProfile>;
  cart: CacheEntry<CartItem[]>;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Functionality Parity Between Web and Mobile
*For any* feature available in the web system, the same feature should work identically in the mobile app with the same inputs producing the same outputs.
**Validates: Requirements 1.3**

### Property 2: Configuration Validation Completeness
*For any* platform (iOS or Android), all required configuration fields (bundle ID, package name, version, permissions, privacy descriptions) must be present and valid, or the validation should fail with a descriptive error.
**Validates: Requirements 2.1, 2.2, 2.6, 3.1, 3.3, 3.6**

### Property 3: Push Notification Registration Round Trip
*For any* valid push notification token received from the native platform, registering it with the backend and then querying the backend should return the same token associated with the correct device.
**Validates: Requirements 4.1**

### Property 4: Notification Display and Navigation
*For any* notification payload with valid deep link data, the notification should be displayed using native UI, and tapping it should navigate to the correct content regardless of app state (foreground, background, or closed).
**Validates: Requirements 4.2, 4.3, 4.4**

### Property 5: Offline Data Access
*For any* data that has been cached while online, the same data should be accessible when the device goes offline, and the UI should display the cached version.
**Validates: Requirements 5.1, 5.2**

### Property 6: Offline-to-Online Synchronization
*For any* actions queued while offline, when the device reconnects, all queued actions should be synchronized with the backend in the order they were queued, and the local cache should be updated with server responses.
**Validates: Requirements 5.3, 5.5**

### Property 7: Native Permission Request Idempotence
*For any* native permission (camera, notifications, biometrics), requesting the same permission multiple times should return the same result without re-prompting the user if already granted or denied.
**Validates: Requirements 6.3**

### Property 8: Native Feature Access
*For any* device that supports a native feature (camera, photo library, biometric auth, share), the mobile app should successfully access that feature when requested and handle the response appropriately.
**Validates: Requirements 6.1, 6.2, 6.5**

### Property 9: Deep Link Parsing Round Trip
*For any* valid deep link data (path and query parameters), creating a deep link URL and then parsing it should produce equivalent data that navigates to the same content.
**Validates: Requirements 7.1**

### Property 10: Invalid Deep Link Handling
*For any* invalid or malformed deep link URL, the app should navigate to an appropriate fallback screen without crashing or exposing errors to the user.
**Validates: Requirements 7.5**

### Property 11: API Response Caching
*For any* API response that is cacheable, storing it in the cache and then retrieving it should return the same data, and the cache should respect TTL expiration.
**Validates: Requirements 8.4**

### Property 12: App Version Update Detection
*For any* two version strings (current and latest), the version comparison logic should correctly determine if an update is available, and critical updates should block app usage until applied.
**Validates: Requirements 9.2, 9.4**

### Property 13: API Backward Compatibility
*For any* API endpoint used by the mobile app, older app versions should continue to work with the backend API without breaking, maintaining backward compatibility.
**Validates: Requirements 9.5**

### Property 14: Platform-Specific Back Navigation
*For any* navigation stack on Android, pressing the back button should navigate to the previous screen in the stack, or exit the app if at the root screen.
**Validates: Requirements 10.5**

### Property 15: Store Asset Completeness
*For any* required store asset (icons, screenshots, descriptions, keywords), the asset should exist in the correct format and meet platform requirements, or validation should fail.
**Validates: Requirements 11.1, 11.2**

### Property 16: Secure Network Communication
*For any* network request made by the mobile app, the request should use HTTPS protocol and implement certificate pinning for API endpoints.
**Validates: Requirements 12.1, 12.3**

### Property 17: Secure Data Storage
*For any* sensitive data (auth tokens, user credentials, payment info), the data should be stored using platform-specific secure storage (Keychain for iOS, Keystore for Android), not in plain text.
**Validates: Requirements 12.2**

### Property 18: Background Privacy Protection
*For any* screen containing sensitive information, when the app is backgrounded, the screen should be obscured in the app switcher to prevent data leakage.
**Validates: Requirements 12.4**

## Error Handling

### Native Plugin Errors

**Error Categories:**
1. **Permission Denied**: User denies camera, notification, or biometric permission
2. **Feature Unavailable**: Device doesn't support requested feature (e.g., no biometric hardware)
3. **Network Errors**: API calls fail due to connectivity issues
4. **Platform Errors**: Native code throws unexpected errors

**Handling Strategy:**
```typescript
try {
  const result = await NativeFeature.execute();
} catch (error) {
  if (error.code === 'PERMISSION_DENIED') {
    // Show permission rationale and guide to settings
    showPermissionDialog();
  } else if (error.code === 'FEATURE_UNAVAILABLE') {
    // Gracefully degrade to web alternative
    fallbackToWebFeature();
  } else if (error.code === 'NETWORK_ERROR') {
    // Queue for retry when online
    queueForRetry(operation);
  } else {
    // Log to error tracking service
    logError(error);
    showGenericErrorMessage();
  }
}
```

### Build and Deployment Errors

**Common Issues:**
1. **Code Signing Failures**: Invalid certificates or provisioning profiles
2. **Asset Validation**: Missing or incorrect app icons, screenshots
3. **API Level Mismatch**: Targeting unsupported Android API levels
4. **Store Rejection**: Violating store policies

**Prevention:**
- Automated validation scripts before build
- CI/CD pipeline checks
- Pre-submission checklist
- Staging environment testing

### Offline Sync Conflicts

**Conflict Resolution:**
1. **Last-Write-Wins**: Server timestamp determines winner
2. **User Prompt**: Ask user to resolve conflicts manually
3. **Merge Strategy**: Combine non-conflicting changes

```typescript
async function resolveConflict(local: Data, remote: Data): Promise<Data> {
  if (local.updatedAt > remote.updatedAt) {
    return await syncToServer(local);
  } else if (remote.updatedAt > local.updatedAt) {
    return await updateLocal(remote);
  } else {
    return await promptUserResolution(local, remote);
  }
}
```

## Testing Strategy

### Dual Testing Approach

This project requires both **unit tests** and **property-based tests** to ensure comprehensive coverage:

**Unit Tests** verify:
- Specific examples of platform detection
- Mock native plugin responses
- Error handling for specific scenarios
- UI component rendering on different platforms
- Integration between Capacitor and React

**Property-Based Tests** verify:
- Universal properties across all inputs
- Platform detection consistency across devices
- Deep link parsing/reconstruction equivalence
- Cache expiration logic for any TTL value
- Version comparison for any version strings

Both testing approaches are complementary and necessary for production readiness.

### Testing Framework

**Property-Based Testing:**
- Use **fast-check** library for TypeScript property-based testing
- Configure each property test to run minimum **100 iterations**
- Tag each test with: `// Feature: mobile-app-deployment, Property N: [property text]`

**Unit Testing:**
- Use **Vitest** (already compatible with Vite setup)
- Use **@testing-library/react** for component testing
- Use **@capacitor/core** mocks for native plugin testing

### Test Categories

**1. Platform Detection Tests**
```typescript
// Unit test
describe('Platform Detection', () => {
  it('should detect iOS platform', () => {
    mockCapacitor({ platform: 'ios' });
    expect(getPlatformInfo().isIOS).toBe(true);
  });
});

// Property test
// Feature: mobile-app-deployment, Property 1: Platform Detection Consistency
fc.assert(
  fc.property(fc.constantFrom('ios', 'android', 'web'), (platform) => {
    const info = getPlatformInfo();
    return info.platform === platform && info.isNative === (platform !== 'web');
  }),
  { numRuns: 100 }
);
```

**2. Deep Linking Tests**
```typescript
// Unit test
describe('Deep Linking', () => {
  it('should parse product deep link', () => {
    const link = 'myapp://product/123?ref=abc';
    const parsed = parseDeepLink(link);
    expect(parsed.path).toBe('/product/123');
    expect(parsed.queryParams.ref).toBe('abc');
  });
});

// Property test
// Feature: mobile-app-deployment, Property 3: Deep Link Navigation Consistency
fc.assert(
  fc.property(
    fc.record({
      path: fc.string(),
      params: fc.dictionary(fc.string(), fc.string())
    }),
    (linkData) => {
      const url = createDeepLink(linkData.path, linkData.params);
      const parsed = parseDeepLink(url);
      return parsed.path === linkData.path;
    }
  ),
  { numRuns: 100 }
);
```

**3. Offline Cache Tests**
```typescript
// Unit test
describe('Offline Storage', () => {
  it('should store and retrieve data', async () => {
    await storage.set('key', { value: 'test' });
    const result = await storage.get('key');
    expect(result.value).toBe('test');
  });
});

// Property test
// Feature: mobile-app-deployment, Property 4: Offline Cache Expiration
fc.assert(
  fc.asyncProperty(
    fc.record({
      key: fc.string(),
      value: fc.anything(),
      ttl: fc.integer({ min: 1, max: 1000 })
    }),
    async (cacheData) => {
      await storage.set(cacheData.key, cacheData.value, cacheData.ttl);
      await sleep(cacheData.ttl + 100);
      const result = await storage.get(cacheData.key);
      return result === null;
    }
  ),
  { numRuns: 100 }
);
```

**4. Push Notification Tests**
```typescript
// Unit test
describe('Push Notifications', () => {
  it('should register device token', async () => {
    const token = 'mock-token-123';
    await pushService.registerDevice({ value: token, platform: 'ios' });
    expect(mockSupabase.insert).toHaveBeenCalledWith(
      expect.objectContaining({ pushToken: token })
    );
  });
});

// Property test
// Feature: mobile-app-deployment, Property 2: Push Notification Registration Round Trip
fc.assert(
  fc.asyncProperty(
    fc.record({
      token: fc.string(),
      platform: fc.constantFrom('ios', 'android')
    }),
    async (tokenData) => {
      await pushService.registerDevice(tokenData);
      const registered = await pushService.getRegisteredToken();
      return registered.value === tokenData.token;
    }
  ),
  { numRuns: 100 }
);
```

**5. Native Feature Tests**
```typescript
// Unit test
describe('Native Features', () => {
  it('should handle camera permission denial', async () => {
    mockCamera.checkPermissions.mockResolvedValue({ camera: 'denied' });
    await expect(nativeFeatures.takePicture()).rejects.toThrow('PERMISSION_DENIED');
  });
});

// Property test
// Feature: mobile-app-deployment, Property 5: Native Permission Request Idempotence
fc.assert(
  fc.asyncProperty(
    fc.constantFrom('camera', 'notifications', 'biometric'),
    async (permission) => {
      const result1 = await requestPermission(permission);
      const result2 = await requestPermission(permission);
      return result1 === result2;
    }
  ),
  { numRuns: 100 }
);
```

**6. Device Testing**

**iOS Testing:**
- Test on physical devices: iPhone 12+, iPad
- Test on simulators: iOS 15, 16, 17
- Test different screen sizes and safe areas
- Test Face ID and Touch ID

**Android Testing:**
- Test on physical devices: Samsung, Google Pixel, OnePlus
- Test on emulators: Android 10, 11, 12, 13, 14
- Test different screen sizes and aspect ratios
- Test fingerprint authentication

**7. Integration Testing**

Test complete user flows:
- App installation → First launch → Permission requests → Login
- Receive push notification → Tap → Navigate to content
- Add to cart offline → Go online → Sync cart
- Take photo → Upload → View in profile
- Deep link from email → Open app → View product

### CI/CD Testing Pipeline

```yaml
# .github/workflows/mobile-test.yml
name: Mobile App Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run test:unit
      - run: npm run test:property
      - run: npx cap sync
      - run: xcodebuild test -project ios/App/App.xcodeproj -scheme App
      - run: ./gradlew test -p android
```

## Implementation Notes

### Development Workflow

1. **Initial Setup**: Install Capacitor and initialize iOS/Android projects
2. **Plugin Integration**: Add and configure native plugins
3. **Platform Detection**: Implement platform-specific code paths
4. **Native Features**: Integrate camera, biometrics, push notifications
5. **Deep Linking**: Configure URL schemes and universal links
6. **Offline Support**: Implement caching and sync logic
7. **Testing**: Write unit and property tests
8. **Build Configuration**: Set up signing and build scripts
9. **Store Submission**: Prepare assets and submit to stores

### Key Considerations

**Performance:**
- Lazy load routes and components
- Optimize images for mobile (WebP format, responsive sizes)
- Minimize bundle size (code splitting, tree shaking)
- Use native navigation transitions

**Security:**
- Store sensitive data in native secure storage (Keychain/Keystore)
- Implement certificate pinning for API calls
- Validate all deep link inputs
- Obfuscate code for production builds

**User Experience:**
- Respect platform design guidelines (iOS HIG, Material Design)
- Handle safe areas and notches properly
- Provide haptic feedback for interactions
- Show loading states during network operations
- Gracefully handle offline scenarios

**Maintenance:**
- Keep Capacitor and plugins updated
- Monitor crash reports (Sentry, Firebase Crashlytics)
- Track app performance metrics
- Respond to store review feedback
- Plan for OS version updates
