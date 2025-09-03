const { Sequelize } = require('sequelize');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Database configuration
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

// Import models
const User = require('./backend/models/User')(sequelize, Sequelize.DataTypes);
const Course = require('./backend/models/Course')(sequelize, Sequelize.DataTypes);
const Enrollment = require('./backend/models/Enrollment')(sequelize, Sequelize.DataTypes);

// Set up associations
Course.belongsTo(User, { foreignKey: 'instructorId', as: 'instructor' });
User.hasMany(Course, { foreignKey: 'instructorId', as: 'courses' });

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
      try {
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
            status: 'OK',
            message: 'Server is running',
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV || 'development',
            database: 'connected'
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
            status: 'OK',
            message: 'Server is running',
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV || 'development',
            database: 'disconnected'
          })
        };
      }
    }

    // Get all courses endpoint - fetch from database
    if (event.path === '/api/courses' && event.httpMethod === 'GET') {
      try {
        await sequelize.authenticate();
        
        const courses = await Course.findAll({
          where: { isPublished: true },
          include: [
            {
              model: User,
              as: 'instructor',
              attributes: ['id', 'name', 'email', 'avatar', 'title']
            }
          ],
          order: [['createdAt', 'DESC']]
        });

        // Transform courses to match frontend expectations
        const transformedCourses = courses.map(course => ({
          id: course.id,
          title: course.title,
          description: course.description,
          shortDescription: course.shortDescription,
          price: parseFloat(course.price),
          originalPrice: course.originalPrice ? parseFloat(course.originalPrice) : null,
          instructor: course.instructor ? {
            id: course.instructor.id,
            name: course.instructor.name,
            email: course.instructor.email,
            avatar: course.instructor.avatar,
            title: course.instructor.title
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
            data: transformedCourses
          })
        };
      } catch (error) {
        console.error('Database error:', error);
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
            message: 'Failed to fetch courses',
            error: error.message
          })
        };
      }
    }

    // Login endpoint - authenticate from database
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

        await sequelize.authenticate();
        
        // Find user by email
        const user = await User.findOne({ 
          where: { email: email.toLowerCase() },
          attributes: ['id', 'name', 'email', 'password', 'role', 'avatar', 'isEmailVerified']
        });

        if (!user) {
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

        // Check if user has password (for social login users)
        if (!user.password) {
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
              message: 'Please login using your social account'
            })
          };
        }

        // Verify password
        const isPasswordValid = await user.matchPassword(password);
        if (!isPasswordValid) {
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

        // Generate JWT token
        const token = jwt.sign(
          { 
            id: user.id, 
            email: user.email, 
            role: user.role 
          },
          process.env.JWT_SECRET || 'fe58tbg4t5644R%^&&5',
          { expiresIn: '7d' }
        );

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
            token: token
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

    // Get user's enrolled courses
    if (event.path === '/api/user/enrolled-courses' && event.httpMethod === 'GET') {
      try {
        // Extract token from Authorization header
        const authHeader = event.headers.Authorization || event.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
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
              message: 'No token provided'
            })
          };
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fe58tbg4t5644R%^&&5');
        
        await sequelize.authenticate();
        
        const enrollments = await Enrollment.findAll({
          where: { userId: decoded.id },
          include: [
            {
              model: Course,
              as: 'course',
              include: [
                {
                  model: User,
                  as: 'instructor',
                  attributes: ['id', 'name', 'email', 'avatar', 'title']
                }
              ]
            }
          ],
          order: [['createdAt', 'DESC']]
        });

        const enrolledCourses = enrollments.map(enrollment => ({
          id: enrollment.course.id,
          title: enrollment.course.title,
          description: enrollment.course.description,
          shortDescription: enrollment.course.shortDescription,
          instructor: enrollment.course.instructor,
          category: enrollment.course.category,
          level: enrollment.course.level,
          thumbnail: enrollment.course.thumbnail,
          totalDuration: enrollment.course.totalDuration,
          enrollmentDate: enrollment.createdAt,
          progress: enrollment.progress || 0,
          completedLessons: enrollment.completedLessons || 0,
          totalLessons: enrollment.totalLessons || 0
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
            data: enrolledCourses
          })
        };
      } catch (error) {
        console.error('Get enrolled courses error:', error);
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
            message: 'Failed to fetch enrolled courses',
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