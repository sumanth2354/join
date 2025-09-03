const cors = require('cors');

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'https://joinnexora.com',
      'https://www.joinnexora.com',
      'http://localhost:3000',
      'http://localhost:8080',
      'http://localhost:5173'
    ];
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log(`CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Origin'],
  optionsSuccessStatus: 200
};

const corsMiddleware = cors(corsOptions);

// Custom error handler for CORS
const corsErrorHandler = (err, req, res, next) => {
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS error: Origin not allowed',
      error: 'Cross-origin request blocked',
      allowedOrigins: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        'https://joinnexora.com',
        'https://www.joinnexora.com'
      ]
    });
  }
  next(err);
};

module.exports = { corsMiddleware, corsErrorHandler };
