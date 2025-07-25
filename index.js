const express = require('express');
const app = express();
const port = 3000;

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
    uptime: process.uptime()
  });
});

app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/api/health`);
});
