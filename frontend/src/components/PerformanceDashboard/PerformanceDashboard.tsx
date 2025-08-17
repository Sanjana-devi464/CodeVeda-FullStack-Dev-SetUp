import React, { useState, useEffect } from 'react';
import { usePerformanceMonitor } from '../../hooks/usePerformanceMonitor';
import { useWebSocket } from '../../context/WebSocketContext';
import './PerformanceDashboard.css';

interface PerformanceDashboardProps {
  className?: string;
  showDetails?: boolean;
}

const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({ 
  className = '', 
  showDetails = true 
}) => {
  const { metrics, getOperationBreakdown, clearMetrics } = usePerformanceMonitor();
  const { isConnected, status } = useWebSocket();
  const [showOperationDetails, setShowOperationDetails] = useState(false);
  const [operationBreakdown, setOperationBreakdown] = useState<any>({});

  // Update operation breakdown periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setOperationBreakdown(getOperationBreakdown());
    }, 5000);

    return () => clearInterval(interval);
  }, [getOperationBreakdown]);

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatDataSize = (kb: number) => {
    if (kb < 1) return `${(kb * 1024).toFixed(0)}B`;
    if (kb < 1024) return `${kb.toFixed(1)}KB`;
    return `${(kb / 1024).toFixed(1)}MB`;
  };

  const getPerformanceStatus = () => {
    if (metrics.averageResponseTime > 5000) return 'poor';
    if (metrics.averageResponseTime > 2000) return 'fair';
    return 'good';
  };

  const getConnectionQuality = () => {
    if (!isConnected) return 'offline';
    if (metrics.successRate < 90) return 'poor';
    if (metrics.successRate < 95) return 'fair';
    return 'excellent';
  };

  return (
    <div className={`performance-dashboard ${className}`}>
      <div className="dashboard-header">
        <div className="header-left">
          <h3>
            <i className="fas fa-tachometer-alt"></i>
            Real-Time Performance
          </h3>
          <span className={`connection-status ${getConnectionQuality()}`}>
            <i className={`fas ${isConnected ? 'fa-wifi' : 'fa-wifi-slash'}`}></i>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        
        <div className="header-actions">
          {showDetails && (
            <button
              className="toggle-details-button"
              onClick={() => setShowOperationDetails(!showOperationDetails)}
              title="Toggle operation details"
            >
              <i className={`fas ${showOperationDetails ? 'fa-eye-slash' : 'fa-eye'}`}></i>
            </button>
          )}
          <button
            className="clear-metrics-button"
            onClick={clearMetrics}
            title="Clear metrics"
          >
            <i className="fas fa-trash-alt"></i>
          </button>
        </div>
      </div>

      <div className="metrics-grid">
        {/* Real-time Updates */}
        <div className="metric-card primary">
          <div className="metric-icon">
            <i className="fas fa-sync-alt"></i>
          </div>
          <div className="metric-content">
            <div className="metric-value">{metrics.updateCount}</div>
            <div className="metric-label">Total Updates</div>
            <div className="metric-subtitle">
              {metrics.updatesPerMinute}/min
            </div>
          </div>
        </div>

        {/* Response Time */}
        <div className={`metric-card ${getPerformanceStatus()}`}>
          <div className="metric-icon">
            <i className="fas fa-stopwatch"></i>
          </div>
          <div className="metric-content">
            <div className="metric-value">
              {formatTime(metrics.averageResponseTime)}
            </div>
            <div className="metric-label">Avg Response</div>
            <div className="metric-subtitle">
              {metrics.lastUpdateTime ? 
                `Last: ${metrics.lastUpdateTime.toLocaleTimeString()}` : 
                'No updates'
              }
            </div>
          </div>
        </div>

        {/* Success Rate */}
        <div className={`metric-card ${metrics.successRate >= 95 ? 'good' : metrics.successRate >= 90 ? 'fair' : 'poor'}`}>
          <div className="metric-icon">
            <i className="fas fa-check-circle"></i>
          </div>
          <div className="metric-content">
            <div className="metric-value">{metrics.successRate.toFixed(1)}%</div>
            <div className="metric-label">Success Rate</div>
            <div className="metric-subtitle">
              {metrics.errorCount} errors
            </div>
          </div>
        </div>

        {/* Data Transfer */}
        <div className="metric-card info">
          <div className="metric-icon">
            <i className="fas fa-download"></i>
          </div>
          <div className="metric-content">
            <div className="metric-value">
              {formatDataSize(metrics.dataTransferredKB)}
            </div>
            <div className="metric-label">Data Transfer</div>
            <div className="metric-subtitle">
              {status?.connectedUsers || 0} users
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Metrics */}
      {showDetails && (
        <div className="detailed-metrics">
          <div className="section-header">
            <h4>System Health</h4>
          </div>
          
          <div className="health-indicators">
            <div className="health-item">
              <span className="health-label">WebSocket Connection:</span>
              <span className={`health-value ${isConnected ? 'healthy' : 'unhealthy'}`}>
                {isConnected ? 'Stable' : 'Disconnected'}
              </span>
            </div>
            
            <div className="health-item">
              <span className="health-label">Update Frequency:</span>
              <span className={`health-value ${metrics.updatesPerMinute > 0 ? 'healthy' : 'idle'}`}>
                {metrics.updatesPerMinute > 0 ? 'Active' : 'Idle'}
              </span>
            </div>
            
            <div className="health-item">
              <span className="health-label">Error Rate:</span>
              <span className={`health-value ${metrics.successRate >= 95 ? 'healthy' : 'warning'}`}>
                {(100 - metrics.successRate).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Operation Breakdown */}
      {showDetails && showOperationDetails && Object.keys(operationBreakdown).length > 0 && (
        <div className="operation-breakdown">
          <div className="section-header">
            <h4>Operation Details</h4>
          </div>
          
          <div className="operations-list">
            {Object.entries(operationBreakdown).map(([operation, details]: [string, any]) => (
              <div key={operation} className="operation-item">
                <div className="operation-header">
                  <span className="operation-name">{operation}</span>
                  <span className="operation-count">{details.count} calls</span>
                </div>
                
                <div className="operation-metrics">
                  <div className="operation-metric">
                    <span className="metric-label">Avg Response:</span>
                    <span className="metric-value">{formatTime(details.averageResponseTime)}</span>
                  </div>
                  
                  <div className="operation-metric">
                    <span className="metric-label">Success Rate:</span>
                    <span className={`metric-value ${details.successRate >= 95 ? 'good' : 'warning'}`}>
                      {details.successRate.toFixed(1)}%
                    </span>
                  </div>
                  
                  <div className="operation-metric">
                    <span className="metric-label">Data:</span>
                    <span className="metric-value">{formatDataSize(details.totalDataSize / 1024)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Tips */}
      {showDetails && (metrics.averageResponseTime > 2000 || metrics.successRate < 95) && (
        <div className="performance-tips">
          <div className="section-header">
            <h4>
              <i className="fas fa-lightbulb"></i>
              Performance Tips
            </h4>
          </div>
          
          <div className="tips-list">
            {metrics.averageResponseTime > 5000 && (
              <div className="tip-item warning">
                <i className="fas fa-exclamation-triangle"></i>
                Response times are slow. Check your internet connection.
              </div>
            )}
            
            {metrics.successRate < 90 && (
              <div className="tip-item error">
                <i className="fas fa-times-circle"></i>
                High error rate detected. Server may be experiencing issues.
              </div>
            )}
            
            {metrics.updatesPerMinute > 100 && (
              <div className="tip-item info">
                <i className="fas fa-info-circle"></i>
                High update frequency. Consider enabling batching for better performance.
              </div>
            )}
            
            {!isConnected && (
              <div className="tip-item warning">
                <i className="fas fa-wifi-slash"></i>
                WebSocket disconnected. Real-time updates are not available.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformanceDashboard;
