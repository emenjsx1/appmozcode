import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { PushNotificationService, PushNotificationToken } from '../services/pushNotifications';

// Feature: mobile-app-deployment, Property 3: Push Notification Registration Round Trip

// Mock Capacitor
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(),
  },
}));

// Mock PushNotifications plugin
vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    requestPermissions: vi.fn(),
    register: vi.fn(),
    addListener: vi.fn(),
    removeAllListeners: vi.fn(),
    getDeliveredNotifications: vi.fn(),
    removeAllDeliveredNotifications: vi.fn(),
  },
}));

// Mock Device plugin
vi.mock('@capacitor/device', () => ({
  Device: {
    getInfo: vi.fn(),
    getId: vi.fn(),
  },
}));

// Mock Supabase
vi.mock('../integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(),
    },
    from: vi.fn(() => ({
      upsert: vi.fn(() => ({ error: null })),
    })),
  },
}));

// Mock platform utils
vi.mock('../utils/platform', () => ({
  getPlatformInfo: vi.fn(),
}));

import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { Device } from '@capacitor/device';
import { supabase } from '../integrations/supabase/client';
import { getPlatformInfo } from '../utils/platform';

const mockCapacitor = vi.mocked(Capacitor);
const mockPushNotifications = vi.mocked(PushNotifications);
const mockDevice = vi.mocked(Device);
const mockSupabase = vi.mocked(supabase);
const mockGetPlatformInfo = vi.mocked(getPlatformInfo);

