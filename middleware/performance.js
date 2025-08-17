const compression = require('compression');
const slowDown = require('express-slow-down');

// Response compression middleware
const compressionMiddleware = compression({
  level: 6, // Compression level (0-9)
  threshold: 1024, // Only compress responses larger than 1KB
  filter: (req, res) => {
    // Don't compress if client doesn't support it
    if (req.headers['x-no-compression']) {
      return false;
    }
    // Use compression filter
    return compression.filter(req, res);
  }
});

// Slow down middleware for DOS protection
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Allow 50 requests per windowMs without delay
  delayMs: () => 100, // Add 100ms delay per request after delayAfter (new v2 syntax)
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  skipSuccessfulRequests: true, // Don't count successful requests
  skipFailedRequests: false, // Count failed requests
});

// Response caching headers
const cacheControl = (maxAge = 300) => { // Default 5 minutes
  return (req, res, next) => {
    // Set cache headers for static content
    if (req.method === 'GET') {
      res.set({
        'Cache-Control': `public, max-age=${maxAge}`,
        'ETag': `"${Date.now()}"`,
        'Last-Modified': new Date().toUTCString()
      });
    }
    next();
  };
};

// Database connection pooling optimization
const optimizeDatabase = () => {
  const mongoose = require('mongoose');
  
  // Connection pool settings
  mongoose.set('maxPoolSize', 10); // Maximum number of connections
  mongoose.set('minPoolSize', 5);  // Minimum number of connections
  mongoose.set('maxIdleTimeMS', 30000); // Close connections after 30s of inactivity
  mongoose.set('serverSelectionTimeoutMS', 5000); // How long to try selecting a server
  mongoose.set('socketTimeoutMS', 45000); // How long a send or receive on a socket can take
  
  // Enable query result caching
  mongoose.set('bufferCommands', false);
  mongoose.set('bufferMaxEntries', 0);
};

// Response time middleware
const responseTime = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    res.set('X-Response-Time', `${duration}ms`);
    
    // Log slow queries
    if (duration > 1000) {
      console.warn(`Slow response: ${req.method} ${req.url} - ${duration}ms`);
    }
  });
  
  next();
};

// Memory usage monitoring
const memoryMonitor = (req, res, next) => {
  const used = process.memoryUsage();
  
  // Log memory usage if it's getting high
  if (used.heapUsed > 100 * 1024 * 1024) { // 100MB
    console.warn('High memory usage:', {
      rss: `${Math.round(used.rss / 1024 / 1024 * 100) / 100} MB`,
      heapTotal: `${Math.round(used.heapTotal / 1024 / 1024 * 100) / 100} MB`,
      heapUsed: `${Math.round(used.heapUsed / 1024 / 1024 * 100) / 100} MB`
    });
  }
  
  next();
};

// Request size limiter
const requestSizeLimiter = (limit = '10mb') => {
  return (req, res, next) => {
    req.rawBody = '';
    req.setEncoding('utf8');
    
    req.on('data', (chunk) => {
      req.rawBody += chunk;
      if (req.rawBody.length > limit) {
        res.status(413).json({
          success: false,
          error: 'Request entity too large'
        });
        return;
      }
    });
    
    req.on('end', () => {
      next();
    });
  };
};

// Security headers enhancement
const securityHeaders = (req, res, next) => {
  // Additional security headers
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https://cdnjs.cloudflare.com;"
  });
  
  next();
};

// API versioning middleware
const apiVersioning = (req, res, next) => {
  // Extract version from header or URL
  const version = req.headers['api-version'] || req.query.version || 'v1';
  req.apiVersion = version;
  
  // Set version in response header
  res.set('API-Version', version);
  
  next();
};

// Request logging enhancement
const enhancedLogging = (req, res, next) => {
  const start = Date.now();
  
  // Log request details
  console.log(`📝 ${req.method} ${req.url}`, {
    body: Object.keys(req.body || {}).length > 0 ? req.body : {},
    query: req.query || {},
    params: req.params || {},
    userAgent: req.get('User-Agent'),
    ip: req.ip || req.connection.remoteAddress
  });
  
  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} ${res.statusCode} ${duration}ms`);
  });
  
  next();
};

module.exports = {
  compressionMiddleware,
  speedLimiter,
  cacheControl,
  optimizeDatabase,
  responseTime,
  memoryMonitor,
  requestSizeLimiter,
  securityHeaders,
  apiVersioning,
  enhancedLogging
};
