import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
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
  NativeFeatureError,
  NativeFeatureException,
} from '../services/nativeFeatures';

// Feature: mobile-app-deployment, Property 8: Native Feature Access
// Validates: Requirements 6.1, 6.2, 6.5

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

describe('Native Feature Access Property Tests', () => {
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

  describe('Property 8: Native Feature Access', () => {
    describe('Camera Feature Access', () => {
      it('should successfully access camera when permissions are granted', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              quality: fc.integer({ min: 0, max: 100 }),
              allowEditing: fc.boolean(),
              resultType: fc.constantFrom('uri', 'base64', 'dataUrl'),
              source: fc.constantFrom('camera', 'photos', 'prompt'),
            }),
            async (options) => {
              // Mock granted permissions
              vi.mocked(Camera.checkPermissions).mockResolvedValue({
                camera: 'granted' as any,
                photos: 'granted' as any,
              });

              // Mock successful photo capture
              const mockPhotoResult = {
                webPath: 'file:///path/to/photo.jpg',
                base64String: 'base64data',
                dataUrl: 'data:image/jpeg;base64,data',
                format: 'jpeg',
              };

              vi.mocked(Camera.getPhoto).mockResolvedValue(mockPhotoResult as any);

              // Take picture
              const result = await takePicture(options);

              // Should return a valid result
              expect(result).toBeDefined();
              expect(typeof result).toBe('string');
              expect(result.length).toBeGreaterThan(0);

              return true;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw PERMISSION_DENIED when camera permission is denied', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.constantFrom('camera', 'photos', 'prompt'),
            async (source) => {
              // Mock denied permissions
              vi.mocked(Camera.checkPermissions).mockResolvedValue({
                camera: 'denied' as any,
                photos: 'denied' as any,
              });

              vi.mocked(Camera.requestPermissions).mockResolvedValue({
                camera: 'denied' as any,
                photos: 'denied' as any,
              });

              // Attempt to take picture
              try {
                await takePicture({ source });
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.PERMISSION_DENIED
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw FEATURE_UNAVAILABLE on web platform', async () => {
        vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
        vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

        await fc.assert(
          fc.asyncProperty(
            fc.record({
              quality: fc.integer({ min: 0, max: 100 }),
              source: fc.constantFrom('camera', 'photos', 'prompt'),
            }),
            async (options) => {
              try {
                await takePicture(options);
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.FEATURE_UNAVAILABLE
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });
    });

    describe('Biometric Authentication Feature Access', () => {
      it('should successfully authenticate when biometrics are available and user authenticates', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              reason: fc.string({ minLength: 1, maxLength: 100 }),
              title: fc.option(fc.string({ minLength: 1, maxLength: 50 })),
            }),
            async (options) => {
              // Mock biometric availability
              vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
                isAvailable: true,
                biometryType: 1, // TOUCH_ID
              } as any);

              // Mock successful authentication
              vi.mocked(NativeBiometric.verifyIdentity).mockResolvedValue(undefined as any);

              // Authenticate
              const result = await authenticateWithBiometrics({
                reason: options.reason,
                title: options.title ?? undefined,
              });

              // Should return true on success
              return result === true;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw FEATURE_UNAVAILABLE when biometrics are not available', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 100 }),
            async (reason) => {
              // Mock biometric unavailability
              vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
                isAvailable: false,
              } as any);

              try {
                await authenticateWithBiometrics({ reason });
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.FEATURE_UNAVAILABLE
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw USER_CANCELLED when user cancels authentication', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 100 }),
            async (reason) => {
              // Mock biometric availability
              vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
                isAvailable: true,
                biometryType: 1,
              } as any);

              // Mock user cancellation
              vi.mocked(NativeBiometric.verifyIdentity).mockRejectedValue({
                code: 10,
                message: 'User cancelled',
              });

              try {
                await authenticateWithBiometrics({ reason });
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.USER_CANCELLED
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw BIOMETRIC_FAILED when authentication fails', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 1, maxLength: 100 }),
            async (reason) => {
              // Mock biometric availability
              vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
                isAvailable: true,
                biometryType: 1,
              } as any);

              // Mock authentication failure
              vi.mocked(NativeBiometric.verifyIdentity).mockRejectedValue({
                code: 11,
                message: 'Authentication failed',
              });

              try {
                await authenticateWithBiometrics({ reason });
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.BIOMETRIC_FAILED
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });
    });

    describe('Share Feature Access', () => {
      it('should successfully share content on native platforms', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              title: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
              text: fc.option(fc.string({ minLength: 1, maxLength: 500 })),
              url: fc.option(fc.webUrl()),
            }),
            async (options) => {
              // Mock successful share
              vi.mocked(Share.share).mockResolvedValue(undefined as any);

              // Share content
              await share({
                title: options.title ?? undefined,
                text: options.text ?? undefined,
                url: options.url ?? undefined,
              });

              // Should complete without error
              expect(Share.share).toHaveBeenCalled();
              return true;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should throw USER_CANCELLED when user cancels share', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              text: fc.string({ minLength: 1, maxLength: 100 }),
            }),
            async (options) => {
              // Mock user cancellation
              vi.mocked(Share.share).mockRejectedValue({
                message: 'User cancelled share',
              });

              try {
                await share({ text: options.text });
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.USER_CANCELLED
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should use Web Share API fallback on web platform when available', async () => {
        vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
        vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

        // Mock Web Share API
        const mockShare = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'share', {
          value: mockShare,
          writable: true,
          configurable: true,
        });

        await fc.assert(
          fc.asyncProperty(
            fc.record({
              title: fc.string({ minLength: 1, maxLength: 50 }),
              text: fc.string({ minLength: 1, maxLength: 100 }),
            }),
            async (options) => {
              await share(options);

              // Should use Web Share API
              expect(mockShare).toHaveBeenCalledWith(
                expect.objectContaining({
                  title: options.title,
                  text: options.text,
                })
              );
              return true;
            }
          ),
          { numRuns: 100 }
        );

        // Cleanup
        delete (navigator as any).share;
      });
    });

    describe('Haptic Feedback Feature Access', () => {
      it('should successfully trigger haptic feedback on native platforms', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.constantFrom('light', 'medium', 'heavy'),
            async (style) => {
              // Mock successful haptic feedback
              vi.mocked(Haptics.impact).mockResolvedValue(undefined as any);

              // Trigger haptic feedback
              await vibrate(style);

              // Should complete without error
              expect(Haptics.impact).toHaveBeenCalled();
              return true;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should support custom duration vibration', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.integer({ min: 10, max: 1000 }),
            async (duration) => {
              // Mock successful vibration
              vi.mocked(Haptics.vibrate).mockResolvedValue(undefined as any);

              // Trigger vibration with custom duration
              await vibrate(duration);

              // Should complete without error
              expect(Haptics.vibrate).toHaveBeenCalledWith({ duration });
              return true;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should gracefully handle haptic errors without throwing', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.constantFrom('light', 'medium', 'heavy'),
            async (style) => {
              // Mock haptic error
              vi.mocked(Haptics.impact).mockRejectedValue(new Error('Haptic not supported'));

              // Should not throw - haptics are non-critical
              await vibrate(style);

              return true; // Should complete without throwing
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should use Web Vibration API fallback on web platform when available', async () => {
        vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
        vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

        // Mock Web Vibration API
        const mockVibrate = vi.fn().mockReturnValue(true);
        Object.defineProperty(navigator, 'vibrate', {
          value: mockVibrate,
          writable: true,
          configurable: true,
        });

        await fc.assert(
          fc.asyncProperty(
            fc.integer({ min: 10, max: 1000 }),
            async (duration) => {
              await vibrate(duration);

              // Should use Web Vibration API
              expect(mockVibrate).toHaveBeenCalledWith(duration);
              return true;
            }
          ),
          { numRuns: 100 }
        );

        // Cleanup
        delete (navigator as any).vibrate;
      });
    });

    describe('Cross-Feature Consistency', () => {
      it('should maintain consistent error handling across all features', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.constantFrom('camera', 'biometric', 'share'),
            async (feature) => {
              // Set to web platform (features unavailable)
              vi.mocked(Capacitor.getPlatform).mockReturnValue('web');
              vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

              let threwCorrectError = false;

              try {
                switch (feature) {
                  case 'camera':
                    await takePicture();
                    break;
                  case 'biometric':
                    await authenticateWithBiometrics({ reason: 'Test' });
                    break;
                  case 'share':
                    // Share might work on web with Web Share API
                    // So we'll skip this check
                    return true;
                }
              } catch (error) {
                threwCorrectError =
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.FEATURE_UNAVAILABLE;
              }

              return threwCorrectError;
            }
          ),
          { numRuns: 100 }
        );
      });

      it('should handle permission-based features consistently', async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.constantFrom('camera'),
            async (feature) => {
              // Mock denied permissions
              vi.mocked(Camera.checkPermissions).mockResolvedValue({
                camera: 'denied' as any,
                photos: 'denied' as any,
              });

              vi.mocked(Camera.requestPermissions).mockResolvedValue({
                camera: 'denied' as any,
                photos: 'denied' as any,
              });

              try {
                await takePicture();
                return false; // Should have thrown
              } catch (error) {
                return (
                  error instanceof NativeFeatureException &&
                  error.code === NativeFeatureError.PERMISSION_DENIED
                );
              }
            }
          ),
          { numRuns: 100 }
        );
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty share options gracefully', async () => {
      vi.mocked(Share.share).mockResolvedValue(undefined as any);

      await share({});

      expect(Share.share).toHaveBeenCalled();
    });

    it('should handle camera with minimal options', async () => {
      vi.mocked(Camera.checkPermissions).mockResolvedValue({
        camera: 'granted' as any,
        photos: 'granted' as any,
      });

      vi.mocked(Camera.getPhoto).mockResolvedValue({
        webPath: 'file:///photo.jpg',
        format: 'jpeg',
      } as any);

      const result = await takePicture();

      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });

    it('should handle biometric with minimal options', async () => {
      vi.mocked(NativeBiometric.isAvailable).mockResolvedValue({
        isAvailable: true,
        biometryType: 1,
      } as any);

      vi.mocked(NativeBiometric.verifyIdentity).mockResolvedValue(undefined as any);

      const result = await authenticateWithBiometrics({ reason: 'Test' });

      expect(result).toBe(true);
    });
  });
});
