import { App, URLOpenListenerEvent } from '@capacitor/app';
import { getPlatformInfo } from '../utils/platform';

export interface DeepLinkData {
  url: string;
  path: string;
  queryParams: Record<string, string>;
  fragment?: string;
}

export interface DeepLinkHandler {
  (data: DeepLinkData): void;
}

class DeepLinkingService {
  private handlers: DeepLinkHandler[] = [];
  private isInitialized = false;

  /**
   * Initialize the deep linking service
   * Sets up URL listeners for the app
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    const platformInfo = getPlatformInfo();
    
    if (platformInfo.isNative) {
      // Listen for app URL open events
      App.addListener('appUrlOpen', (event: URLOpenListenerEvent) => {
        this.handleDeepLink(event.url);
      });

      // Check if app was opened with a URL
      const initialUrl = await App.getLaunchUrl();
      if (initialUrl?.url) {
        // Delay handling to ensure app is fully loaded
        setTimeout(() => {
          this.handleDeepLink(initialUrl.url);
        }, 1000);
      }
    }

    this.isInitialized = true;
  }

  /**
   * Register a handler for deep link events
   * @param callback Function to call when a deep link is received
   */
  registerHandler(callback: DeepLinkHandler): void {
    this.handlers.push(callback);
  }

  /**
   * Remove a handler for deep link events
   * @param callback Function to remove from handlers
   */
  unregisterHandler(callback: DeepLinkHandler): void {
    const index = this.handlers.indexOf(callback);
    if (index > -1) {
      this.handlers.splice(index, 1);
    }
  }

  /**
   * Parse and handle a deep link URL
   * @param url The deep link URL to handle
   */
  handleDeepLink(url: string): void {
    try {
      const linkData = this.parseDeepLink(url);
      
      // Call all registered handlers
      this.handlers.forEach(handler => {
        try {
          handler(linkData);
        } catch (error) {
          console.error('Error in deep link handler:', error);
        }
      });
    } catch (error) {
      console.error('Error parsing deep link:', error);
      // Navigate to fallback screen
      this.handleInvalidDeepLink(url);
    }
  }

  /**
   * Parse a deep link URL into structured data
   * @param url The URL to parse
   * @returns Parsed deep link data
   */
  parseDeepLink(url: string): DeepLinkData {
    try {
      const urlObj = new URL(url);
      
      // Handle custom scheme (mozcodes://) and HTTPS URLs
      let path = '';
      
      if (urlObj.protocol === 'mozcodes:') {
        // Custom scheme: mozcodes://product/123?ref=abc
        // For custom schemes, the host becomes part of the path
        path = urlObj.host + urlObj.pathname;
      } else if (urlObj.protocol === 'https:' && urlObj.hostname === 'mozcodes.space') {
        // Universal link: https://mozcodes.space/product/123?ref=abc
        path = urlObj.pathname;
      } else {
        throw new Error(`Unsupported URL scheme: ${urlObj.protocol}`);
      }

      // Ensure path starts with /
      if (!path.startsWith('/')) {
        path = '/' + path;
      }

      // Parse query parameters
      const queryParams: Record<string, string> = {};
      urlObj.searchParams.forEach((value, key) => {
        queryParams[key] = value;
      });

      return {
        url,
        path,
        queryParams,
        fragment: urlObj.hash ? urlObj.hash.substring(1) : undefined
      };
    } catch (error) {
      throw new Error(`Invalid deep link URL: ${url}`);
    }
  }

  /**
   * Create a deep link URL for the given path and parameters
   * @param path The path to link to (e.g., '/product/123')
   * @param params Optional query parameters
   * @param useUniversalLink Whether to use universal link (HTTPS) or custom scheme
   * @returns The deep link URL
   */
  createDeepLink(
    path: string, 
    params?: Record<string, string>, 
    useUniversalLink = true
  ): string {
    // Ensure path starts with /
    if (!path.startsWith('/')) {
      path = '/' + path;
    }

    let url: URL;
    
    if (useUniversalLink) {
      url = new URL(path, 'https://mozcodes.space');
    } else {
      // For custom scheme, we need to construct it manually
      // mozcodes://product/123 (not mozcodes:///product/123)
      const pathWithoutSlash = path.substring(1); // Remove leading slash
      url = new URL(`mozcodes://${pathWithoutSlash}`);
    }

    // Add query parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
    }

    return url.toString();
  }

  /**
   * Handle invalid or malformed deep links
   * @param url The invalid URL
   */
  private handleInvalidDeepLink(url: string): void {
    console.warn('Invalid deep link received:', url);
    
    // Navigate to home page as fallback
    const fallbackData: DeepLinkData = {
      url,
      path: '/',
      queryParams: { error: 'invalid_link' }
    };

    this.handlers.forEach(handler => {
      try {
        handler(fallbackData);
      } catch (error) {
        console.error('Error in fallback deep link handler:', error);
      }
    });
  }

  /**
   * Get the current app state
   */
  async getAppState(): Promise<{ isActive: boolean }> {
    const platformInfo = getPlatformInfo();
    
    if (platformInfo.isNative) {
      const state = await App.getState();
      return { isActive: state.isActive };
    }
    
    return { isActive: document.visibilityState === 'visible' };
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.handlers = [];
    this.isInitialized = false;
    
    const platformInfo = getPlatformInfo();
    if (platformInfo.isNative) {
      App.removeAllListeners();
    }
  }
}

// Export singleton instance
export const deepLinkingService = new DeepLinkingService();

// Export types and utilities
export { DeepLinkingService };

// Helper functions for common deep link patterns
export const createProductLink = (productId: string, params?: Record<string, string>) => {
  return deepLinkingService.createDeepLink(`/product/${productId}`, params);
};

export const createCategoryLink = (categoryId: string, params?: Record<string, string>) => {
  return deepLinkingService.createDeepLink(`/category/${categoryId}`, params);
};

export const createOrderLink = (orderId: string, params?: Record<string, string>) => {
  return deepLinkingService.createDeepLink(`/order/${orderId}`, params);
};

export const createSearchLink = (query: string, params?: Record<string, string>) => {
  const searchParams = { q: query, ...params };
  return deepLinkingService.createDeepLink('/search', searchParams);
};