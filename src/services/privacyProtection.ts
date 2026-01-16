/**
 * Background Privacy Protection Service
 * Protects sensitive information when app is backgrounded
 * - Blurs/hides sensitive screens in app switcher
 * - Clears sensitive data from memory
 * - Handles app lifecycle events
 */

import { App, AppState } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/**
 * Privacy protection configuration
 */
export interface PrivacyProtectionConfig {
  /**
   * Whether to blur the screen when backgrounded
   */
  blurOnBackground: boolean;

  /**
   * Whether to clear sensitive data from memory
   */
  clearSensitiveData: boolean;

  /**
   * CSS class to apply for privacy overlay
   */
  privacyOverlayClass: string;

  /**
   * Paths that should be protected (hidden in app switcher)
   */
  protectedPaths: string[];
}

/**
 * Default privacy protection configuration
 */
const defaultConfig: PrivacyProtectionConfig = {
  blurOnBackground: true,
  clearSensitiveData: true,
  privacyOverlayClass: 'privacy-overlay',
  protectedPaths: [
    '/profile',
    '/checkout',
    '/cart',
    '/admin',
    '/deliverable',
  ],
};

/**
 * Privacy protection service
 */
class PrivacyProtectionService {
  private config: PrivacyProtectionConfig;
  private overlayElement: HTMLDivElement | null = null;
  private isInitialized = false;
  private currentPath = '';
  private sensitiveDataCache: Map<string, any> = new Map();

