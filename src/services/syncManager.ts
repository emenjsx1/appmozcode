import { Network } from '@capacitor/network';
import { offlineStorage } from './offlineStorage';

/**
 * Interface for queued actions that need to be synchronized
 */
interface QueuedAction {
  id: string;
  type: 'CREATE' | 'UPDATE' | 'DELETE';
  endpoint: string;
  data?: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

/**
 * Interface for sync configuration
 */
interface SyncConfig {
  maxRetries: number;
  retryDelay: number; // milliseconds
  batchSize: number;
  syncInterval: number; // milliseconds
}

/**
 * Network status interface
 */
interface NetworkStatus {
  connected: boolean;
  connectionType: string;
}

/**
 * Sync result interface
 */
interface SyncResult {
  success: boolean;
  processedActions: number;
  failedActions: number;
  errors: string[];
}

/**
 * Sync Manager for handling offline-to-online synchronization
 * Manages queued actions and network status monitoring
 */
export class SyncManager {
  private static instance: SyncManager;
  private isOnline: boolean = true;
  private syncInProgress: boolean = false;
  private syncInterval: NodeJS.Timeout | null = null;
  private networkListener: any = null;
  
  private readonly config: SyncConfig = {
    maxRetries: 3,
    retryDelay: 5000, // 5 seconds
    batchSize: 10,
    syncInterval: 30000, // 30 seconds
  };

  private readonly QUEUE_KEY = 'sync_queue';
  private readonly NETWORK_STATUS_KEY = 'network_status';

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): SyncManager {
    if (!SyncManager.instance) {
      SyncManager.instance = new SyncManager();
    }
    return SyncManager.instance;
  }

