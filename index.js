// Enhanced Full-Stack Server with Advanced Authentication & Performance
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const http = require('http');
const socketIo = require('socket.io');

// Import custom middleware and modules
const { mongoOperations } = require('./database/mongodb');
const { globalErrorHandler: errorHandler } = require('./middleware/errorHandler');
const { validate, asyncHandler } = require('./middleware/validation');
const { compressionMiddleware: performanceMiddleware, cacheControl, enhancedLogging } = require('./middleware/performance');
const { 
  enhancedAuthenticate, 
  requireRole, 
  SESSION_CONFIG 
} = require('./middleware/advancedAuth');
const { verifyToken, optionalAuth } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');

// Import demo users initialization
const { initializeDemoUsers } = require('./models/initDemoUsers');

// Import GraphQL server
const { createApolloServer } = require('./graphql/server');

// Create Express app
const app = express();
const server = http.createServer(app);

// Configure Socket.io with CORS
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3001", "http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Trust proxy for production deployment
app.set('trust proxy', 1);

// Apply performance middleware stack
app.use(performanceMiddleware);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "http://localhost:3000", "http://localhost:3001"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// Enhanced CORS configuration - Fixed to prevent HTTP 500 errors
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow all origins in development
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    
    // In production, you can add specific domain validation here
    const allowedOrigins = [
      'http://localhost:3001',
      'http://localhost:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3000'
    ];
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    return callback(null, true); // Allow all for now
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'API-Version', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-API-Version'],
  optionsSuccessStatus: 200,
  maxAge: 86400
}));

// Enhanced logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(enhancedLogging);
} else {
  app.use(morgan('combined'));
}

// Body parsing middleware with enhanced security
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb',
  parameterLimit: 100
}));

// Cookie parsing middleware
app.use(cookieParser(process.env.COOKIE_SECRET || 'fallback-secret'));

