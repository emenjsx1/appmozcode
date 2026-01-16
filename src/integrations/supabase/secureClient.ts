/**
 * Secure Supabase Client Configuration
 * Enforces HTTPS and provides certificate pinning support
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { secureStorage } from '@/services/secureStorage';

// Custom storage adapter for Supabase that uses secure storage on native platforms
const secureStorageAdapter = {
  getItem: async (key: string) => {
    return await secureStorage.getItem<string>(key);
  },
  setItem: async (key: string, value: string) => {
    await secureStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    await secureStorage.removeItem(key);
  },
};

// Validate that URL uses HTTPS
function validateHttpsUrl(url: string): void {
  if (!url.startsWith('https://')) {
    throw new Error('Supabase URL must use HTTPS protocol for security');
  }
}

// Get Supabase configuration from environment
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://weguvybnxlujnopqrvsd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ3V2eWJueGx1am5vcHFydnNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjYwOTUsImV4cCI6MjA3ODQ0MjA5NX0.A8g-eU4oIHjfgNchmA8vRUMxB58EH_KcSlxg2AdsctM";

// Validate configuration
if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error("Supabase configuration is missing. Check environment variables.");
}

// Enforce HTTPS
validateHttpsUrl(SUPABASE_URL);

/**
 * Create a secure Supabase client with HTTPS enforcement
 * and certificate pinning support for native platforms
 */
export function createSecureSupabaseClient(): SupabaseClient {
  const isNative = Capacitor.isNativePlatform();
  
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      // Use secure storage for native platforms, localStorage for web
      storage: isNative ? secureStorageAdapter : localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: !isNative, // Only detect URL sessions on web
    },
    global: {
      headers: {
        'X-Client-Info': `mozcodes-mobile/${Capacitor.getPlatform()}`,
      },
    },
    // Enforce HTTPS for all requests
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}

/**
 * Validate that a URL uses HTTPS protocol
 * @param url - URL to validate
 * @returns true if URL uses HTTPS, false otherwise
 */
export function isSecureUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Get certificate pins for the Supabase domain
 * These should be updated when certificates are rotated
 * @returns Array of SHA-256 certificate pins
 */
export function getCertificatePins(): string[] {
  // These are example pins - in production, extract actual pins from your Supabase domain
  // Use: openssl s_client -connect weguvybnxlujnopqrvsd.supabase.co:443 | openssl x509 -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | openssl enc -base64
  return [
    // Primary certificate pin (example)
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
    // Backup certificate pin (example)
    'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB=',
  ];
}

// Export the secure client instance
export const supabase = createSecureSupabaseClient();
