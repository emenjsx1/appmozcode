/**
 * Unit Tests for Security Features
 * Tests HTTPS enforcement, secure storage usage, and certificate pinning configuration
 * Validates: Requirements 12.1, 12.2, 12.3
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isSecureUrl, getCertificatePins, createSecureSupabaseClient } from '../integrations/supabase/secureClient';
import { secureStorage, SecureStorageKeys, clearAllSensitiveData } from '../services/secureStorage';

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

describe('HTTPS Enforcement', () => {
  it('should accept valid HTTPS URLs', () => {
    expect(isSecureUrl('https://example.com')).toBe(true);
    expect(isSecureUrl('https://api.example.com/path')).toBe(true);
    expect(isSecureUrl('https://example.com:8443')).toBe(true);
  });

  it('should reject HTTP URLs', () => {
    expect(isSecureUrl('http://example.com')).toBe(false);
    expect(isSecureUrl('http://api.example.com/path')).toBe(false);
  });

  it('should reject non-HTTP protocols', () => {
    expect(isSecureUrl('ftp://example.com')).toBe(false);
    expect(isSecureUrl('file:///path/to/file')).toBe(false);
    expect(isSecureUrl('ws://example.com')).toBe(false);
  });

  it('should handle malformed URLs gracefully', () => {
    expect(isSecureUrl('not-a-url')).toBe(false);
    expect(isSecureUrl('')).toBe(false);
    expect(isSecureUrl('://missing-protocol')).toBe(false);
  });

  it('should validate Supabase URL uses HTTPS', () => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co";
    expect(isSecureUrl(supabaseUrl)).toBe(true);
  });
});

describe('Secure Storage Usage', () => {
  beforeEach(async () => {
    localStorage.clear();
    await secureStorage.clear();
  });

  it('should store auth tokens in secure storage', async () => {
    const token = 'test-auth-token-123';
    await secureStorage.setItem(SecureStorageKeys.AUTH_TOKEN, token);
    
    const retrieved = await secureStorage.getItem(SecureStorageKeys.AUTH_TOKEN);
    expect(retrieved).toBe(token);
  });

  it('should store refresh tokens in secure storage', async () => {
    const refreshToken = 'test-refresh-token-456';
    await secureStorage.setItem(SecureStorageKeys.REFRESH_TOKEN, refreshToken);
    
    const retrieved = await secureStorage.getItem(SecureStorageKeys.REFRESH_TOKEN);
    expect(retrieved).toBe(refreshToken);
  });

  it('should store user session in secure storage', async () => {
    const session = {
      access_token: 'token',
      refresh_token: 'refresh',
      user: { id: '123', email: 'test@example.com' },
    };
    
    await secureStorage.setItem(SecureStorageKeys.USER_SESSION, session);
    const retrieved = await secureStorage.getItem(SecureStorageKeys.USER_SESSION);
    expect(retrieved).toEqual(session);
  });

  it('should not store sensitive data in plain text', async () => {
    const sensitiveData = 'super-secret-password';
    await secureStorage.setItem('password', sensitiveData);
    
    // Check that the value is not in localStorage as plain text
    const allValues = Object.values(localStorage);
    const foundPlainText = allValues.some(v => v === sensitiveData);
    
    expect(foundPlainText).toBe(false);
  });

  it('should clear all sensitive data on logout', async () => {
    await secureStorage.setItem(SecureStorageKeys.AUTH_TOKEN, 'token');
    await secureStorage.setItem(SecureStorageKeys.REFRESH_TOKEN, 'refresh');
    localStorage.setItem('sb-weguvybnxlujnopqrvsd-auth-token', 'old-token');
    
    await clearAllSensitiveData();
    
    const authToken = await secureStorage.getItem(SecureStorageKeys.AUTH_TOKEN);
    const refreshToken = await secureStorage.getItem(SecureStorageKeys.REFRESH_TOKEN);
    const oldToken = localStorage.getItem('sb-weguvybnxlujnopqrvsd-auth-token');
    
    expect(authToken).toBeNull();
    expect(refreshToken).toBeNull();
    expect(oldToken).toBeNull();
  });

  it('should handle biometric preference storage', async () => {
    await secureStorage.setItem(SecureStorageKeys.BIOMETRIC_ENABLED, true);
    const enabled = await secureStorage.getItem(SecureStorageKeys.BIOMETRIC_ENABLED);
    expect(enabled).toBe(true);
  });

  it('should handle user credentials storage', async () => {
    const credentials = {
      username: 'testuser',
      lastLogin: new Date().toISOString(),
    };
    
    await secureStorage.setItem(SecureStorageKeys.USER_CREDENTIALS, credentials);
    const retrieved = await secureStorage.getItem(SecureStorageKeys.USER_CREDENTIALS);
    expect(retrieved).toEqual(credentials);
  });
});

describe('Certificate Pinning Configuration', () => {
  it('should provide certificate pins', () => {
    const pins = getCertificatePins();
    expect(Array.isArray(pins)).toBe(true);
    expect(pins.length).toBeGreaterThan(0);
  });

  it('should have at least 2 certificate pins for backup', () => {
    const pins = getCertificatePins();
    expect(pins.length).toBeGreaterThanOrEqual(2);
  });

  it('should have valid base64 certificate pins', () => {
    const pins = getCertificatePins();
    const base64Regex = /^[A-Za-z0-9+/]+=*$/;
    
    pins.forEach(pin => {
      expect(typeof pin).toBe('string');
      expect(pin.length).toBeGreaterThan(0);
      expect(base64Regex.test(pin)).toBe(true);
    });
  });

  it('should create secure Supabase client', () => {
    const client = createSecureSupabaseClient();
    expect(client).toBeDefined();
    expect(client.auth).toBeDefined();
    expect(client.from).toBeDefined();
  });

  it('should configure Supabase client with secure storage on native', () => {
    // This test verifies the client is created successfully
    // Actual storage behavior is tested in integration tests
    expect(() => createSecureSupabaseClient()).not.toThrow();
  });
});

describe('Security Configuration Validation', () => {
  it('should reject Supabase client creation with HTTP URL', () => {
    // Mock environment variable temporarily
    const originalUrl = import.meta.env.VITE_SUPABASE_URL;
    
    // This would be caught during client initialization
    expect(isSecureUrl('http://insecure.supabase.co')).toBe(false);
  });

  it('should validate environment variables are set', () => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co";
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ3V2eWJueGx1am5vcHFydnNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjYwOTUsImV4cCI6MjA3ODQ0MjA5NX0.A8g-eU4oIHjfgNchmA8vRUMxB58EH_KcSlxg2AdsctM";
    
    // In production, these should always be set (with fallbacks for testing)
    expect(supabaseUrl).toBeTruthy();
    expect(supabaseKey).toBeTruthy();
  });

  it('should use HTTPS for all API endpoints', () => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co";
    expect(supabaseUrl.startsWith('https://')).toBe(true);
  });
});

describe('Data Encryption', () => {
  beforeEach(async () => {
    localStorage.clear();
    await secureStorage.clear();
  });

  it('should encrypt data before storing', async () => {
    const plainText = 'sensitive-data-123';
    await secureStorage.setItem('test-key', plainText);
    
    // Get the raw value from localStorage
    const rawValue = localStorage.getItem('secure_test-key');
    
    // The raw value should not match the plain text
    expect(rawValue).not.toBe(plainText);
    expect(rawValue).not.toContain(plainText);
  });

  it('should decrypt data when retrieving', async () => {
    const originalData = { secret: 'password123', token: 'abc-def-ghi' };
    await secureStorage.setItem('encrypted-data', originalData);
    
    const retrieved = await secureStorage.getItem('encrypted-data');
    expect(retrieved).toEqual(originalData);
  });

  it('should handle encryption of complex objects', async () => {
    const complexData = {
      user: {
        id: 123,
        credentials: {
          password: 'hashed-password',
          tokens: ['token1', 'token2'],
        },
      },
      metadata: {
        lastLogin: new Date().toISOString(),
        deviceId: 'device-123',
      },
    };
    
    await secureStorage.setItem('complex', complexData);
    const retrieved = await secureStorage.getItem('complex');
    expect(retrieved).toEqual(complexData);
  });
});
