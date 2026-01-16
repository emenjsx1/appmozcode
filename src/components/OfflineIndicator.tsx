import { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';
import { syncManager } from '@/services/syncManager';
import { cn } from '@/lib/utils';

/**
 * Offline Indicator Component
 * Displays connection status and sync queue information
 */
export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(!syncManager.isDeviceOnline());
  const [queueStats, setQueueStats] = useState<{
    totalActions: number;
    pendingActions: number;
    failedActions: number;
    oldestAction?: Date;
  }>({ totalActions: 0, pendingActions: 0, failedActions: 0 });
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      const status = await syncManager.getNetworkStatus();
      setIsOffline(!status.connected);

      // Get queue stats
      const stats = await syncManager.getQueueStats();
      setQueueStats(stats);
    };

    // Check initially
    checkStatus();

    // Set up periodic check (every 5 seconds)
    const interval = setInterval(checkStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  // Don't show anything if online and no pending actions
  if (!isOffline && queueStats.pendingActions === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        'bg-gradient-to-r shadow-md'
      )}
      style={{
        background: isOffline
          ? 'linear-gradient(to right, #ef4444, #dc2626)'
          : 'linear-gradient(to right, #f59e0b, #d97706)',
      }}
    >
      <div className="container mx-auto px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            {isOffline ? (
              <WifiOff className="h-4 w-4" />
            ) : (
              <Wifi className="h-4 w-4" />
            )}
            <span className="text-sm font-medium">
              {isOffline ? 'You are offline' : 'Syncing pending changes...'}
            </span>
            {queueStats.pendingActions > 0 && (
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">
                {queueStats.pendingActions} pending
              </span>
            )}
          </div>

          {queueStats.totalActions > 0 && (
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-white text-xs underline hover:no-underline"
            >
              {showDetails ? 'Hide' : 'Details'}
            </button>
          )}
        </div>

        {showDetails && queueStats.totalActions > 0 && (
          <div className="mt-2 text-white text-xs space-y-1 border-t border-white/20 pt-2">
            <div>Total actions: {queueStats.totalActions}</div>
            <div>Pending: {queueStats.pendingActions}</div>
            {queueStats.failedActions > 0 && (
              <div className="text-red-200">Failed: {queueStats.failedActions}</div>
            )}
            {queueStats.oldestAction && (
              <div>
                Oldest: {new Date(queueStats.oldestAction).toLocaleString()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
