import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock Capacitor Network - must be at top level for hoisting
vi.mock('@capacitor/network', () => ({
  Network: {
    getStatus: vi.fn(),
    addListener: vi.fn(),
  },
}));

// Mock offline storage - must be at top level for hoisting
vi.mock('../services/offlineStorage', () => ({
  offlineStorage: {
    set: vi.fn(),
    get: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
    has: vi.fn(),
    getAllKeys: vi.fn(),
  },
}));

import { SyncManager, type QueuedAction } from '../services/syncManager';
import { Network } from '@capacitor/network';
import { offlineStorage } from '../services/offlineStorage';

// Get typed mock references
const mockNetwork = vi.mocked(Network);
const mockOfflineStorage = vi.mocked(offlineStorage);

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('SyncManager Unit Tests', () => {
  let syncManager: SyncManager;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Get fresh instance for each test
    syncManager = SyncManager.getInstance();
    
    // Reset mock implementations
    mockNetwork.getStatus.mockResolvedValue({
      connected: true,
      connectionType: 'wifi',
    });
    mockNetwork.addListener.mockReturnValue(Promise.resolve({ remove: vi.fn() }));
    
    mockOfflineStorage.set.mockResolvedValue(undefined);
    mockOfflineStorage.get.mockResolvedValue(null);
    mockOfflineStorage.remove.mockResolvedValue(undefined);
    mockOfflineStorage.clear.mockResolvedValue(undefined);
    mockOfflineStorage.has.mockResolvedValue(false);
    mockOfflineStorage.getAllKeys.mockResolvedValue([]);
    
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true }),
    });
  });

  afterEach(async () => {
    await syncManager.cleanup();
    vi.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize successfully with network monitoring', async () => {
      mockNetwork.getStatus.mockResolvedValue({
        connected: true,
        connectionType: 'wifi',
      });

      await syncManager.initialize();

      expect(mockNetwork.getStatus).toHaveBeenCalled();
      expect(mockNetwork.addListener).toHaveBeenCalledWith(
        'networkStatusChange',
        expect.any(Function)
      );
      expect(mockOfflineStorage.set).toHaveBeenCalledWith(
        'network_status',
        expect.objectContaining({
          connected: true,
          connectionType: 'wifi',
        })
      );
    });

    it('should handle initialization errors gracefully', async () => {
      mockNetwork.getStatus.mockRejectedValue(new Error('Network error'));

      await expect(syncManager.initialize()).rejects.toThrow('SyncManager initialization failed');
    });

    it('should return singleton instance', () => {
      const instance1 = SyncManager.getInstance();
      const instance2 = SyncManager.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });

  describe('Network Status Management', () => {
    it('should get current network status', async () => {
      mockNetwork.getStatus.mockResolvedValue({
        connected: true,
        connectionType: 'cellular',
      });

      const status = await syncManager.getNetworkStatus();

      expect(status).toEqual({
        connected: true,
        connectionType: 'cellular',
      });
    });

    it('should handle network status errors', async () => {
      mockNetwork.getStatus.mockRejectedValue(new Error('Network unavailable'));

      const status = await syncManager.getNetworkStatus();

      expect(status).toEqual({
        connected: false,
        connectionType: 'unknown',
      });
    });

    it('should detect device online status', async () => {
      await syncManager.initialize();
      
      expect(syncManager.isDeviceOnline()).toBe(true);
    });

    it('should trigger sync when network comes online', async () => {
      // Start with offline status
      mockNetwork.getStatus.mockResolvedValue({
        connected: false,
        connectionType: 'none',
      });
      
      await syncManager.initialize();
      
      // Mock network listener callback
      const networkCallback = mockNetwork.addListener.mock.calls[0][1];
      
      // Simulate going from offline to online with queued actions
      mockOfflineStorage.get.mockResolvedValue([
        {
          id: 'test-action',
          type: 'CREATE',
          endpoint: '/test',
          data: {},
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ]);

      // Clear previous fetch calls and set up for online status
      mockFetch.mockClear();
      mockNetwork.getStatus.mockResolvedValue({
        connected: true,
        connectionType: 'wifi',
      });

      // Trigger network status change to online
      networkCallback({ connected: true, connectionType: 'wifi' });

      // Wait a bit for async operations
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Action Queueing', () => {
    it('should queue action when offline', async () => {
      await syncManager.initialize();
      
      mockOfflineStorage.get.mockResolvedValue([]); // Empty queue initially
      
      const actionId = await syncManager.queueAction('CREATE', '/products', { name: 'Test Product' });
      
      expect(actionId).toBeDefined();
      expect(typeof actionId).toBe('string');
      expect(mockOfflineStorage.set).toHaveBeenCalledWith(
        'sync_queue',
        expect.arrayContaining([
          expect.objectContaining({
            id: actionId,
            type: 'CREATE',
            endpoint: '/products',
            data: { name: 'Test Product' },
            retryCount: 0,
          }),
        ])
      );
    });

    it('should queue action with custom max retries', async () => {
      await syncManager.initialize();
      
      mockOfflineStorage.get.mockResolvedValue([]);
      
      await syncManager.queueAction('UPDATE', '/orders/123', { status: 'completed' }, 5);
      
      expect(mockOfflineStorage.set).toHaveBeenCalledWith(
        'sync_queue',
        expect.arrayContaining([
          expect.objectContaining({
            type: 'UPDATE',
            endpoint: '/orders/123',
            maxRetries: 5,
          }),
        ])
      );
    });

    it('should handle queueing errors', async () => {
      await syncManager.initialize();
      
      // Mock storage error on set operation
      mockOfflineStorage.get.mockResolvedValue([]);
      mockOfflineStorage.set.mockRejectedValueOnce(new Error('Storage error'));
      
      await expect(
        syncManager.queueAction('DELETE', '/products/456')
      ).rejects.toThrow('Failed to queue action for synchronization');
    });

    it('should attempt immediate sync when online', async () => {
      await syncManager.initialize();
      
      mockOfflineStorage.get.mockResolvedValue([]);
      
      // Clear previous fetch calls
      mockFetch.mockClear();
      
      await syncManager.queueAction('CREATE', '/test', {});
      
      // Wait a bit for async operations
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Should attempt to sync immediately since device is online
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Queue Management', () => {
    it('should get current queue', async () => {
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/test1',
          data: {},
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'action-2',
          type: 'UPDATE',
          endpoint: '/test2',
          data: {},
          timestamp: Date.now(),
          retryCount: 1,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const queue = await syncManager.getQueue();

      expect(queue).toEqual(mockQueue);
      expect(mockOfflineStorage.get).toHaveBeenCalledWith('sync_queue');
    });

    it('should return empty array when queue retrieval fails', async () => {
      mockOfflineStorage.get.mockRejectedValue(new Error('Storage error'));

      const queue = await syncManager.getQueue();

      expect(queue).toEqual([]);
    });

    it('should provide queue statistics', async () => {
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/test1',
          data: {},
          timestamp: Date.now() - 1000,
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'action-2',
          type: 'UPDATE',
          endpoint: '/test2',
          data: {},
          timestamp: Date.now(),
          retryCount: 3, // Failed action
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const stats = await syncManager.getQueueStats();

      expect(stats.totalActions).toBe(2);
      expect(stats.pendingActions).toBe(1);
      expect(stats.failedActions).toBe(1);
      expect(stats.oldestAction).toBeInstanceOf(Date);
    });

    it('should handle queue stats errors', async () => {
      mockOfflineStorage.get.mockRejectedValue(new Error('Storage error'));

      const stats = await syncManager.getQueueStats();

      expect(stats).toEqual({
        totalActions: 0,
        pendingActions: 0,
        failedActions: 0,
      });
    });

    it('should clear queue', async () => {
      await syncManager.clearQueue();

      expect(mockOfflineStorage.remove).toHaveBeenCalledWith('sync_queue');
    });

    it('should handle clear queue errors', async () => {
      mockOfflineStorage.remove.mockRejectedValue(new Error('Storage error'));

      await expect(syncManager.clearQueue()).rejects.toThrow('Failed to clear sync queue');
    });

    it('should clear failed actions', async () => {
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/test1',
          data: {},
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'action-2',
          type: 'UPDATE',
          endpoint: '/test2',
          data: {},
          timestamp: Date.now(),
          retryCount: 3, // Failed action
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const removedCount = await syncManager.clearFailedActions();

      expect(removedCount).toBe(1);
      expect(mockOfflineStorage.set).toHaveBeenCalledWith(
        'sync_queue',
        expect.arrayContaining([
          expect.objectContaining({ id: 'action-1' }),
        ])
      );
    });
  });

  describe('Synchronization Process', () => {
    it('should skip sync when offline', async () => {
      // Initialize with offline status
      mockNetwork.getStatus.mockResolvedValue({
        connected: false,
        connectionType: 'none',
      });
      
      await syncManager.initialize();

      const result = await syncManager.sync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Device is offline');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should skip sync when already in progress', async () => {
      await syncManager.initialize();
      
      mockOfflineStorage.get.mockResolvedValue([
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/test',
          data: {},
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ]);

      // Start two sync operations concurrently
      const [result1, result2] = await Promise.all([
        syncManager.sync(),
        syncManager.sync(),
      ]);

      // One should succeed, the other should be skipped
      const results = [result1, result2];
      const successCount = results.filter(r => r.success).length;
      const skipCount = results.filter(r => 
        !r.success && r.errors.includes('Sync already in progress')
      ).length;

      expect(successCount).toBe(1);
      expect(skipCount).toBe(1);
    });

    it('should process queued actions successfully', async () => {
      await syncManager.initialize();
      
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'action-2',
          type: 'UPDATE',
          endpoint: '/orders/123',
          data: { status: 'completed' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const result = await syncManager.sync();

      expect(result.success).toBe(true);
      expect(result.processedActions).toBe(2);
      expect(result.failedActions).toBe(0);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should handle API failures with retry logic', async () => {
      await syncManager.initialize();
      
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 2,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Server error' }),
      });

      const result = await syncManager.sync();

      expect(result.success).toBe(false);
      expect(result.processedActions).toBe(0);
      expect(result.failedActions).toBe(0); // Not failed yet, just incremented retry count
      expect(mockOfflineStorage.set).toHaveBeenCalledWith(
        'sync_queue',
        expect.arrayContaining([
          expect.objectContaining({
            id: 'action-1',
            retryCount: 1,
          }),
        ])
      );
    });

    it('should mark actions as failed after max retries', async () => {
      await syncManager.initialize();
      
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
          retryCount: 1, // One retry left before failing
          maxRetries: 2,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Server error' }),
      });

      const result = await syncManager.sync();

      expect(result.success).toBe(false);
      expect(result.failedActions).toBe(1);
      expect(result.errors).toContain('Action action-1 failed after 2 retries');
    });

    it('should handle network errors during sync', async () => {
      await syncManager.initialize();
      
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);
      mockFetch.mockRejectedValue(new Error('Network error'));

      const result = await syncManager.sync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Action action-1 failed: Error: Network error');
    });

    it('should process actions in batches', async () => {
      await syncManager.initialize();
      
      // Create more actions than the default batch size (10)
      const mockQueue: QueuedAction[] = Array.from({ length: 15 }, (_, i) => ({
        id: `action-${i}`,
        type: 'CREATE' as const,
        endpoint: `/test${i}`,
        data: {},
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: 3,
      }));

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const result = await syncManager.sync();

      expect(result.success).toBe(true);
      expect(result.processedActions).toBe(15);
      expect(mockFetch).toHaveBeenCalledTimes(15);
    });

    it('should handle sync process errors', async () => {
      await syncManager.initialize();
      
      // Mock storage error when trying to save the updated queue
      mockOfflineStorage.get.mockResolvedValue([
        {
          id: 'action-1',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ]);
      
      // Mock successful fetch but error when saving queue
      mockOfflineStorage.set.mockRejectedValueOnce(new Error('Storage error'));

      const result = await syncManager.sync();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Sync process failed: Error: Storage error');
    });
  });

  describe('HTTP Method Mapping', () => {
    it('should use correct HTTP methods for action types', async () => {
      await syncManager.initialize();
      
      const actions: QueuedAction[] = [
        {
          id: 'create-action',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'Product' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'update-action',
          type: 'UPDATE',
          endpoint: '/products/1',
          data: { name: 'Updated Product' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
        {
          id: 'delete-action',
          type: 'DELETE',
          endpoint: '/products/1',
          data: undefined,
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(actions);

      await syncManager.sync();

      // Verify correct HTTP methods were used
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/products'),
        expect.objectContaining({ method: 'POST' })
      );
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/products/1'),
        expect.objectContaining({ method: 'PUT' })
      );
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/products/1'),
        expect.objectContaining({ method: 'DELETE' })
      );
    });

    it('should include request body for CREATE and UPDATE actions', async () => {
      await syncManager.initialize();
      
      const actions: QueuedAction[] = [
        {
          id: 'create-action',
          type: 'CREATE',
          endpoint: '/products',
          data: { name: 'New Product' },
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(actions);

      await syncManager.sync();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'New Product' }),
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should not include request body for DELETE actions', async () => {
      await syncManager.initialize();
      
      const actions: QueuedAction[] = [
        {
          id: 'delete-action',
          type: 'DELETE',
          endpoint: '/products/1',
          data: undefined,
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(actions);

      await syncManager.sync();

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );

      // Verify no body was included
      const fetchCall = mockFetch.mock.calls[0][1];
      expect(fetchCall.body).toBeUndefined();
    });
  });

  describe('Configuration Management', () => {
    it('should update sync configuration', () => {
      const newConfig = {
        maxRetries: 5,
        retryDelay: 10000,
        batchSize: 20,
      };

      syncManager.updateConfig(newConfig);

      const config = syncManager.getConfig();
      expect(config.maxRetries).toBe(5);
      expect(config.retryDelay).toBe(10000);
      expect(config.batchSize).toBe(20);
    });

    it('should get current configuration', () => {
      const config = syncManager.getConfig();

      expect(config).toHaveProperty('maxRetries');
      expect(config).toHaveProperty('retryDelay');
      expect(config).toHaveProperty('batchSize');
      expect(config).toHaveProperty('syncInterval');
    });

    it('should restart periodic sync when interval is updated', async () => {
      await syncManager.initialize();

      syncManager.updateConfig({ syncInterval: 60000 });

      // Verify the configuration was updated
      const config = syncManager.getConfig();
      expect(config.syncInterval).toBe(60000);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources properly', async () => {
      const mockRemove = vi.fn();
      mockNetwork.addListener.mockReturnValue(Promise.resolve({ remove: mockRemove }));
      
      await syncManager.initialize();
      await syncManager.cleanup();

      expect(mockRemove).toHaveBeenCalled();
    });

    it('should handle cleanup when no resources exist', async () => {
      // Should not throw error when cleaning up uninitialized manager
      await expect(syncManager.cleanup()).resolves.not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty queue during sync', async () => {
      await syncManager.initialize();
      
      mockOfflineStorage.get.mockResolvedValue([]);

      const result = await syncManager.sync();

      expect(result.success).toBe(true);
      expect(result.processedActions).toBe(0);
      expect(result.failedActions).toBe(0);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should handle actions with no data', async () => {
      await syncManager.initialize();
      
      const mockQueue: QueuedAction[] = [
        {
          id: 'action-1',
          type: 'DELETE',
          endpoint: '/products/1',
          data: undefined,
          timestamp: Date.now(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockOfflineStorage.get.mockResolvedValue(mockQueue);

      const result = await syncManager.sync();

      expect(result.success).toBe(true);
      expect(result.processedActions).toBe(1);
    });

    it('should handle malformed queue data', async () => {
      await syncManager.initialize();
      
      // Mock malformed queue data - actions without required fields
      mockOfflineStorage.get.mockResolvedValue([
        {
          // Missing required fields like type, endpoint, etc.
          id: 'malformed-action',
        },
        null, // Invalid entry
        undefined, // Invalid entry
      ]);

      // Should handle gracefully without crashing
      const result = await syncManager.sync();

      // Since malformed actions can't be processed, sync should complete successfully with 0 processed
      expect(result.success).toBe(true);
      expect(result.processedActions).toBe(0);
    });
  });
});