import { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from '../context/WebSocketContext';
import { ApiService } from '../services/apiService';

interface UseRealTimeDataOptions<T> {
  endpoint: () => Promise<{ success: boolean; data?: T[]; message?: string }>;
  dataType: string;
  enableRealTime?: boolean;
  pollingInterval?: number;
  onDataUpdate?: (data: T[]) => void;
  onError?: (error: string) => void;
}

interface UseRealTimeDataResult<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  lastUpdated: Date | null;
}

export function useRealTimeData<T>({
  endpoint,
  dataType,
  enableRealTime = true,
  pollingInterval = 30000,
  onDataUpdate,
  onError
}: UseRealTimeDataOptions<T>): UseRealTimeDataResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  const { isConnected } = useWebSocket();
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);

  // Clear polling interval on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  // Optimized data fetching with error handling and loading states
  const fetchData = useCallback(async (showLoading = true) => {
    if (!mountedRef.current) return;
    
    if (showLoading) {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await endpoint();
      
      if (!mountedRef.current) return;

      if (response.success && response.data) {
        setData(response.data);
        setLastUpdated(new Date());
        onDataUpdate?.(response.data);
      } else {
        throw new Error(response.message || `Failed to load ${dataType}`);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      
      const errorMessage = err instanceof Error ? err.message : `Failed to load ${dataType}`;
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      if (mountedRef.current && showLoading) {
        setLoading(false);
      }
    }
  }, [endpoint, dataType, onDataUpdate, onError]);

  // Manual refresh function
  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);

  // Initial data load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // WebSocket real-time updates
  useEffect(() => {
    if (!enableRealTime || !isConnected) return;

    const handleDataUpdate = (update: any) => {
      if (update.type === dataType) {
        // Debounce updates to prevent excessive API calls
        setTimeout(() => {
          if (mountedRef.current) {
            fetchData(false); // Refresh without showing loading state
          }
        }, 1000);
      }
    };

    // Import WebSocket service dynamically to avoid circular dependencies
    import('../services/webSocketService').then(({ default: webSocketService }) => {
      webSocketService.on('dataUpdated', handleDataUpdate);
      
      return () => {
        webSocketService.off('dataUpdated', handleDataUpdate);
      };
    });
  }, [enableRealTime, isConnected, dataType, fetchData]);

  // Polling fallback when WebSocket is not available
  useEffect(() => {
    if (enableRealTime && !isConnected && pollingInterval > 0) {
      pollingRef.current = setInterval(() => {
        fetchData(false); // Silent refresh
      }, pollingInterval);

      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
        }
      };
    }
  }, [enableRealTime, isConnected, pollingInterval, fetchData]);

  return {
    data,
    loading,
    error,
    refresh,
    lastUpdated
  };
}

// Specialized hooks for common data types
export const useRealTimeUsers = (options?: Partial<UseRealTimeDataOptions<any>>) => {
  return useRealTimeData({
    endpoint: ApiService.getUsers,
    dataType: 'users',
    ...options
  });
};

export const useRealTimeProducts = (options?: Partial<UseRealTimeDataOptions<any>>) => {
  return useRealTimeData({
    endpoint: ApiService.getProducts,
    dataType: 'products',
    ...options
  });
};
