// Custom Error Classes
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, errors = []) {
    super(message, 400);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

class DatabaseError extends AppError {
  constructor(message, originalError) {
    super(message, 500);
    this.name = 'DatabaseError';
    this.originalError = originalError;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Conflict detected') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Error response formatter
const formatErrorResponse = (err, req) => {
  return {
    success: false,
    error: {
      type: err.name || 'UnknownError',
      message: err.message,
      statusCode: err.statusCode || 500,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method,
      ...(err.errors && { details: err.errors }),
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack,
        originalError: err.originalError?.message
      })
    }
  };
};

// Global error handler middleware
const globalErrorHandler = (err, req, res, next) => {
  console.error('🚨 Global error handler:', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Default error values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = null;

  // Handle specific error types
  switch (err.name) {
    case 'ValidationError':
      statusCode = 400;
      message = 'Validation Error';
      if (err.errors) {
        errors = Object.values(err.errors).map(error => ({
          field: error.path || error.field,
          message: error.message,
          value: error.value
        }));
      }
      break;

    case 'CastError':
      statusCode = 400;
      message = 'Invalid ID format';
      break;

    case 'MongoServerError':
      if (err.code === 11000) {
        statusCode = 409;
        message = 'Duplicate field value';
        const field = Object.keys(err.keyValue || {})[0];
        if (field) {
          errors = [{
            field: field,
            message: `${field} already exists`,
            value: err.keyValue[field]
          }];
        }
      }
      break;

    case 'JsonWebTokenError':
      statusCode = 401;
      message = 'Invalid token';
      break;

    case 'TokenExpiredError':
      statusCode = 401;
      message = 'Token expired';
      break;

    case 'SyntaxError':
      if (err.message.includes('JSON')) {
        statusCode = 400;
        message = 'Invalid JSON format';
      }
      break;

    case 'MulterError':
      statusCode = 400;
      message = `File upload error: ${err.message}`;
      break;

    default:
      // Keep the original status code and message for custom errors
      break;
  }

  // Create error response
  const errorResponse = {
    success: false,
    error: {
      type: err.name || 'UnknownError',
      message: message,
      statusCode: statusCode,
      ...(errors && { details: errors }),
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack,
        originalError: err.message
      }),
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    }
  };

  // Send error response
  res.status(statusCode).json(errorResponse);
};

// 404 handler
const notFoundHandler = (req, res, next) => {
  const error = new NotFoundError(`Route ${req.method} ${req.originalUrl}`);
  next(error);
};

module.exports = {
  AppError,
  ValidationError,
  DatabaseError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  asyncHandler,
  formatErrorResponse,
  globalErrorHandler,
  notFoundHandler
};
