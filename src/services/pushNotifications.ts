import { PushNotifications, Token, PushNotificationSchema, ActionPerformed } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { getPlatformInfo } from '../utils/platform';
import { supabase } from '../integrations/supabase/client';

/**
 * Push notification token interface
 */
export interface PushNotificationToken {
  value: string;
  platform: 'ios' | 'android';
}

/**
 * Notification payload interface
 */
export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  badge?: number;
  sound?: string;
  id?: string;
}

/**
 * Device registration interface for Supabase
 */
export interface DeviceRegistration {
  id?: string;
  user_id: string;
  device_id: string;
  platform: 'ios' | 'android';
  push_token: string;
  app_version: string;
  os_version: string;
  device_model: string;
  registered_at?: string;
  last_active_at?: string;
}

/**
 * Push notification service class
 */
export class PushNotificationService {
  private isInitialized = false;
  private currentToken: PushNotificationToken | null = null;
  private notificationReceivedCallbacks: Array<(notification: NotificationPayload) => void> = [];
  private notificationTappedCallbacks: Array<(notification: NotificationPayload) => void> = [];

  /**
   * Initialize push notification service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    const platformInfo = getPlatformInfo();
    
    // Only initialize on native platforms
    if (!platformInfo.isNative) {
      console.log('Push notifications not available on web platform');
      return;
    }

    try {
      // Request permission on initialization
      const permissionStatus = await PushNotifications.requestPermissions();
      
      if (permissionStatus.receive === 'granted') {
        // Register for push notifications
        await PushNotifications.register();
      } else {
        console.warn('Push notification permission not granted');
        return;
      }

      // Listen for registration success
      PushNotifications.addListener('registration', (token: Token) => {
        console.log('Push registration success, token: ', token.value);
        this.currentToken = {
          value: token.value,
          platform: platformInfo.platform as 'ios' | 'android',
        };
        
        // Auto-register device if user is logged in
        // Wrap in promise to handle any rejections
        this.autoRegisterDevice().catch(error => {
          console.error('Failed to auto-register device:', error);
        });
      });

      // Listen for registration errors
      PushNotifications.addListener('registrationError', (error: any) => {
        console.error('Error on registration: ', JSON.stringify(error));
      });

      // Listen for push notifications received
      PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
        console.log('Push notification received: ', notification);
        
        const payload: NotificationPayload = {
          title: notification.title || '',
          body: notification.body || '',
          data: notification.data,
          badge: notification.badge,
          sound: notification.sound,
          id: notification.id,
        };
        
        // Notify all registered callbacks
        this.notificationReceivedCallbacks.forEach(callback => {
          try {
            callback(payload);
          } catch (error) {
            console.error('Error in notification received callback:', error);
          }
        });
      });

      // Listen for push notification tapped
      PushNotifications.addListener('pushNotificationActionPerformed', (notification: ActionPerformed) => {
        console.log('Push notification action performed: ', notification);
        
        const payload: NotificationPayload = {
          title: notification.notification.title || '',
          body: notification.notification.body || '',
          data: notification.notification.data,
          badge: notification.notification.badge,
          sound: notification.notification.sound,
          id: notification.notification.id,
        };
        
        // Notify all registered callbacks
        this.notificationTappedCallbacks.forEach(callback => {
          try {
            callback(payload);
          } catch (error) {
            console.error('Error in notification tapped callback:', error);
          }
        });
      });

      this.isInitialized = true;
      console.log('Push notification service initialized successfully');
      
    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
      throw error;
    }
  }

  /**
   * Request push notification permission
   */
  async requestPermission(): Promise<boolean> {
    const platformInfo = getPlatformInfo();
    
    if (!platformInfo.isNative) {
      console.log('Push notifications not available on web platform');
      return false;
    }

    try {
      const permissionStatus = await PushNotifications.requestPermissions();
      const granted = permissionStatus.receive === 'granted';
      
      if (granted) {
        await PushNotifications.register();
      }
      
      return granted;
    } catch (error) {
      console.error('Error requesting push notification permission:', error);
      return false;
    }
  }

  /**
   * Register device with backend
   */
  async registerDevice(token: PushNotificationToken, userId?: string): Promise<void> {
    try {
      // Get current user if not provided
      if (!userId) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError) {
          console.error('Error getting user:', authError);
          throw new Error('Failed to get user for device registration');
        }
        
        if (!user) {
          console.warn('No user logged in, cannot register device');
          return;
        }
        userId = user.id;
      }