// Serve static files with optimized caching
app.use('/static', express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1y' : '0',
  etag: true,
  lastModified: true,
  setHeaders: (res, filepath) => {
    if (filepath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

// API versioning middleware
app.use('/api/*', (req, res, next) => {
  res.setHeader('X-API-Version', '2.0');
  res.setHeader('X-Powered-By', 'Enhanced Full-Stack API');
  next();
});

// Health check endpoint (before authentication)
app.get('/api/health', cacheControl(60), asyncHandler(async (req, res) => {
  const memUsage = process.memoryUsage();
  const uptime = process.uptime();
  
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(uptime / 60)} minutes`,
    memory: {
      rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
      heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`,
      heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`,
      external: `${Math.round(memUsage.external / 1024 / 1024)} MB`
    },
    environment: process.env.NODE_ENV || 'development',
    version: require('./package.json').version,
    features: {
      authentication: 'JWT with role-based access',
      database: 'MongoDB with connection pooling',
      security: 'Enhanced headers and validation',
      performance: 'Compression and rate limiting'
    }
  });
}));

// System status endpoint (admin access required)
app.get('/api/status', enhancedAuthenticate, requireRole(['admin']), asyncHandler(async (req, res) => {
  const dbStatus = await mongoOperations.checkConnection();
  const stats = await Promise.all([
    mongoOperations.getUserCount(),
    mongoOperations.getProductCount()
  ]);

  res.json({
    success: true,
    system: {
      server: 'online',
      database: dbStatus ? 'connected' : 'disconnected',
      authentication: 'active',
      environment: process.env.NODE_ENV || 'development'
    },
    statistics: {
      users: stats[0] || 0,
      products: stats[1] || 0,
      uptime: Math.floor(process.uptime()),
      requests: req.app.get('requestCount') || 0
    },
    performance: {
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage()
    }
  });
}));

// Authentication and authorization routes
app.use('/api/auth', authRoutes);

// Protected user routes
app.use('/api/users', enhancedAuthenticate, userRoutes);

// Product routes (mixed public/protected access)
app.use('/api/products', optionalAuth, productRoutes);

// Initialize GraphQL Server
let apolloServer;
async function initializeGraphQL() {
  try {
    console.log('🚀 Initializing GraphQL server...');
    const { createApolloServer, createGraphQLMiddleware } = require('./graphql/server');
    apolloServer = await createApolloServer(server, io);
    await apolloServer.start();
    
    // Apply GraphQL middleware
    app.use('/graphql', cors({
      origin: ["http://localhost:3001", "http://localhost:3000"],
      credentials: true
    }), express.json(), createGraphQLMiddleware(apolloServer, io));
    
    // GraphQL Playground endpoint (development only)
    if (process.env.NODE_ENV !== 'production') {
      app.get('/graphql/playground', (req, res) => {
        res.type('html');
        res.send(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>GraphQL Playground</title>
            <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/graphql-playground-react@1.7.28/build/static/css/index.css" />
          </head>
          <body>
            <div id="root">
              <style>
                body { margin: 0; font-family: 'Inter', sans-serif; }
                #root { height: 100vh; }
              </style>
            </div>
            <script src="https://cdn.jsdelivr.net/npm/graphql-playground-react@1.7.28/build/static/js/middleware.js"></script>
            <script>
              window.addEventListener('load', function (event) {
                GraphQLPlayground.init(document.getElementById('root'), {
                  endpoint: '/graphql',
                  subscriptionEndpoint: 'ws://localhost:3000/graphql/subscriptions',
                  settings: {
                    'request.credentials': 'include',
                    'request.globalHeaders': {
                      'Authorization': 'Bearer YOUR_TOKEN_HERE'
                    }
                  },
                  tabs: [{
                    endpoint: '/graphql',
                    query: \`# Welcome to CodeVeda GraphQL API!
# 
# Here are some example queries:

# Get all users
query GetUsers {
  users(pagination: { page: 1, limit: 5 }) {
    users {
      id
      name
      email
      role
    }
    pagination {
      currentPage
      totalPages
      totalItems
    }
  }
}

# Get dashboard data
query GetDashboard {
  dashboard {
    userStats {
      totalUsers
      activeUsers
    }
    productStats {
      totalProducts
      totalInventoryValue
    }
    systemHealth
  }
}\`
                  }]
                })
              })
            </script>
          </body>
          </html>
        `);
      });
    }
    
    console.log('✅ GraphQL server initialized successfully');
    const PORT = process.env.PORT || 3000;
    console.log(`🎯 GraphQL endpoint: http://localhost:${PORT}/graphql`);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`🎮 GraphQL Playground: http://localhost:${PORT}/graphql/playground`);
    }
    console.log(`🔄 GraphQL Subscriptions: ws://localhost:${PORT}/graphql/subscriptions`);
  } catch (error) {
    console.error('❌ Failed to initialize GraphQL server:', error);
  }
}

// Admin deployment dashboard
app.get('/admin/deploy', enhancedAuthenticate, requireRole(['admin']), asyncHandler(async (req, res) => {
  const dbConnected = await mongoOperations.checkConnection();
  
  res.json({
    success: true,
    message: 'Deployment dashboard accessed',
    timestamp: new Date().toISOString(),
    deployment: {
      backend: {
        status: 'running',
        version: require('./package.json').version,
        environment: process.env.NODE_ENV || 'development',
        uptime: Math.floor(process.uptime()),
        port: process.env.PORT || 3000
      },
      frontend: {
        status: 'configured',
        url: process.env.FRONTEND_URL || 'http://localhost:3001',
        buildPath: path.join(__dirname, 'public')
      },
      database: {
        status: dbConnected ? 'connected' : 'disconnected',
        type: 'MongoDB',
        collections: ['users', 'products']
      },
      security: {
        cors: 'enabled',
        helmet: 'enabled',
        authentication: 'JWT with sessions',
        roles: ['user', 'moderator', 'admin']
      }
    },
    recommendations: [
      'Set NODE_ENV=production for deployment',
      'Configure FRONTEND_URL environment variable',
      'Use strong JWT_SECRET in production',
      'Enable HTTPS for production deployment'
    ]
  });
}));