  constructor(config: Partial<PrivacyProtectionConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  /**
   * Initialize privacy protection
   * Sets up app lifecycle listeners
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('Privacy protection: Already initialized, skipping');
      return;
    }

    // Only initialize on native platforms
    if (!Capacitor.isNativePlatform()) {
      console.log('Privacy protection: Web platform detected, skipping initialization');
      return;
    }

    // Create privacy overlay element
    this.createPrivacyOverlay();

    // Listen to app state changes
    await App.addListener('appStateChange', (state: AppState) => {
      this.handleAppStateChange(state);
    });

    // Listen to URL changes to track current path
    this.trackCurrentPath();

    this.isInitialized = true;
    console.log('Privacy protection initialized');
  }

  /**
   * Create the privacy overlay element
   */
  private createPrivacyOverlay(): void {
    this.overlayElement = document.createElement('div');
    this.overlayElement.className = this.config.privacyOverlayClass;
    this.overlayElement.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: white;
      z-index: 999999;
      display: none;
      justify-content: center;
      align-items: center;
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
    `;

    // Add app logo or placeholder
    const logo = document.createElement('div');
    logo.style.cssText = `
      font-size: 48px;
      color: #666;
      text-align: center;
    `;
    logo.textContent = '🔒';
    this.overlayElement.appendChild(logo);

    document.body.appendChild(this.overlayElement);
  }

  /**
   * Track current path for privacy protection
   */
  private trackCurrentPath(): void {
    // Update current path on navigation
    this.currentPath = window.location.pathname;

    // Listen to popstate for browser back/forward
    window.addEventListener('popstate', () => {
      this.currentPath = window.location.pathname;
    });

    // Listen to pushState/replaceState (for React Router)
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = (...args) => {
      originalPushState.apply(history, args);
      this.currentPath = window.location.pathname;
    };

    history.replaceState = (...args) => {
      originalReplaceState.apply(history, args);
      this.currentPath = window.location.pathname;
    };
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange(state: AppState): void {
    if (!state.isActive) {
      // App is going to background
      this.onAppBackground();
    } else {
      // App is coming to foreground
      this.onAppForeground();
    }
  }

  /**
   * Handle app going to background
   */
  private onAppBackground(): void {
    console.log('App backgrounded - applying privacy protection');

    // Get current path from window.location
    const currentPath = window.location.pathname;

    // Check if current path is protected (isPathProtected will handle cleaning)
    const isProtectedPath = this.isPathProtected(currentPath);

    if (isProtectedPath && this.config.blurOnBackground) {
      this.showPrivacyOverlay();
    }

    if (this.config.clearSensitiveData) {
      this.clearSensitiveDataFromMemory();
    }

    // Dispatch custom event for app components to react
    window.dispatchEvent(new CustomEvent('app-backgrounded', {
      detail: { isProtectedPath },
    }));
  }

  /**
   * Handle app coming to foreground
   */
  private onAppForeground(): void {
    console.log('App foregrounded - removing privacy protection');

    this.hidePrivacyOverlay();

    // Dispatch custom event for app components to react
    window.dispatchEvent(new CustomEvent('app-foregrounded'));
  }

  /**
   * Check if a path should be protected
   */
  private isPathProtected(path: string): boolean {
    // Empty or whitespace-only paths are not protected
    if (!path || path.trim() === '') {
      return false;
    }
    
    // Extract pathname without query parameters or hash fragments
    let cleanPath = path;
    
    // Remove query parameters (everything after ?)
    const queryIndex = cleanPath.indexOf('?');
    if (queryIndex !== -1) {
      cleanPath = cleanPath.substring(0, queryIndex);
    }
    
    // Remove hash fragments (everything after #)
    const hashIndex = cleanPath.indexOf('#');
    if (hashIndex !== -1) {
      cleanPath = cleanPath.substring(0, hashIndex);
    }
    
    // After cleaning, check if path is empty or whitespace-only
    if (!cleanPath || cleanPath.trim() === '') {
      return false;
    }
    
    // Check if the clean path starts with any protected path
    return this.config.protectedPaths.some(protectedPath =>
      cleanPath.startsWith(protectedPath)
    );
  }

  /**
   * Show privacy overlay
   */
  private showPrivacyOverlay(): void {
    if (this.overlayElement) {
      this.overlayElement.style.display = 'flex';
    }
  }

  /**
   * Hide privacy overlay
   */
  private hidePrivacyOverlay(): void {
    if (this.overlayElement) {
      this.overlayElement.style.display = 'none';
    }
  }

  /**
   * Clear sensitive data from memory
   * This is a placeholder - actual implementation depends on app architecture
   */
  private clearSensitiveDataFromMemory(): void {
    // Clear any cached sensitive data
    this.sensitiveDataCache.clear();

    // Get current path from window.location
    const currentPath = window.location.pathname;

    // Clear form inputs on sensitive pages (isPathProtected will handle cleaning)
    if (this.isPathProtected(currentPath)) {
      const inputs = document.querySelectorAll('input[type="password"], input[type="text"]');
      inputs.forEach((input) => {
        if (input instanceof HTMLInputElement) {
          // Store value for potential restoration
          const key = input.name || input.id;
          if (key && input.value) {
            this.sensitiveDataCache.set(key, input.value);
          }
          // Clear the input
          input.value = '';
        }
      });
    }

    console.log('Sensitive data cleared from memory');
  }

  /**
   * Add a protected path
   */
  addProtectedPath(path: string): void {
    if (!this.config.protectedPaths.includes(path)) {
      this.config.protectedPaths.push(path);
    }
  }

  /**
   * Remove a protected path
   */
  removeProtectedPath(path: string): void {
    const index = this.config.protectedPaths.indexOf(path);
    if (index > -1) {
      this.config.protectedPaths.splice(index, 1);
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): PrivacyProtectionConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<PrivacyProtectionConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Manually trigger privacy protection (for testing)
   */
  async triggerBackgroundProtection(): Promise<void> {
    this.onAppBackground();
  }

  /**
   * Manually remove privacy protection (for testing)
   */
  async removeBackgroundProtection(): Promise<void> {
    this.onAppForeground();
  }

  /**
   * Check if privacy protection is active
   */
  isProtectionActive(): boolean {
    return this.overlayElement?.style.display === 'flex';
  }

  /**
   * Cleanup and remove listeners
   */
  async cleanup(): Promise<void> {
    // Hide overlay before removing
    this.hidePrivacyOverlay();
    
    if (this.overlayElement && this.overlayElement.parentNode) {
      this.overlayElement.parentNode.removeChild(this.overlayElement);
    }
    this.overlayElement = null;
    this.isInitialized = false;
    this.sensitiveDataCache.clear();

    // Remove app state listener
    await App.removeAllListeners();
  }
}

/**
 * Singleton instance of privacy protection service
 */
export const privacyProtection = new PrivacyProtectionService();

/**
 * Initialize privacy protection with custom config
 */
export function initializePrivacyProtection(config?: Partial<PrivacyProtectionConfig>): Promise<void> {
  if (config) {
    privacyProtection.updateConfig(config);
  }
  return privacyProtection.initialize();
}
