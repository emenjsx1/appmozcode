import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkForUpdates, promptUpdate, applyUpdate, setupAutoUpdateCheck } from '../services/appUpdate';

/**
 * Integration tests for app update functionality in App.tsx
 * Feature: mobile-app-deployment
 * Requirements: 9.2, 9.4
 */
describe('App Update Integration Tests', () => {
  beforeEach(() => {
    // Mock fetch for API calls
    global.fetch = vi.fn();
    
    // Mock window.open for store redirects
    global.open = vi.fn();
    
    // Mock alert and confirm
    global.alert = vi.fn();
    global.confirm = vi.fn();
    
    // Mock import.meta.env
    vi.stubEnv('VITE_APP_VERSION', '1.0.0');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('Update checking on app launch', () => {
    it('should check for updates when app launches', async () => {
      // Mock API response with no update available
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          version: '1.0.0',
          minimumVersion: '1.0.0',
        }),
      });

      const versionInfo = await checkForUpdates({
        apiEndpoint: '/api/app-version',
      });

      expect(versionInfo.updateAvailable).toBe(false);
      expect(versionInfo.current).toBe('1.0.0');
      expect(versionInfo.latest).toBe('1.0.0');
    });

    it('should detect when update is available on launch', async () => {
      // Mock API response with update available
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          version: '1.1.0',
          minimumVersion: '1.0.0',
          releaseNotes: 'New features and bug fixes',
        }),
      });

      const versionInfo = await checkForUpdates({
        apiEndpoint: '/api/app-version',
      });

      expect(versionInfo.updateAvailable).toBe(true);
      expect(versionInfo.current).toBe('1.0.0');
      expect(versionInfo.latest).toBe('1.1.0');
      expect(versionInfo.forceUpdate).toBe(false);
    });

    it('should detect critical updates on launch', async () => {
      // Mock API response with critical update
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          version: '2.0.0',
          minimumVersion: '1.5.0', // Current version 1.0.0 is below minimum
          releaseNotes: 'Critical security update',
        }),
      });

      const versionInfo = await checkForUpdates({
        apiEndpoint: '/api/app-version',
      });

      expect(versionInfo.updateAvailable).toBe(true);
      expect(versionInfo.forceUpdate).toBe(true);
    });
  });

  describe('Update dialog display', () => {
    it('should show update dialog when update is available', () => {
      const versionInfo = {
        current: '1.0.0',
        latest: '1.1.0',
        updateAvailable: true,
        forceUpdate: false,
        releaseNotes: 'New features',
      };

      const onUpdate = vi.fn();
      const onSkip = vi.fn();

      // Mock user clicking "OK" to update
      (global.confirm as any).mockReturnValueOnce(true);

      promptUpdate(versionInfo, onUpdate, onSkip);

      expect(global.confirm).toHaveBeenCalled();
      expect(onUpdate).toHaveBeenCalled();
      expect(onSkip).not.toHaveBeenCalled();
    });

    it('should allow skipping non-critical updates', () => {
      const versionInfo = {
        current: '1.0.0',
        latest: '1.1.0',
        updateAvailable: true,
        forceUpdate: false,
      };

      const onUpdate = vi.fn();
      const onSkip = vi.fn();

      // Mock user clicking "Cancel" to skip
      (global.confirm as any).mockReturnValueOnce(false);

      promptUpdate(versionInfo, onUpdate, onSkip);

      expect(global.confirm).toHaveBeenCalled();
      expect(onUpdate).not.toHaveBeenCalled();
      expect(onSkip).toHaveBeenCalled();
    });

    it('should not allow skipping critical updates', () => {
      const versionInfo = {
        current: '1.0.0',
        latest: '2.0.0',
        updateAvailable: true,
        forceUpdate: true,
      };

      const onUpdate = vi.fn();
      const onSkip = vi.fn();

      promptUpdate(versionInfo, onUpdate, onSkip);

      // For force updates, alert is used instead of confirm
      expect(global.alert).toHaveBeenCalled();
      expect(onUpdate).toHaveBeenCalled();
      expect(onSkip).not.toHaveBeenCalled();
    });
  });

  describe('Blocking app usage for critical updates', () => {
    it('should force update when critical update is required', () => {
      const versionInfo = {
        current: '1.0.0',
        latest: '2.0.0',
        updateAvailable: true,
        forceUpdate: true,
        releaseNotes: 'Critical security update - you must update to continue',
      };

      const onUpdate = vi.fn();

      promptUpdate(versionInfo, onUpdate);

      // Alert should be shown (not confirm)
      expect(global.alert).toHaveBeenCalled();
      
      // Update callback should be called immediately
      expect(onUpdate).toHaveBeenCalled();
    });

    it('should apply update when user accepts critical update', async () => {
      const versionInfo = {
        current: '1.0.0',
        latest: '2.0.0',
        updateAvailable: true,
        forceUpdate: true,
        downloadUrl: 'https://example.com/download',
      };

      await applyUpdate(versionInfo);

      // Should open the download URL
      expect(global.open).toHaveBeenCalledWith('https://example.com/download', '_system');
    });
  });

  describe('Automatic update checking', () => {
    it('should set up periodic update checks', async () => {
      vi.useFakeTimers();

      const onUpdateAvailable = vi.fn();
      
      // Mock API response
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({
          version: '1.1.0',
          minimumVersion: '1.0.0',
        }),
      });

      const stopAutoUpdateCheck = setupAutoUpdateCheck(
        {
          apiEndpoint: '/api/app-version',
          checkInterval: 1000, // 1 second for testing
        },
        onUpdateAvailable
      );

      // Fast-forward time by 1 second
      await vi.advanceTimersByTimeAsync(1000);

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(onUpdateAvailable).toHaveBeenCalled();

      // Cleanup
      stopAutoUpdateCheck();
      vi.useRealTimers();
    });

    it('should stop checking when cleanup function is called', async () => {
      vi.useFakeTimers();

      const onUpdateAvailable = vi.fn();
      
      const stopAutoUpdateCheck = setupAutoUpdateCheck(
        {
          apiEndpoint: '/api/app-version',
          checkInterval: 1000,
        },
        onUpdateAvailable
      );

      // Stop checking immediately
      stopAutoUpdateCheck();

      // Fast-forward time
      await vi.advanceTimersByTimeAsync(2000);

      // Callback should not be called after cleanup
      expect(onUpdateAvailable).not.toHaveBeenCalled();

      vi.useRealTimers();
    });
  });

  describe('Error handling', () => {
    it('should handle network errors gracefully', async () => {
      // Mock fetch to throw network error
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      const versionInfo = await checkForUpdates({
        apiEndpoint: '/api/app-version',
      });

      // Should return current version info without crashing
      expect(versionInfo.updateAvailable).toBe(false);
      expect(versionInfo.current).toBe('1.0.0');
    });

    it('should handle API errors during update check', async () => {
      // Mock API returning error response
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Internal Server Error',
      });

      const versionInfo = await checkForUpdates({
        apiEndpoint: '/api/app-version',
      });

      // Should return current version info without crashing
      expect(versionInfo.updateAvailable).toBe(false);
    });
  });
});
