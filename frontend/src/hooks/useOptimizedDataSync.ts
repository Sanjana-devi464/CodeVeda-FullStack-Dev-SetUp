import { useCallback, useEffect, useRef } from 'react';
import { useWebSocket } from '../context/WebSocketContext';

interface DataSyncOptions {
  dataTypes: string[];
  onDataUpdate?: (dataType: string, action: string, data: any) => void;
  debounceMs?: number;
  enableBatching?: boolean;
  batchWindowMs?: number;
}

interface BatchedUpdate {
  dataType: string;
  action: string;
  data: any;
  timestamp: number;
}

export const useOptimizedDataSync = (options: DataSyncOptions) => {
  const {
    dataTypes,
    onDataUpdate,
    debounceMs = 1000,
    enableBatching = true,
    batchWindowMs = 2000
  } = options;

  const { isConnected, broadcastDataUpdate } = useWebSocket();
  const debounceTimers = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const batchQueue = useRef<BatchedUpdate[]>([]);
  const batchTimer = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateTimes = useRef<Map<string, number>>(new Map());

  // Process batched updates
  const processBatch = useCallback(() => {
    if (batchQueue.current.length === 0) return;

    // Group updates by data type and action
    const groupedUpdates = new Map<string, BatchedUpdate[]>();
    
    batchQueue.current.forEach(update => {
      const key = `${update.dataType}-${update.action}`;
      if (!groupedUpdates.has(key)) {
        groupedUpdates.set(key, []);
      }
      groupedUpdates.get(key)!.push(update);
    });

    // Process each group
    groupedUpdates.forEach((updates, key) => {
      const latestUpdate = updates[updates.length - 1]; // Use the latest update
      onDataUpdate?.(latestUpdate.dataType, latestUpdate.action, latestUpdate.data);
    });

    // Clear batch queue
    batchQueue.current = [];
    batchTimer.current = null;
  }, [onDataUpdate]);

  // Add update to batch
  const addToBatch = useCallback((dataType: string, action: string, data: any) => {
    const update: BatchedUpdate = {
      dataType,
      action,
      data,
      timestamp: Date.now()
    };

    batchQueue.current.push(update);

    // Start batch timer if not already running
    if (!batchTimer.current) {
      batchTimer.current = setTimeout(processBatch, batchWindowMs);
    }
  }, [processBatch, batchWindowMs]);

  // Debounced data update handler
  const handleDataUpdate = useCallback((dataType: string, action: string, data: any) => {
    if (!dataTypes.includes(dataType)) return;

    const now = Date.now();
    const lastUpdate = lastUpdateTimes.current.get(dataType) || 0;
    
    // Check if we should throttle this update
    if (now - lastUpdate < debounceMs) {
      // Clear existing timer
      const existingTimer = debounceTimers.current.get(dataType);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Set new debounced timer
      const timer = setTimeout(() => {
        if (enableBatching) {
          addToBatch(dataType, action, data);
        } else {
          onDataUpdate?.(dataType, action, data);
        }
        lastUpdateTimes.current.set(dataType, Date.now());
      }, debounceMs);

      debounceTimers.current.set(dataType, timer);
    } else {
      // Update immediately
      if (enableBatching) {
        addToBatch(dataType, action, data);
      } else {
        onDataUpdate?.(dataType, action, data);
      }
      lastUpdateTimes.current.set(dataType, now);
    }
  }, [dataTypes, debounceMs, enableBatching, addToBatch, onDataUpdate]);

  // Broadcast data update to other clients
  const syncDataUpdate = useCallback((dataType: string, action: string, data: any) => {
    if (isConnected && dataTypes.includes(dataType)) {
      broadcastDataUpdate(dataType, action, data);
    }
  }, [isConnected, dataTypes, broadcastDataUpdate]);

  // Setup WebSocket listeners
  useEffect(() => {
    if (!isConnected) return;

    // Import WebSocket service dynamically
    import('../services/webSocketService').then(({ default: webSocketService }) => {
      const handleUpdate = (update: any) => {
        handleDataUpdate(update.type, update.action, update.data);
      };

      webSocketService.on('dataUpdated', handleUpdate);

      return () => {
        webSocketService.off('dataUpdated', handleUpdate);
      };
    });
  }, [isConnected, handleDataUpdate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Clear all debounce timers
      debounceTimers.current.forEach(timer => clearTimeout(timer));
      debounceTimers.current.clear();

      // Clear batch timer
      if (batchTimer.current) {
        clearTimeout(batchTimer.current);
      }

      // Process any remaining batch updates
      if (batchQueue.current.length > 0) {
        processBatch();
      }
    };
  }, [processBatch]);

  return {
    syncDataUpdate,
    isConnected
  };
};

// Specialized hooks for common data types
export const useProductDataSync = (onUpdate?: (action: string, data: any) => void) => {
  return useOptimizedDataSync({
    dataTypes: ['products'],
    onDataUpdate: (dataType, action, data) => {
      if (dataType === 'products') {
        onUpdate?.(action, data);
      }
    }
  });
};

export const useUserDataSync = (onUpdate?: (action: string, data: any) => void) => {
  return useOptimizedDataSync({
    dataTypes: ['users'],
    onDataUpdate: (dataType, action, data) => {
      if (dataType === 'users') {
        onUpdate?.(action, data);
      }
    }
  });
};

export const useMultiDataSync = (
  dataTypes: string[],
  onUpdate?: (dataType: string, action: string, data: any) => void
) => {
  return useOptimizedDataSync({
    dataTypes,
    onDataUpdate: onUpdate
  });
};