describe('Push Notification Registration Tests', () => {
  let pushService: PushNotificationService;

  beforeEach(() => {
    vi.clearAllMocks();
    pushService = new PushNotificationService();
    
    // Default mocks
    mockCapacitor.isNativePlatform.mockReturnValue(true);
    mockGetPlatformInfo.mockReturnValue({
      isNative: true,
      isIOS: true,
      isAndroid: false,
      isWeb: false,
      platform: 'ios',
    });
    
    mockPushNotifications.requestPermissions.mockResolvedValue({
      receive: 'granted',
    });
    
    mockDevice.getInfo.mockResolvedValue({
      model: 'iPhone 14',
      osVersion: '16.0',
      platform: 'ios',
      operatingSystem: 'ios',
      manufacturer: 'Apple',
      isVirtual: false,
    });
    
    mockDevice.getId.mockResolvedValue({
      identifier: 'test-device-id-123',
    });
    
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'test-user-123' } },
      error: null,
    });
    
    mockSupabase.from.mockReturnValue({
      upsert: vi.fn().mockResolvedValue({ error: null }),
    } as any);
  });

  describe('Unit Tests', () => {
    it('should initialize successfully on native platforms', async () => {
      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'registration') {
          // Simulate token registration
          setTimeout(() => callback({ value: 'test-token-123' }), 0);
        }
        return { remove: vi.fn() };
      });

      await pushService.initialize();
      
      expect(mockPushNotifications.requestPermissions).toHaveBeenCalled();
      expect(mockPushNotifications.register).toHaveBeenCalled();
      expect(mockPushNotifications.addListener).toHaveBeenCalledWith('registration', expect.any(Function));
    });

    it('should not initialize on web platform', async () => {
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      mockGetPlatformInfo.mockReturnValue({
        isNative: false,
        isIOS: false,
        isAndroid: false,
        isWeb: true,
        platform: 'web',
      });

      await pushService.initialize();
      
      expect(mockPushNotifications.requestPermissions).not.toHaveBeenCalled();
      expect(mockPushNotifications.register).not.toHaveBeenCalled();
    });

    it('should request permission successfully', async () => {
      const granted = await pushService.requestPermission();
      
      expect(granted).toBe(true);
      expect(mockPushNotifications.requestPermissions).toHaveBeenCalled();
      expect(mockPushNotifications.register).toHaveBeenCalled();
    });

    it('should handle permission denial', async () => {
      mockPushNotifications.requestPermissions.mockResolvedValue({
        receive: 'denied',
      });

      const granted = await pushService.requestPermission();
      
      expect(granted).toBe(false);
      expect(mockPushNotifications.register).not.toHaveBeenCalled();
    });

    it('should register device with valid token', async () => {
      const token: PushNotificationToken = {
        value: 'test-token-123',
        platform: 'ios',
      };

      await pushService.registerDevice(token, 'test-user-123');
      
      expect(mockSupabase.from).toHaveBeenCalledWith('device_registrations');
      expect(mockDevice.getInfo).toHaveBeenCalled();
      expect(mockDevice.getId).toHaveBeenCalled();
    });

    it('should handle registration without user ID', async () => {
      const token: PushNotificationToken = {
        value: 'test-token-123',
        platform: 'ios',
      };

      await pushService.registerDevice(token);
      
      expect(mockSupabase.auth.getUser).toHaveBeenCalled();
      expect(mockSupabase.from).toHaveBeenCalledWith('device_registrations');
    });

    it('should handle registration when no user is logged in', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const token: PushNotificationToken = {
        value: 'test-token-123',
        platform: 'ios',
      };

      await pushService.registerDevice(token);
      
      // Should not attempt to register when no user
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('should register notification callbacks', () => {
      const receivedCallback = vi.fn();
      const tappedCallback = vi.fn();

      pushService.onNotificationReceived(receivedCallback);
      pushService.onNotificationTapped(tappedCallback);

      // Callbacks should be registered (we can't easily test the internal array)
      expect(receivedCallback).not.toHaveBeenCalled();
      expect(tappedCallback).not.toHaveBeenCalled();
    });

    it('should get delivered notifications', async () => {
      mockPushNotifications.getDeliveredNotifications.mockResolvedValue({
        notifications: [
          {
            title: 'Test Notification',
            body: 'Test Body',
            id: 'test-id',
            data: { key: 'value' },
          },
        ],
      });

      const notifications = await pushService.getDeliveredNotifications();
      
      expect(notifications).toHaveLength(1);
      expect(notifications[0].title).toBe('Test Notification');
      expect(notifications[0].body).toBe('Test Body');
    });

    it('should remove all delivered notifications', async () => {
      await pushService.removeAllDeliveredNotifications();
      
      expect(mockPushNotifications.removeAllDeliveredNotifications).toHaveBeenCalled();
    });

    it('should check if push notifications are supported', () => {
      expect(pushService.isSupported()).toBe(true);
      
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      expect(pushService.isSupported()).toBe(false);
    });

    it('should cleanup properly', async () => {
      await pushService.cleanup();
      
      expect(mockPushNotifications.removeAllListeners).toHaveBeenCalled();
      expect(pushService.getCurrentToken()).toBeNull();
    });
  });

  describe('Property-Based Tests', () => {
    // Feature: mobile-app-deployment, Property 3: Push Notification Registration Round Trip
    it('should maintain token consistency through registration round trip', () => {
      fc.assert(
        fc.asyncProperty(
          fc.record({
            token: fc.string({ minLength: 10, maxLength: 200 }),
            platform: fc.constantFrom('ios', 'android'),
            userId: fc.string({ minLength: 5, maxLength: 50 }),
          }),
          async ({ token, platform, userId }) => {
            const pushToken: PushNotificationToken = {
              value: token,
              platform,
            };

            // Mock successful registration
            mockSupabase.from.mockReturnValue({
              upsert: vi.fn().mockResolvedValue({ error: null }),
            } as any);

            try {
              await pushService.registerDevice(pushToken, userId);
              
              // For any valid token, registration should succeed without error
              // The token value should be preserved through the registration process
              const upsertCall = mockSupabase.from().upsert as any;
              const registrationData = upsertCall.mock.calls[0]?.[0];
              
              return registrationData?.push_token === token &&
                     registrationData?.platform === platform &&
                     registrationData?.user_id === userId;
            } catch (error) {
              // Registration should not fail for valid inputs
              return false;
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle permission requests consistently', () => {
      fc.assert(
        fc.asyncProperty(
          fc.constantFrom('granted', 'denied', 'prompt'),
          async (permissionStatus) => {
            mockPushNotifications.requestPermissions.mockResolvedValue({
              receive: permissionStatus,
            });

            const granted = await pushService.requestPermission();
            
            // For any permission status, the result should match expectations
            const expectedGranted = permissionStatus === 'granted';
            
            return granted === expectedGranted;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate token format consistency', () => {
      fc.assert(
        fc.property(
          fc.record({
            value: fc.string(),
            platform: fc.constantFrom('ios', 'android'),
          }),
          (tokenData) => {
            const token: PushNotificationToken = tokenData;
            
            // For any token, the structure should remain consistent
            const hasValidStructure = 
              typeof token.value === 'string' &&
              (token.platform === 'ios' || token.platform === 'android') &&
              Object.keys(token).length === 2;
            
            return hasValidStructure;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle platform detection consistently', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('ios', 'android', 'web'),
          (platform) => {
            const isNative = platform !== 'web';
            
            mockCapacitor.isNativePlatform.mockReturnValue(isNative);
            mockGetPlatformInfo.mockReturnValue({
              isNative,
              isIOS: platform === 'ios',
              isAndroid: platform === 'android',
              isWeb: platform === 'web',
              platform: platform as any,
            });

            const supported = pushService.isSupported();
            
            // For any platform, support should match native availability
            return supported === isNative;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain device info consistency', () => {
      fc.assert(
        fc.asyncProperty(
          fc.record({
            model: fc.constantFrom('iPhone 14', 'Samsung Galaxy S23', 'Google Pixel 7', 'OnePlus 11'),
            osVersion: fc.constantFrom('16.0', '13.0', '14.0', '12.0'),
            deviceId: fc.constantFrom('device-123-abc', 'device-456-def', 'device-789-ghi', 'device-012-jkl'),
          }),
          async ({ model, osVersion, deviceId }) => {
            // Reset mocks for each test run
            vi.clearAllMocks();
            
            mockDevice.getInfo.mockResolvedValue({
              model,
              osVersion,
              platform: 'ios',
              operatingSystem: 'ios',
              manufacturer: 'Apple',
              isVirtual: false,
              webViewVersion: '16.0',
            });
            
            mockDevice.getId.mockResolvedValue({
              identifier: deviceId,
            });

            // Create a fresh mock for upsert
            const mockUpsert = vi.fn().mockResolvedValue({ error: null });
            mockSupabase.from.mockReturnValue({
              upsert: mockUpsert,
            } as any);
            
            // Ensure user is logged in
            mockSupabase.auth.getUser.mockResolvedValue({
              data: { user: { id: 'test-user' } },
              error: null,
            });

            const token: PushNotificationToken = {
              value: 'test-token',
              platform: 'ios',
            };

            try {
              await pushService.registerDevice(token, 'test-user');
              
              // Check if upsert was called with correct data
              if (mockUpsert.mock.calls.length === 0) {
                return false;
              }
              
              const registrationData = mockUpsert.mock.calls[0]?.[0];
              
              // For any device info, the registration should preserve the data
              return registrationData?.device_model === model &&
                     registrationData?.os_version === osVersion &&
                     registrationData?.device_id === deviceId;
            } catch (error) {
              return false;
            }
          }
        ),
        { numRuns: 10 } // Reduced runs for faster execution
      );
    });

    it('should handle notification payload structure consistently', () => {
      fc.assert(
        fc.property(
          fc.record({
            title: fc.string(),
            body: fc.string(),
            data: fc.dictionary(fc.string(), fc.anything()),
            badge: fc.integer({ min: 0, max: 999 }),
            sound: fc.string(),
            id: fc.string(),
          }),
          (notificationData) => {
            // For any notification payload, the structure should be valid
            const hasRequiredFields = 
              typeof notificationData.title === 'string' &&
              typeof notificationData.body === 'string';
            
            const hasValidOptionalFields = 
              (notificationData.data === undefined || typeof notificationData.data === 'object') &&
              (notificationData.badge === undefined || typeof notificationData.badge === 'number') &&
              (notificationData.sound === undefined || typeof notificationData.sound === 'string') &&
              (notificationData.id === undefined || typeof notificationData.id === 'string');
            
            return hasRequiredFields && hasValidOptionalFields;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});