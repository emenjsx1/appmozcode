import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { 
  getPlatformInfo, 
  isRunningInApp, 
  supportsFeature, 
  platformSwitch,
  getPlatformConfig,
  getCurrentPlatform,
  PLATFORMS
} from '../utils/platform';

// Feature: mobile-app-deployment, Property 1: Functionality Parity Between Web and Mobile

// Mock Capacitor for testing
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: vi.fn(),
    isNativePlatform: vi.fn(),
  },
}));

// Mock Device plugin
vi.mock('@capacitor/device', () => ({
  Device: {
    getInfo: vi.fn(),
  },
}));

import { Capacitor } from '@capacitor/core';

const mockCapacitor = vi.mocked(Capacitor);

describe('Functionality Parity Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Unit Tests', () => {
    it('should detect iOS platform correctly', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const platformInfo = getPlatformInfo();
      expect(platformInfo.isIOS).toBe(true);
      expect(platformInfo.isAndroid).toBe(false);
      expect(platformInfo.isWeb).toBe(false);
      expect(platformInfo.isNative).toBe(true);
      expect(platformInfo.platform).toBe('ios');
    });

    it('should detect Android platform correctly', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const platformInfo = getPlatformInfo();
      expect(platformInfo.isIOS).toBe(false);
      expect(platformInfo.isAndroid).toBe(true);
      expect(platformInfo.isWeb).toBe(false);
      expect(platformInfo.isNative).toBe(true);
      expect(platformInfo.platform).toBe('android');
    });

    it('should detect web platform correctly', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      const platformInfo = getPlatformInfo();
      expect(platformInfo.isIOS).toBe(false);
      expect(platformInfo.isAndroid).toBe(false);
      expect(platformInfo.isWeb).toBe(true);
      expect(platformInfo.isNative).toBe(false);
      expect(platformInfo.platform).toBe('web');
    });

    it('should correctly identify native app environment', () => {
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      expect(isRunningInApp()).toBe(true);
      
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      expect(isRunningInApp()).toBe(false);
    });

    it('should provide correct feature support for native platforms', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(supportsFeature('camera')).toBe(true);
      expect(supportsFeature('biometric')).toBe(true);
      expect(supportsFeature('push')).toBe(true);
      expect(supportsFeature('share')).toBe(true);
      expect(supportsFeature('haptics')).toBe(true);
    });

    it('should provide correct feature support for web platform', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      expect(supportsFeature('camera')).toBe(false);
      expect(supportsFeature('biometric')).toBe(false);
      expect(supportsFeature('push')).toBe(false);
      expect(supportsFeature('share')).toBe(false);
      expect(supportsFeature('haptics')).toBe(false);
    });

    it('should execute platform-specific code correctly', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        ios: () => 'iOS code',
        android: () => 'Android code',
        web: () => 'Web code',
        default: () => 'Default code',
      });
      
      expect(result).toBe('iOS code');
    });

    it('should provide platform-specific configuration', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const config = getPlatformConfig();
      expect(config.backButton.enabled).toBe(true);
      expect(config.features.camera).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    // Feature: mobile-app-deployment, Property 1: Functionality Parity Between Web and Mobile
    it('should maintain consistent platform detection across all valid platforms', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('ios', 'android', 'web'),
          (platform) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const platformInfo = getPlatformInfo();
            const currentPlatform = getCurrentPlatform();
            
            // For any valid platform, detection should be consistent
            const isConsistent = 
              platformInfo.platform === platform &&
              currentPlatform === platform &&
              platformInfo.isNative === (platform !== 'web') &&
              platformInfo.isWeb === (platform === 'web') &&
              platformInfo.isIOS === (platform === 'ios') &&
              platformInfo.isAndroid === (platform === 'android');
            
            return isConsistent;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide consistent feature availability across platforms', () => {
      fc.assert(
        fc.property(
          fc.record({
            platform: fc.constantFrom('ios', 'android', 'web'),
            feature: fc.constantFrom('camera', 'biometric', 'push', 'share', 'haptics'),
          }),
          ({ platform, feature }) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const isSupported = supportsFeature(feature);
            const platformInfo = getPlatformInfo();
            
            // For any platform and feature, support should match native availability
            const expectedSupport = platformInfo.isNative;
            
            return isSupported === expectedSupport;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should execute platform switch logic consistently', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('ios', 'android', 'web'),
          (platform) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const handlers = {
              ios: () => 'ios-result',
              android: () => 'android-result',
              web: () => 'web-result',
              native: () => 'native-result',
              default: () => 'default-result',
            };
            
            const result = platformSwitch(handlers);
            
            // For any platform, the correct handler should be executed
            let expectedResult: string;
            if (platform === 'ios') {
              expectedResult = 'ios-result';
            } else if (platform === 'android') {
              expectedResult = 'android-result';
            } else if (platform === 'web') {
              expectedResult = 'web-result';
            } else {
              expectedResult = 'default-result';
            }
            
            return result === expectedResult;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide consistent platform configuration', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('ios', 'android', 'web'),
          (platform) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const config = getPlatformConfig();
            const platformInfo = getPlatformInfo();
            
            // For any platform, configuration should match platform capabilities
            const configIsConsistent = 
              config.backButton.enabled === platformInfo.isAndroid &&
              config.safeArea.enabled === platformInfo.isIOS &&
              config.features.camera === platformInfo.isNative &&
              config.features.biometric === platformInfo.isNative &&
              config.features.push === platformInfo.isNative;
            
            return configIsConsistent;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle platform constants correctly', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(PLATFORMS.IOS, PLATFORMS.ANDROID, PLATFORMS.WEB),
          (platformConstant) => {
            mockCapacitor.getPlatform.mockReturnValue(platformConstant);
            mockCapacitor.isNativePlatform.mockReturnValue(platformConstant !== 'web');
            
            const currentPlatform = getCurrentPlatform();
            
            // For any platform constant, it should match the detected platform
            return currentPlatform === platformConstant;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain feature parity logic across all features', () => {
      fc.assert(
        fc.property(
          fc.record({
            platform: fc.constantFrom('ios', 'android', 'web'),
            features: fc.array(fc.constantFrom('camera', 'biometric', 'push', 'share', 'haptics'), { minLength: 1, maxLength: 5 }),
          }),
          ({ platform, features }) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const platformInfo = getPlatformInfo();
            
            // For any set of features, they should all have the same availability on a given platform
            const featureSupports = features.map(feature => supportsFeature(feature));
            const allSame = featureSupports.every(support => support === featureSupports[0]);
            
            // All features should have the same support level (native vs web)
            const expectedSupport = platformInfo.isNative;
            const allMatch = featureSupports.every(support => support === expectedSupport);
            
            return allSame && allMatch;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate platform info structure consistency', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('ios', 'android', 'web'),
          (platform) => {
            mockCapacitor.getPlatform.mockReturnValue(platform);
            mockCapacitor.isNativePlatform.mockReturnValue(platform !== 'web');
            
            const platformInfo = getPlatformInfo();
            
            // For any platform, the platform info structure should be logically consistent
            const structureIsValid = 
              // Exactly one platform should be true
              [platformInfo.isIOS, platformInfo.isAndroid, platformInfo.isWeb].filter(Boolean).length === 1 &&
              // Native should be true if iOS or Android
              platformInfo.isNative === (platformInfo.isIOS || platformInfo.isAndroid) &&
              // Web should be opposite of native
              platformInfo.isWeb === !platformInfo.isNative &&
              // Platform string should match boolean flags
              (
                (platformInfo.platform === 'ios' && platformInfo.isIOS) ||
                (platformInfo.platform === 'android' && platformInfo.isAndroid) ||
                (platformInfo.platform === 'web' && platformInfo.isWeb)
              );
            
            return structureIsValid;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});