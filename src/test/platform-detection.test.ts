import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  getPlatformInfo, 
  isRunningInApp, 
  isIOS,
  isAndroid,
  isWeb,
  getCurrentPlatform,
  supportsFeature,
  getPlatformConfig,
  platformSwitch,
  getDeviceInfo,
  isTablet,
  getPlatformClasses,
  PLATFORMS
} from '../utils/platform';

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
import { Device } from '@capacitor/device';

const mockCapacitor = vi.mocked(Capacitor);
const mockDevice = vi.mocked(Device);

describe('Platform Detection Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Basic Platform Detection', () => {
    it('should detect iOS platform with mocked Capacitor', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(isIOS()).toBe(true);
      expect(isAndroid()).toBe(false);
      expect(isWeb()).toBe(false);
      expect(getCurrentPlatform()).toBe('ios');
      expect(isRunningInApp()).toBe(true);
    });

    it('should detect Android platform with mocked Capacitor', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(isIOS()).toBe(false);
      expect(isAndroid()).toBe(true);
      expect(isWeb()).toBe(false);
      expect(getCurrentPlatform()).toBe('android');
      expect(isRunningInApp()).toBe(true);
    });

    it('should detect web platform with mocked Capacitor', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      expect(isIOS()).toBe(false);
      expect(isAndroid()).toBe(false);
      expect(isWeb()).toBe(true);
      expect(getCurrentPlatform()).toBe('web');
      expect(isRunningInApp()).toBe(false);
    });
  });

  describe('Platform Info Object', () => {
    it('should return correct platform info for iOS', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const info = getPlatformInfo();
      expect(info).toEqual({
        isNative: true,
        isIOS: true,
        isAndroid: false,
        isWeb: false,
        platform: 'ios',
      });
    });

    it('should return correct platform info for Android', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const info = getPlatformInfo();
      expect(info).toEqual({
        isNative: true,
        isIOS: false,
        isAndroid: true,
        isWeb: false,
        platform: 'android',
      });
    });

    it('should return correct platform info for web', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      const info = getPlatformInfo();
      expect(info).toEqual({
        isNative: false,
        isIOS: false,
        isAndroid: false,
        isWeb: true,
        platform: 'web',
      });
    });
  });

  describe('Feature Support Detection', () => {
    it('should support all features on iOS', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(supportsFeature('camera')).toBe(true);
      expect(supportsFeature('biometric')).toBe(true);
      expect(supportsFeature('push')).toBe(true);
      expect(supportsFeature('share')).toBe(true);
      expect(supportsFeature('haptics')).toBe(true);
    });

    it('should support all features on Android', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(supportsFeature('camera')).toBe(true);
      expect(supportsFeature('biometric')).toBe(true);
      expect(supportsFeature('push')).toBe(true);
      expect(supportsFeature('share')).toBe(true);
      expect(supportsFeature('haptics')).toBe(true);
    });

    it('should not support native features on web', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      expect(supportsFeature('camera')).toBe(false);
      expect(supportsFeature('biometric')).toBe(false);
      expect(supportsFeature('push')).toBe(false);
      expect(supportsFeature('share')).toBe(false);
      expect(supportsFeature('haptics')).toBe(false);
    });

    it('should return false for unknown features', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      // @ts-expect-error Testing invalid feature
      expect(supportsFeature('unknown')).toBe(false);
    });
  });

  describe('Platform Configuration', () => {
    it('should provide iOS-specific configuration', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const config = getPlatformConfig();
      expect(config.statusBar.style).toBe('light');
      expect(config.backButton.enabled).toBe(false);
      expect(config.safeArea.enabled).toBe(true);
      expect(config.features.camera).toBe(true);
    });

    it('should provide Android-specific configuration', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const config = getPlatformConfig();
      expect(config.statusBar.style).toBe('dark');
      expect(config.statusBar.backgroundColor).toBe('#ffffff');
      expect(config.backButton.enabled).toBe(true);
      expect(config.backButton.exitOnRoot).toBe(true);
      expect(config.safeArea.enabled).toBe(false);
      expect(config.features.camera).toBe(true);
    });

    it('should provide web-specific configuration', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      const config = getPlatformConfig();
      expect(config.backButton.enabled).toBe(false);
      expect(config.safeArea.enabled).toBe(false);
      expect(config.features.camera).toBe(false);
    });
  });

  describe('Platform Switch Logic', () => {
    it('should execute iOS handler', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        ios: () => 'iOS executed',
        android: () => 'Android executed',
        web: () => 'Web executed',
      });
      
      expect(result).toBe('iOS executed');
    });

    it('should execute Android handler', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        ios: () => 'iOS executed',
        android: () => 'Android executed',
        web: () => 'Web executed',
      });
      
      expect(result).toBe('Android executed');
    });

    it('should execute web handler', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      const result = platformSwitch({
        ios: () => 'iOS executed',
        android: () => 'Android executed',
        web: () => 'Web executed',
      });
      
      expect(result).toBe('Web executed');
    });

    it('should execute native fallback handler', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        native: () => 'Native executed',
        web: () => 'Web executed',
      });
      
      expect(result).toBe('Native executed');
    });

    it('should execute default fallback handler', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        default: () => 'Default executed',
      });
      
      expect(result).toBe('Default executed');
    });

    it('should return undefined when no handlers match', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const result = platformSwitch({
        android: () => 'Android executed',
        web: () => 'Web executed',
      });
      
      expect(result).toBeUndefined();
    });
  });

  describe('Device Information', () => {
    it('should return device info for native platforms', async () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      mockDevice.getInfo.mockResolvedValue({
        platform: 'ios',
        model: 'iPhone 14',
        operatingSystem: 'ios',
        osVersion: '16.0',
        manufacturer: 'Apple',
        isVirtual: false,
      });
      
      const deviceInfo = await getDeviceInfo();
      expect(deviceInfo.platform).toBe('ios');
      expect(deviceInfo.model).toBe('iPhone 14');
      expect(deviceInfo.manufacturer).toBe('Apple');
    });

    it('should return web browser info for web platform', async () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      const deviceInfo = await getDeviceInfo();
      expect(deviceInfo.platform).toBe('web');
      expect(deviceInfo.model).toBe('Web Browser');
      expect(deviceInfo.manufacturer).toBe('Unknown');
    });

    it('should handle device info errors gracefully', async () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      mockDevice.getInfo.mockRejectedValue(new Error('Device info failed'));
      
      const deviceInfo = await getDeviceInfo();
      expect(deviceInfo.platform).toBe('ios');
      expect(deviceInfo.model).toBe('Unknown');
    });
  });

  describe('Tablet Detection', () => {
    it('should detect tablet on web based on screen size', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      // Mock window dimensions for tablet
      Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 1366, writable: true });
      
      expect(isTablet()).toBe(true);
    });

    it('should not detect tablet on web with small screen', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      // Mock window dimensions for phone
      Object.defineProperty(window, 'innerWidth', { value: 375, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 667, writable: true });
      
      expect(isTablet()).toBe(false);
    });

    it('should return false for native platforms (safe default)', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      expect(isTablet()).toBe(false);
    });
  });

  describe('Platform CSS Classes', () => {
    it('should generate correct CSS classes for iOS', () => {
      mockCapacitor.getPlatform.mockReturnValue('ios');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      // Mock small screen for phone
      Object.defineProperty(window, 'innerWidth', { value: 375, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 667, writable: true });
      
      const classes = getPlatformClasses();
      expect(classes).toContain('platform-ios');
      expect(classes).toContain('platform-native');
      expect(classes).toContain('device-phone');
    });

    it('should generate correct CSS classes for Android tablet', () => {
      mockCapacitor.getPlatform.mockReturnValue('android');
      mockCapacitor.isNativePlatform.mockReturnValue(true);
      
      const classes = getPlatformClasses();
      expect(classes).toContain('platform-android');
      expect(classes).toContain('platform-native');
      expect(classes).toContain('device-phone'); // Default for native
    });

    it('should generate correct CSS classes for web', () => {
      mockCapacitor.getPlatform.mockReturnValue('web');
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      
      // Mock tablet screen
      Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 1366, writable: true });
      
      const classes = getPlatformClasses();
      expect(classes).toContain('platform-web');
      expect(classes).toContain('device-tablet');
    });
  });

  describe('Platform Constants', () => {
    it('should have correct platform constants', () => {
      expect(PLATFORMS.IOS).toBe('ios');
      expect(PLATFORMS.ANDROID).toBe('android');
      expect(PLATFORMS.WEB).toBe('web');
    });

    it('should use platform constants correctly', () => {
      mockCapacitor.getPlatform.mockReturnValue(PLATFORMS.IOS);
      expect(getCurrentPlatform()).toBe(PLATFORMS.IOS);
      
      mockCapacitor.getPlatform.mockReturnValue(PLATFORMS.ANDROID);
      expect(getCurrentPlatform()).toBe(PLATFORMS.ANDROID);
      
      mockCapacitor.getPlatform.mockReturnValue(PLATFORMS.WEB);
      expect(getCurrentPlatform()).toBe(PLATFORMS.WEB);
    });
  });
});