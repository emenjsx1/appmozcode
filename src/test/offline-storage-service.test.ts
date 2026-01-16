import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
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

describe('OfflineStorageService', () => {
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

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = OfflineStorageService.getInstance();
      const instance2 = OfflineStorageService.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });

  describe('set() method', () => {
    it('should store data without TTL', async () => {
      const key = 'test-key';
      const value = { id: 1, name: 'Test' };

      mockPreferences.set.mockResolvedValueOnce(undefined);

      await offlineStorage.set(key, value);

      expect(mockPreferences.set).toHaveBeenCalledWith({
        key: 'mozcodes_test-key',
        value: expect.stringContaining('"value":{"id":1,"name":"Test"}'),
      });
    });

    it('should store data with TTL', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const ttl = 60000; // 1 minute

      mockPreferences.set.mockResolvedValueOnce(undefined);

      await offlineStorage.set(key, value, ttl);

      expect(mockPreferences.set).toHaveBeenCalledWith({
        key: 'mozcodes_test-key',
        value: expect.stringContaining('"ttl":60000'),
      });
    });

    it('should include timestamp when storing data', async () => {
      const key = 'test-key';
      const value = 'test-value';
      const beforeTimestamp = Date.now();

      mockPreferences.set.mockResolvedValueOnce(undefined);

      await offlineStorage.set(key, value);

      const afterTimestamp = Date.now();
      const callArgs = mockPreferences.set.mock.calls[0][0];
      const storedData = JSON.parse(callArgs.value);

      expect(storedData.timestamp).toBeGreaterThanOrEqual(beforeTimestamp);
      expect(storedData.timestamp).toBeLessThanOrEqual(afterTimestamp);
    });

    it('should throw error when storage fails', async () => {
      const key = 'test-key';
      const value = 'test-value';

      mockPreferences.set.mockRejectedValueOnce(new Error('Storage full'));

      await expect(offlineStorage.set(key, value)).rejects.toThrow(
        'Failed to store data for key: test-key'
      );
    });

    it('should handle different data types', async () => {
      const testCases = [
        { key: 'string', value: 'test string' },
        { key: 'number', value: 42 },
        { key: 'boolean', value: true },
        { key: 'array', value: [1, 2, 3] },
        { key: 'object', value: { nested: { data: 'value' } } },
        { key: 'null', value: null },
      ];

      mockPreferences.set.mockResolvedValue(undefined);

      for (const testCase of testCases) {
        await offlineStorage.set(testCase.key, testCase.value);
        
        const callArgs = mockPreferences.set.mock.calls.find(
          call => call[0].key === `mozcodes_${testCase.key}`
        );
        
        expect(callArgs).toBeDefined();
        const storedData = JSON.parse(callArgs[0].value);
        expect(storedData.value).toEqual(testCase.value);
      }
    });
  });

  describe('get() method', () => {
    it('should retrieve stored data without TTL', async () => {
      const key = 'test-key';
      const value = { id: 1, name: 'Test' };
      const storedData = {
        value,
        timestamp: Date.now(),
      };

      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify(storedData),
      });

      const result = await offlineStorage.get(key);

      expect(result).toEqual(value);
      expect(mockPreferences.get).toHaveBeenCalledWith({
        key: 'mozcodes_test-key',
      });
    });

    it('should return null for non-existent key', async () => {
      const key = 'non-existent';

      mockPreferences.get.mockResolvedValueOnce({ value: null });

      const result = await offlineStorage.get(key);

      expect(result).toBeNull();
    });

    it('should return null and remove expired data', async () => {
      const key = 'expired-key';
      const value = 'expired-value';
      const ttl = 1000;
      const expiredTimestamp = Date.now() - ttl - 1000; // Expired 1 second ago

      const storedData = {
        value,
        timestamp: expiredTimestamp,
        ttl,
      };

      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify(storedData),
      });
      mockPreferences.remove.mockResolvedValueOnce(undefined);

      const result = await offlineStorage.get(key);

      expect(result).toBeNull();
      expect(mockPreferences.remove).toHaveBeenCalledWith({
        key: 'mozcodes_expired-key',
      });
    });

    it('should return data that has not expired', async () => {
      const key = 'valid-key';
      const value = 'valid-value';
      const ttl = 60000; // 1 minute
      const recentTimestamp = Date.now() - 1000; // 1 second ago

      const storedData = {
        value,
        timestamp: recentTimestamp,
        ttl,
      };

      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify(storedData),
      });

      const result = await offlineStorage.get(key);

      expect(result).toBe(value);
      expect(mockPreferences.remove).not.toHaveBeenCalled();
    });

    it('should return null on retrieval error', async () => {
      const key = 'error-key';

      mockPreferences.get.mockRejectedValueOnce(new Error('Read error'));

      const result = await offlineStorage.get(key);

      expect(result).toBeNull();
    });

    it('should handle malformed JSON gracefully', async () => {
      const key = 'malformed-key';

      mockPreferences.get.mockResolvedValueOnce({
        value: 'invalid json {',
      });

      const result = await offlineStorage.get(key);

      expect(result).toBeNull();
    });
  });

  describe('remove() method', () => {
    it('should remove data successfully', async () => {
      const key = 'test-key';

      mockPreferences.remove.mockResolvedValueOnce(undefined);

      await offlineStorage.remove(key);

      expect(mockPreferences.remove).toHaveBeenCalledWith({
        key: 'mozcodes_test-key',
      });
    });

    it('should throw error when removal fails', async () => {
      const key = 'test-key';

      mockPreferences.remove.mockRejectedValueOnce(new Error('Remove failed'));

      await expect(offlineStorage.remove(key)).rejects.toThrow(
        'Failed to remove data for key: test-key'
      );
    });
  });

  describe('has() method', () => {
    it('should return true for existing non-expired data', async () => {
      const key = 'existing-key';
      const storedData = {
        value: 'test-value',
        timestamp: Date.now(),
      };

      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify(storedData),
      });

      const result = await offlineStorage.has(key);

      expect(result).toBe(true);
    });

    it('should return false for non-existent data', async () => {
      const key = 'non-existent';

      mockPreferences.get.mockResolvedValueOnce({ value: null });

      const result = await offlineStorage.has(key);

      expect(result).toBe(false);
    });

    it('should return false for expired data', async () => {
      const key = 'expired-key';
      const storedData = {
        value: 'test-value',
        timestamp: Date.now() - 10000,
        ttl: 5000,
      };

      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify(storedData),
      });
      mockPreferences.remove.mockResolvedValueOnce(undefined);

      const result = await offlineStorage.has(key);

      expect(result).toBe(false);
    });
  });

  describe('getAllKeys() method', () => {
    it('should return all app keys', async () => {
      const allKeys = [
        'mozcodes_key1',
        'mozcodes_key2',
        'other_app_key',
        'mozcodes_key3',
      ];

      mockPreferences.keys.mockResolvedValueOnce({ keys: allKeys });

      const result = await offlineStorage.getAllKeys();

      expect(result).toEqual([
        'mozcodes_key1',
        'mozcodes_key2',
        'mozcodes_key3',
      ]);
    });

    it('should return empty array when no keys exist', async () => {
      mockPreferences.keys.mockResolvedValueOnce({ keys: [] });

      const result = await offlineStorage.getAllKeys();

      expect(result).toEqual([]);
    });

    it('should handle error gracefully', async () => {
      mockPreferences.keys.mockRejectedValueOnce(new Error('Keys error'));

      const result = await offlineStorage.getAllKeys();

      expect(result).toEqual([]);
    });
  });

  describe('clear() method', () => {
    it('should clear all app data', async () => {
      const appKeys = ['mozcodes_key1', 'mozcodes_key2', 'mozcodes_key3'];

      mockPreferences.keys.mockResolvedValueOnce({ keys: appKeys });
      mockPreferences.remove.mockResolvedValue(undefined);

      await offlineStorage.clear();

      expect(mockPreferences.remove).toHaveBeenCalledTimes(3);
      expect(mockPreferences.remove).toHaveBeenCalledWith({ key: 'mozcodes_key1' });
      expect(mockPreferences.remove).toHaveBeenCalledWith({ key: 'mozcodes_key2' });
      expect(mockPreferences.remove).toHaveBeenCalledWith({ key: 'mozcodes_key3' });
    });

    it('should handle empty storage', async () => {
      mockPreferences.keys.mockResolvedValueOnce({ keys: [] });

      await offlineStorage.clear();

      expect(mockPreferences.remove).not.toHaveBeenCalled();
    });

    it('should throw error when clear fails', async () => {
      mockPreferences.keys.mockRejectedValueOnce(new Error('Keys error'));

      await expect(offlineStorage.clear()).rejects.toThrow('Failed to clear storage');
    });
  });

  describe('getStorageInfo() method', () => {
    it('should return accurate storage statistics', async () => {
      const mockKeys = ['mozcodes_key1', 'mozcodes_key2', 'mozcodes_key3'];
      mockPreferences.keys.mockResolvedValueOnce({ keys: mockKeys });

      // Mock: key1 valid, key2 expired, key3 valid
      mockPreferences.get
        .mockResolvedValueOnce({
          value: JSON.stringify({ value: 'data1', timestamp: Date.now() }),
        })
        .mockResolvedValueOnce({
          value: JSON.stringify({
            value: 'data2',
            timestamp: Date.now() - 10000,
            ttl: 5000,
          }),
        })
        .mockResolvedValueOnce({
          value: JSON.stringify({ value: 'data3', timestamp: Date.now() }),
        });

      mockPreferences.remove.mockResolvedValue(undefined);

      const stats = await offlineStorage.getStorageInfo();

      expect(stats).toEqual({
        totalKeys: 3,
        expiredKeys: 1,
        validKeys: 2,
      });
    });

    it('should handle errors gracefully', async () => {
      mockPreferences.keys.mockRejectedValueOnce(new Error('Keys error'));

      const stats = await offlineStorage.getStorageInfo();

      expect(stats).toEqual({
        totalKeys: 0,
        expiredKeys: 0,
        validKeys: 0,
      });
    });
  });

  describe('cleanupExpired() method', () => {
    it('should cleanup expired entries and return count', async () => {
      const mockKeys = ['mozcodes_key1', 'mozcodes_key2', 'mozcodes_key3'];
      mockPreferences.keys.mockResolvedValueOnce({ keys: mockKeys });

      // Mock: key1 valid, key2 expired, key3 expired
      mockPreferences.get
        .mockResolvedValueOnce({
          value: JSON.stringify({ value: 'data1', timestamp: Date.now() }),
        })
        .mockResolvedValueOnce({
          value: JSON.stringify({
            value: 'data2',
            timestamp: Date.now() - 10000,
            ttl: 5000,
          }),
        })
        .mockResolvedValueOnce({
          value: JSON.stringify({
            value: 'data3',
            timestamp: Date.now() - 20000,
            ttl: 10000,
          }),
        });

      mockPreferences.remove.mockResolvedValue(undefined);

      const removedCount = await offlineStorage.cleanupExpired();

      expect(removedCount).toBe(2);
    });

    it('should handle cleanup errors gracefully', async () => {
      mockPreferences.keys.mockRejectedValueOnce(new Error('Keys error'));

      const removedCount = await offlineStorage.cleanupExpired();

      expect(removedCount).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle very large data objects', async () => {
      const largeObject = {
        data: Array.from({ length: 10000 }, (_, i) => ({
          id: i,
          name: `Item ${i}`,
          description: 'A'.repeat(100),
        })),
      };

      mockPreferences.set.mockResolvedValueOnce(undefined);
      mockPreferences.get.mockResolvedValueOnce({
        value: JSON.stringify({
          value: largeObject,
          timestamp: Date.now(),
        }),
      });

      await offlineStorage.set('large-data', largeObject);
      const retrieved = await offlineStorage.get('large-data');

      expect(retrieved).toEqual(largeObject);
    });

    it('should handle special characters in keys', async () => {
      const specialKeys = [
        'key-with-dashes',
        'key_with_underscores',
        'key.with.dots',
        'key with spaces',
        'key/with/slashes',
      ];

      mockPreferences.set.mockResolvedValue(undefined);
      mockPreferences.get.mockResolvedValue({
        value: JSON.stringify({ value: 'test', timestamp: Date.now() }),
      });

      for (const key of specialKeys) {
        await expect(offlineStorage.set(key, 'test')).resolves.not.toThrow();
        await expect(offlineStorage.get(key)).resolves.toBe('test');
      }
    });

    it('should handle concurrent operations', async () => {
      const operations = Array.from({ length: 10 }, (_, i) => ({
        key: `concurrent-key-${i}`,
        value: `value-${i}`,
      }));

      mockPreferences.set.mockResolvedValue(undefined);
      mockPreferences.get.mockResolvedValue({
        value: JSON.stringify({ value: 'test', timestamp: Date.now() }),
      });

      // Perform concurrent set operations
      const setPromises = operations.map(({ key, value }) =>
        offlineStorage.set(key, value)
      );

      await expect(Promise.all(setPromises)).resolves.not.toThrow();

      // Perform concurrent get operations
      const getPromises = operations.map(({ key }) => offlineStorage.get(key));

      const results = await Promise.all(getPromises);
      expect(results).toHaveLength(10);
      results.forEach(result => expect(result).toBe('test'));
    });
  });
});