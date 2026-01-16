import { Preferences } from '@capacitor/preferences';

/**
 * Interface for stored data with TTL (Time To Live) support
 */
interface StoredData<T = any> {
  value: T;
  timestamp: number;
  ttl?: number; // TTL in milliseconds
}

/**
 * Offline storage service using Capacitor Preferences
 * Provides key-value storage with optional TTL support
 */
export class OfflineStorageService {
  private static instance: OfflineStorageService;
  private readonly keyPrefix = 'mozcodes_';

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): OfflineStorageService {
    if (!OfflineStorageService.instance) {
      OfflineStorageService.instance = new OfflineStorageService();
    }
    return OfflineStorageService.instance;
  }

  /**
   * Store data with optional TTL
   * @param key Storage key
   * @param value Data to store
   * @param ttlMs Optional TTL in milliseconds
   */
  async set<T>(key: string, value: T, ttlMs?: number): Promise<void> {
    const prefixedKey = this.keyPrefix + key;
    const storedData: StoredData<T> = {
      value,
      timestamp: Date.now(),
      ttl: ttlMs,
    };

    try {
      await Preferences.set({
        key: prefixedKey,
        value: JSON.stringify(storedData),
      });
    } catch (error) {
      console.error('Failed to store data:', error);
      throw new Error(`Failed to store data for key: ${key}`);
    }
  }

  /**
   * Retrieve data and check expiration
   * @param key Storage key
   * @returns Stored value or null if not found/expired
   */
  async get<T>(key: string): Promise<T | null> {
    const prefixedKey = this.keyPrefix + key;

    try {
      const result = await Preferences.get({ key: prefixedKey });
      
      if (!result.value) {
        return null;
      }

      const storedData: StoredData<T> = JSON.parse(result.value);
      
      // Check if data has expired
      if (storedData.ttl) {
        const now = Date.now();
        const expirationTime = storedData.timestamp + storedData.ttl;
        
        if (now > expirationTime) {
          // Data has expired, remove it
          await this.remove(key);
          return null;
        }
      }

      return storedData.value;
    } catch (error) {
      console.error('Failed to retrieve data:', error);
      return null;
    }
  }

  /**
   * Remove data from storage
   * @param key Storage key
   */
  async remove(key: string): Promise<void> {
    const prefixedKey = this.keyPrefix + key;

    try {
      await Preferences.remove({ key: prefixedKey });
    } catch (error) {
      console.error('Failed to remove data:', error);
      throw new Error(`Failed to remove data for key: ${key}`);
    }
  }

  /**
   * Clear all app data from storage
   */
  async clear(): Promise<void> {
    try {
      // Get all keys - this might throw if Preferences.keys() fails
      const result = await Preferences.keys();
      const keys = result.keys.filter(key => key.startsWith(this.keyPrefix));
      
      // Remove all app keys
      const removePromises = keys.map(key => this.remove(key.replace(this.keyPrefix, '')));
      await Promise.all(removePromises);
    } catch (error) {
      console.error('Failed to clear storage:', error);
      throw new Error('Failed to clear storage');
    }
  }

  /**
   * Check if key exists in storage
   * @param key Storage key
   * @returns True if key exists and is not expired
   */
  async has(key: string): Promise<boolean> {
    const value = await this.get(key);
    return value !== null;
  }

  /**
   * Get all keys from storage (with app prefix)
   * @returns Array of all keys
   */
  async getAllKeys(): Promise<string[]> {
    try {
      const result = await Preferences.keys();
      return result.keys.filter(key => key.startsWith(this.keyPrefix));
    } catch (error) {
      console.error('Failed to get keys:', error);
      return [];
    }
  }

  /**
   * Get storage statistics
   * @returns Object with storage info
   */
  async getStorageInfo(): Promise<{
    totalKeys: number;
    expiredKeys: number;
    validKeys: number;
  }> {
    try {
      const keys = await this.getAllKeys();
      let expiredKeys = 0;
      let validKeys = 0;

      for (const prefixedKey of keys) {
        const key = prefixedKey.replace(this.keyPrefix, '');
        const value = await this.get(key);
        
        if (value === null) {
          expiredKeys++;
        } else {
          validKeys++;
        }
      }

      return {
        totalKeys: keys.length,
        expiredKeys,
        validKeys,
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        totalKeys: 0,
        expiredKeys: 0,
        validKeys: 0,
      };
    }
  }

  /**
   * Clean up expired entries
   * @returns Number of entries removed
   */
  async cleanupExpired(): Promise<number> {
    try {
      const keys = await this.getAllKeys();
      let removedCount = 0;

      for (const prefixedKey of keys) {
        const key = prefixedKey.replace(this.keyPrefix, '');
        const value = await this.get(key); // This will auto-remove expired entries
        
        if (value === null) {
          removedCount++;
        }
      }

      return removedCount;
    } catch (error) {
      console.error('Failed to cleanup expired entries:', error);
      return 0;
    }
  }
}

// Export singleton instance
export const offlineStorage = OfflineStorageService.getInstance();

// Export types
export type { StoredData };