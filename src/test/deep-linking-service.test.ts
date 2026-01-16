import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock platform detection first
vi.mock('../utils/platform', () => ({
  getPlatformInfo: vi.fn()
}));

// Mock Capacitor App plugin
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(),
    removeAllListeners: vi.fn(),
    getLaunchUrl: vi.fn(),
    getState: vi.fn()
  }
}));

// Import after mocking
import { deepLinkingService, DeepLinkingService, createProductLink, createCategoryLink, createOrderLink, createSearchLink } from '../services/deepLinking';
import { getPlatformInfo } from '../utils/platform';

describe('DeepLinkingService', () => {
  let service: DeepLinkingService;
  let mockApp: any;
  let mockGetPlatformInfo: any;

  beforeEach(async () => {
    service = new DeepLinkingService();
    // Get the mocked modules
    const { App } = await import('@capacitor/app');
    mockApp = App;
    mockGetPlatformInfo = getPlatformInfo as any;
    vi.clearAllMocks();
  });

  afterEach(() => {
    service.cleanup();
  });

  describe('initialization', () => {
    it('should initialize on native platforms', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: true });
      mockApp.getLaunchUrl.mockResolvedValue({ url: null });

      await service.initialize();

      expect(mockApp.addListener).toHaveBeenCalledWith('appUrlOpen', expect.any(Function));
      expect(mockApp.getLaunchUrl).toHaveBeenCalled();
    });

    it('should not set up listeners on web platform', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: false });

      await service.initialize();

      expect(mockApp.addListener).not.toHaveBeenCalled();
      expect(mockApp.getLaunchUrl).not.toHaveBeenCalled();
    });

    it('should handle launch URL if app was opened with one', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: true });
      mockApp.getLaunchUrl.mockResolvedValue({ url: 'mozcodes://product/123' });

      const handler = vi.fn();
      service.registerHandler(handler);

      await service.initialize();

      // Wait for setTimeout to execute
      await new Promise(resolve => setTimeout(resolve, 1100));

      expect(handler).toHaveBeenCalledWith({
        url: 'mozcodes://product/123',
        path: '/product/123',
        queryParams: {},
        fragment: undefined
      });
    });

    it('should not initialize twice', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: true });
      mockApp.getLaunchUrl.mockResolvedValue({ url: null });

      await service.initialize();
      await service.initialize();

      expect(mockApp.addListener).toHaveBeenCalledTimes(1);
    });
  });

  describe('handler registration', () => {
    it('should register and call handlers', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      service.registerHandler(handler1);
      service.registerHandler(handler2);

      service.handleDeepLink('mozcodes://product/123');

      expect(handler1).toHaveBeenCalledWith({
        url: 'mozcodes://product/123',
        path: '/product/123',
        queryParams: {},
        fragment: undefined
      });
      expect(handler2).toHaveBeenCalledWith({
        url: 'mozcodes://product/123',
        path: '/product/123',
        queryParams: {},
        fragment: undefined
      });
    });

    it('should unregister handlers', () => {
      const handler = vi.fn();

      service.registerHandler(handler);
      service.unregisterHandler(handler);

      service.handleDeepLink('mozcodes://product/123');

      expect(handler).not.toHaveBeenCalled();
    });

    it('should handle errors in handlers gracefully', () => {
      const errorHandler = vi.fn(() => {
        throw new Error('Handler error');
      });
      const goodHandler = vi.fn();

      service.registerHandler(errorHandler);
      service.registerHandler(goodHandler);

      // Should not throw
      expect(() => {
        service.handleDeepLink('mozcodes://product/123');
      }).not.toThrow();

      expect(errorHandler).toHaveBeenCalled();
      expect(goodHandler).toHaveBeenCalled();
    });
  });

  describe('deep link parsing', () => {
    it('should parse custom scheme URLs', () => {
      const result = service.parseDeepLink('mozcodes://product/123?ref=abc&utm_source=email');

      expect(result).toEqual({
        url: 'mozcodes://product/123?ref=abc&utm_source=email',
        path: '/product/123',
        queryParams: {
          ref: 'abc',
          utm_source: 'email'
        },
        fragment: undefined
      });
    });

    it('should parse universal links (HTTPS)', () => {
      const result = service.parseDeepLink('https://mozcodes.space/category/electronics?sort=price');

      expect(result).toEqual({
        url: 'https://mozcodes.space/category/electronics?sort=price',
        path: '/category/electronics',
        queryParams: {
          sort: 'price'
        },
        fragment: undefined
      });
    });

    it('should handle URLs with fragments', () => {
      const result = service.parseDeepLink('https://mozcodes.space/product/123#reviews');

      expect(result).toEqual({
        url: 'https://mozcodes.space/product/123#reviews',
        path: '/product/123',
        queryParams: {},
        fragment: 'reviews'
      });
    });

    it('should handle URLs without leading slash in path', () => {
      const result = service.parseDeepLink('mozcodes://product/123');

      expect(result.path).toBe('/product/123');
    });

    it('should handle root paths', () => {
      const result = service.parseDeepLink('mozcodes://');

      expect(result.path).toBe('/');
    });

    it('should throw error for unsupported protocols', () => {
      expect(() => {
        service.parseDeepLink('ftp://example.com/file');
      }).toThrow('Invalid deep link URL: ftp://example.com/file');
    });

    it('should throw error for wrong domain in HTTPS URLs', () => {
      expect(() => {
        service.parseDeepLink('https://wrong-domain.com/product/123');
      }).toThrow('Invalid deep link URL: https://wrong-domain.com/product/123');
    });

    it('should throw error for malformed URLs', () => {
      expect(() => {
        service.parseDeepLink('not-a-url');
      }).toThrow('Invalid deep link URL: not-a-url');
    });
  });

  describe('deep link creation', () => {
    it('should create universal links by default', () => {
      const url = service.createDeepLink('/product/123', { ref: 'abc' });

      expect(url).toBe('https://mozcodes.space/product/123?ref=abc');
    });

    it('should create custom scheme links when requested', () => {
      const url = service.createDeepLink('/product/123', { ref: 'abc' }, false);

      expect(url).toBe('mozcodes://product/123?ref=abc');
    });

    it('should handle paths without leading slash', () => {
      const url = service.createDeepLink('product/123');

      expect(url).toBe('https://mozcodes.space/product/123');
    });

    it('should handle empty parameters', () => {
      const url = service.createDeepLink('/product/123');

      expect(url).toBe('https://mozcodes.space/product/123');
    });

    it('should encode special characters in parameters', () => {
      const url = service.createDeepLink('/search', { q: 'hello world', category: 'toys & games' });

      expect(url).toContain('q=hello+world');
      expect(url).toContain('category=toys+%26+games');
    });
  });

  describe('invalid deep link handling', () => {
    it('should call handlers with fallback data for invalid URLs', () => {
      const handler = vi.fn();
      service.registerHandler(handler);

      service.handleDeepLink('invalid-url');

      expect(handler).toHaveBeenCalledWith({
        url: 'invalid-url',
        path: '/',
        queryParams: { error: 'invalid_link' },
        fragment: undefined
      });
    });

    it('should handle errors in parsing gracefully', () => {
      const handler = vi.fn();
      service.registerHandler(handler);

      // Should not throw
      expect(() => {
        service.handleDeepLink('completely-invalid-url');
      }).not.toThrow();

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('app state', () => {
    it('should get app state on native platforms', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: true });
      
      // Mock App.getState
      const mockGetState = vi.fn().mockResolvedValue({ isActive: true });
      mockApp.getState = mockGetState;

      const state = await service.getAppState();

      expect(state).toEqual({ isActive: true });
      expect(mockGetState).toHaveBeenCalled();
    });

    it('should get app state on web platform', async () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: false });
      
      // Mock document.visibilityState
      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        writable: true
      });

      const state = await service.getAppState();

      expect(state).toEqual({ isActive: true });
    });
  });

  describe('cleanup', () => {
    it('should clean up resources', () => {
      mockGetPlatformInfo.mockReturnValue({ isNative: true });

      const handler = vi.fn();
      service.registerHandler(handler);

      service.cleanup();

      // Handlers should be cleared
      service.handleDeepLink('mozcodes://product/123');
      expect(handler).not.toHaveBeenCalled();

      // Native listeners should be removed
      expect(mockApp.removeAllListeners).toHaveBeenCalled();
    });
  });
});

describe('Helper Functions', () => {
  describe('createProductLink', () => {
    it('should create product deep links', () => {
      const url = createProductLink('123', { ref: 'abc' });
      expect(url).toBe('https://mozcodes.space/product/123?ref=abc');
    });

    it('should create product links without parameters', () => {
      const url = createProductLink('123');
      expect(url).toBe('https://mozcodes.space/product/123');
    });
  });

  describe('createCategoryLink', () => {
    it('should create category deep links', () => {
      const url = createCategoryLink('electronics', { sort: 'price' });
      expect(url).toBe('https://mozcodes.space/category/electronics?sort=price');
    });
  });

  describe('createOrderLink', () => {
    it('should create order deep links', () => {
      const url = createOrderLink('order-123', { action: 'track' });
      expect(url).toBe('https://mozcodes.space/order/order-123?action=track');
    });
  });

  describe('createSearchLink', () => {
    it('should create search deep links', () => {
      const url = createSearchLink('smartphones', { category: 'electronics' });
      expect(url).toBe('https://mozcodes.space/search?q=smartphones&category=electronics');
    });

    it('should handle special characters in search query', () => {
      const url = createSearchLink('hello world');
      expect(url).toContain('q=hello+world');
    });
  });
});