  /**
   * Initialize sync manager with network monitoring
   */
  async initialize(): Promise<void> {
    try {
      // Get initial network status
      const status = await Network.getStatus();
      this.isOnline = status.connected;
      
      // Store network status
      await offlineStorage.set(this.NETWORK_STATUS_KEY, {
        connected: status.connected,
        connectionType: status.connectionType,
        timestamp: Date.now(),
      });

      // Set up network status listener
      this.networkListener = await Network.addListener('networkStatusChange', async (status) => {
        const wasOnline = this.isOnline;
        this.isOnline = status.connected;

        // Store updated network status
        await offlineStorage.set(this.NETWORK_STATUS_KEY, {
          connected: status.connected,
          connectionType: status.connectionType,
          timestamp: Date.now(),
        });

        // If we just came online, trigger sync
        if (!wasOnline && this.isOnline) {
          console.log('Network connection restored, starting sync...');
          await this.sync();
        }
      });

      // Start periodic sync if online
      if (this.isOnline) {
        this.startPeriodicSync();
      }

      console.log('SyncManager initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SyncManager:', error);
      throw new Error('SyncManager initialization failed');
    }
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    if (this.networkListener) {
      this.networkListener.remove();
      this.networkListener = null;
    }

    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Get current network status
   */
  async getNetworkStatus(): Promise<NetworkStatus> {
    try {
      const status = await Network.getStatus();
      return {
        connected: status.connected,
        connectionType: status.connectionType,
      };
    } catch (error) {
      console.error('Failed to get network status:', error);
      return {
        connected: false,
        connectionType: 'unknown',
      };
    }
  }

  /**
   * Check if device is currently online
   */
  isDeviceOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Queue an action for later synchronization
   */
  async queueAction(
    type: QueuedAction['type'],
    endpoint: string,
    data?: any,
    maxRetries: number = this.config.maxRetries
  ): Promise<string> {
    const actionId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const action: QueuedAction = {
      id: actionId,
      type,
      endpoint,
      data,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries,
    };

    try {
      // Get existing queue
      const queue = await this.getQueue();
      
      // Add new action
      queue.push(action);
      
      // Save updated queue
      await offlineStorage.set(this.QUEUE_KEY, queue);
      
      console.log(`Action queued: ${type} ${endpoint} (ID: ${actionId})`);
      
      // Try to sync immediately if online
      if (this.isOnline && !this.syncInProgress) {
        this.sync().catch(error => {
          console.error('Failed to sync after queueing action:', error);
        });
      }
      
      return actionId;
    } catch (error) {
      console.error('Failed to queue action:', error);
      throw new Error('Failed to queue action for synchronization');
    }
  }

  /**
   * Get the current sync queue
   */
  async getQueue(): Promise<QueuedAction[]> {
    try {
      const queue = await offlineStorage.get<QueuedAction[]>(this.QUEUE_KEY);
      return queue || [];
    } catch (error) {
      console.error('Failed to get sync queue:', error);
      return [];
    }
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{
    totalActions: number;
    pendingActions: number;
    failedActions: number;
    oldestAction?: Date;
  }> {
    try {
      const queue = await this.getQueue();
      const failedActions = queue.filter(action => action.retryCount >= action.maxRetries);
      const pendingActions = queue.filter(action => action.retryCount < action.maxRetries);
      
      const oldestTimestamp = queue.length > 0 
        ? Math.min(...queue.map(action => action.timestamp))
        : null;

      return {
        totalActions: queue.length,
        pendingActions: pendingActions.length,
        failedActions: failedActions.length,
        oldestAction: oldestTimestamp ? new Date(oldestTimestamp) : undefined,
      };
    } catch (error) {
      console.error('Failed to get queue stats:', error);
      return {
        totalActions: 0,
        pendingActions: 0,
        failedActions: 0,
      };
    }
  }

  /**
   * Process queued actions when online
   */
  async sync(): Promise<SyncResult> {
    if (!this.isOnline) {
      console.log('Device is offline, skipping sync');
      return {
        success: false,
        processedActions: 0,
        failedActions: 0,
        errors: ['Device is offline'],
      };
    }

    if (this.syncInProgress) {
      console.log('Sync already in progress, skipping');
      return {
        success: false,
        processedActions: 0,
        failedActions: 0,
        errors: ['Sync already in progress'],
      };
    }

    this.syncInProgress = true;
    const errors: string[] = [];
    let processedActions = 0;
    let failedActions = 0;

    try {
      console.log('Starting sync process...');
      
      const queue = await this.getQueue();
      // Filter out malformed entries and only keep valid actions
      const validActions = queue.filter(action => 
        action && 
        typeof action === 'object' && 
        action.id && 
        action.type && 
        action.endpoint &&
        typeof action.retryCount === 'number' &&
        typeof action.maxRetries === 'number'
      );
      const pendingActions = validActions.filter(action => action.retryCount < action.maxRetries);
      
      if (pendingActions.length === 0) {
        console.log('No pending actions to sync');
        return {
          success: true,
          processedActions: 0,
          failedActions: 0,
          errors: [],
        };
      }

      console.log(`Processing ${pendingActions.length} pending actions...`);

      // Process actions in batches
      const batches = this.chunkArray(pendingActions, this.config.batchSize);
      
      for (const batch of batches) {
        const batchResults = await Promise.allSettled(
          batch.map(action => this.processAction(action))
        );

        // Update queue based on results
        for (let i = 0; i < batch.length; i++) {
          const action = batch[i];
          const result = batchResults[i];

          if (result.status === 'fulfilled' && result.value.success) {
            // Remove successful action from queue
            const actionIndex = queue.findIndex(q => q.id === action.id);
            if (actionIndex !== -1) {
              queue.splice(actionIndex, 1);
              processedActions++;
            }
          } else {
            // Increment retry count for failed action
            const actionIndex = queue.findIndex(q => q.id === action.id);
            if (actionIndex !== -1) {
              queue[actionIndex].retryCount++;
              
              if (queue[actionIndex].retryCount >= queue[actionIndex].maxRetries) {
                failedActions++;
                errors.push(`Action ${action.id} failed after ${action.maxRetries} retries`);
              }
            }

            if (result.status === 'rejected') {
              errors.push(`Action ${action.id} failed: ${result.reason}`);
            } else if (result.status === 'fulfilled') {
              errors.push(`Action ${action.id} failed: ${result.value.error}`);
            }
          }
        }

        // Add delay between batches to avoid overwhelming the server
        if (batches.indexOf(batch) < batches.length - 1) {
          await this.delay(1000);
        }
      }

      // Save updated queue
      await offlineStorage.set(this.QUEUE_KEY, queue);

      console.log(`Sync completed: ${processedActions} processed, ${failedActions} failed`);

      return {
        success: errors.length === 0,
        processedActions,
        failedActions,
        errors,
      };

    } catch (error) {
      console.error('Sync process failed:', error);
      errors.push(`Sync process failed: ${error}`);
      
      return {
        success: false,
        processedActions,
        failedActions,
        errors,
      };
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Process a single queued action
   */
  private async processAction(action: QueuedAction): Promise<{ success: boolean; error?: string }> {
    try {
      console.log(`Processing action: ${action.type} ${action.endpoint}`);

      // Simulate API call based on action type
      const response = await this.makeApiCall(action);
      
      if (response.ok) {
        console.log(`Action ${action.id} processed successfully`);
        return { success: true };
      } else {
        const error = `API call failed with status ${response.status}`;
        console.error(`Action ${action.id} failed:`, error);
        return { success: false, error };
      }
    } catch (error) {
      console.error(`Action ${action.id} failed:`, error);
      return { success: false, error: String(error) };
    }
  }

  /**
   * Make API call for queued action
   * This is a placeholder - in real implementation, this would integrate with your API client
   */
  private async makeApiCall(action: QueuedAction): Promise<Response> {
    const url = `${import.meta.env.VITE_API_BASE_URL || '/api'}${action.endpoint}`;
    
    const options: RequestInit = {
      method: this.getHttpMethod(action.type),
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (action.data && (action.type === 'CREATE' || action.type === 'UPDATE')) {
      options.body = JSON.stringify(action.data);
    }

    return fetch(url, options);
  }

  /**
   * Get HTTP method for action type
   */
  private getHttpMethod(type: QueuedAction['type']): string {
    switch (type) {
      case 'CREATE':
        return 'POST';
      case 'UPDATE':
        return 'PUT';
      case 'DELETE':
        return 'DELETE';
      default:
        return 'POST';
    }
  }

  /**
   * Clear all queued actions
   */
  async clearQueue(): Promise<void> {
    try {
      await offlineStorage.remove(this.QUEUE_KEY);
      console.log('Sync queue cleared');
    } catch (error) {
      console.error('Failed to clear sync queue:', error);
      throw new Error('Failed to clear sync queue');
    }
  }

  /**
   * Remove failed actions from queue
   */
  async clearFailedActions(): Promise<number> {
    try {
      const queue = await this.getQueue();
      const initialLength = queue.length;
      
      const filteredQueue = queue.filter(action => action.retryCount < action.maxRetries);
      
      await offlineStorage.set(this.QUEUE_KEY, filteredQueue);
      
      const removedCount = initialLength - filteredQueue.length;
      console.log(`Removed ${removedCount} failed actions from queue`);
      
      return removedCount;
    } catch (error) {
      console.error('Failed to clear failed actions:', error);
      throw new Error('Failed to clear failed actions');
    }
  }

  /**
   * Start periodic sync
   */
  private startPeriodicSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    this.syncInterval = setInterval(async () => {
      if (this.isOnline && !this.syncInProgress) {
        try {
          await this.sync();
        } catch (error) {
          console.error('Periodic sync failed:', error);
        }
      }
    }, this.config.syncInterval);
  }

  /**
   * Utility function to chunk array into smaller arrays
   */
  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  /**
   * Utility function to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Update sync configuration
   */
  updateConfig(newConfig: Partial<SyncConfig>): void {
    Object.assign(this.config, newConfig);
    
    // Restart periodic sync with new interval if changed
    if (newConfig.syncInterval && this.isOnline) {
      this.startPeriodicSync();
    }
  }

  /**
   * Get current sync configuration
   */
  getConfig(): SyncConfig {
    return { ...this.config };
  }
}

// Export singleton instance
export const syncManager = SyncManager.getInstance();

// Export types
export type { QueuedAction, SyncConfig, NetworkStatus, SyncResult };