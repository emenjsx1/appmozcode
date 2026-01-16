import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { NativeBiometric, BiometryType } from 'capacitor-native-biometric';
import { Network } from '@capacitor/network';
import { isRunningInApp } from '../utils/platform';

/**
 * Camera options interface
 */
export interface CameraOptions {
  quality?: number; // 0-100
  allowEditing?: boolean;
  resultType?: 'uri' | 'base64' | 'dataUrl';
  source?: 'camera' | 'photos' | 'prompt';
  width?: number;
  height?: number;
  correctOrientation?: boolean;
  saveToGallery?: boolean;
}

/**
 * Biometric authentication options
 */
export interface BiometricOptions {
  reason: string;
  title?: string;
  subtitle?: string;
  description?: string;
  negativeButtonText?: string;
  maxAttempts?: number;
}

/**
 * Biometric availability result
 */
export interface BiometricAvailability {
  isAvailable: boolean;
  biometryType?: BiometryType;
  errorMessage?: string;
}

/**
 * Network status interface
 */
export interface NetworkStatus {
  connected: boolean;
  connectionType: string;
}

/**
 * Share options interface
 */
export interface ShareOptions {
  title?: string;
  text?: string;
  url?: string;
  dialogTitle?: string;
}

/**
 * Native features error codes
 */
