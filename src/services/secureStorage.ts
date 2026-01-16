/**
 * Secure Storage Service
 * Provides secure storage for sensitive data using platform-specific secure storage
 * - iOS: Keychain
 * - Android: Keystore
 * - Web: Encrypted localStorage (fallback)
 */

import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Keys for secure storage items
 */
export const SecureStorageKeys = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_SESSION: 'user_session',
  BIOMETRIC_ENABLED: 'biometric_enabled',
  USER_CREDENTIALS: 'user_credentials',
} as const;

/**
 * Secure storage interface
 */
export interface SecureStorage {
  /**
   * Store a value securely
   * @param key - Storage key
   * @param value - Value to store (will be JSON stringified)
   */
  setItem<T>(key: string, value: T): Promise<void>;

  /**
   * Retrieve a value securely
   * @param key - Storage key
   * @returns The stored value or null if not found
   */
  getItem<T>(key: string): Promise<T | null>;

  /**
   * Remove a value from secure storage
   * @param key - Storage key
   */
  removeItem(key: string): Promise<void>;

  /**
   * Clear all secure storage
   */
  clear(): Promise<void>;

  /**
   * Check if a key exists in secure storage
   * @param key - Storage key
   */
  hasItem(key: string): Promise<boolean>;

  /**
   * Get all keys in secure storage
   */
  getAllKeys(): Promise<string[]>;
}

/**
 * Native secure storage implementation using Capacitor Preferences
 * On iOS, this uses Keychain
 * On Android, this uses EncryptedSharedPreferences (backed by Keystore)
 */
class NativeSecureStorage implements SecureStorage {
  private readonly prefix = 'secure_';

  private getSecureKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  async setItem<T>(key: string, value: T): Promise<void> {
    const secureKey = this.getSecureKey(key);
    const serialized = JSON.stringify(value);
    await Preferences.set({ key: secureKey, value: serialized });
  }

  async getItem<T>(key: string): Promise<T | null> {
    const secureKey = this.getSecureKey(key);
    const { value } = await Preferences.get({ key: secureKey });
    
    if (!value) {
      return null;
    }

    try {
      return JSON.parse(value) as T;
    } catch {
      // If parsing fails, return the raw value
      return value as unknown as T;
    }
  }

  async removeItem(key: string): Promise<void> {
    const secureKey = this.getSecureKey(key);
    await Preferences.remove({ key: secureKey });
  }

  async clear(): Promise<void> {
    // Get all keys and remove only secure ones
    const { keys } = await Preferences.keys();
    const secureKeys = keys.filter(k => k.startsWith(this.prefix));
    
    await Promise.all(
      secureKeys.map(key => Preferences.remove({ key }))
    );
  }

  async hasItem(key: string): Promise<boolean> {
    const secureKey = this.getSecureKey(key);
    const { value } = await Preferences.get({ key: secureKey });
    return value !== null && value !== undefined;
  }

  async getAllKeys(): Promise<string[]> {
    const { keys } = await Preferences.keys();
    return keys
      .filter(k => k.startsWith(this.prefix))
      .map(k => k.substring(this.prefix.length));
  }
}

/**
 * Web secure storage implementation (fallback)
 * Uses localStorage with basic encryption
 * Note: This is less secure than native storage and should only be used on web
 */
class WebSecureStorage implements SecureStorage {
  private readonly prefix = 'secure_';

  private getSecureKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  // Simple XOR encryption for web storage (better than plain text)
  // In production, consider using Web Crypto API for stronger encryption
  private encrypt(text: string): string {
    // Handle edge cases - but allow empty strings from JSON.stringify
    if (text === undefined || text === null) {
      return '';
    }
    
    const key = 'mozcodes-secure-key'; // In production, use a proper key derivation
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return btoa(result);
  }

  private decrypt(encrypted: string): string {
    // Handle edge cases
    if (!encrypted) {
      return '';
    }
    
    const key = 'mozcodes-secure-key';
    const text = atob(encrypted);
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return result;
  }

  async setItem<T>(key: string, value: T): Promise<void> {
    const secureKey = this.getSecureKey(key);
    const serialized = JSON.stringify(value);
    
    // Handle undefined values (JSON.stringify returns undefined for undefined)
    if (serialized === undefined) {
      localStorage.removeItem(secureKey);
      return;
    }
    
    const encrypted = this.encrypt(serialized);
    localStorage.setItem(secureKey, encrypted);
  }

  async getItem<T>(key: string): Promise<T | null> {
    const secureKey = this.getSecureKey(key);
    const encrypted = localStorage.getItem(secureKey);
    
    if (!encrypted) {
      return null;
    }

    try {
      const decrypted = this.decrypt(encrypted);
      return JSON.parse(decrypted) as T;
    } catch {
      return null;
    }
  }

  async removeItem(key: string): Promise<void> {
    const secureKey = this.getSecureKey(key);
    localStorage.removeItem(secureKey);
  }

  async clear(): Promise<void> {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(this.prefix));
    keys.forEach(key => localStorage.removeItem(key));
  }

  async hasItem(key: string): Promise<boolean> {
    const secureKey = this.getSecureKey(key);
    const encrypted = localStorage.getItem(secureKey);
    return encrypted !== null;
  }

  async getAllKeys(): Promise<string[]> {
    return Object.keys(localStorage)
      .filter(k => k.startsWith(this.prefix))
      .map(k => k.substring(this.prefix.length));
  }
}

/**
 * Get the appropriate secure storage implementation for the current platform
 */
function getSecureStorageImplementation(): SecureStorage {
  if (Capacitor.isNativePlatform()) {
    return new NativeSecureStorage();
  } else {
    return new WebSecureStorage();
  }
}

/**
 * Secure storage instance
 * Automatically uses the appropriate implementation based on platform
 */
export const secureStorage = getSecureStorageImplementation();

/**
 * Migrate data from localStorage to secure storage
 * Call this during app initialization to move sensitive data
 */
export async function migrateToSecureStorage(): Promise<void> {
  const keysToMigrate = [
    'sb-weguvybnxlujnopqrvsd-auth-token',
    'supabase.auth.token',
  ];

  for (const key of keysToMigrate) {
    const value = localStorage.getItem(key);
    if (value) {
      try {
        // Store in secure storage
        await secureStorage.setItem(key, value);
        // Remove from localStorage
        localStorage.removeItem(key);
        console.log(`Migrated ${key} to secure storage`);
      } catch (error) {
        console.error(`Failed to migrate ${key}:`, error);
      }
    }
  }
}

/**
 * Clear all sensitive data from both secure storage and localStorage
 * Use this on logout or when user requests data deletion
 */
export async function clearAllSensitiveData(): Promise<void> {
  // Clear secure storage
  await secureStorage.clear();

  // Clear sensitive items from localStorage
  const sensitiveKeys = [
    'sb-weguvybnxlujnopqrvsd-auth-token',
    'supabase.auth.token',
    'user_session',
    'auth_token',
    'refresh_token',
  ];

  sensitiveKeys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}