// Root endpoint with API documentation
app.get('/', optionalAuth, cacheControl(300), asyncHandler(async (req, res) => {
  const userInfo = req.user ? {
    authenticated: true,
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    }
  } : {
    authenticated: false,
    message: 'Add Authorization header with Bearer token to access protected endpoints'
  };

  res.json({
    message: '🎉 Enhanced Full-Stack REST API with Advanced Authentication',
    version: '2.0.0',
    documentation: 'https://github.com/your-repo/api-docs',
    environment: {
      nodejs: process.version,
      platform: process.platform,
      timestamp: new Date().toISOString(),
      uptime: `${Math.floor(process.uptime() / 60)} minutes`
    },
    authentication: userInfo,
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Register new user',
        'POST /api/auth/login': 'User login',
        'POST /api/auth/logout': 'User logout',
        'POST /api/auth/refresh': 'Refresh JWT token',
        'GET /api/auth/profile': 'Get user profile'
      },
      users: {
        'GET /api/users': 'List users (authenticated)',
        'GET /api/users/:id': 'Get user by ID (authenticated)',
        'PUT /api/users/:id': 'Update user (owner or admin)',
        'DELETE /api/users/:id': 'Delete user (admin only)'
      },
      products: {
        'GET /api/products': 'List products (public)',
        'POST /api/products': 'Create product (authenticated)',
        'PUT /api/products/:id': 'Update product (owner or moderator)',
        'DELETE /api/products/:id': 'Delete product (owner or admin)'
      },
      system: {
        'GET /api/health': 'Health check (public)',
        'GET /api/status': 'System status (admin only)',
        'GET /admin/deploy': 'Deployment info (admin only)'
      }
    },
    features: {
      security: ['JWT Authentication', 'Role-based Access Control', 'Rate Limiting', 'CORS Protection'],
      performance: ['Response Compression', 'Caching Headers', 'Request Optimization', 'Memory Monitoring'],
      database: ['MongoDB Integration', 'Connection Pooling', 'Error Handling', 'Data Validation']
    }
  });
}));

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString(),
    suggestion: 'Check the API documentation at the root endpoint /'
  });
});

// Serve React app for any non-API routes
app.get('*', (req, res) => {
  // Prevent API 404s from serving the React app
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      error: 'API endpoint not found'
    });
  }
  
  res.sendFile(path.join(__dirname, 'public', 'index.html'), (err) => {
    if (err) {
      res.status(500).json({
        success: false,
        error: 'Frontend application not found',
        message: 'Please build the frontend application first'
      });
    }
  });
});

// Global error handling middleware (must be last)
app.use(errorHandler);

// WebSocket Authentication Middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return next(new Error('No authentication token provided'));
    }

    const decoded = verifyToken(token);
    socket.userId = decoded.id;
    socket.userEmail = decoded.email;
    socket.userRole = decoded.role;
    socket.userName = decoded.name;
    
    console.log(`🔌 Socket authenticated: ${socket.userName} (${socket.userRole})`);
    next();
  } catch (error) {
    console.error('🔌 Socket authentication failed:', error.message);
    next(new Error('Authentication failed'));
  }
};

// WebSocket Connection Management
const connectedUsers = new Map();
const rooms = new Map();

