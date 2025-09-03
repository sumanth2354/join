const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

// Initialize database connection lazily
let db = null;
let dbConnected = false;

const initializeDB = async () => {
  if (!db) {
    try {
      db = require('./backend/models');
      await db.sequelize.authenticate();
      console.log('✅ Database connected successfully');
      dbConnected = true;
    } catch (err) {
      console.error('❌ Database connection error:', err);
      dbConnected = false;
    }
  }
  return db;
};

// Import essential routes only
const authRoutes = require('./backend/routes/auth');
const courseRoutes = require('./backend/routes/courses');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:8080',
    'https://joinnexora.com',
    'https://joinnexora.com/*',
    'http://localhost:3000',
    'http://localhost:8080'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Origin', 'Accept']
}));

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize database connection
initializeDB();

// Middleware to ensure database is available
const ensureDB = async (req, res, next) => {
  if (!dbConnected) {
    await initializeDB();
  }
  next();
};

// Essential routes only
app.use('/api/auth', ensureDB, authRoutes);
app.use('/api/courses', ensureDB, courseRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    database: dbConnected ? 'connected' : 'disconnected'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'JoinNexora API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Lambda handler
module.exports.handler = async (event, context) => {
  console.log('Handler called for event:', event.path);
  
  context.callbackWaitsForEmptyEventLoop = false;
  
  try {
    const serverless = require('serverless-http');
    const handler = serverless(app);
    
    return await handler(event, context);
  } catch (error) {
    console.error('Handler error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'https://joinnexora.com',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With'
      },
      body: JSON.stringify({
        message: 'Internal server error',
        error: error.message
      })
    };
  }
}; 