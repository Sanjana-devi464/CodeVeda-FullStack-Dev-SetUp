import React, { useState } from 'react';
import { useWebSocket } from '../../context/WebSocketContext';
import WebSocketStatus from './WebSocketStatus';
import WebSocketNotifications from './WebSocketNotifications';
import { ToastType } from '../../types';
import './WebSocketTab.css';

interface WebSocketTabProps {
  showToast: (message: string, type: ToastType) => void;
}

const WebSocketTab: React.FC<WebSocketTabProps> = ({ showToast }) => {
  const {
    isConnected,
    notifications,
    connect,
    disconnect,
    joinRoom,
    leaveRoom,
    sendNotification,
    clearNotifications,
    removeNotification
  } = useWebSocket();

  const [notificationMessage, setNotificationMessage] = useState('');
  const [notificationType, setNotificationType] = useState<string>('info');
  const [roomName, setRoomName] = useState('');
  const [joinedRooms, setJoinedRooms] = useState<string[]>([]);

  const handleConnect = async () => {
    try {
      const connected = await connect();
      if (connected) {
        showToast('Connected to WebSocket server', 'success');
      } else {
        showToast('Failed to connect to WebSocket server', 'error');
      }
    } catch (error) {
      showToast('WebSocket connection error', 'error');
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setJoinedRooms([]);
    showToast('Disconnected from WebSocket server', 'info');
  };

  const handleJoinRoom = () => {
    if (!roomName.trim()) {
      showToast('Please enter a room name', 'warning');
      return;
    }

    if (joinedRooms.includes(roomName)) {
      showToast('Already joined this room', 'warning');
      return;
    }

    joinRoom(roomName);
    setJoinedRooms(prev => [...prev, roomName]);
    showToast(`Joined room: ${roomName}`, 'success');
    setRoomName('');
  };

  const handleLeaveRoom = (room: string) => {
    leaveRoom(room);
    setJoinedRooms(prev => prev.filter(r => r !== room));
    showToast(`Left room: ${room}`, 'info');
  };

  const handleSendNotification = () => {
    if (!notificationMessage.trim()) {
      showToast('Please enter a notification message', 'warning');
      return;
    }

    sendNotification(notificationMessage, notificationType);
    showToast('Notification sent', 'success');
    setNotificationMessage('');
  };

  return (
    <div className="websocket-tab">
      <div className="websocket-header">
        <div className="header-content">
          <i className="fas fa-satellite-dish"></i>
          <div className="header-text">
            <h2>WebSocket Live Connection</h2>
            <p>Real-time communication and live updates</p>
          </div>
        </div>
        
        <div className="connection-controls">
          {isConnected ? (
            <button 
              className="disconnect-btn"
              onClick={handleDisconnect}
              title="Disconnect from WebSocket"
            >
              <i className="fas fa-plug"></i>
              Disconnect
            </button>
          ) : (
            <button 
              className="connect-btn"
              onClick={handleConnect}
              title="Connect to WebSocket"
            >
              <i className="fas fa-wifi"></i>
              Connect
            </button>
          )}
        </div>
      </div>

      <div className="websocket-content">
        <div className="websocket-left">
          {/* WebSocket Status */}
          <div className="status-section">
            <h3>Connection Status</h3>
            <WebSocketStatus />
          </div>

          {/* Room Management */}
          {isConnected && (
            <div className="room-section">
              <h3>Room Management</h3>
              <div className="room-controls">
                <div className="room-input-group">
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Enter room name..."
                    className="room-input"
                    onKeyPress={(e) => e.key === 'Enter' && handleJoinRoom()}
                  />
                  <button 
                    className="join-room-btn"
                    onClick={handleJoinRoom}
                    disabled={!roomName.trim()}
                  >
                    <i className="fas fa-door-open"></i>
                    Join Room
                  </button>
                </div>

                {joinedRooms.length > 0 && (
                  <div className="joined-rooms">
                    <h4>Joined Rooms:</h4>
                    <div className="rooms-list">
                      {joinedRooms.map((room) => (
                        <div key={room} className="room-item">
                          <span className="room-name">{room}</span>
                          <button 
                            className="leave-room-btn"
                            onClick={() => handleLeaveRoom(room)}
                            title={`Leave ${room}`}
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Send Notification */}
          {isConnected && (
            <div className="notification-section">
              <h3>Send Notification</h3>
              <div className="notification-controls">
                <div className="notification-input-group">
                  <textarea
                    value={notificationMessage}
                    onChange={(e) => setNotificationMessage(e.target.value)}
                    placeholder="Enter notification message..."
                    className="notification-input"
                    rows={3}
                  />
                  <div className="notification-type-group">
                    <label>Type:</label>
                    <select
                      value={notificationType}
                      onChange={(e) => setNotificationType(e.target.value)}
                      className="notification-type-select"
                      title="Select notification type"
                      aria-label="Notification type"
                    >
                      <option value="info">Info</option>
                      <option value="success">Success</option>
                      <option value="warning">Warning</option>
                      <option value="error">Error</option>
                    </select>
                  </div>
                  <button 
                    className="send-notification-btn"
                    onClick={handleSendNotification}
                    disabled={!notificationMessage.trim()}
                  >
                    <i className="fas fa-paper-plane"></i>
                    Send Notification
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="websocket-right">
          {/* Live Notifications */}
          <div className="notifications-section">
            <h3>Live Notifications</h3>
            <WebSocketNotifications
              notifications={notifications}
              onRemove={removeNotification}
              onClear={clearNotifications}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebSocketTab;
