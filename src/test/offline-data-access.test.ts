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

describe('Offline Data Access Property Tests', () => {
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
   * Property 5: Offline Data Access
   * 
   * PROPERTY: For any valid key-value pair stored in offline storage,
   * the data can be retrieved successfully until it expires (if TTL is set)
   * 
   * This validates Requirements 5.1, 5.2:
   * - Offline storage maintains data integrity
   * - TTL expiration works correctly
   * - Data retrieval is consistent
   */
  describe('Property 5: Offline Data Access', () => {
    it('should maintain data integrity for stored values without TTL', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          fc.oneof(
            fc.string(),
            fc.integer(),
            fc.boolean(),
            fc.record({
              id: fc.integer(),
              name: fc.string(),
              active: fc.boolean(),
            })
          ), // value
          async (key, value) => {
            // Mock successful storage
            mockPreferences.set.mockResolvedValueOnce(undefined);
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value,
                timestamp: Date.now(),
              }),
            });

            // Store the value
            await offlineStorage.set(key, value);

            // Retrieve the value
            const retrieved = await offlineStorage.get(key);

            // The retrieved value should match the stored value
            expect(retrieved).toEqual(value);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should respect TTL expiration for stored values', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          fc.string(), // value
          fc.integer({ min: 1, max: 1000 }), // ttl in ms
          async (key, value, ttl) => {
            const now = Date.now();
            
            // Mock storage with TTL
            mockPreferences.set.mockResolvedValueOnce(undefined);
            
            // Mock expired data
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value,
                timestamp: now - ttl - 1000, // Expired 1 second ago
                ttl,
              }),
            });
            
            // Mock removal of expired data
            mockPreferences.remove.mockResolvedValueOnce(undefined);

            // Store the value with TTL
            await offlineStorage.set(key, value, ttl);

            // Try to retrieve expired value
            const retrieved = await offlineStorage.get(key);

            // Should return null for expired data
            expect(retrieved).toBeNull();
            
            // Should have called remove to clean up expired data
            expect(mockPreferences.remove).toHaveBeenCalledWith({
              key: `mozcodes_${key}`,
            });
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle non-expired TTL values correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          fc.string(), // value
          fc.integer({ min: 1000, max: 10000 }), // ttl in ms (future)
          async (key, value, ttl) => {
            const now = Date.now();
            
            // Mock storage with TTL
            mockPreferences.set.mockResolvedValueOnce(undefined);
            
            // Mock non-expired data
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value,
                timestamp: now - 100, // Stored 100ms ago
                ttl,
              }),
            });

            // Store the value with TTL
            await offlineStorage.set(key, value, ttl);

            // Retrieve non-expired value
            const retrieved = await offlineStorage.get(key);

            // Should return the original value
            expect(retrieved).toEqual(value);
            
            // Should not have called remove
            expect(mockPreferences.remove).not.toHaveBeenCalled();
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle storage errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          fc.string(), // value
          async (key, value) => {
            // Mock storage failure
            mockPreferences.set.mockRejectedValueOnce(new Error('Storage full'));

            // Should throw error on storage failure
            await expect(offlineStorage.set(key, value)).rejects.toThrow(
              `Failed to store data for key: ${key}`
            );
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should handle retrieval errors gracefully', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          async (key) => {
            // Mock retrieval failure
            mockPreferences.get.mockRejectedValueOnce(new Error('Read error'));

            // Should return null on retrieval error
            const result = await offlineStorage.get(key);
            expect(result).toBeNull();
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should maintain key existence consistency', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          fc.string(), // value
          async (key, value) => {
            // Mock successful storage and retrieval
            mockPreferences.set.mockResolvedValueOnce(undefined);
            mockPreferences.get.mockResolvedValueOnce({
              value: JSON.stringify({
                value,
                timestamp: Date.now(),
              }),
            });

            // Store the value
            await offlineStorage.set(key, value);

            // Check existence
            const exists = await offlineStorage.has(key);

            // Should exist after storage
            expect(exists).toBe(true);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle key removal correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }), // key
          async (key) => {
            // Mock successful removal
            mockPreferences.remove.mockResolvedValueOnce(undefined);
            
            // Mock key not found after removal
            mockPreferences.get.mockResolvedValueOnce({ value: null });

            // Remove the key
            await offlineStorage.remove(key);

            // Check that key no longer exists
            const exists = await offlineStorage.has(key);
            expect(exists).toBe(false);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle clear operation correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 10 }), // keys
          async (keys) => {
            // Reset mocks for each iteration
            vi.clearAllMocks();
            
            // Mock getting all keys
            const prefixedKeys = keys.map(key => `mozcodes_${key}`);
            mockPreferences.keys.mockResolvedValueOnce({ keys: prefixedKeys });
            
            // Mock removal for each key
            keys.forEach(() => {
              mockPreferences.remove.mockResolvedValueOnce(undefined);
            });

            // Clear all data
            await offlineStorage.clear();

            // Should have called remove for each key
            expect(mockPreferences.remove).toHaveBeenCalledTimes(keys.length);
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  describe('Storage Statistics and Cleanup', () => {
    it('should provide accurate storage statistics', async () => {
      const mockKeys = ['mozcodes_key1', 'mozcodes_key2', 'mozcodes_key3'];
      mockPreferences.keys.mockResolvedValue({ keys: mockKeys });
      
      // Mock some valid and some expired data
      mockPreferences.get
        .mockResolvedValueOnce({ value: JSON.stringify({ value: 'data1', timestamp: Date.now() }) })
        .mockResolvedValueOnce({ value: JSON.stringify({ value: 'data2', timestamp: Date.now() - 10000, ttl: 5000 }) })
        .mockResolvedValueOnce({ value: JSON.stringify({ value: 'data3', timestamp: Date.now() }) });
      
      // Mock removal of expired data
      mockPreferences.remove.mockResolvedValue(undefined);

      const stats = await offlineStorage.getStorageInfo();

      expect(stats.totalKeys).toBe(3);
      expect(stats.validKeys).toBe(2);
      expect(stats.expiredKeys).toBe(1);
    });

    it('should cleanup expired entries correctly', async () => {
      const mockKeys = ['mozcodes_key1', 'mozcodes_key2'];
      mockPreferences.keys.mockResolvedValue({ keys: mockKeys });
      
      // Mock one valid and one expired entry
      mockPreferences.get
        .mockResolvedValueOnce({ value: JSON.stringify({ value: 'data1', timestamp: Date.now() }) })
        .mockResolvedValueOnce({ value: JSON.stringify({ value: 'data2', timestamp: Date.now() - 10000, ttl: 5000 }) });
      
      // Mock removal of expired data
      mockPreferences.remove.mockResolvedValue(undefined);

      const removedCount = await offlineStorage.cleanupExpired();

      expect(removedCount).toBe(1);
    });
  });
});