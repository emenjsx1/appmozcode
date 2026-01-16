import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Camera } from '@capacitor/camera';
import { Haptics } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { NativeBiometric } from 'capacitor-native-biometric';
import { Capacitor } from '@capacitor/core';
import {
  takePicture,
  authenticateWithBiometrics,
  share,
  vibrate,
  checkCameraPermission,
  requestCameraPermission,
  checkBiometricAvailability,
  NativeFeatureError,
  NativeFeatureException,
} from '../services/nativeFeatures';

// Mock Capacitor
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: vi.fn(),
    isNativePlatform: vi.fn(),
  },
}));

// Mock Camera plugin
vi.mock('@capacitor/camera', () => ({
  Camera: {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getPhoto: vi.fn(),
  },
  CameraResultType: {
    Uri: 'uri',
    Base64: 'base64',
    DataUrl: 'dataUrl',
  },
  CameraSource: {
    Camera: 'camera',
    Photos: 'photos',
    Prompt: 'prompt',
  },
}));

// Mock Haptics plugin
vi.mock('@capacitor/haptics', () => ({
  Haptics: {
    impact: vi.fn(),
    vibrate: vi.fn(),
  },
  ImpactStyle: {
    Light: 'LIGHT',
    Medium: 'MEDIUM',
    Heavy: 'HEAVY',
  },
}));

// Mock Share plugin
vi.mock('@capacitor/share', () => ({
  Share: {
    share: vi.fn(),
  },
}));

// Mock NativeBiometric plugin
vi.mock('capacitor-native-biometric', () => ({
  NativeBiometric: {
    isAvailable: vi.fn(),
    verifyIdentity: vi.fn(),
  },
  BiometryType: {
    NONE: 0,
    TOUCH_ID: 1,
    FACE_ID: 2,
    FINGERPRINT: 3,
    FACE_AUTHENTICATION: 4,
    IRIS_AUTHENTICATION: 5,
  },
}));

