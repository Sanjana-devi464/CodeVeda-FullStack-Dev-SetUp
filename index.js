require('dotenv').config();
const express = require('express');

// Import database connections (uncomment the one you want to use)
// const { connectMongoDB, mongoOperations } = require('./database/mongodb');
// const { connectPostgreSQL, pgOperations } = require('./database/postgresql');
// const { connectMySQL, mysqlOperations } = require('./database/mysql');

const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse JSON
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: '🎉 Congratulations! Your full-stack development environment is working!',
    environment: {
      nodejs: process.version,
      platform: process.platform,
      timestamp: new Date().toISOString()
    }
  });
});

// API route example
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    server: 'Express.js',
    uptime: process.uptime(),
    database: 'Ready for connection (uncomment database config in index.js)'
  });
});

// Example API routes for database operations
app.get('/api/users', async (req, res) => {
  try {
    // Uncomment based on your chosen database:
    // const users = await mongoOperations.getAllUsers();
    // const users = await pgOperations.getAllUsers();
    // const users = await mysqlOperations.getAllUsers();
    
    res.json({ 
      message: 'Database not configured yet. Uncomment database connection in index.js',
      instructions: 'Choose MongoDB, PostgreSQL, or MySQL and uncomment the respective code'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const userData = req.body;
    
    // Uncomment based on your chosen database:
    // const user = await mongoOperations.createUser(userData);
    // const user = await pgOperations.createUser(userData);
    // const user = await mysqlOperations.createUser(userData);
    
    res.json({ 
      message: 'Database not configured yet. Uncomment database connection in index.js',
      receivedData: userData
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Initialize database connection (uncomment the one you want to use)
const initializeDatabase = async () => {
  try {
    // await connectMongoDB();
    // await connectPostgreSQL();
    // await connectMySQL();
    console.log('💡 Tip: Uncomment database connection in index.js to use databases');
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
};

app.listen(port, async () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/api/health`);
  console.log(`👥 Users API: http://localhost:${port}/api/users`);
  
  // Initialize database
  await initializeDatabase();
});
