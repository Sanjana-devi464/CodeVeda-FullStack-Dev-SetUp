import React from 'react';
import { WebSocketNotification } from '../../services/webSocketService';
import './WebSocketNotifications.css';

interface WebSocketNotificationsProps {
  notifications: WebSocketNotification[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

const WebSocketNotifications: React.FC<WebSocketNotificationsProps> = ({
  notifications,
  onRemove,
  onClear
}) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return 'fas fa-check-circle';
      case 'error':
        return 'fas fa-exclamation-circle';
      case 'warning':
        return 'fas fa-exclamation-triangle';
      case 'info':
        return 'fas fa-info-circle';
      default:
        return 'fas fa-bell';
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (notifications.length === 0) {
    return (
      <div className="websocket-notifications empty">
        <div className="empty-state">
          <i className="fas fa-bell-slash"></i>
          <p>No notifications</p>
        </div>
      </div>
    );
  }

  return (
    <div className="websocket-notifications">
      <div className="notifications-header">
        <div className="header-content">
          <i className="fas fa-bell"></i>
          <h3>Live Notifications</h3>
          <span className="notification-count">{notifications.length}</span>
        </div>
        <button 
          className="clear-all-btn"
          onClick={onClear}
          title="Clear all notifications"
        >
          <i className="fas fa-trash"></i>
          Clear All
        </button>
      </div>

      <div className="notifications-list">
        {notifications.map((notification) => (
          <div 
            key={notification.id} 
            className={`notification-item notification-${notification.type}`}
          >
            <div className="notification-content">
              <div className="notification-header">
                <i className={getIcon(notification.type)}></i>
                <span className="notification-from">
                  {notification.from === 'System' ? (
                    <i className="fas fa-server"></i>
                  ) : (
                    notification.from
                  )}
                </span>
                <span className="notification-time">
                  {formatTime(notification.timestamp)}
                </span>
              </div>
              <div className="notification-message">
                {notification.message}
              </div>
            </div>
            <button 
              className="notification-close"
              onClick={() => onRemove(notification.id)}
              aria-label="Remove notification"
              title="Remove notification"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WebSocketNotifications;