export enum NativeFeatureError {
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  FEATURE_UNAVAILABLE = 'FEATURE_UNAVAILABLE',
  USER_CANCELLED = 'USER_CANCELLED',
  BIOMETRIC_FAILED = 'BIOMETRIC_FAILED',
  BIOMETRIC_LOCKED_OUT = 'BIOMETRIC_LOCKED_OUT',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

/**
 * Custom error class for native features
 */
export class NativeFeatureException extends Error {
  constructor(
    public code: NativeFeatureError,
    message: string,
    public originalError?: any
  ) {
    super(message);
    this.name = 'NativeFeatureException';
  }
}

/**
 * Take a picture using the device camera or select from photo library
 * @param options Camera options
 * @returns Photo URI or base64 string
 */
export async function takePicture(options: CameraOptions = {}): Promise<string> {
  if (!isRunningInApp()) {
    throw new NativeFeatureException(
      NativeFeatureError.FEATURE_UNAVAILABLE,
      'Camera is only available on native platforms'
    );
  }

  try {
    // Check camera permissions
    const permissions = await Camera.checkPermissions();
    
    if (permissions.camera === 'denied' || permissions.photos === 'denied') {
      // Request permissions if not granted
      const requestResult = await Camera.requestPermissions();
      
      if (requestResult.camera === 'denied' || requestResult.photos === 'denied') {
        throw new NativeFeatureException(
          NativeFeatureError.PERMISSION_DENIED,
          'Camera or photo library permission denied'
        );
      }
    }

    // Map result type
    let resultType: CameraResultType;
    switch (options.resultType) {
      case 'base64':
        resultType = CameraResultType.Base64;
        break;
      case 'dataUrl':
        resultType = CameraResultType.DataUrl;
        break;
      case 'uri':
      default:
        resultType = CameraResultType.Uri;
        break;
    }

    // Map source
    let source: CameraSource;
    switch (options.source) {
      case 'camera':
        source = CameraSource.Camera;
        break;
      case 'photos':
        source = CameraSource.Photos;
        break;
      case 'prompt':
      default:
        source = CameraSource.Prompt;
        break;
    }

    // Take or select photo
    const photo: Photo = await Camera.getPhoto({
      quality: options.quality ?? 90,
      allowEditing: options.allowEditing ?? false,
      resultType,
      source,
      width: options.width,
      height: options.height,
      correctOrientation: options.correctOrientation ?? true,
      saveToGallery: options.saveToGallery ?? false,
    });

    // Return the appropriate result based on result type
    if (options.resultType === 'base64' && photo.base64String) {
      return photo.base64String;
    } else if (options.resultType === 'dataUrl' && photo.dataUrl) {
      return photo.dataUrl;
    } else if (photo.webPath) {
      return photo.webPath;
    } else {
      throw new NativeFeatureException(
        NativeFeatureError.UNKNOWN_ERROR,
        'Failed to get photo result'
      );
    }
  } catch (error: any) {
    // Handle user cancellation
    if (error.message?.includes('cancel') || error.message?.includes('Cancel')) {
      throw new NativeFeatureException(
        NativeFeatureError.USER_CANCELLED,
        'User cancelled photo selection',
        error
      );
    }

    // Handle permission errors
    if (error.message?.includes('permission') || error.message?.includes('Permission')) {
      throw new NativeFeatureException(
        NativeFeatureError.PERMISSION_DENIED,
        'Camera permission denied',
        error
      );
    }

    // Re-throw if already a NativeFeatureException
    if (error instanceof NativeFeatureException) {
      throw error;
    }

    // Unknown error
    throw new NativeFeatureException(
      NativeFeatureError.UNKNOWN_ERROR,
      `Failed to take picture: ${error.message}`,
      error
    );
  }
}

/**
 * Check if biometric authentication is available
 * @returns Biometric availability information
 */
export async function checkBiometricAvailability(): Promise<BiometricAvailability> {
  if (!isRunningInApp()) {
    return {
      isAvailable: false,
      errorMessage: 'Biometric authentication is only available on native platforms',
    };
  }

  try {
    const result = await NativeBiometric.isAvailable();
    
    return {
      isAvailable: result.isAvailable,
      biometryType: result.biometryType,
    };
  } catch (error: any) {
    return {
      isAvailable: false,
      errorMessage: error.message || 'Failed to check biometric availability',
    };
  }
}

/**
 * Authenticate user with biometrics (fingerprint, face recognition)
 * @param options Biometric authentication options
 * @returns true if authentication successful, false otherwise
 */
export async function authenticateWithBiometrics(
  options: BiometricOptions
): Promise<boolean> {
  if (!isRunningInApp()) {
    throw new NativeFeatureException(
      NativeFeatureError.FEATURE_UNAVAILABLE,
      'Biometric authentication is only available on native platforms'
    );
  }

  try {
    // Check if biometrics are available
    const availability = await checkBiometricAvailability();
    
    if (!availability.isAvailable) {
      throw new NativeFeatureException(
        NativeFeatureError.FEATURE_UNAVAILABLE,
        availability.errorMessage || 'Biometric authentication not available'
      );
    }

    // Perform biometric verification
    await NativeBiometric.verifyIdentity({
      reason: options.reason,
      title: options.title,
      subtitle: options.subtitle,
      description: options.description,
      negativeButtonText: options.negativeButtonText || 'Cancel',
      maxAttempts: options.maxAttempts,
    });

    return true;
  } catch (error: any) {
    // Handle user cancellation
    if (error.code === 10 || error.message?.includes('cancel') || error.message?.includes('Cancel')) {
      throw new NativeFeatureException(
        NativeFeatureError.USER_CANCELLED,
        'User cancelled biometric authentication',
        error
      );
    }

    // Handle authentication failure
    if (error.code === 11 || error.message?.includes('failed') || error.message?.includes('Failed')) {
      throw new NativeFeatureException(
        NativeFeatureError.BIOMETRIC_FAILED,
        'Biometric authentication failed',
        error
      );
    }

    // Handle lockout
    if (error.code === 7 || error.message?.includes('lockout') || error.message?.includes('Lockout')) {
      throw new NativeFeatureException(
        NativeFeatureError.BIOMETRIC_LOCKED_OUT,
        'Biometric authentication locked out due to too many attempts',
        error
      );
    }

    // Re-throw if already a NativeFeatureException
    if (error instanceof NativeFeatureException) {
      throw error;
    }

    // Unknown error
    throw new NativeFeatureException(
      NativeFeatureError.UNKNOWN_ERROR,
      `Biometric authentication error: ${error.message}`,
      error
    );
  }
}

/**
 * Share content using native share functionality
 * @param options Share options
 */
export async function share(options: ShareOptions): Promise<void> {
  if (!isRunningInApp()) {
    // Fallback to Web Share API if available
    if (navigator.share) {
      try {
        await navigator.share({
          title: options.title,
          text: options.text,
          url: options.url,
        });
        return;
      } catch (error: any) {
        if (error.name === 'AbortError') {
          throw new NativeFeatureException(
            NativeFeatureError.USER_CANCELLED,
            'User cancelled share',
            error
          );
        }
        throw new NativeFeatureException(
          NativeFeatureError.UNKNOWN_ERROR,
          `Share failed: ${error.message}`,
          error
        );
      }
    } else {
      throw new NativeFeatureException(
        NativeFeatureError.FEATURE_UNAVAILABLE,
        'Share functionality not available'
      );
    }
  }

  try {
    await Share.share({
      title: options.title,
      text: options.text,
      url: options.url,
      dialogTitle: options.dialogTitle,
    });
  } catch (error: any) {
    // Handle user cancellation
    if (error.message?.includes('cancel') || error.message?.includes('Cancel')) {
      throw new NativeFeatureException(
        NativeFeatureError.USER_CANCELLED,
        'User cancelled share',
        error
      );
    }

    // Unknown error
    throw new NativeFeatureException(
      NativeFeatureError.UNKNOWN_ERROR,
      `Share failed: ${error.message}`,
      error
    );
  }
}

/**
 * Trigger haptic feedback (vibration)
 * @param duration Duration in milliseconds (for custom vibration) or impact style
 */
export async function vibrate(
  style: 'light' | 'medium' | 'heavy' | number = 'medium'
): Promise<void> {
  if (!isRunningInApp()) {
    // Fallback to web vibration API
    if (navigator.vibrate) {
      const duration = typeof style === 'number' ? style : 50;
      navigator.vibrate(duration);
      return;
    }
    // Silently fail on web if vibration not supported
    return;
  }

  try {
    if (typeof style === 'number') {
      // Custom duration vibration
      await Haptics.vibrate({ duration: style });
    } else {
      // Impact style vibration
      let impactStyle: ImpactStyle;
      switch (style) {
        case 'light':
          impactStyle = ImpactStyle.Light;
          break;
        case 'heavy':
          impactStyle = ImpactStyle.Heavy;
          break;
        case 'medium':
        default:
          impactStyle = ImpactStyle.Medium;
          break;
      }
      await Haptics.impact({ style: impactStyle });
    }
  } catch (error: any) {
    // Silently fail for haptics - not critical
    console.warn('Haptic feedback failed:', error);
  }
}

/**
 * Get current network status
 * @returns Network status information
 */
export async function getNetworkStatus(): Promise<NetworkStatus> {
  try {
    const status = await Network.getStatus();
    
    return {
      connected: status.connected,
      connectionType: status.connectionType,
    };
  } catch (error: any) {
    throw new NativeFeatureException(
      NativeFeatureError.NETWORK_ERROR,
      `Failed to get network status: ${error.message}`,
      error
    );
  }
}

/**
 * Add network status change listener
 * @param callback Callback function to handle network status changes
 * @returns Cleanup function to remove the listener
 */
export function addNetworkListener(
  callback: (status: NetworkStatus) => void
): () => void {
  const listener = Network.addListener('networkStatusChange', (status) => {
    callback({
      connected: status.connected,
      connectionType: status.connectionType,
    });
  });

  // Return cleanup function
  return () => {
    listener.remove();
  };
}

/**
 * Request camera permissions
 * @returns true if permission granted, false otherwise
 */
export async function requestCameraPermission(): Promise<boolean> {
  if (!isRunningInApp()) {
    return false;
  }

  try {
    // First check if permission is already granted
    const checkResult = await Camera.checkPermissions();
    if (checkResult.camera === 'granted' && checkResult.photos === 'granted') {
      return true;
    }

    // Only request if not already granted
    const result = await Camera.requestPermissions();
    return result.camera === 'granted' && result.photos === 'granted';
  } catch (error) {
    return false;
  }
}

/**
 * Check camera permissions
 * @returns true if permission granted, false otherwise
 */
export async function checkCameraPermission(): Promise<boolean> {
  if (!isRunningInApp()) {
    return false;
  }

  try {
    const result = await Camera.checkPermissions();
    return result.camera === 'granted' && result.photos === 'granted';
  } catch (error) {
    return false;
  }
}

/**
 * Native features service object
 */
export const NativeFeatures = {
  takePicture,
  checkBiometricAvailability,
  authenticateWithBiometrics,
  share,
  vibrate,
  getNetworkStatus,
  addNetworkListener,
  requestCameraPermission,
  checkCameraPermission,
};

export default NativeFeatures;
