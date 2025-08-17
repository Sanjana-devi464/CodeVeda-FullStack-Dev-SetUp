import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import webSocketService, { 
  WebSocketNotification, 
  WebSocketDataUpdate, 
  WebSocketStatus 
} from '../services/webSocketService';
import { useAuth } from './AuthContext';

interface WebSocketContextType {
  isConnected: boolean;
  status: WebSocketStatus | null;
  notifications: WebSocketNotification[];
  connectedUsers: number;
  connect: () => Promise<boolean>;
  disconnect: () => void;
  joinRoom: (roomName: string) => void;
  leaveRoom: (roomName: string) => void;
  sendNotification: (message: string, type?: string, targetUserId?: string, room?: string) => void;
  broadcastDataUpdate: (type: string, action: string, data: any) => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
  getStatus: () => Promise<void>;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState<WebSocketStatus | null>(null);
  const [notifications, setNotifications] = useState<WebSocketNotification[]>([]);
  const [connectedUsers, setConnectedUsers] = useState(0);

  // Get WebSocket status
  const getStatus = useCallback(async () => {
    try {
      const wsStatus = await webSocketService.getStatus();
      if (wsStatus) {
        setStatus(wsStatus);
        setConnectedUsers(wsStatus.connectedUsers);
      }
    } catch (error) {
      console.error('Failed to get WebSocket status:', error);
    }
  }, []);

  // Connect to WebSocket
  const connect = useCallback(async (): Promise<boolean> => {
    if (!token) {
      console.warn('🔌 Cannot connect to WebSocket: No authentication token');
      return false;
    }

    try {
      const connected = await webSocketService.connect(token);
      setIsConnected(connected);
      
      if (connected) {
        await getStatus();
      }
      
      return connected;
    } catch (error) {
      console.error('🔌 Failed to connect to WebSocket:', error);
      setIsConnected(false);
      return false;
    }
  }, [token, getStatus]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    webSocketService.disconnect();
    setIsConnected(false);
    setStatus(null);
    setConnectedUsers(0);
  }, []);

  // WebSocket event handlers
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnect();
      return;
    }

    // Setup event listeners
    const handleWelcome = (data: any) => {
      console.log('🔌 Welcome to WebSocket:', data.message);
      setConnectedUsers(data.connectedUsers);
    };

    const handleUserJoined = (data: any) => {
      console.log('🔌 User joined:', data.userName);
      setConnectedUsers(prev => prev + 1);
      
      // Add system notification
      const notification: WebSocketNotification = {
        id: Date.now().toString(),
        from: 'System',
        fromId: 'system',
        message: `${data.userName} joined`,
        type: 'info',
        timestamp: data.timestamp
      };
      
      setNotifications(prev => [notification, ...prev].slice(0, 50)); // Keep last 50
    };

    const handleUserLeft = (data: any) => {
      console.log('🔌 User left:', data.userName);
      setConnectedUsers(prev => Math.max(0, prev - 1));
      
      // Add system notification
      const notification: WebSocketNotification = {
        id: Date.now().toString(),
        from: 'System',
        fromId: 'system',
        message: `${data.userName} left`,
        type: 'info',
        timestamp: data.timestamp
      };
      
      setNotifications(prev => [notification, ...prev].slice(0, 50));
    };

    const handleNotification = (notification: WebSocketNotification) => {
      console.log('🔔 Received notification:', notification.message);
      setNotifications(prev => [notification, ...prev].slice(0, 50));
    };

    const handleDataUpdate = (update: WebSocketDataUpdate) => {
      console.log('📊 Data updated:', update.type, update.action);
      
      // Create notification for data updates
      const notification: WebSocketNotification = {
        id: Date.now().toString(),
        from: update.updatedBy,
        fromId: 'system',
        message: `${update.type} was ${update.action}d by ${update.updatedBy}`,
        type: update.action === 'delete' ? 'warning' : 'info',
        timestamp: update.timestamp
      };
      
      setNotifications(prev => [notification, ...prev].slice(0, 50));
    };

    const handleDisconnect = (reason: string) => {
      console.log('🔌 WebSocket disconnected:', reason);
      setIsConnected(false);
      setConnectedUsers(0);
    };

    const handleReconnectionFailed = () => {
      console.error('🔌 WebSocket reconnection failed');
      setIsConnected(false);
      setConnectedUsers(0);
    };

    // Register event listeners
    webSocketService.on('welcome', handleWelcome);
    webSocketService.on('userJoined', handleUserJoined);
    webSocketService.on('userLeft', handleUserLeft);
    webSocketService.on('notification', handleNotification);
    webSocketService.on('dataUpdated', handleDataUpdate);
    webSocketService.on('disconnect', handleDisconnect);
    webSocketService.on('reconnectionFailed', handleReconnectionFailed);

    // Auto-connect if authenticated
    if (isAuthenticated && token && !isConnected) {
      connect();
    }

    // Cleanup
    return () => {
      webSocketService.off('welcome', handleWelcome);
      webSocketService.off('userJoined', handleUserJoined);
      webSocketService.off('userLeft', handleUserLeft);
      webSocketService.off('notification', handleNotification);
      webSocketService.off('dataUpdated', handleDataUpdate);
      webSocketService.off('disconnect', handleDisconnect);
      webSocketService.off('reconnectionFailed', handleReconnectionFailed);
    };
  }, [isAuthenticated, token, isConnected, connect]);

  // Auto-disconnect when not authenticated
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isAuthenticated) {
      disconnect();
      setNotifications([]);
    }
  }, [isAuthenticated]);

  // Notification management
  const clearNotifications = () => {
    setNotifications([]);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // WebSocket methods
  const joinRoom = (roomName: string) => {
    webSocketService.joinRoom(roomName);
  };

  const leaveRoom = (roomName: string) => {
    webSocketService.leaveRoom(roomName);
  };

  const sendNotification = (
    message: string, 
    type: string = 'info', 
    targetUserId?: string, 
    room?: string
  ) => {
    webSocketService.sendNotification(message, type, targetUserId, room);
  };

  const broadcastDataUpdate = (type: string, action: string, data: any) => {
    webSocketService.broadcastDataUpdate(type, action, data);
  };

  const value: WebSocketContextType = {
    isConnected,
    status,
    notifications,
    connectedUsers,
    connect,
    disconnect,
    joinRoom,
    leaveRoom,
    sendNotification,
    broadcastDataUpdate,
    clearNotifications,
    removeNotification,
    getStatus
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};

export default WebSocketContext;
