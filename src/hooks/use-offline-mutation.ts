import { useMutation, UseMutationOptions, UseMutationResult } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { syncManager } from '@/services/syncManager';

/**
 * Enhanced useMutation hook with offline support
 * Automatically queues mutations when offline and syncs when back online
 */
export function useOfflineMutation<TData = unknown, TError = Error, TVariables = void>(
  options: UseMutationOptions<TData, TError, TVariables> & {
    mutationFn: (variables: TVariables) => Promise<TData>;
    endpoint?: string; // API endpoint for offline queueing
    method?: 'CREATE' | 'UPDATE' | 'DELETE'; // HTTP method type
  }
): UseMutationResult<TData, TError, TVariables> & { isOffline: boolean; isQueued: boolean } {
  const [isOffline, setIsOffline] = useState(!syncManager.isDeviceOnline());
  const [isQueued, setIsQueued] = useState(false);

  // Monitor network status
  useEffect(() => {
    const checkNetworkStatus = async () => {
      const status = await syncManager.getNetworkStatus();
      setIsOffline(!status.connected);
    };

    // Check initially
    checkNetworkStatus();

    // Set up periodic check (every 5 seconds)
    const interval = setInterval(checkNetworkStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  // Enhanced mutation function that queues when offline
  const enhancedMutationFn = async (variables: TVariables): Promise<TData> => {
    // If online, execute normally
    if (!isOffline) {
      setIsQueued(false);
      return options.mutationFn(variables);
    }

    // If offline and we have endpoint/method, queue the action
    if (options.endpoint && options.method) {
      try {
        await syncManager.queueAction(
          options.method,
          options.endpoint,
          variables
        );
        setIsQueued(true);
        
        // Return a placeholder response
        // In a real app, you might want to return optimistic data
        return { queued: true } as TData;
      } catch (error) {
        console.error('Failed to queue offline action:', error);
        throw new Error('Failed to queue action for later synchronization');
      }
    }

    // If no endpoint/method provided, throw error
    throw new Error('Cannot perform this action while offline');
  };

  // Use the standard useMutation with our enhanced function
  const mutationResult = useMutation<TData, TError, TVariables>({
    ...options,
    mutationFn: enhancedMutationFn,
  });

  return {
    ...mutationResult,
    isOffline,
    isQueued,
  };
}
