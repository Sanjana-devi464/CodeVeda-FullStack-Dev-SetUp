import { io, Socket } from 'socket.io-client';

export interface WebSocketNotification {
  id: string;
  from: string;
  fromId: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface WebSocketDataUpdate {
  type: string;
  action: 'create' | 'update' | 'delete';
  data: any;
  updatedBy: string;
  timestamp: string;
}

export interface ChatMessage {
  messageId: string;
  userId: string;
  userName: string;
  userRole: string;
  message: string;
  room: string;
  timestamp: string;
}

export interface FileShare {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  sharedBy: string;
  sharedById: string;
  room: string;
  timestamp: string;
}

export interface CallSignal {
  type: 'offer' | 'answer' | 'ice-candidate' | 'end-call';
  signal: any;
  callerId: string;
  callerName: string;
  timestamp: string;
}

export interface PresenceUpdate {
  userId: string;
  userName: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  activity: string;
  timestamp: string;
}

export interface ConnectedUser {
  userName: string;
  userRole: string;
  connectedAt: string;
  lastActivity: string;
}

export interface WebSocketStatus {
  connected: boolean;
  connectedUsers: number;
  activeRooms: number;
  users: ConnectedUser[];
  rooms: Array<{ name: string; userCount: number }>;
}

class WebSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private presenceInterval: NodeJS.Timeout | null = null;

  // Event listeners
  private listeners = new Map<string, Function[]>();

  constructor() {
    this.setupPeriodicActivity();
  }

