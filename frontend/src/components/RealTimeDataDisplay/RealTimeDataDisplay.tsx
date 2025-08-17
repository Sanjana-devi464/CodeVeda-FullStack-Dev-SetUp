import React, { memo, useMemo } from 'react';
import { useRealTimeData } from '../../hooks/useRealTimeData';
import { ToastType } from '../../types';
import './RealTimeDataDisplay.css';

interface RealTimeDataDisplayProps<T> {
  title: string;
  dataType: string;
  endpoint: () => Promise<{ success: boolean; data?: T[]; message?: string }>;
  renderItem: (item: T, index: number) => React.ReactNode;
  renderEmpty?: () => React.ReactNode;
  renderStats?: (data: T[]) => React.ReactNode;
  showToast?: (message: string, type: ToastType) => void;
  enableRealTime?: boolean;
  pollingInterval?: number;
  className?: string;
  showRefreshButton?: boolean;
  showLastUpdated?: boolean;
  itemsPerPage?: number;
}

function RealTimeDataDisplay<T>({
  title,
  dataType,
  endpoint,
  renderItem,
  renderEmpty,
  renderStats,
  showToast,
  enableRealTime = true,
  pollingInterval = 30000,
  className = '',
  showRefreshButton = true,
  showLastUpdated = true,
  itemsPerPage = 10
}: RealTimeDataDisplayProps<T>) {
  const [currentPage, setCurrentPage] = React.useState(1);

  const { 
    data, 
    loading, 
    error, 
    refresh, 
    lastUpdated 
  } = useRealTimeData({
    endpoint,
    dataType,
    enableRealTime,
    pollingInterval,
    onDataUpdate: (updatedData) => {
      showToast?.(`${title} updated successfully`, 'success');
    },
    onError: (errorMessage) => {
      showToast?.(errorMessage, 'error');
    }
  });

  // Memoized pagination calculations
  const paginationData = useMemo(() => {
    const totalItems = data.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = data.slice(startIndex, endIndex);

    return {
      totalItems,
      totalPages,
      currentItems,
      startIndex,
      endIndex: Math.min(endIndex, totalItems)
    };
  }, [data, currentPage, itemsPerPage]);

  // Reset page when data changes
  React.useEffect(() => {
    if (currentPage > paginationData.totalPages && paginationData.totalPages > 0) {
      setCurrentPage(1);
    }
  }, [currentPage, paginationData.totalPages]);

  const handleRefresh = React.useCallback(async () => {
    try {
      await refresh();
      showToast?.(`${title} refreshed successfully`, 'success');
    } catch (err) {
      showToast?.(`Failed to refresh ${title}`, 'error');
    }
  }, [refresh, title, showToast]);

  const formatLastUpdated = (date: Date | null) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return date.toLocaleDateString();
  };

  if (error) {
    return (
      <div className={`real-time-data-display error ${className}`}>
        <div className="data-header">
          <h3>{title}</h3>
          {showRefreshButton && (
            <button 
              className="refresh-button"
              onClick={handleRefresh}
              disabled={loading}
              title="Retry loading data"
            >
              <i className={`fas fa-redo ${loading ? 'fa-spin' : ''}`}></i>
            </button>
          )}
        </div>
        <div className="error-state">
          <i className="fas fa-exclamation-triangle"></i>
          <p>{error}</p>
          <button className="retry-button" onClick={handleRefresh}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`real-time-data-display ${className}`}>
      <div className="data-header">
        <div className="header-left">
          <h3>{title}</h3>
          <div className="data-status">
            <span className={`status-indicator ${enableRealTime && !error ? 'online' : 'offline'}`}>
              <i className={`fas ${enableRealTime && !error ? 'fa-wifi' : 'fa-wifi-slash'}`}></i>
              {enableRealTime && !error ? 'Live' : 'Static'}
            </span>
            {showLastUpdated && (
              <span className="last-updated">
                Updated {formatLastUpdated(lastUpdated)}
              </span>
            )}
          </div>
        </div>
        
        <div className="header-actions">
          {showRefreshButton && (
            <button 
              className="refresh-button"
              onClick={handleRefresh}
              disabled={loading}
              title="Refresh data"
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
            </button>
          )}
        </div>
      </div>

      {renderStats && data.length > 0 && (
        <div className="data-stats">
          {renderStats(data)}
        </div>
      )}

      <div className="data-content">
        {loading && data.length === 0 ? (
          <div className="loading-state">
            <div className="loading-spinner">
              <i className="fas fa-spinner fa-spin"></i>
            </div>
            <p>Loading {title.toLowerCase()}...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="empty-state">
            {renderEmpty ? renderEmpty() : (
              <>
                <i className="fas fa-inbox"></i>
                <p>No {title.toLowerCase()} found</p>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="data-list">
              {paginationData.currentItems.map((item, index) => (
                <div key={index} className="data-item">
                  {renderItem(item, paginationData.startIndex + index)}
                </div>
              ))}
            </div>

            {paginationData.totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-button"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  title="Go to previous page"
                  aria-label="Go to previous page"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                
                <span className="pagination-info">
                  Page {currentPage} of {paginationData.totalPages}
                  {' '}({paginationData.startIndex + 1}-{paginationData.endIndex} of {paginationData.totalItems})
                </span>
                
                <button
                  className="pagination-button"
                  onClick={() => setCurrentPage(prev => Math.min(paginationData.totalPages, prev + 1))}
                  disabled={currentPage === paginationData.totalPages}
                  title="Go to next page"
                  aria-label="Go to next page"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default memo(RealTimeDataDisplay) as typeof RealTimeDataDisplay;
