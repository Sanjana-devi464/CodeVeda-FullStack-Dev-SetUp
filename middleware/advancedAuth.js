const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { AppError } = require('./errorHandler');

// Advanced rate limiting configurations
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: { error: message },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: message,
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
  });
};

// Different rate limits for different endpoints
const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many authentication attempts, please try again later'
);

const apiRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests
  'Too many API requests, please try again later'
);

const strictRateLimit = createRateLimit(
  60 * 1000, // 1 minute
  10, // 10 requests
  'Rate limit exceeded, please slow down'
);

// Role-based permissions system
const PERMISSIONS = {
  // User permissions
  'user': [
    'read:own-profile',
    'update:own-profile',
    'read:products',
    'create:own-data'
  ],
  
  // Moderator permissions (includes user permissions)
  'moderator': [
    'read:own-profile',
    'update:own-profile',
    'read:products',
    'create:own-data',
    'read:users',
    'update:products',
    'moderate:content'
  ],
  
  // Admin permissions (full access)
  'admin': [
    'read:own-profile',
    'update:own-profile',
    'read:products',
    'create:own-data',
    'read:users',
    'update:products',
    'moderate:content',
    'create:users',
    'update:users',
    'delete:users',
    'delete:products',
    'manage:system',
    'view:analytics'
  ]
};

// Check if user has specific permission
const hasPermission = (userRole, permission) => {
  const userPermissions = PERMISSIONS[userRole] || [];
  return userPermissions.includes(permission);
};

// Advanced authorization middleware
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!hasPermission(req.user.role, permission)) {
      return next(new AppError(`Insufficient permissions. Required: ${permission}`, 403));
    }

    next();
  };
};

// Role-based access control
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    
    next();
  };
};

// Resource ownership check
const requireOwnership = (resourceField = 'userId') => {
  return (req, res, next) => {
    const resourceId = req.params.id;
    const userId = req.user.id;

    // Admin can access everything
    if (req.user.role === 'admin') {
      return next();
    }

    // Check if user owns the resource or if it's their own profile
    if (resourceId === userId || req.params.userId === userId) {
      return next();
    }

    return next(new AppError('Access denied. You can only access your own resources.', 403));
  };
};

// Session management
const sessions = new Map(); // In production, use Redis

const createSession = (userId, tokenId) => {
  const sessionKey = `${userId}:${tokenId}`;
  sessions.set(sessionKey, {
    userId,
    tokenId,
    createdAt: new Date(),
    lastActivity: new Date()
  });
};

const validateSession = (userId, tokenId) => {
  const sessionKey = `${userId}:${tokenId}`;
  const session = sessions.get(sessionKey);
  
  if (!session) return false;
  
  // Update last activity
  session.lastActivity = new Date();
  sessions.set(sessionKey, session);
  
  return true;
};

const destroySession = (userId, tokenId) => {
  const sessionKey = `${userId}:${tokenId}`;
  sessions.delete(sessionKey);
};

// Enhanced JWT middleware with session validation
const enhancedAuthenticate = async (req, res, next) => {
  try {
    let token;

    // Extract token from various sources
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.authToken) {
      token = req.cookies.authToken;
    }

    if (!token) {
      return next(new AppError('Access denied. No token provided.', 401));
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Validate session
    if (!validateSession(decoded.id, decoded.tokenId)) {
      return next(new AppError('Invalid session. Please login again.', 401));
    }

    // Add user info to request
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      tokenId: decoded.tokenId
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    } else if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    next(error);
  }
};

// Logout with session cleanup
const logout = (req, res, next) => {
  if (req.user) {
    destroySession(req.user.id, req.user.tokenId);
  }
  
  res.clearCookie('authToken');
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

// Cleanup expired sessions (run periodically)
const cleanupSessions = () => {
  const now = new Date();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  for (const [key, session] of sessions.entries()) {
    if (now - session.lastActivity > maxAge) {
      sessions.delete(key);
    }
  }
};

// Run cleanup every hour
setInterval(cleanupSessions, 60 * 60 * 1000);

module.exports = {
  authRateLimit,
  apiRateLimit,
  strictRateLimit,
  hasPermission,
  requirePermission,
  requireRole,
  requireOwnership,
  enhancedAuthenticate,
  createSession,
  destroySession,
  logout,
  PERMISSIONS
};