describe('Native Features Unit Tests', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
    
    // Default to native platform
    vi.mocked(Capacitor.getPlatform).mockReturnValue('ios');
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Camera Permission and Photo Capture', () => {
    it('should check camera permissions successfully', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      const result = await checkCameraPermission();

      expect(result).toBe(true);
      expect(Camera.checkPermissions).toHaveBeenCalledTimes(1);
    });

    it('should return false when camera permission is denied', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      const result = await checkCameraPermission();

      expect(result).toBe(false);
    });

    it('should request camera permissions successfully', async () => {
      vi.mocked(Camera.requestPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      const result = await requestCameraPermission();

      expect(result).toBe(true);
      expect(Camera.requestPermissions).toHaveBeenCalledTimes(1);
    });

    it('should take photo with default options', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      vi.mocked(Camera.getPhoto).mockResolvedValue({
        webPath: 'file:///path/to/photo.jpg',
        format: 'jpeg',
      } as any);

      const result = await takePicture();

      expect(result).toBe('file:///path/to/photo.jpg');
      expect(Camera.getPhoto).toHaveBeenCalledWith(
        expect.objectContaining({
          quality: 90,
          allowEditing: false,
          correctOrientation: true,
          saveToGallery: false,
        })
      );
    });

    it('should take photo with custom options', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      vi.mocked(Camera.getPhoto).mockResolvedValue({
        base64String: 'base64data',
        format: 'jpeg',
      } as any);

      const result = await takePicture({
        quality: 80,
        allowEditing: true,
        resultType: 'base64',
        source: 'camera',
      });

      expect(result).toBe('base64data');
      expect(Camera.getPhoto).toHaveBeenCalledWith(
        expect.objectContaining({
          quality: 80,
          allowEditing: true,
        })
      );
    });

    it('should request permissions if denied before taking photo', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      vi.mocked(Camera.requestPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      vi.mocked(Camera.getPhoto).mockResolvedValue({
        webPath: 'file:///photo.jpg',
        format: 'jpeg',
      } as any);

      const result = await takePicture();

      expect(result).toBe('file:///photo.jpg');
      expect(Camera.requestPermissions).toHaveBeenCalled();
      expect(Camera.getPhoto).toHaveBeenCalled();
    });

    it('should throw PERMISSION_DENIED when user denies camera permission', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      vi.mocked(Camera.requestPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      await expect(takePicture()).rejects.toThrow(NativeFeatureException);
      await expect(takePicture()).rejects.toMatchObject({
        code: NativeFeatureError.PERMISSION_DENIED,
      });
    });

    it('should throw USER_CANCELLED when user cancels photo selection', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      vi.mocked(Camera.getPhoto).mockRejectedValue({
        message: 'User cancelled',
      });

      await expect(takePicture()).rejects.toThrow(NativeFeatureException);
      await expect(takePicture()).rejects.toMatchObject({
        code: NativeFeatureError.USER_CANCELLED,
      });
    });
  });

  describe('Biometric Authentication', () => {
    it('should check biometric availability successfully', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1, // TOUCH_ID
      } as any);

      const result = await checkBiometricAvailability();

      expect(result.isAvailable).toBe(true);
      expect(result.biometryType).toBe(1);
      expect(NativeBiometric.isAvailable).toHaveBeenCalledTimes(1);
    });

    it('should return unavailable when biometrics not supported', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: false,
      } as any);

      const result = await checkBiometricAvailability();

      expect(result.isAvailable).toBe(false);
    });

    it('should authenticate with biometrics successfully', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 2, // FACE_ID
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockResolvedValue(undefined as any);

      const result = await authenticateWithBiometrics({
        reason: 'Authenticate to access your account',
      });

      expect(result).toBe(true);
      expect(NativeBiometric.verifyIdentity).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: 'Authenticate to access your account',
        })
      );
    });

    it('should authenticate with custom options', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1,
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockResolvedValue(undefined as any);

      await authenticateWithBiometrics({
        reason: 'Login',
        title: 'Biometric Login',
        subtitle: 'Use your fingerprint',
        negativeButtonText: 'Use Password',
      });

      expect(NativeBiometric.verifyIdentity).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: 'Login',
          title: 'Biometric Login',
          subtitle: 'Use your fingerprint',
          negativeButtonText: 'Use Password',
        })
      );
    });

    it('should throw FEATURE_UNAVAILABLE when biometrics not available', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: false,
      } as any);

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toThrow(NativeFeatureException);

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toMatchObject({
        code: NativeFeatureError.FEATURE_UNAVAILABLE,
      });
    });

    it('should throw USER_CANCELLED when user cancels authentication', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1,
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockRejectedValue({
        code: 10,
        message: 'User cancelled',
      });

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toMatchObject({
        code: NativeFeatureError.USER_CANCELLED,
      });
    });

    it('should throw BIOMETRIC_FAILED when authentication fails', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1,
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockRejectedValue({
        code: 11,
        message: 'Authentication failed',
      });

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toMatchObject({
        code: NativeFeatureError.BIOMETRIC_FAILED,
      });
    });

    it('should throw BIOMETRIC_LOCKED_OUT when too many attempts', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1,
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockRejectedValue({
        code: 7,
        message: 'Too many attempts',
      });

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toMatchObject({
        code: NativeFeatureError.BIOMETRIC_LOCKED_OUT,
      });
    });
  });

  describe('Share Functionality', () => {
    it('should share content successfully', async () => {
      vi.mocked(Share.share).mockResolvedValue(undefined as any);

      await share({
        title: 'Check this out',
        text: 'Amazing product',
        url: 'https://example.com/product',
      });

      expect(Share.share).toHaveBeenCalledWith({
        title: 'Check this out',
        text: 'Amazing product',
        url: 'https://example.com/product',
        dialogTitle: undefined,
      });
    });

    it('should share with minimal options', async () => {
      vi.mocked(Share.share).mockResolvedValue(undefined as any);

      await share({ text: 'Hello world' });

      expect(Share.share).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Hello world',
        })
      );
    });

    it('should throw USER_CANCELLED when user cancels share', async () => {
      vi.mocked(Share.share).mockRejectedValue({
        message: 'User cancelled',
      });

      await expect(share({ text: 'Test' })).rejects.toMatchObject({
        code: NativeFeatureError.USER_CANCELLED,
      });
    });

    it('should use Web Share API on web platform', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const mockShare = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'share', {
        value: mockShare,
        writable: true,
        configurable: true,
      });

      await share({
        title: 'Test',
        text: 'Hello',
        url: 'https://example.com',
      });

      expect(mockShare).toHaveBeenCalledWith({
        title: 'Test',
        text: 'Hello',
        url: 'https://example.com',
      });

      // Cleanup
      delete (navigator as any).share;
    });

    it('should throw FEATURE_UNAVAILABLE on web without Web Share API', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      // Ensure Web Share API is not available
      delete (navigator as any).share;

      await expect(share({ text: 'Test' })).rejects.toMatchObject({
        code: NativeFeatureError.FEATURE_UNAVAILABLE,
      });
    });
  });

  describe('Haptic Feedback', () => {
    it('should trigger light haptic feedback', async () => {
      vi.mocked(Haptics.impact).mockResolvedValue(undefined as any);

      await vibrate('light');

      expect(Haptics.impact).toHaveBeenCalledWith({
        style: 'LIGHT',
      });
    });

    it('should trigger medium haptic feedback', async () => {
      vi.mocked(Haptics.impact).mockResolvedValue(undefined as any);

      await vibrate('medium');

      expect(Haptics.impact).toHaveBeenCalledWith({
        style: 'MEDIUM',
      });
    });

    it('should trigger heavy haptic feedback', async () => {
      vi.mocked(Haptics.impact).mockResolvedValue(undefined as any);

      await vibrate('heavy');

      expect(Haptics.impact).toHaveBeenCalledWith({
        style: 'HEAVY',
      });
    });

    it('should trigger custom duration vibration', async () => {
      vi.mocked(Haptics.vibrate).mockResolvedValue(undefined as any);

      await vibrate(500);

      expect(Haptics.vibrate).toHaveBeenCalledWith({
        duration: 500,
      });
    });

    it('should not throw on haptic error', async () => {
      vi.mocked(Haptics.impact).mockRejectedValue(new Error('Haptic not supported'));

      // Should not throw
      await expect(vibrate('medium')).resolves.toBeUndefined();
    });

    it('should use Web Vibration API on web platform', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const mockVibrate = vi.fn().mockReturnValue(true);
      Object.defineProperty(navigator, 'vibrate', {
        value: mockVibrate,
        writable: true,
        configurable: true,
      });

      await vibrate(200);

      expect(mockVibrate).toHaveBeenCalledWith(200);

      // Cleanup
      delete (navigator as any).vibrate;
    });

    it('should silently fail on web without Vibration API', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      // Ensure Vibration API is not available
      delete (navigator as any).vibrate;

      // Should not throw
      await expect(vibrate(100)).resolves.toBeUndefined();
    });
  });

  describe('Permission Denied Handling', () => {
    it('should handle camera permission denied gracefully', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      vi.mocked(Camera.requestPermissions).mockResolvedValue({
        camera: 'denied' as any,
        photos: 'denied' as any,
      });

      await expect(takePicture()).rejects.toThrow(NativeFeatureException);
      await expect(takePicture()).rejects.toMatchObject({
        code: NativeFeatureError.PERMISSION_DENIED,
        message: expect.stringContaining('permission'),
      });
    });

    it('should handle biometric permission denied gracefully', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: false,
      } as any);

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toThrow(NativeFeatureException);

      await expect(
        authenticateWithBiometrics({ reason: 'Test' })
      ).rejects.toMatchObject({
        code: NativeFeatureError.FEATURE_UNAVAILABLE,
      });
    });

    it('should return false for camera permission check on web', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const result = await checkCameraPermission();

      expect(result).toBe(false);
      expect(Camera.checkPermissions).not.toHaveBeenCalled();
    });

    it('should return false for camera permission request on web', async () => {
      vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const result = await requestCameraPermission();

      expect(result).toBe(false);
      expect(Camera.requestPermissions).not.toHaveBeenCalled();
    });
  });
});