      // Get device information
      const deviceInfo = await this.getDeviceInfo();
      const deviceId = await this.getDeviceId();
      
      const deviceRegistration: Omit<DeviceRegistration, 'id'> = {
        user_id: userId,
        device_id: deviceId,
        platform: token.platform,
        push_token: token.value,
        app_version: deviceInfo.appVersion,
        os_version: deviceInfo.osVersion,
        device_model: deviceInfo.model,
        last_active_at: new Date().toISOString(),
      };

      // Upsert device registration (update if exists, insert if not)
      const { error } = await supabase
        .from('device_registrations')
        .upsert(deviceRegistration, {
          onConflict: 'user_id,device_id',
        });

      if (error) {
        console.error('Error registering device:', error);
        throw new Error(`Failed to register device: ${error.message}`);
      }

      console.log('Device registered successfully');
      
    } catch (error) {
      console.error('Failed to register device:', error);
      throw error;
    }
  }

  /**
   * Register callback for when notifications are received
   */
  onNotificationReceived(callback: (notification: NotificationPayload) => void): void {
    this.notificationReceivedCallbacks.push(callback);
  }

  /**
   * Register callback for when notifications are tapped
   */
  onNotificationTapped(callback: (notification: NotificationPayload) => void): void {
    this.notificationTappedCallbacks.push(callback);
  }

  /**
   * Get delivered notifications
   */
  async getDeliveredNotifications(): Promise<NotificationPayload[]> {
    const platformInfo = getPlatformInfo();
    
    if (!platformInfo.isNative) {
      return [];
    }

    try {
      const result = await PushNotifications.getDeliveredNotifications();
      
      return result.notifications.map(notification => ({
        title: notification.title || '',
        body: notification.body || '',
        data: notification.data,
        badge: notification.badge,
        sound: notification.sound,
        id: notification.id,
      }));
      
    } catch (error) {
      console.error('Error getting delivered notifications:', error);
      return [];
    }
  }

  /**
   * Remove all delivered notifications
   */
  async removeAllDeliveredNotifications(): Promise<void> {
    const platformInfo = getPlatformInfo();
    
    if (!platformInfo.isNative) {
      return;
    }

    try {
      await PushNotifications.removeAllDeliveredNotifications();
      console.log('All delivered notifications removed');
    } catch (error) {
      console.error('Error removing delivered notifications:', error);
      throw error;
    }
  }

  /**
   * Get current push token
   */
  getCurrentToken(): PushNotificationToken | null {
    return this.currentToken;
  }

  /**
   * Check if push notifications are supported
   */
  isSupported(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Auto-register device when token is received and user is logged in
   */
  private async autoRegisterDevice(): Promise<void> {
    if (!this.currentToken) {
      return;
    }

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        console.error('Error getting user for auto-registration:', authError);
        return;
      }
      
      if (user) {
        await this.registerDevice(this.currentToken, user.id);
      }
    } catch (error) {
      console.error('Error auto-registering device:', error);
      // Don't rethrow - this is a background operation
    }
  }

  /**
   * Get device information
   */
  private async getDeviceInfo(): Promise<{
    model: string;
    osVersion: string;
    appVersion: string;
  }> {
    try {
      const { Device } = await import('@capacitor/device');
      const info = await Device.getInfo();
      
      return {
        model: info.model,
        osVersion: info.osVersion,
        appVersion: '1.0.0', // This should come from your app config
      };
    } catch (error) {
      console.warn('Failed to get device info:', error);
      return {
        model: 'Unknown',
        osVersion: 'Unknown',
        appVersion: '1.0.0',
      };
    }
  }

  /**
   * Get unique device identifier
   */
  private async getDeviceId(): Promise<string> {
    try {
      const { Device } = await import('@capacitor/device');
      const info = await Device.getId();
      return info.identifier;
    } catch (error) {
      console.warn('Failed to get device ID:', error);
      // Fallback to a generated ID based on platform and timestamp
      const platformInfo = getPlatformInfo();
      return `${platformInfo.platform}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
  }

  /**
   * Cleanup service
   */
  async cleanup(): Promise<void> {
    try {
      // Remove all listeners
      await PushNotifications.removeAllListeners();
      
      // Clear callbacks
      this.notificationReceivedCallbacks = [];
      this.notificationTappedCallbacks = [];
      
      // Reset state
      this.isInitialized = false;
      this.currentToken = null;
      
      console.log('Push notification service cleaned up');
    } catch (error) {
      console.error('Error cleaning up push notification service:', error);
    }
  }
}

// Export singleton instance
export const pushNotificationService = new PushNotificationService();