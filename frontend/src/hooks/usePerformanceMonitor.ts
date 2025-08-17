import { useState, useEffect, useRef, useCallback } from 'react';

interface PerformanceMetrics {
  updateCount: number;
  averageResponseTime: number;
  lastUpdateTime: Date | null;
  errorCount: number;
  successRate: number;
  dataTransferredKB: number;
  updatesPerMinute: number;
}

interface PerformanceUpdate {
  timestamp: number;
  responseTime: number;
  success: boolean;
  dataSize: number;
  operation: string;
}

export const usePerformanceMonitor = (enabled: boolean = true) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    updateCount: 0,
    averageResponseTime: 0,
    lastUpdateTime: null,
    errorCount: 0,
    successRate: 100,
    dataTransferredKB: 0,
    updatesPerMinute: 0
  });

  const updates = useRef<PerformanceUpdate[]>([]);
  const startTimes = useRef<Map<string, number>>(new Map());

  // Calculate metrics from updates
  const calculateMetrics = useCallback(() => {
    if (updates.current.length === 0) return;

    const now = Date.now();
    const recentUpdates = updates.current.filter(
      update => now - update.timestamp < 60000 // Last minute
    );

    const totalUpdates = updates.current.length;
    const successfulUpdates = updates.current.filter(u => u.success).length;
    const totalResponseTime = updates.current.reduce((sum, u) => sum + u.responseTime, 0);
    const totalDataSize = updates.current.reduce((sum, u) => sum + u.dataSize, 0);
    const errorCount = totalUpdates - successfulUpdates;

    setMetrics({
      updateCount: totalUpdates,
      averageResponseTime: totalUpdates > 0 ? totalResponseTime / totalUpdates : 0,
      lastUpdateTime: totalUpdates > 0 ? new Date(updates.current[totalUpdates - 1].timestamp) : null,
      errorCount,
      successRate: totalUpdates > 0 ? (successfulUpdates / totalUpdates) * 100 : 100,
      dataTransferredKB: totalDataSize / 1024,
      updatesPerMinute: recentUpdates.length
    });
  }, []);

  // Start timing an operation
  const startTiming = useCallback((operationId: string) => {
    if (!enabled) return;
    startTimes.current.set(operationId, Date.now());
  }, [enabled]);

  // End timing an operation and record metrics
  const endTiming = useCallback((
    operationId: string,
    success: boolean = true,
    dataSize: number = 0,
    operation: string = 'unknown'
  ) => {
    if (!enabled) return;

    const startTime = startTimes.current.get(operationId);
    if (!startTime) return;

    const responseTime = Date.now() - startTime;
    startTimes.current.delete(operationId);

    const update: PerformanceUpdate = {
      timestamp: Date.now(),
      responseTime,
      success,
      dataSize,
      operation
    };

    updates.current.push(update);

    // Keep only last 1000 updates to prevent memory leaks
    if (updates.current.length > 1000) {
      updates.current = updates.current.slice(-1000);
    }

    calculateMetrics();
  }, [enabled, calculateMetrics]);

  // Record a simple update without timing
  const recordUpdate = useCallback((
    success: boolean = true,
    responseTime: number = 0,
    dataSize: number = 0,
    operation: string = 'unknown'
  ) => {
    if (!enabled) return;

    const update: PerformanceUpdate = {
      timestamp: Date.now(),
      responseTime,
      success,
      dataSize,
      operation
    };

    updates.current.push(update);

    if (updates.current.length > 1000) {
      updates.current = updates.current.slice(-1000);
    }

    calculateMetrics();
  }, [enabled, calculateMetrics]);

  // Clear all metrics
  const clearMetrics = useCallback(() => {
    updates.current = [];
    startTimes.current.clear();
    setMetrics({
      updateCount: 0,
      averageResponseTime: 0,
      lastUpdateTime: null,
      errorCount: 0,
      successRate: 100,
      dataTransferredKB: 0,
      updatesPerMinute: 0
    });
  }, []);

  // Get detailed breakdown by operation
  const getOperationBreakdown = useCallback(() => {
    const breakdown = new Map<string, {
      count: number;
      averageResponseTime: number;
      successRate: number;
      totalDataSize: number;
    }>();

    updates.current.forEach(update => {
      const existing = breakdown.get(update.operation) || {
        count: 0,
        averageResponseTime: 0,
        successRate: 0,
        totalDataSize: 0
      };

      existing.count++;
      existing.averageResponseTime = (
        (existing.averageResponseTime * (existing.count - 1) + update.responseTime) / existing.count
      );
      existing.successRate = (
        updates.current.filter(u => u.operation === update.operation && u.success).length /
        updates.current.filter(u => u.operation === update.operation).length
      ) * 100;
      existing.totalDataSize += update.dataSize;

      breakdown.set(update.operation, existing);
    });

    return Object.fromEntries(breakdown);
  }, []);

  // Auto-calculate metrics every 10 seconds
  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(calculateMetrics, 10000);
    return () => clearInterval(interval);
  }, [enabled, calculateMetrics]);

  return {
    metrics,
    startTiming,
    endTiming,
    recordUpdate,
    clearMetrics,
    getOperationBreakdown
  };
};

// Wrapper hook for API calls with automatic performance tracking
export const useApiPerformanceTracker = () => {
  const { startTiming, endTiming, metrics } = usePerformanceMonitor();

  const trackApiCall = useCallback(async <T>(
    apiCall: () => Promise<T>,
    operationName: string
  ): Promise<T> => {
    const operationId = `${operationName}-${Date.now()}`;
    
    startTiming(operationId);
    
    try {
      const result = await apiCall();
      
      // Estimate data size (rough calculation)
      const dataSize = JSON.stringify(result).length * 2; // Rough byte estimation
      
      endTiming(operationId, true, dataSize, operationName);
      return result;
    } catch (error) {
      endTiming(operationId, false, 0, operationName);
      throw error;
    }
  }, [startTiming, endTiming]);

  return {
    trackApiCall,
    metrics
  };
};

// Hook for tracking WebSocket performance
export const useWebSocketPerformanceTracker = () => {
  const { recordUpdate, metrics } = usePerformanceMonitor();

  const trackWebSocketMessage = useCallback((
    messageSize: number,
    messageType: string,
    processingTime: number
  ) => {
    recordUpdate(true, processingTime, messageSize, `websocket-${messageType}`);
  }, [recordUpdate]);

  const trackWebSocketError = useCallback((errorType: string) => {
    recordUpdate(false, 0, 0, `websocket-error-${errorType}`);
  }, [recordUpdate]);

  return {
    trackWebSocketMessage,
    trackWebSocketError,
    metrics
  };
};
