import React, { useState, useEffect, useRef } from 'react';
import { useWebSocket } from '../../context/WebSocketContext';
import { useAuth } from '../../context/AuthContext';
import './RealTimeChat.css';

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  message: string;
  timestamp: string;
  type: 'message' | 'system' | 'notification';
  room?: string;
}

interface RealTimeChatProps {
  room?: string;
  className?: string;
}

const RealTimeChat: React.FC<RealTimeChatProps> = ({ room = 'general', className = '' }) => {
  const { isConnected, joinRoom, leaveRoom } = useWebSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef<any>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Setup WebSocket event listeners
  useEffect(() => {
    if (!isConnected) return;

    // Import the socket service
    import('../../services/webSocketService').then(({ default: webSocketService }) => {
      socketRef.current = webSocketService;

      // Join the room
      joinRoom(room);

      // Listen for chat messages
      const handleChatMessage = (data: any) => {
        if (data.room === room || (!data.room && room === 'general')) {
          const message: ChatMessage = {
            id: data.messageId || Date.now().toString(),
            userId: data.userId,
            userName: data.userName,
            userRole: data.userRole || 'user',
            message: data.message,
            timestamp: data.timestamp || new Date().toISOString(),
            type: 'message',
            room: data.room
          };
          setMessages(prev => [...prev, message]);
        }
      };

      // Listen for system messages
      const handleSystemMessage = (data: any) => {
        const message: ChatMessage = {
          id: Date.now().toString(),
          userId: 'system',
          userName: 'System',
          userRole: 'system',
          message: data.message,
          timestamp: new Date().toISOString(),
          type: 'system',
          room: data.room
        };
        setMessages(prev => [...prev, message]);
      };

      // Listen for user typing
      const handleUserTyping = (data: any) => {
        if (data.room === room && data.userId !== user?.id) {
          setTypingUsers(prev => {
            if (!prev.includes(data.userName)) {
              return [...prev, data.userName];
            }
            return prev;
          });
        }
      };

      // Listen for user stopped typing
      const handleUserStoppedTyping = (data: any) => {
        if (data.room === room) {
          setTypingUsers(prev => prev.filter(name => name !== data.userName));
        }
      };

      // Listen for user joined room
      const handleUserJoinedRoom = (data: any) => {
        if (data.room === room) {
          setOnlineUsers(prev => {
            const existing = prev.find(u => u.id === data.userId);
            if (!existing) {
              return [...prev, { id: data.userId, name: data.userName, role: data.userRole || 'user' }];
            }
            return prev;
          });

          const message: ChatMessage = {
            id: Date.now().toString(),
            userId: 'system',
            userName: 'System',
            userRole: 'system',
            message: `${data.userName} joined the room`,
            timestamp: new Date().toISOString(),
            type: 'system',
            room: data.room
          };
          setMessages(prev => [...prev, message]);
        }
      };

      // Listen for user left room
      const handleUserLeftRoom = (data: any) => {
        if (data.room === room) {
          setOnlineUsers(prev => prev.filter(u => u.id !== data.userId));
          setTypingUsers(prev => prev.filter(name => name !== data.userName));

          const message: ChatMessage = {
            id: Date.now().toString(),
            userId: 'system',
            userName: 'System',
            userRole: 'system',
            message: `${data.userName} left the room`,
            timestamp: new Date().toISOString(),
            type: 'system',
            room: data.room
          };
          setMessages(prev => [...prev, message]);
        }
      };

      // Register event listeners
      webSocketService.on('chatMessage', handleChatMessage);
      webSocketService.on('systemMessage', handleSystemMessage);
      webSocketService.on('userTyping', handleUserTyping);
      webSocketService.on('userStoppedTyping', handleUserStoppedTyping);
      webSocketService.on('userJoinedRoom', handleUserJoinedRoom);
      webSocketService.on('userLeftRoom', handleUserLeftRoom);

      // Cleanup
      return () => {
        webSocketService.off('chatMessage', handleChatMessage);
        webSocketService.off('systemMessage', handleSystemMessage);
        webSocketService.off('userTyping', handleUserTyping);
        webSocketService.off('userStoppedTyping', handleUserStoppedTyping);
        webSocketService.off('userJoinedRoom', handleUserJoinedRoom);
        webSocketService.off('userLeftRoom', handleUserLeftRoom);
        leaveRoom(room);
      };
    });
  }, [isConnected, room, joinRoom, leaveRoom, user?.id]);

  // Handle typing indicator
  const handleTyping = () => {
    if (!isConnected || !socketRef.current) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.startTyping(room);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.stopTyping(room);
    }, 2000);
  };

  // Send message
  const sendMessage = () => {
    if (!currentMessage.trim() || !isConnected || !socketRef.current) return;

    const messageData = {
      messageId: Date.now().toString(),
      userId: user?.id,
      userName: user?.name,
      userRole: user?.role,
      message: currentMessage.trim(),
      room: room,
      timestamp: new Date().toISOString()
    };

    // Emit to server
    socketRef.current.socket?.emit('chatMessage', messageData);

    // Add to local messages immediately
    const message: ChatMessage = {
      id: messageData.messageId,
      userId: messageData.userId || 'unknown',
      userName: messageData.userName || 'Unknown',
      userRole: messageData.userRole || 'user',
      message: messageData.message,
      timestamp: messageData.timestamp,
      type: 'message',
      room: messageData.room
    };

    setMessages(prev => [...prev, message]);
    setCurrentMessage('');
    
    // Stop typing
    if (isTyping) {
      setIsTyping(false);
      socketRef.current.stopTyping(room);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    } else {
      handleTyping();
    }
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isConnected) {
    return (
      <div className={`realtime-chat ${className}`}>
        <div className="chat-disconnected">
          <i className="fas fa-wifi-slash"></i>
          <p>WebSocket not connected</p>
          <small>Connect to WebSocket to enable real-time chat</small>
        </div>
      </div>
    );
  }

  return (
    <div className={`realtime-chat ${className}`}>
      <div className="chat-header">
        <div className="room-info">
          <i className="fas fa-comments"></i>
          <h3>Room: {room}</h3>
          <span className="online-count">
            <i className="fas fa-circle online-indicator"></i>
            {onlineUsers.length} online
          </span>
        </div>
        <div className="online-users">
          {onlineUsers.slice(0, 3).map(user => (
            <div 
              key={user.id} 
              className={`user-avatar role-${user.role}`}
              title={`${user.name} (${user.role})`}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
          ))}
          {onlineUsers.length > 3 && (
            <div className="more-users">+{onlineUsers.length - 3}</div>
          )}
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((message) => (
          <div 
            key={message.id} 
            className={`message ${message.type} ${message.userId === user?.id ? 'own-message' : ''}`}
          >
            {message.type === 'system' ? (
              <div className="system-message">
                <i className="fas fa-info-circle"></i>
                <span>{message.message}</span>
                <time>{formatTime(message.timestamp)}</time>
              </div>
            ) : (
              <div className="user-message">
                <div className="message-header">
                  <span 
                    className={`user-name role-${message.userRole}`}
                  >
                    {message.userName}
                  </span>
                  <span className={`user-role role-${message.userRole}`}>
                    {message.userRole}
                  </span>
                  <time className="message-time">{formatTime(message.timestamp)}</time>
                </div>
                <div className="message-content">{message.message}</div>
              </div>
            )}
          </div>
        ))}
        
        {typingUsers.length > 0 && (
          <div className="typing-indicator">
            <div className="typing-animation">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className="typing-text">
              {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input">
        <div className="input-container">
          <input
            type="text"
            value={currentMessage}
            onChange={(e) => {
              setCurrentMessage(e.target.value);
              handleTyping();
            }}
            onKeyPress={handleKeyPress}
            placeholder={`Type a message in ${room}...`}
            className="message-input"
            maxLength={500}
          />
          <button 
            onClick={sendMessage}
            disabled={!currentMessage.trim()}
            className="send-button"
            title="Send message (Enter)"
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
        <div className="input-info">
          <span className="char-count">{currentMessage.length}/500</span>
          <span className="hint">Press Enter to send, Shift+Enter for new line</span>
        </div>
      </div>
    </div>
  );
};

export default RealTimeChat;
