import { App } from '@capacitor/app';
import { isRunningInApp, getCurrentPlatform } from '../utils/platform';

/**
 * App version information
 */
export interface AppVersion {
  current: string;
  latest: string;
  updateAvailable: boolean;
  forceUpdate: boolean;
  releaseNotes?: string;
  downloadUrl?: string;
}

/**
 * Version comparison result
 */
export enum VersionComparison {
  GREATER = 1,
  EQUAL = 0,
  LESS = -1,
}

/**
 * Update check configuration
 */
export interface UpdateCheckConfig {
  apiEndpoint?: string;
  checkInterval?: number; // in milliseconds
  forceUpdateThreshold?: string; // minimum version that requires force update
}

/**
 * Compare two semantic version strings
 * @param version1 First version string (e.g., "1.2.3")
 * @param version2 Second version string (e.g., "1.3.0")
 * @returns VersionComparison result
 */
export function compareVersions(version1: string, version2: string): VersionComparison {
  // Remove 'v' prefix if present
  const v1 = version1.replace(/^v/, '');
  const v2 = version2.replace(/^v/, '');

  // Split versions into parts
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);

  // Pad arrays to same length
  const maxLength = Math.max(parts1.length, parts2.length);
  while (parts1.length < maxLength) parts1.push(0);
  while (parts2.length < maxLength) parts2.push(0);

  // Compare each part
  for (let i = 0; i < maxLength; i++) {
    if (parts1[i] > parts2[i]) return VersionComparison.GREATER;
    if (parts1[i] < parts2[i]) return VersionComparison.LESS;
  }

  return VersionComparison.EQUAL;
}

/**
 * Check if an update is required based on minimum version
 * @param currentVersion Current app version
 * @param minimumVersion Minimum required version
 * @returns true if update is required
 */
export function isUpdateRequired(currentVersion: string, minimumVersion: string): boolean {
  return compareVersions(currentVersion, minimumVersion) === VersionComparison.LESS;
}

/**
 * Get current app version
 * @returns Current app version string
 */
export async function getCurrentVersion(): Promise<string> {
  if (!isRunningInApp()) {
    // For web, return version from package.json or environment variable
    return import.meta.env.VITE_APP_VERSION || '1.0.0';
  }

  try {
    const info = await App.getInfo();
    return info.version;
  } catch (error) {
    console.error('Error getting app version:', error);
    return '1.0.0';
  }
}

/**
 * Check for app updates
 * @param config Update check configuration
 * @returns AppVersion information
 */
export async function checkForUpdates(config?: UpdateCheckConfig): Promise<AppVersion> {
  const currentVersion = await getCurrentVersion();

  try {
    // Default API endpoint - should be configured based on your backend
    const apiEndpoint = config?.apiEndpoint || '/api/app-version';

    // Fetch latest version info from backend
    const response = await fetch(apiEndpoint);
    
    if (!response.ok) {
      throw new Error(`Failed to check for updates: ${response.statusText}`);
    }

    const data = await response.json();
    const latestVersion = data.version || data.latest || currentVersion;
    const minimumVersion = data.minimumVersion || config?.forceUpdateThreshold || '0.0.0';

    const updateAvailable = compareVersions(latestVersion, currentVersion) === VersionComparison.GREATER;
    const forceUpdate = isUpdateRequired(currentVersion, minimumVersion);

    return {
      current: currentVersion,
      latest: latestVersion,
      updateAvailable,
      forceUpdate,
      releaseNotes: data.releaseNotes,
      downloadUrl: data.downloadUrl,
    };
  } catch (error) {
    console.error('Error checking for updates:', error);
    
    // Return current version info if check fails
    return {
      current: currentVersion,
      latest: currentVersion,
      updateAvailable: false,
      forceUpdate: false,
    };
  }
}

/**
 * Prompt user to update the app
 * @param version AppVersion information
 * @param onUpdate Callback when user chooses to update
 * @param onSkip Callback when user skips update (only if not forced)
 */
