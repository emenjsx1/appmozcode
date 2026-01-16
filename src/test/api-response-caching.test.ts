import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { OfflineStorageService } from '../services/offlineStorage';

// Mock Capacitor Preferences
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    set: vi.fn(),
    get: vi.fn(),
    remove: vi.fn(),
    keys: vi.fn(),
  },
}));

import { Preferences } from '@capacitor/preferences';
const mockPreferences = vi.mocked(Preferences);

// Mock API response types
interface ApiResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
  timestamp: number;
}

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  inStock: boolean;
}

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

describe('API Response Caching Property Tests', () => {
  let offlineStorage: OfflineStorageService;

  beforeEach(() => {
    vi.clearAllMocks();
    offlineStorage = OfflineStorageService.getInstance();
    
    // Reset mock implementations
    mockPreferences.set.mockResolvedValue(undefined);
    mockPreferences.get.mockResolvedValue({ value: null });
    mockPreferences.remove.mockResolvedValue(undefined);
    mockPreferences.keys.mockResolvedValue({ keys: [] });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Property 11: API Response Caching
   * 
   * PROPERTY: API responses cached with appropriate TTL should be retrievable
   * until expiration, and cache keys should be consistent and predictable
   * 
   * This validates Requirement 8.4:
   * - API responses are cached appropriately to reduce network requests
   * - Cache keys are consistent for the same API endpoints
   * - TTL is respected for cache invalidation
   * - Cache provides performance benefits by reducing redundant API calls
   */
  describe('Property 11: API Response Caching', () => {
    // Generate cache key for API endpoint
    const generateCacheKey = (endpoint: string, params?: Record<string, any>): string => {
      const paramString = params ? JSON.stringify(params) : '';
      return `api_cache_${endpoint}_${btoa(paramString)}`;
    };

    it('should cache and retrieve API responses consistently', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // endpoint
          fc.record({
            id: fc.integer({ min: 1, max: 1000 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            price: fc.float({ min: Math.fround(0.01), max: Math.fround(9999.99) }),
            category: fc.constantFrom('electronics', 'clothing', 'books', 'home'),
            inStock: fc.boolean(),
          }), // product data
          fc.integer({ min: 200, max: 299 }), // status code
          fc.integer({ min: 60000, max: 3600000 }), // TTL (1 min to 1 hour)
          async (endpoint, productData, status, ttl) => {
            const apiResponse: ApiResponse<Product> = {
              data: productData,
              status,
              headers: { 'content-type': 'application/json' },
              timestamp: Date.now(),
            };

            const cacheKey = generateCacheKey(endpoint);

            // Mock successful caching
            mockPreferences.set.mockResolvedValueOnce(undefined);
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value: apiResponse,
                timestamp: Date.now(),
                ttl,
              }),
            });

            // Cache the API response
            await offlineStorage.set(cacheKey, apiResponse, ttl);

            // Retrieve the cached response
            const cachedResponse = await offlineStorage.get<ApiResponse<Product>>(cacheKey);

            // Should retrieve the same response
            expect(cachedResponse).toEqual(apiResponse);
            expect(cachedResponse?.data).toEqual(productData);
            expect(cachedResponse?.status).toBe(status);
          }
        ),
        { numRuns: 40 }
      );
    });

    it('should generate consistent cache keys for same endpoints and parameters', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // endpoint
          fc.record({
            page: fc.integer({ min: 1, max: 100 }),
            limit: fc.integer({ min: 10, max: 100 }),
            category: fc.constantFrom('electronics', 'clothing', 'books'),
          }), // query parameters
          async (endpoint, params) => {
            // Generate cache key multiple times
            const key1 = generateCacheKey(endpoint, params);
            const key2 = generateCacheKey(endpoint, params);
            const key3 = generateCacheKey(endpoint, { ...params }); // Same params, different object

            // All keys should be identical
            expect(key1).toBe(key2);
            expect(key2).toBe(key3);
            
            // Key should contain endpoint information
            expect(key1).toContain('api_cache_');
            expect(key1).toContain(endpoint);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle different cache keys for different parameters', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // endpoint
          fc.record({
            page: fc.integer({ min: 1, max: 100 }),
            category: fc.constantFrom('electronics', 'clothing'),
          }), // params1
          fc.record({
            page: fc.integer({ min: 1, max: 100 }),
            category: fc.constantFrom('books', 'home'),
          }), // params2
          async (endpoint, params1, params2) => {
            // Ensure parameters are different
            fc.pre(JSON.stringify(params1) !== JSON.stringify(params2));

            const key1 = generateCacheKey(endpoint, params1);
            const key2 = generateCacheKey(endpoint, params2);

            // Keys should be different for different parameters
            expect(key1).not.toBe(key2);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should respect cache TTL for API responses', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // endpoint
          fc.array(fc.record({
            id: fc.string(),
            email: fc.emailAddress(),
            name: fc.string({ minLength: 1, maxLength: 50 }),
            role: fc.constantFrom('user', 'admin', 'moderator'),
          }), { minLength: 1, maxLength: 10 }), // users data
          fc.integer({ min: 1, max: 1000 }), // TTL in ms (short for testing)
          async (endpoint, usersData, ttl) => {
            const apiResponse: ApiResponse<User[]> = {
              data: usersData,
              status: 200,
              headers: { 'content-type': 'application/json' },
              timestamp: Date.now(),
            };

            const cacheKey = generateCacheKey(endpoint);
            const now = Date.now();

            // Mock caching
            mockPreferences.set.mockResolvedValueOnce(undefined);
            
            // Mock expired cache retrieval
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value: apiResponse,
                timestamp: now - ttl - 1000, // Expired 1 second ago
                ttl,
              }),
            });
            
            // Mock removal of expired cache
            mockPreferences.remove.mockResolvedValueOnce(undefined);

            // Cache the response
            await offlineStorage.set(cacheKey, apiResponse, ttl);

            // Try to retrieve expired cache
            const cachedResponse = await offlineStorage.get<ApiResponse<User[]>>(cacheKey);

            // Should return null for expired cache
            expect(cachedResponse).toBeNull();
            
            // Should have removed expired cache
            expect(mockPreferences.remove).toHaveBeenCalledWith({
              key: `mozcodes_${cacheKey}`,
            });
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle cache invalidation correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // endpoint
          fc.record({
            id: fc.integer(),
            name: fc.string(),
            data: fc.anything(),
          }), // response data
          async (endpoint, responseData) => {
            const cacheKey = generateCacheKey(endpoint);

            // Mock successful removal
            mockPreferences.remove.mockResolvedValueOnce(undefined);
            
            // Mock cache not found after removal
            mockPreferences.get.mockResolvedValueOnce({ value: null });

            // Invalidate cache
            await offlineStorage.remove(cacheKey);

            // Check that cache no longer exists
            const exists = await offlineStorage.has(cacheKey);
            expect(exists).toBe(false);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle multiple concurrent cache operations', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 2, maxLength: 5 }), // endpoints
          fc.integer({ min: 300000, max: 3600000 }), // TTL
          async (endpoints, ttl) => {
            const responses = endpoints.map((endpoint, index) => ({
              endpoint,
              response: {
                data: { id: index, endpoint },
                status: 200,
                headers: { 'content-type': 'application/json' },
                timestamp: Date.now(),
              },
            }));

            // Mock successful operations for all endpoints
            responses.forEach(() => {
              mockPreferences.set.mockResolvedValueOnce(undefined);
            });

            responses.forEach(({ response }) => {
              mockPreferences.get.mockResolvedValueOnce({
                value: JSON.stringify({
                  value: response,
                  timestamp: Date.now(),
                  ttl,
                }),
              });
            });

            // Cache all responses concurrently
            const cachePromises = responses.map(({ endpoint, response }) =>
              offlineStorage.set(generateCacheKey(endpoint), response, ttl)
            );
            await Promise.all(cachePromises);

            // Retrieve all responses concurrently
            const retrievePromises = responses.map(({ endpoint }) =>
              offlineStorage.get(generateCacheKey(endpoint))
            );
            const retrievedResponses = await Promise.all(retrievePromises);

            // All responses should be retrieved correctly
            retrievedResponses.forEach((retrieved, index) => {
              expect(retrieved).toEqual(responses[index].response);
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle cache size management', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 5, maxLength: 20 }), // cache keys
          async (endpoints) => {
            const cacheKeys = endpoints.map(endpoint => generateCacheKey(endpoint));
            const prefixedKeys = cacheKeys.map(key => `mozcodes_${key}`);

            // Mock getting all cache keys
            mockPreferences.keys.mockResolvedValueOnce({ keys: prefixedKeys });

            // Get all cache keys
            const allKeys = await offlineStorage.getAllKeys();

            // Should return all prefixed keys
            expect(allKeys).toEqual(prefixedKeys);
            expect(allKeys.length).toBe(endpoints.length);
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  describe('Cache Performance Scenarios', () => {
    it('should handle large API responses efficiently', async () => {
      const largeResponse: ApiResponse<Product[]> = {
        data: Array.from({ length: 1000 }, (_, i) => ({
          id: i,
          name: `Product ${i}`,
          price: Math.random() * 1000,
          category: 'electronics',
          inStock: Math.random() > 0.5,
        })),
        status: 200,
        headers: { 'content-type': 'application/json' },
        timestamp: Date.now(),
      };

      const cacheKey = `cache:products/list`;

      // Mock successful operations
      mockPreferences.set.mockResolvedValueOnce(undefined);
      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify({
          value: largeResponse,
          timestamp: Date.now(),
          ttl: 300000,
        }),
      });

      // Should handle large responses without errors
      await expect(offlineStorage.set(cacheKey, largeResponse, 300000)).resolves.not.toThrow();
      
      const retrieved = await offlineStorage.get<ApiResponse<Product[]>>(cacheKey);
      expect(retrieved?.data).toHaveLength(1000);
    });

    it('should provide cache statistics for monitoring', async () => {
      const mockCacheKeys = [
        'mozcodes_api_cache_products_list',
        'mozcodes_api_cache_users_profile',
        'mozcodes_api_cache_orders_history',
      ];

      mockPreferences.keys.mockResolvedValue({ keys: mockCacheKeys });
      
      // Mock some valid cache entries
      mockCacheKeys.forEach(() => {
        mockPreferences.get.mockResolvedValueOnce({
          value: JSON.stringify({
            value: { data: 'test', status: 200 },
            timestamp: Date.now(),
            ttl: 300000,
          }),
        });
      });

      const stats = await offlineStorage.getStorageInfo();

      expect(stats.totalKeys).toBe(3);
      expect(stats.validKeys).toBe(3);
      expect(stats.expiredKeys).toBe(0);
    });
  });
});