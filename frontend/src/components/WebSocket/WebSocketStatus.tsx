import React, { useEffect, useState } from 'react';
import { useWebSocket } from '../../context/WebSocketContext';
import './WebSocketStatus.css';

const WebSocketStatus: React.FC = () => {
  const { isConnected, connectedUsers, status, getStatus } = useWebSocket();
  const [lastUpdate, setLastUpdate] = useState<string>('');

  useEffect(() => {
    const updateStatus = () => {
      getStatus();
      setLastUpdate(new Date().toLocaleTimeString());
    };

    // Update status every 30 seconds
    const interval = setInterval(updateStatus, 30000);

    // Initial update
    updateStatus();

    return () => clearInterval(interval);
  }, [getStatus]);

  const getStatusIcon = () => {
    if (isConnected) {
      return <i className="fas fa-wifi status-icon connected"></i>;
    } else {
      return <i className="fas fa-wifi-slash status-icon disconnected"></i>;
    }
  };

  const getStatusText = () => {
    if (isConnected) {
      return 'Connected';
    } else {
      return 'Disconnected';
    }
  };

  return (
    <div className={`websocket-status ${isConnected ? 'connected' : 'disconnected'}`}>
      <div className="status-header">
        {getStatusIcon()}
        <div className="status-info">
          <span className="status-text">{getStatusText()}</span>
          {isConnected && (
            <span className="users-count">
              <i className="fas fa-users"></i>
              {connectedUsers} online
            </span>
          )}
        </div>
      </div>

      {status && (
        <div className="status-details">
          <div className="detail-item">
            <label>Active Rooms:</label>
            <span>{status.activeRooms}</span>
          </div>
          
          {status.rooms.length > 0 && (
            <div className="rooms-list">
              <label>Rooms:</label>
              <div className="rooms">
                {status.rooms.map((room) => (
                  <span key={room.name} className="room-badge">
                    {room.name} ({room.userCount})
                  </span>
                ))}
              </div>
            </div>
          )}

          {status.users.length > 0 && (
            <div className="users-list">
              <label>Connected Users:</label>
              <div className="users">
                {status.users.slice(0, 5).map((user, index) => (
                  <div key={index} className="user-item">
                    <span className="user-name">{user.userName}</span>
                    <span className={`user-role role-${user.userRole}`}>
                      {user.userRole}
                    </span>
                  </div>
                ))}
                {status.users.length > 5 && (
                  <div className="users-more">
                    +{status.users.length - 5} more
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {lastUpdate && (
        <div className="last-update">
          Last updated: {lastUpdate}
        </div>
      )}
    </div>
  );
};

export default WebSocketStatus;
