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
          database: 'mock_data_mode'
        })
      };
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
          totalDuration: 1440, // 24 hours in minutes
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
          title: "Advanced JavaScript Masterclass",
          description: "Master JavaScript ES6+, async programming, and modern patterns",
          shortDescription: "Take your JavaScript skills to the next level",
          price: 149.99,
          originalPrice: 199.99,
          instructor: {
            id: 2,
            name: "Jane Smith",
            email: "jane@example.com",
            avatar: "https://via.placeholder.com/150",
            title: "JavaScript Expert"
          },
          category: "Programming",
          level: "Advanced",
          thumbnail: "https://via.placeholder.com/300x200",
          previewVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          totalDuration: 900, // 15 hours in minutes
          enrollmentCount: 800,
          ratingAverage: 4.9,
          ratingCount: 156,
          tags: ["JavaScript", "ES6", "Async", "Patterns"],
          prerequisites: ["Basic JavaScript knowledge", "Understanding of programming concepts"],
          whatYouWillLearn: [
            "Master ES6+ features",
            "Understand async programming",
            "Learn design patterns",
            "Build scalable applications"
          ],
          courseIncludes: [
            "15 hours of video content",
            "80 downloadable resources",
            "Certificate of completion",
            "Lifetime access"
          ],
          isPublished: true,
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 3,
          title: "React.js Complete Course",
          description: "Build modern web applications with React.js",
          shortDescription: "Learn React.js from basics to advanced concepts",
          price: 129.99,
          originalPrice: 179.99,
          instructor: {
            id: 3,
            name: "Mike Johnson",
            email: "mike@example.com",
            avatar: "https://via.placeholder.com/150",
            title: "React Specialist"
          },
          category: "Frontend Development",
          level: "Intermediate",
          thumbnail: "https://via.placeholder.com/300x200",
          previewVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          totalDuration: 1080, // 18 hours in minutes
          enrollmentCount: 1200,
          ratingAverage: 4.7,
          ratingCount: 189,
          tags: ["React", "JavaScript", "Frontend", "Web Development"],
          prerequisites: ["Basic JavaScript knowledge", "HTML and CSS fundamentals"],
          whatYouWillLearn: [
            "Build React components",
            "Manage state effectively",
            "Use React hooks",
            "Deploy React applications"
          ],
          courseIncludes: [
            "18 hours of video content",
            "95 downloadable resources",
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
          data: mockCourses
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

        // Mock login - accept any email/password for testing
        // TODO: Replace with real database authentication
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
              role: 'student',
              avatar: 'https://via.placeholder.com/150',
              isEmailVerified: true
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
          environment: process.env.NODE_ENV || 'development',
          mode: 'mock_data'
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