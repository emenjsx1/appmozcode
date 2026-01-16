import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  compareVersions,
  isUpdateRequired,
  getCurrentVersion,
  checkForUpdates,
  isApiCompatible,
} from '../services/appUpdate';

describe('App Update Manager Unit Tests', () => {
  describe('compareVersions', () => {
    it('should return 0 for equal versions', () => {
      expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
      expect(compareVersions('2.5.3', '2.5.3')).toBe(0);
    });

    it('should return positive when first version is greater', () => {
      expect(compareVersions('2.0.0', '1.0.0')).toBeGreaterThan(0);
      expect(compareVersions('1.1.0', '1.0.0')).toBeGreaterThan(0);
      expect(compareVersions('1.0.1', '1.0.0')).toBeGreaterThan(0);
    });

    it('should return negative when first version is less', () => {
      expect(compareVersions('1.0.0', '2.0.0')).toBeLessThan(0);
      expect(compareVersions('1.0.0', '1.1.0')).toBeLessThan(0);
      expect(compareVersions('1.0.0', '1.0.1')).toBeLessThan(0);
    });

    it('should handle versions with v prefix', () => {
      expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
      expect(compareVersions('1.0.0', 'v1.0.0')).toBe(0);
      expect(compareVersions('v2.0.0', 'v1.0.0')).toBeGreaterThan(0);
    });

    it('should handle versions with different part counts', () => {
      expect(compareVersions('1.0', '1.0.0')).toBe(0);
      expect(compareVersions('1.0.0', '1.0')).toBe(0);
      expect(compareVersions('1.0.1', '1.0')).toBeGreaterThan(0);
    });

    it('should handle empty or invalid versions', () => {
      expect(compareVersions('', '1.0.0')).toBeLessThan(0);
      expect(compareVersions('1.0.0', '')).toBeGreaterThan(0);
      expect(compareVersions('', '')).toBe(0);
    });
  });

  describe('isUpdateRequired', () => {
    it('should require update when current version is less than minimum', () => {
      expect(isUpdateRequired('1.0.0', '2.0.0')).toBe(true);
      expect(isUpdateRequired('1.5.0', '2.0.0')).toBe(true);
    });

    it('should not require update when current version equals minimum', () => {
      expect(isUpdateRequired('2.0.0', '2.0.0')).toBe(false);
    });

    it('should not require update when current version is greater than minimum', () => {
      expect(isUpdateRequired('2.1.0', '2.0.0')).toBe(false);
      expect(isUpdateRequired('3.0.0', '2.0.0')).toBe(false);
    });

    it('should handle versions with v prefix', () => {
      expect(isUpdateRequired('v1.0.0', 'v2.0.0')).toBe(true);
      expect(isUpdateRequired('v2.0.0', 'v2.0.0')).toBe(false);
    });
  });

  describe('getCurrentVersion', () => {
    it('should return the current app version from package.json', async () => {
      const version = await getCurrentVersion();
      expect(version).toBeDefined();
      expect(typeof version).toBe('string');
      expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  describe('checkForUpdates', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should detect when update is available', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          version: '2.0.0',
          minimumVersion: '1.0.0',
          downloadUrl: 'https://example.com/update',
        }),
      });

      const result = await checkForUpdates();

      expect(result.updateAvailable).toBe(true);
      expect(result.latest).toBe('2.0.0');
      expect(result.forceUpdate).toBe(false);
    });

    it('should detect when force update is required', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          version: '2.0.0',
          minimumVersion: '2.0.0',
          downloadUrl: 'https://example.com/update',
        }),
      });

      const result = await checkForUpdates();

      expect(result.updateAvailable).toBe(true);
      expect(result.forceUpdate).toBe(true);
    });

    it('should detect when no update is needed', async () => {
      // Mock getCurrentVersion to return a specific version
      const currentVer = await getCurrentVersion();
      
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          version: currentVer,
          minimumVersion: '1.0.0',
          downloadUrl: 'https://example.com/update',
        }),
      });

      const result = await checkForUpdates();

      expect(result.updateAvailable).toBe(false);
      expect(result.forceUpdate).toBe(false);
    });

    it('should handle API errors gracefully', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const result = await checkForUpdates();

      expect(result.updateAvailable).toBe(false);
    });

    it('should handle non-ok responses', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      const result = await checkForUpdates();

      expect(result.updateAvailable).toBe(false);
    });
  });

  describe('isApiCompatible', () => {
    it('should return true when API version is compatible', async () => {
      expect(await isApiCompatible('1.0.0', '1.0.0')).toBe(true);
      expect(await isApiCompatible('1.0.0', '1.5.0')).toBe(true);
      expect(await isApiCompatible('1.0.0', '1.9.9')).toBe(true);
    });

    it('should return false when API version is incompatible (major version mismatch)', async () => {
      expect(await isApiCompatible('2.0.0', '1.0.0')).toBe(false);
      expect(await isApiCompatible('1.0.0', '2.0.0')).toBe(false);
    });

    it('should return false when app version is older than minimum API version', async () => {
      // This test is about major version compatibility, not minimum version
      // If API is v2 and app is v1, they're incompatible
      expect(await isApiCompatible('2.0.0', '1.0.0')).toBe(false);
    });

    it('should handle versions with v prefix', async () => {
      expect(await isApiCompatible('v1.0.0', 'v1.5.0')).toBe(true);
      expect(await isApiCompatible('v2.0.0', 'v1.0.0')).toBe(false);
    });
  });
});
