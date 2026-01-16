import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PushNotificationService, PushNotificationToken } from '../services/pushNotifications';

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

describe('Push Notification Service Unit Tests', () => {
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
      webViewVersion: '16.0',
    });
    
    mockDevice.getId.mockResolvedValue({
      identifier: 'test-device-id-123',
    });
    
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'test-user-123' } },
      error: null,
    } as any);
    
    mockSupabase.from.mockReturnValue({
      upsert: vi.fn().mockResolvedValue({ error: null }),
    } as any);
  });

  describe('Permission Request Flow', () => {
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

    it('should handle permission request errors', async () => {
      mockPushNotifications.requestPermissions.mockRejectedValue(
        new Error('Permission request failed')
      );

      const granted = await pushService.requestPermission();
      
      expect(granted).toBe(false);
    });

    it('should not request permission on web platform', async () => {
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      mockGetPlatformInfo.mockReturnValue({
        isNative: false,
        isIOS: false,
        isAndroid: false,
        isWeb: true,
        platform: 'web',
      });

      const granted = await pushService.requestPermission();
      
      expect(granted).toBe(false);
      expect(mockPushNotifications.requestPermissions).not.toHaveBeenCalled();
    });
  });

  describe('Token Registration with Supabase', () => {
    it('should register device with valid token and user ID', async () => {
      const token: PushNotificationToken = {
        value: 'test-token-123',
        platform: 'ios',
      };

      await pushService.registerDevice(token, 'test-user-123');
      
      expect(mockSupabase.from).toHaveBeenCalledWith('device_registrations');
      expect(mockDevice.getInfo).toHaveBeenCalled();
      expect(mockDevice.getId).toHaveBeenCalled();
    });

    it('should register device without explicit user ID', async () => {
      const token: PushNotificationToken = {
        value: 'test-token-456',
        platform: 'android',
      };

      await pushService.registerDevice(token);
      
      expect(mockSupabase.auth.getUser).toHaveBeenCalled();
      expect(mockSupabase.from).toHaveBeenCalledWith('device_registrations');
    });

    it('should handle registration when no user is logged in', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      } as any);

      const token: PushNotificationToken = {
        value: 'test-token-789',
        platform: 'ios',
      };

      await pushService.registerDevice(token);
      
      // Should not attempt to register when no user
      expect(mockSupabase.from).not.toHaveBeenCalled();
    });

    it('should handle Supabase registration errors', async () => {
      mockSupabase.from.mockReturnValue({
        upsert: vi.fn().mockResolvedValue({ 
          error: { message: 'Database error' } 
        }),
      } as any);

      const token: PushNotificationToken = {
        value: 'test-token-error',
        platform: 'ios',
      };

      await expect(pushService.registerDevice(token, 'test-user')).rejects.toThrow();
    });

    it('should handle device info retrieval errors', async () => {
      mockDevice.getInfo.mockRejectedValue(new Error('Device info error'));

      const token: PushNotificationToken = {
        value: 'test-token-device-error',
        platform: 'ios',
      };

      // Should still register with fallback device info
      await pushService.registerDevice(token, 'test-user');
      
      expect(mockSupabase.from).toHaveBeenCalled();
    });

    it('should handle device ID retrieval errors', async () => {
      mockDevice.getId.mockRejectedValue(new Error('Device ID error'));

      const token: PushNotificationToken = {
        value: 'test-token-id-error',
        platform: 'ios',
      };

      // Should still register with generated device ID
      await pushService.registerDevice(token, 'test-user');
      
      expect(mockSupabase.from).toHaveBeenCalled();
    });
  });

  describe('Notification Event Handlers', () => {
    it('should handle notification received event', async () => {
      const receivedNotifications: any[] = [];
      let receivedCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'pushNotificationReceived') {
          receivedCallback = callback;
        }
        return { remove: vi.fn() };
      });

      pushService.onNotificationReceived((notification) => {
        receivedNotifications.push(notification);
      });

      await pushService.initialize();

      // Simulate notification received
      const mockNotification = {
        title: 'Test Notification',
        body: 'Test Body',
        data: { key: 'value' },
        id: 'test-id',
      };

      if (receivedCallback) {
        receivedCallback(mockNotification);
      }

      expect(receivedNotifications).toHaveLength(1);
      expect(receivedNotifications[0].title).toBe('Test Notification');
    });

    it('should handle notification tapped event with deep link', async () => {
      const tappedNotifications: any[] = [];
      let tappedCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'pushNotificationActionPerformed') {
          tappedCallback = callback;
        }
        return { remove: vi.fn() };
      });

      pushService.onNotificationTapped((notification) => {
        tappedNotifications.push(notification);
      });

      await pushService.initialize();

      // Simulate notification tapped
      const mockActionPerformed = {
        actionId: 'tap',
        notification: {
          title: 'Tapped Notification',
          body: 'Tapped Body',
          data: { deepLink: 'mozcodes://product/123' },
          id: 'tapped-id',
        },
      };

      if (tappedCallback) {
        tappedCallback(mockActionPerformed);
      }

      expect(tappedNotifications).toHaveLength(1);
      expect(tappedNotifications[0].data?.deepLink).toBe('mozcodes://product/123');
    });

    it('should handle registration success event', async () => {
      let registrationCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'registration') {
          registrationCallback = callback;
        }
        return { remove: vi.fn() };
      });

      await pushService.initialize();

      // Simulate successful registration
      if (registrationCallback) {
        registrationCallback({ value: 'new-token-123' });
      }

      expect(pushService.getCurrentToken()).toEqual({
        value: 'new-token-123',
        platform: 'ios',
      });
    });

    it('should handle registration error event', async () => {
      let registrationErrorCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'registrationError') {
          registrationErrorCallback = callback;
        }
        return { remove: vi.fn() };
      });

      await pushService.initialize();

      // Simulate registration error
      if (registrationErrorCallback) {
        registrationErrorCallback({ message: 'Registration failed' });
      }

      // Should not have a token after error
      expect(pushService.getCurrentToken()).toBeNull();
    });
  });

  describe('Delivered Notifications Management', () => {
    it('should get delivered notifications', async () => {
      mockPushNotifications.getDeliveredNotifications.mockResolvedValue({
        notifications: [
          {
            title: 'Delivered 1',
            body: 'Body 1',
            id: 'delivered-1',
            data: { key: 'value1' },
          },
          {
            title: 'Delivered 2',
            body: 'Body 2',
            id: 'delivered-2',
            data: { key: 'value2' },
          },
        ],
      });

      const notifications = await pushService.getDeliveredNotifications();
      
      expect(notifications).toHaveLength(2);
      expect(notifications[0].title).toBe('Delivered 1');
      expect(notifications[1].title).toBe('Delivered 2');
    });

    it('should handle get delivered notifications error', async () => {
      mockPushNotifications.getDeliveredNotifications.mockRejectedValue(
        new Error('Failed to get notifications')
      );

      const notifications = await pushService.getDeliveredNotifications();
      
      expect(notifications).toEqual([]);
    });

    it('should remove all delivered notifications', async () => {
      await pushService.removeAllDeliveredNotifications();
      
      expect(mockPushNotifications.removeAllDeliveredNotifications).toHaveBeenCalled();
    });

    it('should handle remove notifications error', async () => {
      mockPushNotifications.removeAllDeliveredNotifications.mockRejectedValue(
        new Error('Failed to remove notifications')
      );

      await expect(pushService.removeAllDeliveredNotifications()).rejects.toThrow();
    });

    it('should return empty array for delivered notifications on web', async () => {
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      mockGetPlatformInfo.mockReturnValue({
        isNative: false,
        isIOS: false,
        isAndroid: false,
        isWeb: true,
        platform: 'web',
      });

      const notifications = await pushService.getDeliveredNotifications();
      
      expect(notifications).toEqual([]);
      expect(mockPushNotifications.getDeliveredNotifications).not.toHaveBeenCalled();
    });
  });

  describe('Service Lifecycle', () => {
    it('should initialize only once', async () => {
      await pushService.initialize();
      await pushService.initialize(); // Second call
      
      // Should only call requestPermissions once
      expect(mockPushNotifications.requestPermissions).toHaveBeenCalledTimes(1);
    });

    it('should check if push notifications are supported', () => {
      expect(pushService.isSupported()).toBe(true);
      
      mockCapacitor.isNativePlatform.mockReturnValue(false);
      expect(pushService.isSupported()).toBe(false);
    });

    it('should cleanup properly', async () => {
      // Initialize first to have listeners
      await pushService.initialize();
      
      await pushService.cleanup();
      
      expect(mockPushNotifications.removeAllListeners).toHaveBeenCalled();
      expect(pushService.getCurrentToken()).toBeNull();
    });

    it('should handle cleanup errors gracefully', async () => {
      mockPushNotifications.removeAllListeners.mockRejectedValue(
        new Error('Cleanup failed')
      );

      await expect(pushService.cleanup()).resolves.not.toThrow();
    });
  });

  describe('Platform-Specific Behavior', () => {
    it('should handle Android platform correctly', async () => {
      mockGetPlatformInfo.mockReturnValue({
        isNative: true,
        isIOS: false,
        isAndroid: true,
        isWeb: false,
        platform: 'android',
      });

      let registrationCallback: any;
      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'registration') {
          registrationCallback = callback;
        }
        return { remove: vi.fn() };
      });

      await pushService.initialize();

      if (registrationCallback) {
        registrationCallback({ value: 'android-token' });
      }

      expect(pushService.getCurrentToken()).toEqual({
        value: 'android-token',
        platform: 'android',
      });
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
  });

  describe('Error Handling', () => {
    it('should handle initialization errors', async () => {
      mockPushNotifications.requestPermissions.mockRejectedValue(
        new Error('Initialization failed')
      );

      await expect(pushService.initialize()).rejects.toThrow('Initialization failed');
    });

    it('should handle callback errors without breaking service', async () => {
      let receivedCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'pushNotificationReceived') {
          receivedCallback = callback;
        }
        return { remove: vi.fn() };
      });

      // Register a callback that throws
      pushService.onNotificationReceived(() => {
        throw new Error('Callback error');
      });

      await pushService.initialize();

      // Should not throw when callback errors
      expect(() => {
        if (receivedCallback) {
          receivedCallback({
            title: 'Test',
            body: 'Test',
            id: 'test',
          });
        }
      }).not.toThrow();
    });

    it('should handle missing notification properties gracefully', async () => {
      let receivedCallback: any;

      mockPushNotifications.addListener.mockImplementation((event, callback) => {
        if (event === 'pushNotificationReceived') {
          receivedCallback = callback;
        }
        return { remove: vi.fn() };
      });

      const receivedNotifications: any[] = [];
      pushService.onNotificationReceived((notification) => {
        receivedNotifications.push(notification);
      });

      await pushService.initialize();

      // Simulate notification with missing properties
      if (receivedCallback) {
        receivedCallback({
          // Missing title and body
          id: 'incomplete',
        });
      }

      expect(receivedNotifications).toHaveLength(1);
      expect(receivedNotifications[0].title).toBe('');
      expect(receivedNotifications[0].body).toBe('');
    });
  });
});