// Socket.io event handling
io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log(`🔌 New WebSocket connection: ${socket.userName} (${socket.id})`);
  
  // Store user connection
  connectedUsers.set(socket.userId, {
    socketId: socket.id,
    userName: socket.userName,
    userEmail: socket.userEmail,
    userRole: socket.userRole,
    connectedAt: new Date(),
    lastActivity: new Date()
  });

  // Send welcome message
  socket.emit('welcome', {
    message: `Welcome ${socket.userName}!`,
    connectedUsers: connectedUsers.size,
    timestamp: new Date().toISOString()
  });

  // Broadcast user joined to all clients
  socket.broadcast.emit('userJoined', {
    userId: socket.userId,
    userName: socket.userName,
    userRole: socket.userRole,
    timestamp: new Date().toISOString()
  });

  // Handle joining specific rooms
  socket.on('joinRoom', (roomName) => {
    socket.join(roomName);
    
    if (!rooms.has(roomName)) {
      rooms.set(roomName, new Set());
    }
    rooms.get(roomName).add(socket.userId);
    
    socket.emit('joinedRoom', { room: roomName, message: `Joined room: ${roomName}` });
    socket.to(roomName).emit('userJoinedRoom', {
      userId: socket.userId,
      userName: socket.userName,
      room: roomName,
      timestamp: new Date().toISOString()
    });
    
    console.log(`🏠 ${socket.userName} joined room: ${roomName}`);
  });

  // Handle leaving rooms
  socket.on('leaveRoom', (roomName) => {
    socket.leave(roomName);
    
    if (rooms.has(roomName)) {
      rooms.get(roomName).delete(socket.userId);
      if (rooms.get(roomName).size === 0) {
        rooms.delete(roomName);
      }
    }
    
    socket.emit('leftRoom', { room: roomName, message: `Left room: ${roomName}` });
    socket.to(roomName).emit('userLeftRoom', {
      userId: socket.userId,
      userName: socket.userName,
      room: roomName,
      timestamp: new Date().toISOString()
    });
    
    console.log(`🚪 ${socket.userName} left room: ${roomName}`);
  });

  // Handle real-time notifications
  socket.on('sendNotification', (data) => {
    const notification = {
      id: Date.now().toString(),
      from: socket.userName,
      fromId: socket.userId,
      message: data.message,
      type: data.type || 'info',
      timestamp: new Date().toISOString()
    };

    // Send to specific user or broadcast
    if (data.targetUserId) {
      const targetUser = connectedUsers.get(data.targetUserId);
      if (targetUser) {
        io.to(targetUser.socketId).emit('notification', notification);
        socket.emit('notificationSent', { targetUser: targetUser.userName, notification });
      } else {
        socket.emit('error', { message: 'Target user not connected' });
      }
    } else if (data.room) {
      socket.to(data.room).emit('notification', notification);
      socket.emit('notificationSent', { room: data.room, notification });
    } else {
      socket.broadcast.emit('notification', notification);
      socket.emit('notificationSent', { broadcast: true, notification });
    }
    
    console.log(`📢 Notification from ${socket.userName}: ${data.message}`);
  });

  // Handle real-time data updates
  socket.on('dataUpdate', (data) => {
    const update = {
      type: data.type, // 'user', 'product', etc.
      action: data.action, // 'create', 'update', 'delete'
      data: data.data,
      updatedBy: socket.userName,
      timestamp: new Date().toISOString()
    };

    // Broadcast to all authenticated users
    socket.broadcast.emit('dataUpdated', update);
    console.log(`📊 Data update from ${socket.userName}: ${data.type} ${data.action}`);
  });

  // Handle chat messages
  socket.on('chatMessage', (data) => {
    const chatMessage = {
      messageId: data.messageId || Date.now().toString(),
      userId: socket.userId,
      userName: socket.userName,
      userRole: socket.userRole,
      message: data.message,
      room: data.room || 'general',
      timestamp: new Date().toISOString()
    };

    // Send to room or general chat
    if (data.room) {
      socket.to(data.room).emit('chatMessage', chatMessage);
    } else {
      socket.broadcast.emit('chatMessage', chatMessage);
    }

    console.log(`💬 Chat message from ${socket.userName} in ${data.room || 'general'}: ${data.message.substring(0, 50)}${data.message.length > 50 ? '...' : ''}`);
  });

  // Handle file sharing
  socket.on('shareFile', (data) => {
    const fileShare = {
      id: Date.now().toString(),
      fileName: data.fileName,
      fileSize: data.fileSize,
      fileType: data.fileType,
      fileUrl: data.fileUrl,
      sharedBy: socket.userName,
      sharedById: socket.userId,
      room: data.room || 'general',
      timestamp: new Date().toISOString()
    };

    // Broadcast file share
    if (data.room) {
      socket.to(data.room).emit('fileShared', fileShare);
    } else {
      socket.broadcast.emit('fileShared', fileShare);
    }

    console.log(`📎 File shared by ${socket.userName}: ${data.fileName}`);
  });

  // Handle voice/video call signals
  socket.on('callSignal', (data) => {
    const targetUser = connectedUsers.get(data.targetUserId);
    if (targetUser) {
      io.to(targetUser.socketId).emit('callSignal', {
        type: data.type, // 'offer', 'answer', 'ice-candidate', 'end-call'
        signal: data.signal,
        callerId: socket.userId,
        callerName: socket.userName,
        timestamp: new Date().toISOString()
      });
      console.log(`📞 Call signal from ${socket.userName} to ${targetUser.userName}: ${data.type}`);
    }
  });

  // Handle screen sharing
  socket.on('screenShare', (data) => {
    const screenShare = {
      type: data.type, // 'start', 'stop', 'data'
      shareId: data.shareId,
      sharedBy: socket.userName,
      sharedById: socket.userId,
      room: data.room,
      data: data.data,
      timestamp: new Date().toISOString()
    };

    if (data.room) {
      socket.to(data.room).emit('screenShare', screenShare);
    } else {
      socket.broadcast.emit('screenShare', screenShare);
    }

    console.log(`🖥️ Screen share ${data.type} by ${socket.userName}`);
  });

  // Handle collaborative editing
  socket.on('documentEdit', (data) => {
    const edit = {
      documentId: data.documentId,
      operation: data.operation,
      editedBy: socket.userName,
      editedById: socket.userId,
      timestamp: new Date().toISOString()
    };

    // Broadcast to document collaborators
    socket.to(`doc-${data.documentId}`).emit('documentEdit', edit);
    console.log(`📝 Document edit by ${socket.userName} on ${data.documentId}`);
  });

  // Handle presence updates
  socket.on('presenceUpdate', (data) => {
    const presence = {
      userId: socket.userId,
      userName: socket.userName,
      status: data.status, // 'online', 'away', 'busy', 'offline'
      activity: data.activity,
      timestamp: new Date().toISOString()
    };

    // Update user presence
    if (connectedUsers.has(socket.userId)) {
      connectedUsers.get(socket.userId).presence = presence;
    }

    // Broadcast presence update
    socket.broadcast.emit('presenceUpdate', presence);
    console.log(`👤 Presence update from ${socket.userName}: ${data.status}`);
  });

  // Handle typing indicators
  socket.on('startTyping', (data) => {
    socket.to(data.room || 'general').emit('userTyping', {
      userId: socket.userId,
      userName: socket.userName,
      room: data.room
    });
  });

  socket.on('stopTyping', (data) => {
    socket.to(data.room || 'general').emit('userStoppedTyping', {
      userId: socket.userId,
      userName: socket.userName,
      room: data.room
    });
  });

  // Handle activity updates
  socket.on('activity', () => {
    if (connectedUsers.has(socket.userId)) {
      connectedUsers.get(socket.userId).lastActivity = new Date();
    }
  });

  // Handle disconnect
  socket.on('disconnect', (reason) => {
    console.log(`🔌 Socket disconnected: ${socket.userName} (${reason})`);
    
    // Remove from connected users
    connectedUsers.delete(socket.userId);
    
    // Remove from all rooms
    rooms.forEach((userSet, roomName) => {
      if (userSet.has(socket.userId)) {
        userSet.delete(socket.userId);
        socket.to(roomName).emit('userLeftRoom', {
          userId: socket.userId,
          userName: socket.userName,
          room: roomName,
          timestamp: new Date().toISOString()
        });
      }
    });
    
    // Broadcast user left to all clients
    socket.broadcast.emit('userLeft', {
      userId: socket.userId,
      userName: socket.userName,
      timestamp: new Date().toISOString()
    });
  });
});