export function promptUpdate(
  version: AppVersion,
  onUpdate: () => void,
  onSkip?: () => void
): void {
  if (!version.updateAvailable) {
    return;
  }

  const message = version.forceUpdate
    ? `Uma atualização crítica está disponível. Você deve atualizar para continuar usando o aplicativo.\n\nVersão atual: ${version.current}\nNova versão: ${version.latest}`
    : `Uma nova versão está disponível!\n\nVersão atual: ${version.current}\nNova versão: ${version.latest}\n\n${version.releaseNotes || 'Confira as novidades!'}`;

  const title = version.forceUpdate ? 'Atualização Obrigatória' : 'Atualização Disponível';

  // For web, use native confirm dialog
  // For native apps, this should be replaced with a custom modal component
  if (version.forceUpdate) {
    alert(message);
    onUpdate();
  } else {
    const shouldUpdate = confirm(`${title}\n\n${message}\n\nDeseja atualizar agora?`);
    if (shouldUpdate) {
      onUpdate();
    } else if (onSkip) {
      onSkip();
    }
  }
}

/**
 * Apply app update
 * For native apps, this redirects to the app store
 * For web apps, this reloads the page to get the latest version
 * @param version AppVersion information
 */
export async function applyUpdate(version: AppVersion): Promise<void> {
  // If a download URL is provided, always use it (regardless of platform)
  if (version.downloadUrl) {
    window.open(version.downloadUrl, '_system');
    return;
  }

  if (!isRunningInApp()) {
    // For web, reload the page to get the latest version
    window.location.reload();
    return;
  }

  try {
    // For native apps, open the app store
    // Construct app store URLs based on platform
    const info = await App.getInfo();
    const platform = getCurrentPlatform();

    if (platform === 'ios') {
      // Open iOS App Store
      // Replace with your actual App Store ID
      const appStoreId = import.meta.env.VITE_IOS_APP_STORE_ID || 'YOUR_APP_STORE_ID';
      window.open(`https://apps.apple.com/app/id${appStoreId}`, '_system');
    } else if (platform === 'android') {
      // Open Google Play Store
      // Replace with your actual package name
      const packageName = import.meta.env.VITE_ANDROID_PACKAGE_NAME || info.id;
      window.open(`https://play.google.com/store/apps/details?id=${packageName}`, '_system');
    }
  } catch (error) {
    console.error('Error applying update:', error);
    throw error;
  }
}

/**
 * Set up automatic update checking
 * @param config Update check configuration
 * @param onUpdateAvailable Callback when update is available
 * @returns Cleanup function to stop checking
 */
export function setupAutoUpdateCheck(
  config: UpdateCheckConfig,
  onUpdateAvailable: (version: AppVersion) => void
): () => void {
  const checkInterval = config.checkInterval || 3600000; // Default: 1 hour

  const intervalId = setInterval(async () => {
    try {
      const version = await checkForUpdates(config);
      if (version.updateAvailable) {
        onUpdateAvailable(version);
      }
    } catch (error) {
      console.error('Error during automatic update check:', error);
      // Continue checking even if one check fails
    }
  }, checkInterval);

  // Return cleanup function
  return () => {
    clearInterval(intervalId);
  };
}

/**
 * Check if app version is compatible with API
 * @param apiVersion API version string
 * @param appVersion App version string (defaults to current version)
 * @returns true if compatible
 */
export async function isApiCompatible(apiVersion: string, appVersion?: string): Promise<boolean> {
  const currentVersion = appVersion || await getCurrentVersion();
  
  // Remove 'v' prefix if present
  const cleanApiVersion = apiVersion.replace(/^v/, '');
  const cleanAppVersion = currentVersion.replace(/^v/, '');
  
  // Extract major version numbers
  const appMajor = parseInt(cleanAppVersion.split('.')[0], 10);
  const apiMajor = parseInt(cleanApiVersion.split('.')[0], 10);

  // Compatible if major versions match
  // This is a simple compatibility check - adjust based on your versioning strategy
  return appMajor === apiMajor;
}

/**
 * App Update Manager
 */
export const AppUpdateManager = {
  getCurrentVersion,
  checkForUpdates,
  promptUpdate,
  applyUpdate,
  setupAutoUpdateCheck,
  compareVersions,
  isUpdateRequired,
  isApiCompatible,
};

export default AppUpdateManager;
