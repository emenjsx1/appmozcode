/**
 * Property-Based Tests for Secure Data Storage
 * Feature: mobile-app-deployment, Property 17: Secure Data Storage
 * Validates: Requirements 12.2
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { secureStorage, SecureStorageKeys, clearAllSensitiveData, migrateToSecureStorage } from '../services/secureStorage';

// Mock Capacitor
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
    getPlatform: () => 'web',
  },
}));

// Mock Capacitor Preferences
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    set: vi.fn(async ({ key, value }) => {
      localStorage.setItem(key, value);
    }),
    get: vi.fn(async ({ key }) => {
      return { value: localStorage.getItem(key) };
    }),
    remove: vi.fn(async ({ key }) => {
      localStorage.removeItem(key);
    }),
    keys: vi.fn(async () => {
      return { keys: Object.keys(localStorage) };
    }),
  },
}));

describe('Secure Data Storage - Property Tests', () => {
  beforeEach(async () => {
    // Clear storage before each test
    localStorage.clear();
    await secureStorage.clear();
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any sensitive data, storing and retrieving should return the same value
  it('should store and retrieve any data type correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.oneof(
          fc.string(),
          fc.integer(),
          fc.boolean(),
          fc.object(),
          fc.array(fc.anything())
        ),
        async (key, value) => {
          await secureStorage.setItem(key, value);
          const retrieved = await secureStorage.getItem(key);
          return JSON.stringify(retrieved) === JSON.stringify(value);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any key, data should not be accessible in plain text from localStorage
  it('should not store data in plain text', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        async (key, value) => {
          await secureStorage.setItem(key, value);
          
          // Check that the value is not stored in plain text in localStorage
          const allLocalStorageValues = Object.values(localStorage);
          const isPlainText = allLocalStorageValues.some(v => v === value);
          
          return !isPlainText;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any stored item, removing it should make it inaccessible
  it('should remove items completely', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.anything(),
        async (key, value) => {
          await secureStorage.setItem(key, value);
          await secureStorage.removeItem(key);
          const retrieved = await secureStorage.getItem(key);
          return retrieved === null;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any set of items, clearing should remove all secure items
  it('should clear all secure storage items', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            key: fc.string({ minLength: 1 }),
            value: fc.anything(),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        async (items) => {
          // Store all items
          for (const item of items) {
            await secureStorage.setItem(item.key, item.value);
          }
          
          // Clear storage
          await secureStorage.clear();
          
          // Verify all items are gone
          const keys = await secureStorage.getAllKeys();
          return keys.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any key, hasItem should correctly report existence
  it('should correctly report item existence', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1 }),
        fc.anything(),
        async (key, value) => {
          const beforeStore = await secureStorage.hasItem(key);
          await secureStorage.setItem(key, value);
          const afterStore = await secureStorage.hasItem(key);
          await secureStorage.removeItem(key);
          const afterRemove = await secureStorage.hasItem(key);
          
          // undefined values are not stored, so afterStore will be false
          // null values ARE stored (as the string "null")
          if (value === undefined) {
            return !beforeStore && !afterStore && !afterRemove;
          }
          
          return !beforeStore && afterStore && !afterRemove;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: mobile-app-deployment, Property 17: Secure Data Storage
  // For any sensitive data keys, they should use secure storage
  it('should use secure storage for predefined sensitive keys', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          SecureStorageKeys.AUTH_TOKEN,
          SecureStorageKeys.REFRESH_TOKEN,
          SecureStorageKeys.USER_SESSION,
          SecureStorageKeys.BIOMETRIC_ENABLED,
          SecureStorageKeys.USER_CREDENTIALS
        ),
        fc.string({ minLength: 1 }),
        async (key, value) => {
          await secureStorage.setItem(key, value);
          const retrieved = await secureStorage.getItem(key);
          return retrieved === value;
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Secure Data Storage - Edge Cases', () => {
  beforeEach(async () => {
    localStorage.clear();
    await secureStorage.clear();
  });

  it('should handle empty string keys', async () => {
    await expect(secureStorage.setItem('', 'value')).resolves.not.toThrow();
    const result = await secureStorage.getItem('');
    expect(result).toBe('value');
  });

  it('should handle null values', async () => {
    await secureStorage.setItem('key', null);
    const result = await secureStorage.getItem('key');
    expect(result).toBe(null);
  });

  it('should handle undefined values', async () => {
    await secureStorage.setItem('key', undefined);
    const result = await secureStorage.getItem('key');
    // undefined values are not stored, so we get null back
    expect(result).toBe(null);
  });

  it('should handle complex nested objects', async () => {
    const complexObject = {
      user: {
        id: 123,
        profile: {
          name: 'Test',
          settings: {
            theme: 'dark',
            notifications: true,
          },
        },
      },
      tokens: ['token1', 'token2'],
    };
    
    await secureStorage.setItem('complex', complexObject);
    const result = await secureStorage.getItem('complex');
    expect(result).toEqual(complexObject);
  });

  it('should handle very long strings', async () => {
    const longString = 'a'.repeat(10000);
    await secureStorage.setItem('long', longString);
    const result = await secureStorage.getItem('long');
    expect(result).toBe(longString);
  });

  it('should handle special characters in keys', async () => {
    const specialKeys = ['key-with-dash', 'key_with_underscore', 'key.with.dot', 'key@with@at'];
    
    for (const key of specialKeys) {
      await secureStorage.setItem(key, 'value');
      const result = await secureStorage.getItem(key);
      expect(result).toBe('value');
    }
  });

  it('should not interfere with non-secure localStorage items', async () => {
    localStorage.setItem('regular_key', 'regular_value');
    
    await secureStorage.setItem('secure_key', 'secure_value');
    await secureStorage.clear();
    
    expect(localStorage.getItem('regular_key')).toBe('regular_value');
  });

  it('should clear all sensitive data on clearAllSensitiveData', async () => {
    await secureStorage.setItem(SecureStorageKeys.AUTH_TOKEN, 'token');
    localStorage.setItem('sb-weguvybnxlujnopqrvsd-auth-token', 'old-token');
    
    await clearAllSensitiveData();
    
    const secureToken = await secureStorage.getItem(SecureStorageKeys.AUTH_TOKEN);
    const localToken = localStorage.getItem('sb-weguvybnxlujnopqrvsd-auth-token');
    
    expect(secureToken).toBeNull();
    expect(localToken).toBeNull();
  });

  it('should migrate data from localStorage to secure storage', async () => {
    const oldToken = 'old-auth-token';
    localStorage.setItem('sb-weguvybnxlujnopqrvsd-auth-token', oldToken);
    
    await migrateToSecureStorage();
    
    const migratedToken = await secureStorage.getItem('sb-weguvybnxlujnopqrvsd-auth-token');
    const localToken = localStorage.getItem('sb-weguvybnxlujnopqrvsd-auth-token');
    
    expect(migratedToken).toBe(oldToken);
    expect(localToken).toBeNull();
  });
});
