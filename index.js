require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Import routes
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');

// Import database connections (uncomment the one you want to use)
// const { connectMongoDB, mongoOperations } = require('./database/mongodb');
// const { connectPostgreSQL, pgOperations } = require('./database/postgresql');
// const { connectMySQL, mysqlOperations } = require('./database/mysql');

const app = express();
const port = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
  credentials: true
}));

// Logging middleware
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);

// Root route with API documentation
app.get('/', (req, res) => {
  res.json({
    message: '🎉 Welcome to the Full-Stack REST API!',
    version: '1.0.0',
    environment: {
      nodejs: process.version,
      platform: process.platform,
      timestamp: new Date().toISOString()
    },
    endpoints: {
      users: {
        'GET /api/users': 'Get all users (with pagination, search, filter)',
        'GET /api/users/:id': 'Get user by ID',
        'POST /api/users': 'Create new user',
        'PUT /api/users/:id': 'Update user',
        'DELETE /api/users/:id': 'Delete user',
        'GET /api/users/stats': 'Get user statistics'
      },
      products: {
        'GET /api/products': 'Get all products (with pagination, search, filter)',
        'GET /api/products/:id': 'Get product by ID',
        'POST /api/products': 'Create new product',
        'PUT /api/products/:id': 'Update product',
        'DELETE /api/products/:id': 'Delete product',
        'GET /api/products/categories': 'Get all categories',
        'GET /api/products/stats': 'Get product statistics'
      }
    },
    sampleRequests: {
      createUser: {
        method: 'POST',
        url: '/api/users',
        body: {
          name: 'John Doe',
          email: 'john@example.com',
          age: 30,
          role: 'user'
        }
      },
      createProduct: {
        method: 'POST',
        url: '/api/products',
        body: {
          name: 'Sample Product',
          description: 'This is a sample product description',
          price: 29.99,
          category: 'Sample Category',
          stock: 100
        }
      }
    }
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    server: 'Express.js REST API',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: 'In-memory storage (ready for database integration)',
    features: [
      'User CRUD operations',
      'Product CRUD operations', 
      'Data validation',
      'Error handling',
      'Pagination & search',
      'Security middleware'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    availableRoutes: [
      'GET /',
      'GET /api/health',
      'GET /api/users',
      'GET /api/products'
    ]
  });
});

// Initialize database connection (uncomment the one you want to use)
const initializeDatabase = async () => {
  try {
    // await connectMongoDB();
    // await connectPostgreSQL();
    // await connectMySQL();
    console.log('💡 Using in-memory storage. Uncomment database connection in index.js for persistent storage');
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
};

// Start server
app.listen(port, async () => {
  console.log(`🚀 REST API Server running at http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/api/health`);
  console.log(`👥 Users API: http://localhost:${port}/api/users`);
  console.log(`📦 Products API: http://localhost:${port}/api/products`);
  console.log(`📚 API Documentation: http://localhost:${port}/`);
  
  // Initialize database
  await initializeDatabase();
});
