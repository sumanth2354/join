/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	// The require scope
/******/ 	var __webpack_require__ = {};
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
__webpack_require__.r(__webpack_exports__);
const {
  Client
} = require('pg');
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
          environment: "production" || 0,
          database: 'neon_db_mode',
          db_host: process.env.DB_HOST || 'not_set',
          db_name: process.env.DB_NAME || 'not_set'
        })
      };
    }

    // Test database connection endpoint
    if (event.path === '/api/test-db' && event.httpMethod === 'GET') {
      try {
        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: {
            rejectUnauthorized: false
          }
        });
        await client.connect();

        // Test query
        const result = await client.query('SELECT NOW() as current_time');
        await client.end();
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
            database_name: process.env.DB_NAME,
            current_time: result.rows[0].current_time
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

    // Get all courses endpoint - try database first, fallback to mock
    if (event.path === '/api/courses' && event.httpMethod === 'GET') {
      try {
        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: {
            rejectUnauthorized: false
          }
        });
        await client.connect();

        // Query courses with instructor information
        const result = await client.query(`
          SELECT 
            c.id,
            c.title,
            c.description,
            c."shortDescription",
            c.price,
            c."originalPrice",
            c.category,
            c.level,
            c.thumbnail,
            c."previewVideoUrl",
            c."totalDuration",
            c."enrollmentCount",
            c."ratingAverage",
            c."ratingCount",
            c.tags,
            c.prerequisites,
            c."whatYouWillLearn",
            c."courseIncludes",
            c."isPublished",
            c."publishedAt",
            c."createdAt",
            c."updatedAt",
            u.id as instructor_id,
            u.name as instructor_name,
            u.email as instructor_email,
            u.avatar as instructor_avatar,
            u.title as instructor_title
          FROM "Courses" c
          LEFT JOIN "Users" u ON c."instructorId" = u.id
          WHERE c."isPublished" = true
          ORDER BY c."createdAt" DESC
        `);
        await client.end();
        if (result.rows.length > 0) {
          // Transform real courses to match frontend expectations
          const transformedCourses = result.rows.map(course => ({
            id: course.id,
            title: course.title,
            description: course.description,
            shortDescription: course.shortDescription,
            price: parseFloat(course.price),
            originalPrice: course.originalPrice ? parseFloat(course.originalPrice) : null,
            instructor: course.instructor_id ? {
              id: course.instructor_id,
              name: course.instructor_name,
              email: course.instructor_email,
              avatar: course.instructor_avatar,
              title: course.instructor_title
            } : null,
            category: course.category,
            level: course.level,
            thumbnail: course.thumbnail,
            previewVideoUrl: course.previewVideoUrl,
            totalDuration: course.totalDuration,
            enrollmentCount: course.enrollmentCount,
            ratingAverage: parseFloat(course.ratingAverage || 0),
            ratingCount: course.ratingCount,
            tags: course.tags || [],
            prerequisites: course.prerequisites || [],
            whatYouWillLearn: course.whatYouWillLearn || [],
            courseIncludes: course.courseIncludes || [],
            isPublished: course.isPublished,
            publishedAt: course.publishedAt,
            createdAt: course.createdAt,
            updatedAt: course.updatedAt
          }));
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
              data: transformedCourses,
              source: 'database',
              count: transformedCourses.length
            })
          };
        } else {
          // No courses in database, return mock data
          const mockCourses = [{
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
            whatYouWillLearn: ["Build responsive websites", "Master JavaScript fundamentals", "Create dynamic web applications", "Deploy websites to production"],
            courseIncludes: ["24 hours of video content", "120 downloadable resources", "Certificate of completion", "Lifetime access"],
            isPublished: true,
            publishedAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }];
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
              note: 'No courses found in database, showing mock data'
            })
          };
        }
      } catch (error) {
        console.error('Database error:', error);
        // Fallback to mock data
        const mockCourses = [{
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
          whatYouWillLearn: ["Build responsive websites", "Master JavaScript fundamentals", "Create dynamic web applications", "Deploy websites to production"],
          courseIncludes: ["24 hours of video content", "120 downloadable resources", "Certificate of completion", "Lifetime access"],
          isPublished: true,
          publishedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }];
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
            source: 'mock_data_fallback',
            error: error.message
          })
        };
      }
    }

    // Login endpoint - try database first, fallback to mock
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
        const {
          email,
          password
        } = body;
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
        try {
          const client = new Client({
            host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
            port: process.env.DB_PORT || 5432,
            database: process.env.DB_NAME || 'neondb',
            user: process.env.DB_USERNAME || 'neondb_owner',
            password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
            ssl: {
              rejectUnauthorized: false
            }
          });
          await client.connect();

          // Find user by email
          const result = await client.query('SELECT id, name, email, password, role, avatar, "isEmailVerified" FROM "Users" WHERE email = $1', [email.toLowerCase()]);
          await client.end();
          if (result.rows.length > 0) {
            const user = result.rows[0];

            // For now, accept any password (you can add bcrypt verification later)
            // TODO: Add proper password verification with bcrypt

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
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  avatar: user.avatar,
                  isEmailVerified: user.isEmailVerified
                },
                token: 'real-jwt-token-' + user.id,
                source: 'database'
              })
            };
          } else {
            // User not found
            return {
              statusCode: 401,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': 'https://joinnexora.com',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
                'Access-Control-Allow-Credentials': 'true'
              },
              body: JSON.stringify({
                success: false,
                message: 'Invalid credentials'
              })
            };
          }
        } catch (dbError) {
          console.error('Database login error:', dbError);
          // Fallback to mock login for testing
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
              error: dbError.message
            })
          };
        }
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
          environment: "production" || 0,
          mode: 'neon_database_mode',
          status: 'connected_to_neon_db'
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
module.exports = __webpack_exports__;
/******/ })()
;