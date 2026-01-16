import { useQuery, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { offlineStorage } from '@/services/offlineStorage';
import { syncManager } from '@/services/syncManager';

/**
 * Enhanced useQuery hook with offline support
 * Automatically caches responses and falls back to cached data when offline
 */
export function useOfflineQuery<TData = unknown, TError = Error>(
  options: UseQueryOptions<TData, TError> & {
    queryKey: readonly unknown[];
    queryFn: () => Promise<TData>;
    cacheTTL?: number; // Time to live in milliseconds (default: 1 hour)
  }
): UseQueryResult<TData, TError> & { isOffline: boolean; isCached: boolean } {
  const [isOffline, setIsOffline] = useState(!syncManager.isDeviceOnline());
  const [cachedData, setCachedData] = useState<TData | null>(null);
  const [isCached, setIsCached] = useState(false);

  const cacheKey = `query_cache_${JSON.stringify(options.queryKey)}`;
  const cacheTTL = options.cacheTTL || 1000 * 60 * 60; // Default: 1 hour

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

  // Load cached data on mount
  useEffect(() => {
    const loadCachedData = async () => {
      try {
        const cached = await offlineStorage.get<TData>(cacheKey);
        if (cached) {
          setCachedData(cached);
          setIsCached(true);
        }
      } catch (error) {
        console.error('Failed to load cached data:', error);
      }
    };

    loadCachedData();
  }, [cacheKey]);

  // Enhanced query function that caches successful responses
  const enhancedQueryFn = async (): Promise<TData> => {
    try {
      const data = await options.queryFn();
      
      // Cache the successful response
      await offlineStorage.set(cacheKey, data, cacheTTL);
      setCachedData(data);
      setIsCached(false); // Fresh data, not from cache
      
      return data;
    } catch (error) {
      // If offline and we have cached data, return it
      if (isOffline && cachedData) {
        console.log('Using cached data due to offline status');
        setIsCached(true);
        return cachedData;
      }
      throw error;
    }
  };

  // Use the standard useQuery with our enhanced function
  const queryResult = useQuery<TData, TError>({
    ...options,
    queryFn: enhancedQueryFn,
    // If offline and we have cached data, don't retry
    retry: isOffline && cachedData ? false : options.retry,
    // If offline, use cached data immediately
    initialData: isOffline && cachedData ? (() => cachedData) : undefined,
  });

  return {
    ...queryResult,
    isOffline,
    isCached,
  } as UseQueryResult<TData, TError> & { isOffline: boolean; isCached: boolean };
}