// WebSocket API endpoints
app.get('/api/websocket/status', enhancedAuthenticate, (req, res) => {
  res.json({
    success: true,
    websocket: {
      connected: true,
      connectedUsers: connectedUsers.size,
      activeRooms: rooms.size,
      users: Array.from(connectedUsers.values()).map(user => ({
        userName: user.userName,
        userRole: user.userRole,
        connectedAt: user.connectedAt,
        lastActivity: user.lastActivity
      })),
      rooms: Array.from(rooms.entries()).map(([name, users]) => ({
        name,
        userCount: users.size
      }))
    }
  });
});

// Send server-side notifications
app.post('/api/websocket/notify', enhancedAuthenticate, requireRole(['admin', 'moderator']), (req, res) => {
  const { message, type = 'info', targetUserId, room } = req.body;
  
  const notification = {
    id: Date.now().toString(),
    from: 'System',
    fromId: 'system',
    message,
    type,
    timestamp: new Date().toISOString()
  };

  if (targetUserId) {
    const targetUser = connectedUsers.get(targetUserId);
    if (targetUser) {
      io.to(targetUser.socketId).emit('notification', notification);
      res.json({ success: true, message: `Notification sent to ${targetUser.userName}` });
    } else {
      res.status(404).json({ success: false, message: 'Target user not connected' });
    }
  } else if (room) {
    io.to(room).emit('notification', notification);
    res.json({ success: true, message: `Notification sent to room: ${room}` });
  } else {
    io.emit('notification', notification);
    res.json({ success: true, message: 'Notification broadcast to all users' });
  }
});