  // Initialize WebSocket connection
  connect(token: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.token = token;
      
      if (this.socket) {
        this.disconnect();
      }

      const serverUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:3000';
      
      this.socket = io(serverUrl, {
        auth: {
          token: token
        },
        transports: ['websocket', 'polling'],
        timeout: 10000,
        forceNew: true
      });

      this.setupEventListeners();

      // Connection success
      this.socket.on('connect', () => {
        console.log('🔌 WebSocket connected successfully');
        this.reconnectAttempts = 0;
        this.setupPresenceUpdates();
        resolve(true);
      });

      // Connection error
      this.socket.on('connect_error', (error) => {
        console.error('🔌 WebSocket connection error:', error.message);
        this.handleReconnection();
        resolve(false);
      });
    });
  }

  // Disconnect WebSocket
  disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      console.log('🔌 WebSocket disconnected');
    }
  }

  // Check if connected
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Setup event listeners
  private setupEventListeners() {
    if (!this.socket) return;

    // Welcome message
    this.socket.on('welcome', (data) => {
      console.log('🔌 Welcome:', data.message);
      this.emit('welcome', data);
    });

    // User events
    this.socket.on('userJoined', (data) => {
      console.log('🔌 User joined:', data.userName);
      this.emit('userJoined', data);
    });

    this.socket.on('userLeft', (data) => {
      console.log('🔌 User left:', data.userName);
      this.emit('userLeft', data);
    });

    // Notifications
    this.socket.on('notification', (notification: WebSocketNotification) => {
      console.log('🔔 Notification:', notification.message);
      this.emit('notification', notification);
    });

    // Data updates
    this.socket.on('dataUpdated', (update: WebSocketDataUpdate) => {
      console.log('📊 Data update:', update.type, update.action);
      this.emit('dataUpdated', update);
    });

    // Chat messages
    this.socket.on('chatMessage', (message: ChatMessage) => {
      console.log('💬 Chat message:', message.userName, message.message);
      this.emit('chatMessage', message);
    });

    // File sharing
    this.socket.on('fileShared', (fileShare: FileShare) => {
      console.log('📎 File shared:', fileShare.fileName);
      this.emit('fileShared', fileShare);
    });

    // Call signals
    this.socket.on('callSignal', (signal: CallSignal) => {
      console.log('📞 Call signal:', signal.type);
      this.emit('callSignal', signal);
    });

    // Screen sharing
    this.socket.on('screenShare', (data: any) => {
      console.log('🖥️ Screen share:', data.type);
      this.emit('screenShare', data);
    });

    // Document editing
    this.socket.on('documentEdit', (edit: any) => {
      console.log('📝 Document edit:', edit.operation);
      this.emit('documentEdit', edit);
    });

    // Presence updates
    this.socket.on('presenceUpdate', (presence: PresenceUpdate) => {
      console.log('👤 Presence update:', presence.userName, presence.status);
      this.emit('presenceUpdate', presence);
    });

    // Room events
    this.socket.on('joinedRoom', (data) => {
      console.log('🏠 Joined room:', data.room);
      this.emit('joinedRoom', data);
    });

    this.socket.on('leftRoom', (data) => {
      console.log('🚪 Left room:', data.room);
      this.emit('leftRoom', data);
    });

    this.socket.on('userJoinedRoom', (data) => {
      this.emit('userJoinedRoom', data);
    });

    this.socket.on('userLeftRoom', (data) => {
      this.emit('userLeftRoom', data);
    });

    // Typing indicators
    this.socket.on('userTyping', (data) => {
      this.emit('userTyping', data);
    });

    this.socket.on('userStoppedTyping', (data) => {
      this.emit('userStoppedTyping', data);
    });

    // Error handling
    this.socket.on('error', (error) => {
      console.error('🔌 WebSocket error:', error);
      this.emit('error', error);
    });

    // Disconnection
    this.socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.emit('disconnect', reason);
      
      if (reason === 'io server disconnect') {
        // Server disconnected, try to reconnect
        this.handleReconnection();
      }
    });
  }

  // Handle reconnection
  private handleReconnection() {
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.token) {
      this.reconnectAttempts++;
      console.log(`🔌 Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect(this.token!);
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      console.error('🔌 Max reconnection attempts reached');
      this.emit('reconnectionFailed');
    }
  }

  // Setup periodic activity updates
  private setupPeriodicActivity() {
    setInterval(() => {
      if (this.isConnected()) {
        this.socket?.emit('activity');
      }
    }, 30000); // Send activity every 30 seconds
  }

  // Event emitter methods
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data?: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => callback(data));
    }
  }

  // WebSocket methods
  joinRoom(roomName: string) {
    if (this.isConnected()) {
      this.socket?.emit('joinRoom', roomName);
    }
  }

  leaveRoom(roomName: string) {
    if (this.isConnected()) {
      this.socket?.emit('leaveRoom', roomName);
    }
  }

  sendNotification(message: string, type: string = 'info', targetUserId?: string, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('sendNotification', {
        message,
        type,
        targetUserId,
        room
      });
    }
  }

  broadcastDataUpdate(type: string, action: string, data: any) {
    if (this.isConnected()) {
      this.socket?.emit('dataUpdate', {
        type,
        action,
        data
      });
    }
  }

  startTyping(room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('startTyping', { room });
    }
  }

  stopTyping(room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('stopTyping', { room });
    }
  }

  // Send chat message
  sendChatMessage(message: string, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('chatMessage', {
        messageId: Date.now().toString(),
        message,
        room: room || 'general'
      });
    }
  }

  // Share file
  shareFile(fileName: string, fileSize: number, fileType: string, fileUrl: string, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('shareFile', {
        fileName,
        fileSize,
        fileType,
        fileUrl,
        room: room || 'general'
      });
    }
  }

  // Send call signal (WebRTC)
  sendCallSignal(type: string, signal: any, targetUserId: string) {
    if (this.isConnected()) {
      this.socket?.emit('callSignal', {
        type,
        signal,
        targetUserId
      });
    }
  }

  // Start screen sharing
  startScreenShare(shareId: string, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('screenShare', {
        type: 'start',
        shareId,
        room
      });
    }
  }

  // Stop screen sharing
  stopScreenShare(shareId: string, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('screenShare', {
        type: 'stop',
        shareId,
        room
      });
    }
  }

  // Send screen share data
  sendScreenShareData(shareId: string, data: any, room?: string) {
    if (this.isConnected()) {
      this.socket?.emit('screenShare', {
        type: 'data',
        shareId,
        data,
        room
      });
    }
  }

  // Document collaboration
  sendDocumentEdit(documentId: string, operation: any) {
    if (this.isConnected()) {
      this.socket?.emit('documentEdit', {
        documentId,
        operation
      });
    }
  }

  // Join document collaboration
  joinDocument(documentId: string) {
    if (this.isConnected()) {
      this.socket?.emit('joinDocument', { documentId });
    }
  }

  // Leave document collaboration
  leaveDocument(documentId: string) {
    if (this.isConnected()) {
      this.socket?.emit('leaveDocument', { documentId });
    }
  }

  // Update presence status
  updatePresence(status: 'online' | 'away' | 'busy' | 'offline', activity?: string) {
    if (this.isConnected()) {
      this.socket?.emit('presenceUpdate', {
        status,
        activity: activity || ''
      });
    }
  }

  // Setup automatic presence updates
  private setupPresenceUpdates() {
    // Send presence update every 30 seconds
    this.presenceInterval = setInterval(() => {
      if (this.isConnected()) {
        this.updatePresence('online', 'Active');
      }
    }, 30000);

    // Handle page visibility changes
    document.addEventListener('visibilitychange', () => {
      if (this.isConnected()) {
        if (document.hidden) {
          this.updatePresence('away', 'Away');
        } else {
          this.updatePresence('online', 'Active');
        }
      }
    });

    // Handle beforeunload
    window.addEventListener('beforeunload', () => {
      if (this.isConnected()) {
        this.updatePresence('offline', 'Disconnected');
      }
    });
  }

  // Cleanup presence updates
  private cleanupPresenceUpdates() {
    if (this.presenceInterval) {
      clearInterval(this.presenceInterval);
      this.presenceInterval = null;
    }
  }

  // Get WebSocket status from server
  async getStatus(): Promise<WebSocketStatus | null> {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/websocket/status', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        return data.websocket;
      }
      return null;
    } catch (error) {
      console.error('Failed to get WebSocket status:', error);
      return null;
    }
  }
}

// Create singleton instance
const webSocketService = new WebSocketService();

export default webSocketService;
