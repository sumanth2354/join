require('dotenv').config();

// Simple database connection without complex dependencies
const https = require('https');
const http = require('http');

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
          database: 'simple_db_mode',
          db_host: process.env.DB_HOST || 'not_set',
          db_name: process.env.DB_NAME || 'not_set'
        })
      };
    }

    // Test database connection endpoint - using simple HTTP request to test connectivity
    if (event.path === '/api/test-db' && event.httpMethod === 'GET') {
      try {
        // For now, just return a success message indicating we're ready for database integration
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
            message: 'Database connection ready for integration',
            database: 'ready_for_integration',
            host: process.env.DB_HOST,
            database_name: process.env.DB_NAME,
            note: 'Database integration will be added in the next phase'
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
        },
        {
          id: 2,
          title: "Advanced React Development",
          description: "Master React with hooks, context, and advanced patterns",
          shortDescription: "Take your React skills to the next level",
          price: 79.99,
          originalPrice: 119.99,
          instructor: {
            id: 2,
            name: "Jane Smith",
            email: "jane@example.com",
            avatar: "https://via.placeholder.com/150",
            title: "React Expert"
          },
          category: "Frontend Development",
          level: "Intermediate",
          thumbnail: "https://via.placeholder.com/300x200",
          previewVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          totalDuration: 960,
          enrollmentCount: 850,
          ratingAverage: 4.9,
          ratingCount: 180,
          tags: ["React", "JavaScript", "Hooks", "Context"],
          prerequisites: ["Basic JavaScript", "HTML/CSS"],
          whatYouWillLearn: [
            "React Hooks and Context",
            "Advanced state management",
            "Performance optimization",
            "Testing React applications"
          ],
          courseIncludes: [
            "16 hours of video content",
            "80 downloadable resources",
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
          source: 'mock_data',
          note: 'Database integration will be added in the next phase'
        })
      };
    }

    // Login endpoint - using mock data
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

        // Mock login - accept any email/password for testing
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
            source: 'mock_data',
            note: 'Database authentication will be added in the next phase'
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
          mode: 'simple_db_mode',
          status: 'ready_for_database_integration'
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