// Broadcast data updates
app.post('/api/websocket/broadcast', enhancedAuthenticate, requireRole(['admin', 'moderator']), (req, res) => {
  const { type, action, data } = req.body;
  
  const update = {
    type,
    action,
    data,
    updatedBy: req.user.name,
    timestamp: new Date().toISOString()
  };

  io.emit('dataUpdated', update);
  
  res.json({
    success: true,
    message: `Data update broadcasted: ${type} ${action}`,
    connectedUsers: connectedUsers.size
  });
});

// Make io available to the app
app.set('io', io);

// Initialize database and start server
const initializeDatabase = async () => {
  try {
    console.log('🔄 Initializing database connection...');
    const connected = await mongoOperations.connect();
    
    if (connected) {
      console.log('✅ Database connected successfully');
      await mongoOperations.initializeDatabase();
      console.log('✅ Database initialized with sample data');
    } else {
      console.log('⚠️  Database connection failed, using in-memory storage');
    }
    
    // Initialize demo users for authentication
    console.log('🔄 Initializing demo users...');
    await initializeDemoUsers();
    
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    console.log('⚠️  Continuing with in-memory storage...');
    
    // Still initialize demo users even if database fails
    try {
      await initializeDemoUsers();
    } catch (userError) {
      console.error('❌ Failed to initialize demo users:', userError.message);
    }
    
    return true; // Continue anyway
  }
};

// Graceful shutdown handling
const gracefulShutdown = (server) => {
  return async (signal) => {
    console.log(`\n📱 Received ${signal}. Starting graceful shutdown...`);
    
    try {
      // Stop accepting new requests
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      console.log('✅ HTTP server closed');
      
      // Close database connections
      await mongoOperations.disconnect();
      console.log('✅ Database connections closed');
      
      console.log('✅ Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during shutdown:', error);
      process.exit(1);
    }
  };
};

// Error handling for uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err.name, err.message);
  console.error('Stack:', err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start server
const startServer = async () => {
  try {
    // Initialize database first
    await initializeDatabase();
    
    // Initialize GraphQL server
    await initializeGraphQL();
    
    const PORT = process.env.PORT || 3000;
    const httpServer = server.listen(PORT, () => {
      console.log('\n🚀 Enhanced Full-Stack Server Status:');
      console.log('━'.repeat(60));
      console.log(`📱 Backend Server: http://localhost:${PORT}`);
      console.log(`🌐 Frontend App: http://localhost:3001`);
      console.log(`🔌 WebSocket Server: ws://localhost:${PORT}`);
      console.log(`🎯 GraphQL API: http://localhost:${PORT}/graphql`);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`🎮 GraphQL Playground: http://localhost:${PORT}/graphql/playground`);
      }
      console.log(`🔄 GraphQL Subscriptions: ws://localhost:${PORT}/graphql/subscriptions`);
      console.log(`💾 Database: ${mongoOperations.isConnected() ? '✅ Connected' : '❌ Disconnected'}`);
      console.log(`🔒 Authentication: Advanced JWT with Role-Based Access + WebSocket Auth`);
      console.log(`⚡ Performance: Optimized with Compression & Rate Limiting`);
      console.log(`🛡️ Security: Enhanced Headers & Validation`);
      console.log(`📊 Health Check: http://localhost:${PORT}/api/health`);
      console.log(`🔌 WebSocket Status: http://localhost:${PORT}/api/websocket/status`);
      console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📚 API Docs: http://localhost:${PORT}/`);
      console.log('━'.repeat(60));
      console.log('✅ Server ready for production deployment with WebSocket support!');
      console.log('💡 Tip: Set NODE_ENV=production for optimal performance\n');
    });

    // Handle server-specific errors
    httpServer.on('error', (err) => {
      console.error('❌ Server error:', err);
      if (err.code === 'EADDRINUSE') {
        console.log(`📱 Port ${PORT} is in use. Please choose a different port.`);
        process.exit(1);
      }
    });

    // Setup graceful shutdown handlers
    process.on('SIGTERM', gracefulShutdown(httpServer));
    process.on('SIGINT', gracefulShutdown(httpServer));

    return httpServer;
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// Start the enhanced application
if (require.main === module) {
  startServer();
}

module.exports = app;
