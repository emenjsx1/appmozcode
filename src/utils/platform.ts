import { Capacitor } from '@capacitor/core';

/**
 * Platform information interface
 */
export interface PlatformInfo {
  isNative: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isWeb: boolean;
  platform: 'ios' | 'android' | 'web';
}

/**
 * Platform constants for easy comparison
 */
export const PLATFORMS = {
  IOS: 'ios' as const,
  ANDROID: 'android' as const,
  WEB: 'web' as const,
} as const;

/**
 * Get comprehensive platform information
 * @returns PlatformInfo object with platform detection results
 */
export function getPlatformInfo(): PlatformInfo {
  const platform = Capacitor.getPlatform();
  
  const isIOS = platform === 'ios';
  const isAndroid = platform === 'android';
  const isWeb = platform === 'web';
  const isNative = isIOS || isAndroid;
  
  return {
    isNative,
    isIOS,
    isAndroid,
    isWeb,
    platform: platform as 'ios' | 'android' | 'web',
  };
}

/**
 * Check if the app is running in a native mobile environment
 * @returns true if running on iOS or Android, false if web
 */
export function isRunningInApp(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Check if running on iOS
 * @returns true if running on iOS
 */
export function isIOS(): boolean {
  return Capacitor.getPlatform() === 'ios';
}

/**
 * Check if running on Android
 * @returns true if running on Android
 */
export function isAndroid(): boolean {
  return Capacitor.getPlatform() === 'android';
}

/**
 * Check if running in web browser
 * @returns true if running in web browser
 */
export function isWeb(): boolean {
  return Capacitor.getPlatform() === 'web';
}

/**
 * Get the current platform as a string
 * @returns Platform string ('ios', 'android', or 'web')
 */
export function getCurrentPlatform(): 'ios' | 'android' | 'web' {
  return Capacitor.getPlatform() as 'ios' | 'android' | 'web';
}

/**
 * Check if the current platform supports a specific feature
 * @param feature Feature to check
 * @returns true if the feature is supported on current platform
 */
export function supportsFeature(feature: 'camera' | 'biometric' | 'push' | 'share' | 'haptics'): boolean {
  const platformInfo = getPlatformInfo();
  
  switch (feature) {
    case 'camera':
      return platformInfo.isNative; // Camera available on native platforms
    case 'biometric':
      return platformInfo.isNative; // Biometric auth available on native platforms
    case 'push':
      return platformInfo.isNative; // Push notifications available on native platforms
    case 'share':
      return platformInfo.isNative; // Native share available on native platforms
    case 'haptics':
      return platformInfo.isNative; // Haptic feedback available on native platforms
    default:
      return false;
  }
}

/**
 * Get platform-specific configuration
 * @returns Configuration object with platform-specific settings
 */
export function getPlatformConfig() {
  const platformInfo = getPlatformInfo();
  
  return {
    // UI Configuration
    statusBar: {
      style: platformInfo.isIOS ? 'light' : 'dark',
      backgroundColor: platformInfo.isAndroid ? '#ffffff' : undefined,
    },
    
    // Navigation Configuration
    backButton: {
      enabled: platformInfo.isAndroid,
      exitOnRoot: platformInfo.isAndroid,
    },
    
    // Safe Area Configuration
    safeArea: {
      enabled: platformInfo.isIOS,
      top: platformInfo.isIOS,
      bottom: platformInfo.isIOS,
    },
    
    // Feature Availability
    features: {
      camera: supportsFeature('camera'),
      biometric: supportsFeature('biometric'),
      push: supportsFeature('push'),
      share: supportsFeature('share'),
      haptics: supportsFeature('haptics'),
    },
  };
}

/**
 * Execute platform-specific code
 * @param handlers Object with platform-specific handlers
 */
export function platformSwitch<T>(handlers: {
  ios?: () => T;
  android?: () => T;
  web?: () => T;
  native?: () => T; // Fallback for both iOS and Android
  default?: () => T; // Fallback for any platform
}): T | undefined {
  const platformInfo = getPlatformInfo();
  
  if (platformInfo.isIOS && handlers.ios) {
    return handlers.ios();
  }
  
  if (platformInfo.isAndroid && handlers.android) {
    return handlers.android();
  }
  
  if (platformInfo.isWeb && handlers.web) {
    return handlers.web();
  }
  
  if (platformInfo.isNative && handlers.native) {
    return handlers.native();
  }
  
  if (handlers.default) {
    return handlers.default();
  }
  
  return undefined;
}

/**
 * Get device information (when available)
 * @returns Device information object
 */
export async function getDeviceInfo() {
  const platformInfo = getPlatformInfo();
  
  if (!platformInfo.isNative) {
    return {
      platform: platformInfo.platform,
      model: 'Web Browser',
      operatingSystem: navigator.userAgent,
      osVersion: 'Unknown',
      manufacturer: 'Unknown',
      isVirtual: false,
    };
  }
  
  try {
    // Import Device plugin only when needed (native platforms)
    const { Device } = await import('@capacitor/device');
    const info = await Device.getInfo();
    
    return {
      platform: info.platform,
      model: info.model,
      operatingSystem: info.operatingSystem,
      osVersion: info.osVersion,
      manufacturer: info.manufacturer,
      isVirtual: info.isVirtual,
    };
  } catch (error) {
    console.warn('Failed to get device info:', error);
    return {
      platform: platformInfo.platform,
      model: 'Unknown',
      operatingSystem: 'Unknown',
      osVersion: 'Unknown',
      manufacturer: 'Unknown',
      isVirtual: false,
    };
  }
}

/**
 * Check if running on a tablet device
 * @returns true if running on a tablet
 */
export function isTablet(): boolean {
  const platformInfo = getPlatformInfo();
  
  if (platformInfo.isWeb) {
    // Simple heuristic for web: check screen size
    return window.innerWidth >= 768 && window.innerHeight >= 1024;
  }
  
  // For native platforms, this would need the Device plugin
  // For now, return false as a safe default
  return false;
}

/**
 * Get platform-specific CSS classes
 * @returns Array of CSS class names for styling
 */
export function getPlatformClasses(): string[] {
  const platformInfo = getPlatformInfo();
  const classes: string[] = [];
  
  classes.push(`platform-${platformInfo.platform}`);
  
  if (platformInfo.isNative) {
    classes.push('platform-native');
  }
  
  if (platformInfo.isWeb) {
    classes.push('platform-web');
  }
  
  if (isTablet()) {
    classes.push('device-tablet');
  } else {
    classes.push('device-phone');
  }
  
  return classes;
}