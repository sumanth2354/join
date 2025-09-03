const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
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

// Import routes
const authRoutes = require('./backend/routes/auth');
const courseRoutes = require('./backend/routes/courses');
const userRoutes = require('./backend/routes/users');
const enrollmentRoutes = require('./backend/routes/enrollments');
const paymentsRouter = require('./backend/routes/payments');
const adminRoutes = require('./backend/routes/admin');
const reviewRoutes = require('./backend/routes/reviews');
const quizRoutes = require('./backend/routes/quizzes');
const couponRoutes = require('./backend/routes/coupons');
const resourceRoutes = require('./backend/routes/resources');
const certificatesRouter = require('./backend/routes/certificates');
const session = require('express-session');
const passport = require('./backend/auth/google');
const contactRoutes = require('./backend/routes/contact');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:8080',
    'https://joinnexora.com',
    'https://joinnexora.com',
    'http://localhost:3000',
    'http://localhost:8080'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Origin', 'Accept']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session and Passport middleware for Google OAuth
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Initialize database connection
initializeDB();

// Middleware to ensure database is available for protected routes
const ensureDB = async (req, res, next) => {
  if (!dbConnected) {
    await initializeDB();
  }
  next();
};

// Routes that need database
app.use('/api/auth', ensureDB, authRoutes);
app.use('/api/courses', ensureDB, courseRoutes);
app.use('/api/users', ensureDB, userRoutes);
app.use('/api/enrollments', ensureDB, enrollmentRoutes);
app.use('/api/payments', ensureDB, paymentsRouter);
app.use('/api/admin', ensureDB, adminRoutes);
app.use('/api/reviews', ensureDB, reviewRoutes);
app.use('/api/quizzes', ensureDB, quizRoutes);
app.use('/api/coupons', ensureDB, couponRoutes);
app.use('/api/resources', ensureDB, resourceRoutes);
app.use('/api/certificates', ensureDB, certificatesRouter);
app.use('/api/contact', ensureDB, contactRoutes);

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
  
  // Set timeout to 10 seconds
  context.callbackWaitsForEmptyEventLoop = false;
  
  try {
    // Use serverless-http for proper Express integration
    const serverless = require('serverless-http');
    const handler = serverless(app, {
      request: (request, event, context) => {
        console.log('Request received:', request.method, request.url);
      },
      response: (response, event, context) => {
        console.log('Response sent:', response.statusCode);
      }
    });
    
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