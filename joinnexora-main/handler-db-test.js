require('dotenv').config();

module.exports.handler = async (event, context) => {
  console.log('Handler called for event:', event);
  
  context.callbackWaitsForEmptyEventLoop = false;
  
  try {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: {
          'Access-Control-Allow-Origin': 'https://joinnexora.com',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Allow-Credentials': 'true'
        },
        body: ''
      };
    }

    // Health check endpoint
    if (event.path === '/api/health' && event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': 'https://joinnexora.com',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Allow-Credentials': 'true'
        },
        body: JSON.stringify({
          status: 'OK',
          message: 'Server is running',
          timestamp: new Date().toISOString(),
          environment: process.env.NODE_ENV || 'development',
          database: 'testing_connection',
          db_host: process.env.DB_HOST || 'not_set',
          db_name: process.env.DB_NAME || 'not_set'
        })
      };
    }

    // Test database connection endpoint
    if (event.path === '/api/test-db' && event.httpMethod === 'GET') {
      try {
        const { Sequelize } = require('sequelize');
        
        const sequelize = new Sequelize(
          process.env.DB_NAME || 'neondb',
          process.env.DB_USERNAME || 'neondb_owner',
          process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          {
            host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
            port: process.env.DB_PORT || 5432,
            dialect: 'postgres',
            logging: false,
            pool: {
              max: 10,
              min: 0,
              acquire: 30000,
              idle: 10000
            },
            dialectOptions: {
              ssl: {
                require: true,
                rejectUnauthorized: false
              }
            }
          }
        );

        await sequelize.authenticate();
        
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: JSON.stringify({
            success: true,
            message: 'Database connection successful!',
            database: 'connected',
            host: process.env.DB_HOST,
            database_name: process.env.DB_NAME
          })
        };
      } catch (dbError) {
        console.error('Database connection error:', dbError);
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: JSON.stringify({
            success: false,
            message: 'Database connection failed',
            error: dbError.message,
            database: 'disconnected',
            host: process.env.DB_HOST,
            database_name: process.env.DB_NAME
          })
        };
      }
    }

    // Get all courses endpoint - using mock data for now
    if (event.path === '/api/courses' && event.httpMethod === 'GET') {
      const mockCourses = [
        {
          id: 1,
          title: "Complete Web Development Bootcamp",
          description: "Learn web development from scratch to advanced concepts",
          shortDescription: "Master web development with this comprehensive bootcamp",
          price: 99.99,
          originalPrice: 149.99,
          instructor: {
            id: 1,
            name: "John Doe",
            email: "john@example.com",
            avatar: "https://via.placeholder.com/150",
            title: "Senior Web Developer"
          },
          category: "Web Development",
          level: "Beginner",
          thumbnail: "https://via.placeholder.com/300x200",
          previewVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          totalDuration: 1440,
          enrollmentCount: 1500,
          ratingAverage: 4.8,
          ratingCount: 245,
          tags: ["HTML", "CSS", "JavaScript", "React"],
          prerequisites: ["Basic computer knowledge", "High school education"],
          whatYouWillLearn: [
            "Build responsive websites",
            "Master JavaScript fundamentals",
            "Create dynamic web applications",
            "Deploy websites to production"
          ],
          courseIncludes: [
            "24 hours of video content",
            "120 downloadable resources",
            "Certificate of completion",
            "Lifetime access"
          ],
          isPublished: true,
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': 'https://joinnexora.com',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Allow-Credentials': 'true'
        },
        body: JSON.stringify({
          success: true,
          data: mockCourses,
          source: 'mock_data'
        })
      };
    }

    // Login endpoint - using mock data for now
    if (event.path === '/api/auth/login' && event.httpMethod === 'POST') {
      try {
        console.log('Login request body:', event.body);
        
        let body = {};
        if (event.body) {
          try {
            // Handle base64 encoded body
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
          } catch (parseError) {
            console.error('JSON parse error:', parseError);
            body = {};
          }
        }
        
        console.log('Parsed body:', body);
        const { email, password } = body;

        if (!email || !password) {
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: false,
              message: 'Email and password are required'
            })
          };
        }

        // Mock login for now
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: JSON.stringify({
            success: true,
            message: 'Login successful (mock)',
            user: {
              id: 1,
              name: 'Test User',
              email: email,
              role: 'student',
              avatar: 'https://via.placeholder.com/150',
              isEmailVerified: true
            },
            token: 'mock-jwt-token-12345',
            source: 'mock_data'
          })
        };
      } catch (error) {
        console.error('Login error:', error);
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: JSON.stringify({
            success: false,
            message: 'Login failed',
            error: error.message
          })
        };
      }
    }

    // Root endpoint
    if ((event.path === '/' || event.path === '') && event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': 'https://joinnexora.com',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Allow-Credentials': 'true'
        },
        body: JSON.stringify({
          message: 'JoinNexora API is running',
          version: '1.0.0',
          environment: process.env.NODE_ENV || 'development',
          mode: 'db_test_mode'
        })
      };
    }

    // 404 for other endpoints
    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'https://joinnexora.com',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true'
      },
      body: JSON.stringify({
        success: false,
        message: 'API endpoint not found'
      })
    };

  } catch (error) {
    console.error('Handler error:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'https://joinnexora.com',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true'
      },
      body: JSON.stringify({
        message: 'Internal server error',
        error: error.message
      })
    };
  }
}; 