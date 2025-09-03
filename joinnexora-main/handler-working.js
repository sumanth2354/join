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
          environment: process.env.NODE_ENV || 'development'
        })
      };
    }

    // Get all courses endpoint - return mock data for now
    if (event.path === '/api/courses' && event.httpMethod === 'GET') {
      const mockCourses = [
        {
          id: 1,
          title: "Complete Web Development Bootcamp",
          description: "Learn web development from scratch to advanced concepts",
          price: 99.99,
          instructor: "John Doe",
          category: "Web Development",
          level: "Beginner",
          duration: "40 hours",
          lessons: 120,
          students: 1500,
          rating: 4.8,
          imageUrl: "https://via.placeholder.com/300x200",
          isPublished: true,
          createdAt: new Date().toISOString()
        },
        {
          id: 2,
          title: "Advanced JavaScript Masterclass",
          description: "Master JavaScript ES6+, async programming, and modern patterns",
          price: 149.99,
          instructor: "Jane Smith",
          category: "Programming",
          level: "Advanced",
          duration: "25 hours",
          lessons: 80,
          students: 800,
          rating: 4.9,
          imageUrl: "https://via.placeholder.com/300x200",
          isPublished: true,
          createdAt: new Date().toISOString()
        },
        {
          id: 3,
          title: "React.js Complete Course",
          description: "Build modern web applications with React.js",
          price: 129.99,
          instructor: "Mike Johnson",
          category: "Frontend Development",
          level: "Intermediate",
          duration: "30 hours",
          lessons: 95,
          students: 1200,
          rating: 4.7,
          imageUrl: "https://via.placeholder.com/300x200",
          isPublished: true,
          createdAt: new Date().toISOString()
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
          data: mockCourses
        })
      };
    }

    // Login endpoint - return mock response for now
    if (event.path === '/api/auth/login' && event.httpMethod === 'POST') {
      try {
        console.log('Login request body:', event.body);
        console.log('Login request headers:', event.headers);
        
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
            message: 'Login successful',
            user: {
              id: 1,
              name: 'Test User',
              email: email,
              role: 'student'
            },
            token: 'mock-jwt-token-12345'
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
          environment: process.env.NODE_ENV || 'development'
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