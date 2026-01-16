# iOS Certificate Pinning Setup

## Overview
This document describes how to implement certificate pinning for iOS to enhance security by preventing man-in-the-middle attacks.

## Implementation Options

### Option 1: Using TrustKit (Recommended)
TrustKit is a popular open-source library for certificate pinning on iOS.

1. Add TrustKit to your Podfile:
```ruby
pod 'TrustKit'
```

2. Configure TrustKit in AppDelegate.swift:
```swift
import TrustKit

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let trustKitConfig = [
        kTSKSwizzleNetworkDelegates: false,
        kTSKPinnedDomains: [
            "supabase.co": [
                kTSKIncludeSubdomains: true,
                kTSKEnforcePinning: true,
                kTSKDisableDefaultReportUri: true,
                kTSKPublicKeyHashes: [
                    // Primary certificate pin (SHA-256 hash of public key)
                    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
                    // Backup certificate pin
                    "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB="
                ]
            ]
        ]
    ] as [String : Any]
    
    TrustKit.initSharedInstance(withConfiguration: trustKitConfig)
    
    return true
}
```

### Option 2: Native URLSession Delegate
Implement certificate pinning using URLSession delegate methods.

See: https://developer.apple.com/documentation/foundation/url_loading_system/handling_an_authentication_challenge

## Getting Certificate Pins

To extract the SHA-256 hash of the public key from your Supabase domain:

```bash
# Get the certificate
openssl s_client -connect weguvybnxlujnopqrvsd.supabase.co:443 -showcerts < /dev/null | openssl x509 -outform DER > cert.der

# Extract public key and get SHA-256 hash
openssl x509 -in cert.der -inform DER -pubkey -noout | openssl pkey -pubin -outform DER | openssl dgst -sha256 -binary | openssl enc -base64
```

## Important Notes

1. **Certificate Rotation**: Keep backup pins for certificate rotation
2. **Expiration**: Update pins before certificates expire
3. **Testing**: Test pinning in development before production
4. **Fallback**: Have a mechanism to update pins via app update

## App Transport Security

The Info.plist already enforces HTTPS through App Transport Security:
- `NSAllowsArbitraryLoads` is set to `false`
- Only localhost is allowed for development
- All production traffic must use HTTPS

## Testing

Test certificate pinning by:
1. Using a proxy like Charles or Burp Suite
2. Attempting to intercept HTTPS traffic
3. Verifying that requests fail with pinning enabled
