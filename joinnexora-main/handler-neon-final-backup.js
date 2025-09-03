const { Client } = require('pg');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

// Helper function to send email using Nodemailer
const sendEmail = async (toEmail, subject, htmlContent) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
      }
    });
    
    const mailOptions = {
      from: process.env.GMAIL_USER,
      to: toEmail,
      subject: subject,
      html: htmlContent
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email sending failed:', error);
    return { success: false, error: error.message };
  }
};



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
          database: 'neon_db_mode',
          db_host: process.env.DB_HOST || 'not_set',
          db_name: process.env.DB_NAME || 'not_set'
        })
      };
    }

    // Simple test endpoint to check headers
    if (event.path === '/api/test-headers' && event.httpMethod === 'GET') {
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
          message: 'Headers test',
          allHeaders: event.headers,
          authorization: event.headers?.authorization,
          Authorization: event.headers?.Authorization,
          hasAuth: !!event.headers?.authorization || !!event.headers?.Authorization,
          timestamp: new Date().toISOString()
        })
      };
    }

    // Test endpoint to check Google OAuth environment variables
    if (event.path === '/api/test-google-env' && event.httpMethod === 'GET') {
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
          message: 'Google OAuth environment test',
          GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'SET' : 'NOT_SET',
          GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'SET' : 'NOT_SET',
          hasGoogleClientId: !!process.env.GOOGLE_CLIENT_ID,
          hasGoogleClientSecret: !!process.env.GOOGLE_CLIENT_SECRET,
          timestamp: new Date().toISOString()
        })
      };
    }

    // Debug endpoint to check token format
    if (event.path === '/api/debug/token' && event.httpMethod === 'GET') {
      const authHeader = event.headers?.authorization || event.headers?.Authorization;
      console.log('Debug token endpoint called');
      console.log('All headers:', event.headers);
      console.log('Authorization header:', authHeader);
      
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
          message: 'Token debug info',
          authHeader: authHeader,
          allHeaders: event.headers,
          hasBearer: authHeader ? authHeader.startsWith('Bearer ') : false,
          tokenValue: authHeader ? authHeader.replace('Bearer ', '') : null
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

    // Debug endpoint to check Users table structure
    if (event.path === '/api/debug/users-table' && event.httpMethod === 'GET') {
      try {
        const userId = event.queryStringParameters?.userId || 'e7676fd3-4659-4600-8290-5491318e71ad';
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
        
        // Get all columns from Users table
        const columnsResult = await client.query(`
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns 
          WHERE table_name = 'Users'
          ORDER BY ordinal_position
        `);
        
        // Get full user data
        const userResult = await client.query('SELECT * FROM "Users" WHERE id = $1', [userId]);
        
        // Get admin users
        const adminUsersResult = await client.query('SELECT id, name, email, role FROM "Users" WHERE role = $1', ['admin']);
        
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
              message: 'Users table structure',
              columns: columnsResult.rows,
              userData: userResult.rows[0] || null,
              adminUsers: adminUsersResult.rows
            })
        };
      } catch (error) {
        console.error('Users table debug error:', error);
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
            message: 'Failed to check users table',
            error: error.message
          })
        };
      }
    }

    // Debug endpoint to test certificates query
    if (event.path === '/api/debug/test-certificates' && event.httpMethod === 'GET') {
      try {
        const userId = event.queryStringParameters?.userId || 'e7676fd3-4659-4600-8290-5491318e71ad';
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
        
        // Test the exact query from user dashboard
        const certificatesResult = await client.query(`
          SELECT 
            c.id,
            c."certificateNumber",
            c."issuedAt",
            c."certificateUrl",
            c."grade",
            co.title as "courseTitle"
          FROM "Certificates" c
          JOIN "Courses" co ON c."courseId" = co.id
          WHERE c."studentId" = $1
          ORDER BY c."issuedAt" DESC
        `, [userId]);
        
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
            message: 'Certificates test',
            userId: userId,
            certificates: certificatesResult.rows
          })
        };
      } catch (error) {
        console.error('Certificates test error:', error);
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
            message: 'Failed to test certificates',
            error: error.message
          })
        };
      }
    }

    // Debug endpoint to check dashboard data
    if (event.path === '/api/debug/dashboard-data' && event.httpMethod === 'GET') {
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
        
        // Get basic counts
        const userCount = await client.query('SELECT COUNT(*) as count FROM "Users"');
        const courseCount = await client.query('SELECT COUNT(*) as count FROM "Courses"');
        const enrollmentCount = await client.query('SELECT COUNT(*) as count FROM "Enrollments"');
        
        // Check if Certificates table exists and get count
        let certificateCount = { rows: [{ count: 0 }] };
        let certificates = { rows: [] };
        try {
          certificateCount = await client.query('SELECT COUNT(*) as count FROM "Certificates"');
          certificates = await client.query('SELECT id, "studentId", "courseId", "certificateNumber", "issuedAt" FROM "Certificates" LIMIT 5');
        } catch (error) {
          console.log('Certificates table does not exist or is empty:', error.message);
        }
        
        // Get sample data
        const users = await client.query('SELECT id, name, email, role FROM "Users" LIMIT 5');
        const courses = await client.query('SELECT id, title, description FROM "Courses" LIMIT 5');
        const enrollments = await client.query('SELECT id, "studentId", "courseId" FROM "Enrollments" LIMIT 5');
        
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
            message: 'Dashboard data debug',
            counts: {
              users: parseInt(userCount.rows[0].count),
              courses: parseInt(courseCount.rows[0].count),
              enrollments: parseInt(enrollmentCount.rows[0].count),
              certificates: parseInt(certificateCount.rows[0].count)
            },
            sampleData: {
              users: users.rows,
              courses: courses.rows,
              enrollments: enrollments.rows,
              certificates: certificates.rows
            }
          })
        };
      } catch (error) {
        console.error('Debug dashboard data error:', error);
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
            message: 'Failed to get debug data',
            error: error.message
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
              source: 'mock_data',
              note: 'No courses found in database, showing mock data'
            })
          };
        }
      } catch (error) {
        console.error('Database error:', error);
        // Fallback to mock data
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
            source: 'mock_data_fallback',
            error: error.message
          })
        };
      }
    }

    // Get single course by ID endpoint
    if (event.path.match(/^\/api\/courses\/[^\/]+$/) && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/').pop();
        console.log('Single course request for ID:', courseId);
        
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
        
        // Query single course with instructor information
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
          WHERE c.id = $1 AND c."isPublished" = true
        `, [courseId]);
        
        await client.end();

        if (result.rows.length > 0) {
          const course = result.rows[0];
          
          // Transform course to match frontend expectations
          const transformedCourse = {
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
          };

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
              data: transformedCourse,
              source: 'database'
            })
          };
        } else {
          // Course not found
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
              message: 'Course not found'
            })
          };
        }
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
            message: 'Internal server error'
          })
        };
      }
    }

    // Register endpoint
    if (event.path === '/api/auth/register' && event.httpMethod === 'POST') {
      try {
        console.log('Register request body:', event.body);
        
        let body = {};
        if (event.body) {
          try {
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
        
        console.log('Parsed register body:', body);
        const { name, email, phone, password } = body;

        if (!name || !email || !password) {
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
              message: 'Name, email, and password are required'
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
          
          // Create TempRegistrations table if it doesn't exist
          await client.query(`
            CREATE TABLE IF NOT EXISTS "TempRegistrations" (
              id UUID PRIMARY KEY,
              name VARCHAR(255) NOT NULL,
              email VARCHAR(255) UNIQUE NOT NULL,
              phone VARCHAR(20),
              password VARCHAR(255) NOT NULL,
              "emailVerificationOtp" VARCHAR(6),
              "emailVerificationOtpExpires" TIMESTAMP,
              "createdAt" TIMESTAMP DEFAULT NOW()
            )
          `);
          
          // Check if user already exists by email in Users table
          const existingUserByEmail = await client.query(
            'SELECT id FROM "Users" WHERE email = $1',
            [email.toLowerCase()]
          );
          
          if (existingUserByEmail.rows.length > 0) {
            await client.end();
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
                message: 'User with this email already exists'
              })
            };
          }
          
          // Clean up expired temporary registrations first
          await client.query(
            'DELETE FROM "TempRegistrations" WHERE "emailVerificationOtpExpires" < NOW()'
          );
          
          // Check if user already exists by email in TempRegistrations table
          const existingTempUserByEmail = await client.query(
            'SELECT id FROM "TempRegistrations" WHERE email = $1',
            [email.toLowerCase()]
          );
          
          if (existingTempUserByEmail.rows.length > 0) {
            await client.end();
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
                message: 'Registration already in progress for this email. Please check your email for verification code or try again later.'
              })
            };
          }
          
          // Check if phone number already exists in Users table (if phone is provided)
          if (phone) {
            const existingUserByPhone = await client.query(
              'SELECT id FROM "Users" WHERE phone = $1',
              [phone]
            );
            
            if (existingUserByPhone.rows.length > 0) {
              await client.end();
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
                  message: 'User with this phone number already exists'
                })
              };
            }
            
            // Check if phone number already exists in TempRegistrations table
            const existingTempUserByPhone = await client.query(
              'SELECT id FROM "TempRegistrations" WHERE phone = $1',
              [phone]
            );
            
            if (existingTempUserByPhone.rows.length > 0) {
              await client.end();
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
                  message: 'Registration already in progress for this phone number. Please check your email for verification code or try again later.'
                })
              };
            }
          }
          
          // Generate OTP for email verification
          const otp = Math.floor(100000 + Math.random() * 900000).toString();
          const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
          
          // Generate UUID for temporary registration
          const tempRegistrationId = uuidv4();
          const result = await client.query(
            `INSERT INTO "TempRegistrations" (id, name, email, phone, password, "emailVerificationOtp", "emailVerificationOtpExpires", "createdAt") 
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) 
             RETURNING id, name, email, phone`,
                        [tempRegistrationId, name, email.toLowerCase(), phone || null, password, otp, otpExpires]
          );

          const tempRegistration = result.rows[0];
          
          // Send email with OTP using Nodemailer
          const emailSubject = 'Email Verification - JoinNexora';
          const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
              <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                <h2 style="color: #333; text-align: center; margin-bottom: 30px;">Email Verification</h2>
                <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Hello ${name},
                </p>
                <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Thank you for registering with JoinNexora! To complete your registration, please use the verification code below:
                </p>
                <div style="background-color: #f0f8ff; border: 2px solid #007bff; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
                  <h1 style="color: #007bff; font-size: 32px; font-weight: bold; letter-spacing: 4px; margin: 0;">${otp}</h1>
                </div>
                <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                  This code will expire in 10 minutes. If you didn't request this verification, please ignore this email.
                </p>
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                  <p style="color: #999; font-size: 12px;">
                    © 2024 JoinNexora. All rights reserved.
                  </p>
                </div>
              </div>
            </div>
          `;
          
          const emailResult = await sendEmail(email.toLowerCase(), emailSubject, emailHtml);
          console.log('Email sending result:', emailResult);

          await client.end();

          return {
            statusCode: 201,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: true,
              message: 'Please verify your email with the OTP sent.',
              tempRegistration: {
                id: tempRegistration.id,
                name: tempRegistration.name,
                email: tempRegistration.email,
                phone: tempRegistration.phone
              },
              requiresEmailVerification: true,
              otp: otp, // For testing purposes
              source: 'temp_registration'
            })
          };
        } catch (error) {
          console.error('Database error during registration:', error);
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
              message: 'Failed to register user',
              error: error.message
            })
          };
        }
      } catch (error) {
        console.error('Register error:', error);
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
            message: 'Internal server error'
          })
        };
      }
    }

    // Email verification endpoint
    if (event.path === '/api/auth/verify-email' && event.httpMethod === 'POST') {
      try {
        let body = {};
        if (event.body) {
          try {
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
        
        const { email, otp } = body;

        if (!email || !otp) {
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
              message: 'Email and OTP are required'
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
          
          // Find temporary registration by email
          const result = await client.query(
            'SELECT id, name, email, phone, password, "emailVerificationOtp", "emailVerificationOtpExpires" FROM "TempRegistrations" WHERE email = $1',
            [email.toLowerCase()]
          );
          
          if (result.rows.length === 0) {
            await client.end();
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
                message: 'Registration not found. Please register again.'
              })
            };
          }

          const tempRegistration = result.rows[0];
          
          // Check if OTP exists and is valid
          if (!tempRegistration.emailVerificationOtp || !tempRegistration.emailVerificationOtpExpires) {
            await client.end();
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
                message: 'No OTP found. Please request a new one.'
              })
            };
          }

          // Check if OTP matches
          if (tempRegistration.emailVerificationOtp !== otp) {
            await client.end();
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
                message: 'Invalid OTP'
              })
            };
          }

          // Check if OTP is expired
          if (new Date() > new Date(tempRegistration.emailVerificationOtpExpires)) {
            await client.end();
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
                message: 'OTP has expired. Please request a new one.'
              })
            };
          }

          // Generate UUID for user ID
          const { v4: uuidv4 } = require('uuid');
          const userId = uuidv4();
          
          // Move user from TempRegistrations to Users table
          await client.query(
            `INSERT INTO "Users" (id, name, email, phone, password, role, "isEmailVerified", "createdAt", "updatedAt") 
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
            [userId, tempRegistration.name, tempRegistration.email, tempRegistration.phone, tempRegistration.password, 'student', true]
          );
          
          // Delete from TempRegistrations
          await client.query(
            'DELETE FROM "TempRegistrations" WHERE id = $1',
            [tempRegistration.id]
          );
          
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
              message: 'Email verified successfully. Account created!',
              user: {
                id: userId,
                name: tempRegistration.name,
                email: tempRegistration.email,
                phone: tempRegistration.phone,
                role: 'student',
                isEmailVerified: true
              },
              token: 'real-jwt-token-' + userId,
              source: 'temp_registration'
            })
          };
        } catch (error) {
          console.error('Email verification error:', error);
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
              message: 'Failed to verify email',
              error: error.message
            })
          };
        }
      } catch (error) {
        console.error('Email verification endpoint error:', error);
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
            message: 'Internal server error during email verification',
            error: error.message
          })
        };
      }
    }

    // Resend OTP endpoint
    if (event.path === '/api/auth/resend-otp' && event.httpMethod === 'POST') {
      try {
        console.log('Resend OTP request body:', event.body);
        
        let body = {};
          if (event.body) {
            try {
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
          
          console.log('Parsed resend OTP body:', body);
          const { email } = body;

          if (!email) {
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
                message: 'Email is required'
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
            
            // Find temporary registration by email
            const tempResult = await client.query(
              'SELECT id, name, email FROM "TempRegistrations" WHERE email = $1',
              [email.toLowerCase()]
            );
            
            if (tempResult.rows.length === 0) {
              await client.end();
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
                  message: 'Registration not found. Please register again.'
                })
              };
            }
            
            const tempRegistration = tempResult.rows[0];
            
            // Generate new OTP
            const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
            const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
            
            // Update temporary registration with new OTP
            await client.query(
              `UPDATE "TempRegistrations" SET "emailVerificationOtp" = $1, "emailVerificationOtpExpires" = $2 WHERE id = $3`,
              [newOtp, otpExpires, tempRegistration.id]
            );
            
            // Send email with new OTP
            const emailSubject = 'Email Verification - JoinNexora (Resent)';
            const emailHtml = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
                <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                  <h2 style="color: #333; text-align: center; margin-bottom: 30px;">Email Verification</h2>
                  <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hello ${tempRegistration.name},
                  </p>
                  <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    You requested a new verification code. Please use the code below to complete your registration:
                  </p>
                  <div style="background-color: #f0f8ff; border: 2px solid #007bff; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
                    <h1 style="color: #007bff; font-size: 32px; font-weight: bold; letter-spacing: 4px; margin: 0;">${newOtp}</h1>
                  </div>
                  <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    This code will expire in 10 minutes. If you didn't request this verification, please ignore this email.
                  </p>
                  <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                    <p style="color: #999; font-size: 12px;">
                      © 2024 JoinNexora. All rights reserved.
                    </p>
                  </div>
                </div>
              </div>
            `;
            
            const emailResult = await sendEmail(tempRegistration.email, emailSubject, emailHtml);
            console.log('Resend email result:', emailResult);
            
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
                message: 'New OTP sent to your email',
                source: 'temp_registration'
              })
            };
          } catch (error) {
            console.error('Database error during resend OTP:', error);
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
                message: 'Failed to resend OTP',
                error: error.message
              })
            };
          }
        } catch (error) {
          console.error('Resend OTP error:', error);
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
              message: 'Internal server error'
            })
          };
        }
    }

    // Certificate download endpoint (generates PDF on-demand)
    if (event.path === '/api/certificates/download-pdf' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
          }
        }

        if (!userId) {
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
              message: 'User not authenticated'
            })
          };
        }

        // Get course ID from query parameters
        const courseId = event.queryStringParameters?.courseId;
        if (!courseId) {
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
              message: 'Course ID is required'
            })
          };
        }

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
        
        // Get certificate and user data from database
        const certificateResult = await client.query(`
          SELECT c."certificateUrl", c."certificateNumber", c."issuedAt", u.name as "studentName", co.title as "courseTitle"
          FROM "Certificates" c
          JOIN "Users" u ON c."studentId" = u.id
          JOIN "Courses" co ON c."courseId" = co.id
          WHERE c."studentId" = $1 AND c."courseId" = $2
        `, [userId, courseId]);
        
        console.log('🔍 Certificate Download Debug - Certificate result:', certificateResult.rows);
        
        let certificate;
        
        if (certificateResult.rows.length === 0) {
          console.log('🔍 Certificate Download Debug - Certificate not found, getting user and course data separately');
          
          // Get user and course data separately
          const userResult = await client.query('SELECT name FROM "Users" WHERE id = $1', [userId]);
          const courseResult = await client.query('SELECT title FROM "Courses" WHERE id = $1', [courseId]);
          
          console.log('🔍 Certificate Download Debug - User result:', userResult.rows);
          console.log('🔍 Certificate Download Debug - Course result:', courseResult.rows);
          
          if (userResult.rows.length === 0 || courseResult.rows.length === 0) {
            await client.end();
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
                message: 'User or course not found'
              })
            };
          }
          
          // Create certificate data from separate queries
          certificate = {
            certificateUrl: `https://joinnexora-certificates.s3.amazonaws.com/certificates/certificate-${Date.now()}.html`,
            certificateNumber: `CERT-${Date.now().toString().substring(0, 8).toUpperCase()}`,
            issuedAt: new Date(),
            studentName: userResult.rows[0].name,
            courseTitle: courseResult.rows[0].title
          };
        } else {
          certificate = certificateResult.rows[0];
        }
        
        await client.end();
        
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'text/html',
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: certificateHtml
        };
      } catch (error) {
        console.error('Certificate download error:', error);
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
            message: 'Failed to get certificate',
            error: error.message
          })
        };
      }
    }



    // Google OAuth: Start authentication
    if (event.path === '/api/auth/google' && event.httpMethod === 'GET') {
      const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${process.env.GOOGLE_CLIENT_ID}&` +
        `redirect_uri=${encodeURIComponent('https://joinnexora.com/auth/google/callback')}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent('profile email')}&` +
        `access_type=offline`;
      
      return {
        statusCode: 302,
        headers: {
          'Location': googleAuthUrl,
          'Access-Control-Allow-Origin': 'https://joinnexora.com',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Allow-Credentials': 'true'
        },
        body: ''
      };
    }

    // Google OAuth: Callback
    if (event.path === '/api/auth/google/callback' && event.httpMethod === 'GET') {
      try {
        const { code } = event.queryStringParameters || {};
        
        if (!code) {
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
              message: 'Authorization code not provided'
            })
          };
        }

        // Exchange code for access token
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            code: code,
            grant_type: 'authorization_code',
            redirect_uri: 'https://joinnexora.com/auth/google/callback'
          })
        });

        const tokenData = await tokenResponse.json();
        
        if (!tokenData.access_token) {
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
              message: 'Failed to get access token'
            })
          };
        }

        // Get user profile from Google
        const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: {
            'Authorization': `Bearer ${tokenData.access_token}`
          }
        });

        const profile = await profileResponse.json();
        
        if (!profile.email) {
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
              message: 'Failed to get user profile'
            })
          };
        }

        // Handle user in database
        const client = new Client({
          host: process.env.DB_HOST,
          port: process.env.DB_PORT,
          database: process.env.DB_NAME,
          user: process.env.DB_USERNAME,
          password: process.env.DB_PASSWORD,
          ssl: { rejectUnauthorized: false }
        });
        
        await client.connect();
        
        // Check if user exists
        const existingUser = await client.query(
          'SELECT * FROM "Users" WHERE email = $1',
          [profile.email]
        );
        
        let user;
        if (existingUser.rows.length > 0) {
          user = existingUser.rows[0];
        } else {
          // Create new user
          const newUserId = uuidv4();
          const result = await client.query(
            `INSERT INTO "Users" (id, name, email, "isEmailVerified", "isPhoneVerified", password, role, "createdAt", "updatedAt") 
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()) 
             RETURNING *`,
            [newUserId, profile.name, profile.email, true, false, null, 'student']
          );
          user = result.rows[0];
        }
        
        await client.end();
        
        // Generate JWT token
        const token = 'google-jwt-token-' + user.id;
        
        // Redirect to frontend with token
        const redirectUrl = `${process.env.FRONTEND_URL}/login?token=${token}&user=${encodeURIComponent(JSON.stringify({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified
        }))}`;
        
        return {
          statusCode: 302,
          headers: {
            'Location': redirectUrl,
            'Access-Control-Allow-Origin': 'https://joinnexora.com',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
            'Access-Control-Allow-Credentials': 'true'
          },
          body: ''
        };
        
      } catch (error) {
        console.error('Google OAuth callback error:', error);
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
            message: 'Google OAuth failed'
          })
        };
      }
    }

    // Google OAuth: Callback (POST method for frontend)
    if (event.path === '/api/auth/google/callback' && event.httpMethod === 'POST') {
      try {
        console.log('POST Google OAuth callback handler called');
        console.log('Event body:', event.body);
        console.log('Event isBase64Encoded:', event.isBase64Encoded);
        
        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
            console.log('Parsed body:', body);
          } catch (parseError) {
            console.error('JSON parse error:', parseError);
            body = {};
          }
        }
        
        const { code } = body;
        
        if (!code) {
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
              message: 'Authorization code not provided'
            })
          };
        }

        // Debug environment variables
        console.log('GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID);
        console.log('GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET ? '***SECRET***' : 'NOT_FOUND');
        console.log('Code received:', code);
        
        // Check if environment variables are actually set
        if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
          console.error('Missing Google OAuth environment variables');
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
              message: 'Google OAuth configuration error'
            })
          };
        }
        
        // Debug the request we're about to make
        console.log('Making request to Google OAuth with:');
        console.log('client_id:', process.env.GOOGLE_CLIENT_ID);
        console.log('client_secret:', process.env.GOOGLE_CLIENT_SECRET ? '***SECRET***' : 'NOT_FOUND');
        console.log('code:', code);
        console.log('redirect_uri:', 'https://joinnexora.com/auth/google/callback');
        
        // Create the request body manually to debug
        const requestBody = `client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}&client_secret=${encodeURIComponent(process.env.GOOGLE_CLIENT_SECRET)}&code=${encodeURIComponent(code)}&grant_type=authorization_code&redirect_uri=${encodeURIComponent('https://joinnexora.com/auth/google/callback')}`;
        
        console.log('Request body string:', requestBody);
        
        // Exchange code for access token
        console.log('About to make fetch request to Google OAuth...');
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: requestBody
        });

        console.log('Google OAuth response status:', tokenResponse.status);
        console.log('Google OAuth response headers:', Object.fromEntries(tokenResponse.headers.entries()));
        
        const tokenData = await tokenResponse.json();
        console.log('Google OAuth response data:', tokenData);
        
        if (!tokenData.access_token) {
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
              message: 'Failed to get access token'
            })
          };
        }

        // Get user profile from Google
        const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: {
            'Authorization': `Bearer ${tokenData.access_token}`
          }
        });

        const profile = await profileResponse.json();
        
        if (!profile.email) {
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
              message: 'Failed to get user profile'
            })
          };
        }

        // Handle user in database
        const client = new Client({
          host: process.env.DB_HOST,
          port: process.env.DB_PORT,
          database: process.env.DB_NAME,
          user: process.env.DB_USERNAME,
          password: process.env.DB_PASSWORD,
          ssl: { rejectUnauthorized: false }
        });
        
        await client.connect();
        
        // Check if user exists
        const existingUser = await client.query(
          'SELECT * FROM "Users" WHERE email = $1',
          [profile.email]
        );
        
        let user;
        if (existingUser.rows.length > 0) {
          user = existingUser.rows[0];
        } else {
          // Create new user
          const newUserId = uuidv4();
          const result = await client.query(
            `INSERT INTO "Users" (id, name, email, "isEmailVerified", "isPhoneVerified", password, role, "createdAt", "updatedAt") 
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()) 
             RETURNING *`,
            [newUserId, profile.name, profile.email, true, false, null, 'student']
          );
          user = result.rows[0];
        }
        
        await client.end();
        
        // Generate JWT token
        const token = 'google-jwt-token-' + user.id;
        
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
            token: token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              isEmailVerified: user.isEmailVerified
            }
          })
        };
        
      } catch (error) {
        console.error('Google OAuth callback error:', error);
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
            message: 'Google OAuth failed'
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
          const result = await client.query(
            'SELECT id, name, email, password, role, avatar, "isEmailVerified" FROM "Users" WHERE email = $1',
            [email.toLowerCase()]
          );
          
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

    // Get current user endpoint
    if (event.path === '/api/auth/me' && event.httpMethod === 'GET') {
      try {
        // Extract token from Authorization header
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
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
              message: 'No valid authorization token provided'
            })
          };
        }

        const token = authHeader.replace('Bearer ', '');
        let userId = null;

        // Handle both real and mock tokens
        if (token.startsWith('real-jwt-token-')) {
          userId = token.replace('real-jwt-token-', '');
        } else if (token.startsWith('mock-jwt-token-')) {
          userId = token.replace('mock-jwt-token-', '');
        } else {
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
              message: 'Invalid token format'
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
          
          // Find user by ID
          const result = await client.query(
            'SELECT id, name, email, role, avatar, "isEmailVerified" FROM "Users" WHERE id = $1',
            [userId]
          );
          
          await client.end();

          if (result.rows.length > 0) {
            const user = result.rows[0];
            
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
                user: {
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  avatar: user.avatar,
                  isEmailVerified: user.isEmailVerified
                },
                source: 'database'
              })
            };
          } else {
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
                message: 'User not found'
              })
            };
          }

        } catch (dbError) {
          console.error('Database auth/me error:', dbError);
          // Fallback to mock user for testing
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
              user: {
                id: 'mock-user-id',
                name: 'Test User',
                email: 'test@example.com',
                role: 'student',
                avatar: 'https://via.placeholder.com/150',
                isEmailVerified: true
              },
              source: 'mock_data',
              error: dbError.message
            })
          };
        }
      } catch (error) {
        console.error('Auth/me error:', error);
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
            message: 'Failed to get current user',
            error: error.message
          })
        };
      }
    }

    // Get single course by ID endpoint
    if (event.path.match(/^\/api\/courses\/[^\/]+$/) && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/').pop();
        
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
        
        // Query single course with instructor information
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
          WHERE c.id = $1 AND c."isPublished" = true
        `, [courseId]);
        
        await client.end();

        if (result.rows.length > 0) {
          const course = result.rows[0];
          
          // Transform course to match frontend expectations
          const transformedCourse = {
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
          };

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
              data: transformedCourse,
              source: 'database'
            })
          };
        } else {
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
              message: 'Course not found'
            })
          };
        }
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
            message: 'Failed to fetch course',
            error: error.message
          })
        };
      }
    }

    // Get user's enrolled courses endpoint
    if (event.path === '/api/user/enrolled-courses' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from Authorization header or query parameter
        let userId = null;
        
        if (event.headers && event.headers.Authorization) {
          const token = event.headers.Authorization.replace('Bearer ', '');
          // Extract user ID from token (assuming format: 'real-jwt-token-{userId}')
          const match = token.match(/real-jwt-token-(\d+)/);
          if (match) {
            userId = match[1];
          }
        }
        
        // If no user ID from token, try query parameter
        if (!userId && event.queryStringParameters && event.queryStringParameters.userId) {
          userId = event.queryStringParameters.userId;
        }

        if (!userId) {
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
              message: 'User ID is required'
            })
          };
        }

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
        
        // Query enrolled courses for the user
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
            c."isPublished",
            c."createdAt",
            c."updatedAt",
            u.id as instructor_id,
            u.name as instructor_name,
            u.email as instructor_email,
            u.avatar as instructor_avatar,
            u.title as instructor_title,
            e."enrolledAt",
            e."progress",
            e."completedAt"
          FROM "Enrollments" e
          JOIN "Courses" c ON e."courseId" = c.id
          LEFT JOIN "Users" u ON c."instructorId" = u.id
          WHERE e."studentId" = $1 AND c."isPublished" = true
          ORDER BY e."enrolledAt" DESC
        `, [userId]);
        
        await client.end();

        if (result.rows.length > 0) {
          // Transform enrolled courses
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
            isPublished: course.isPublished,
            createdAt: course.createdAt,
            updatedAt: course.updatedAt,
            enrolledAt: course.enrolledAt,
            progress: course.progress || 0,
            completedAt: course.completedAt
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
              data: [],
              message: 'No courses enrolled',
              source: 'database'
            })
          };
        }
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
            message: 'Failed to fetch enrolled courses',
            error: error.message
          })
        };
      }
    }

    // Admin login endpoint
    if (event.path === '/api/auth/admin-login' && event.httpMethod === 'POST') {
      try {
        console.log('Admin login request body:', event.body);
        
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
        
        console.log('Parsed admin login body:', body);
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
          
          // Find admin user by email and role
          const result = await client.query(
            'SELECT id, name, email, password, role, avatar, "isEmailVerified" FROM "Users" WHERE email = $1 AND role = $2',
            [email.toLowerCase(), 'admin']
          );
          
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
                message: 'Admin login successful',
                user: {
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  avatar: user.avatar,
                  isEmailVerified: user.isEmailVerified
                },
                token: 'admin-jwt-token-' + user.id,
                source: 'database'
              })
            };
          } else {
            // Admin not found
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
                message: 'Invalid admin credentials'
              })
            };
          }

        } catch (dbError) {
          console.error('Database admin login error:', dbError);
          // Fallback to mock admin login for testing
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
              message: 'Admin login successful (mock)',
              user: {
                id: 999,
                name: 'Admin User',
                email: email,
                role: 'admin',
                avatar: 'https://via.placeholder.com/150',
                isEmailVerified: true
              },
              token: 'admin-mock-jwt-token-999',
              source: 'mock_data',
              error: dbError.message
            })
          };
        }
      } catch (error) {
        console.error('Admin login error:', error);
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
            message: 'Admin login failed',
            error: error.message
          })
        };
      }
    }

    // Admin dashboard endpoint
    if (event.path === '/api/admin/dashboard' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          // Handle both UUID and simple ID formats
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('admin-jwt-token-')) {
            userId = token.replace('admin-jwt-token-', '');
          }
        }
        
        // If no user ID from token, try to get from query parameter for testing
        if (!userId && event.queryStringParameters && event.queryStringParameters.userId) {
          userId = event.queryStringParameters.userId;
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

        // Verify user is admin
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
        
        // Verify user is admin
        const userResult = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (userResult.rows.length === 0 || userResult.rows[0].role !== 'admin') {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }
        
        // Get stats
        const userCount = await client.query('SELECT COUNT(*) as count FROM "Users"');
        const courseCount = await client.query('SELECT COUNT(*) as count FROM "Courses" WHERE "isPublished" = true');
        const enrollmentCount = await client.query('SELECT COUNT(*) as count FROM "Enrollments"');
        const instructorCount = await client.query('SELECT COUNT(*) as count FROM "Users" WHERE role = $1', ['instructor']);
        const revenueResult = await client.query('SELECT COALESCE(SUM("paymentAmount"), 0) as total FROM "Enrollments" WHERE "paymentStatus" = $1', ['completed']);
        
        // Get recent enrollments
        const recentEnrollments = await client.query(`
          SELECT 
            e.id,
            e."enrolledAt",
            e."paymentAmount",
            e."paymentStatus",
            u.name as student_name,
            u.email as student_email,
            c.title as course_title,
            c.price as course_price
          FROM "Enrollments" e
          JOIN "Users" u ON e."studentId" = u.id
          JOIN "Courses" c ON e."courseId" = c.id
          ORDER BY e."enrolledAt" DESC
          LIMIT 10
        `);
        
        // Get courses with enrollment counts
        const coursesWithEnrollments = await client.query(`
          SELECT 
            c.id,
            c.title,
            c.description,
            c.price,
            c."enrollmentCount",
            c."ratingAverage",
            c."isPublished",
            c."createdAt",
            u.name as instructor_name,
            u.avatar as instructor_avatar,
            u.title as instructor_title,
            COUNT(e.id) as actual_enrollments
          FROM "Courses" c
          LEFT JOIN "Users" u ON c."instructorId" = u.id
          LEFT JOIN "Enrollments" e ON c.id = e."courseId"
          WHERE c."isPublished" = true
          GROUP BY c.id, u.name, u.avatar, u.title
          ORDER BY c."createdAt" DESC
        `);
        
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
            data: {
              stats: {
                totalUsers: parseInt(userCount.rows[0].count),
                totalCourses: parseInt(courseCount.rows[0].count),
                totalEnrollments: parseInt(enrollmentCount.rows[0].count),
                totalInstructors: parseInt(instructorCount.rows[0].count),
                totalRevenue: parseFloat(revenueResult.rows[0].total || 0)
              },
              courses: coursesWithEnrollments.rows.map(course => ({
                id: course.id,
                title: course.title,
                description: course.description,
                price: parseFloat(course.price),
                enrollmentCount: parseInt(course.actual_enrollments),
                ratingAverage: parseFloat(course.ratingAverage || 0),
                isPublished: course.isPublished,
                createdAt: course.createdAt,
                instructor: course.instructor_name ? {
                  name: course.instructor_name,
                  avatar: course.instructor_avatar,
                  title: course.instructor_title
                } : null
              })),
              recentEnrollments: recentEnrollments.rows.map(enrollment => ({
                id: enrollment.id,
                enrolledAt: enrollment.enrolledAt,
                paymentAmount: parseFloat(enrollment.paymentAmount || 0),
                paymentStatus: enrollment.paymentStatus,
                student: {
                  name: enrollment.student_name,
                  email: enrollment.student_email
                },
                course: {
                  title: enrollment.course_title,
                  price: parseFloat(enrollment.course_price)
                }
              }))
            }
          })
        };
      } catch (error) {
        console.error('Admin dashboard error:', error);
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
            message: 'Failed to load admin dashboard',
            error: error.message
          })
        };
      }
    }

    // User dashboard endpoint
    if (event.path === '/api/users/dashboard' && event.httpMethod === 'GET') {
      try {
        console.log('🔍 User Dashboard Debug - All headers:', event.headers);
        console.log('🔍 User Dashboard Debug - Authorization header:', event.headers?.authorization);
        console.log('🔍 User Dashboard Debug - Authorization header (capital A):', event.headers?.Authorization);
        
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        console.log('🔍 User Dashboard Debug - authHeader:', authHeader);
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('🔍 User Dashboard Debug - token after Bearer removal:', token);
          
          // Handle both UUID and simple ID formats
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('🔍 User Dashboard Debug - userId extracted from real-jwt-token:', userId);
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
            console.log('🔍 User Dashboard Debug - userId extracted from google-jwt-token:', userId);
          }
        }
        
        // If no user ID from token, try to get from query parameter for testing
        if (!userId && event.queryStringParameters && event.queryStringParameters.userId) {
          userId = event.queryStringParameters.userId;
          console.log('🔍 User Dashboard Debug - userId from query param:', userId);
        }

        if (!userId) {
          console.log('🔍 User Dashboard Debug - No userId found, returning 401');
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
              message: 'No valid authorization token provided'
            })
          };
        }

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
        
        // Get user info with all profile fields
        const userResult = await client.query(`
          SELECT 
            id, name, email, role, avatar, "isEmailVerified",
            phone, bio, title, "dateOfBirth", gender, country, state, city, address,
            "educationLevel", institution, "fieldOfStudy", occupation, linkedin, website
          FROM "Users" WHERE id = $1
        `, [userId]);
        
        console.log('🔍 User Dashboard Debug - userResult.rows:', userResult.rows);
        
        if (userResult.rows.length === 0) {
          await client.end();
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
              message: 'User not found'
            })
          };
        }

        const user = userResult.rows[0];
        console.log('🔍 User Dashboard Debug - user found:', user);
        
        // Get user's enrolled courses count
        const enrollmentCount = await client.query('SELECT COUNT(*) as count FROM "Enrollments" WHERE "studentId" = $1', [userId]);
        console.log('🔍 User Dashboard Debug - enrollmentCount:', enrollmentCount.rows[0]);
        
        // Get completed courses count
        const completedCount = await client.query('SELECT COUNT(*) as count FROM "Enrollments" WHERE "studentId" = $1 AND "completedAt" IS NOT NULL', [userId]);
        console.log('🔍 User Dashboard Debug - completedCount:', completedCount.rows[0]);
        
        // Get certificates count from Certificates table
        const certificatesCount = await client.query('SELECT COUNT(*) as count FROM "Certificates" WHERE "studentId" = $1', [userId]);
        console.log('🔍 User Dashboard Debug - certificatesCount:', certificatesCount.rows[0]);
        
        // Get total study time from progress
        const studyTimeResult = await client.query(`
          SELECT COALESCE(SUM((p->>'watchTime')::numeric), 0) as total_watch_time 
          FROM "Enrollments" e
          LEFT JOIN LATERAL jsonb_array_elements(e.progress) AS p ON true
          WHERE e."studentId" = $1
        `, [userId]);
        console.log('🔍 User Dashboard Debug - studyTimeResult:', studyTimeResult.rows[0]);
        
        // Calculate total study hours (convert from seconds to hours)
        const totalStudyHours = Math.round((parseInt(studyTimeResult.rows[0].total_watch_time || 0) / 3600) * 10) / 10;
        
        // Get certificates before closing the connection
        console.log('🔍 User Dashboard Debug - Fetching certificates for userId:', userId);
        const certificatesResult = await client.query(`
          SELECT 
            c.id,
            c."certificateNumber",
            c."issuedAt",
            c."certificateUrl",
            c."grade",
            co.title as "courseTitle"
          FROM "Certificates" c
          JOIN "Courses" co ON c."courseId" = co.id
          WHERE c."studentId" = $1
          ORDER BY c."issuedAt" DESC
        `, [userId]);
        
        console.log('🔍 User Dashboard Debug - Certificates query result:', certificatesResult.rows);
        
        const mappedCertificates = certificatesResult.rows.map(cert => ({
          id: cert.id,
          courseId: cert.id,
          course: { title: cert.courseTitle },
          courseName: cert.courseTitle,
          issueDate: cert.issuedAt,
          certificateUrl: cert.certificateUrl,
          grade: cert.grade
        }));
        
        console.log('🔍 User Dashboard Debug - Mapped certificates:', mappedCertificates);
        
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
            data: {
              user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
                isEmailVerified: user.isEmailVerified,
                phone: user.phone,
                bio: user.bio,
                title: user.title,
                dateOfBirth: user.dateOfBirth,
                gender: user.gender,
                country: user.country,
                state: user.state,
                city: user.city,
                address: user.address,
                educationLevel: user.educationLevel,
                institution: user.institution,
                fieldOfStudy: user.fieldOfStudy,
                occupation: user.occupation,
                linkedin: user.linkedin,
                website: user.website
              },
              certificates: mappedCertificates,
              stats: {
                totalEnrolled: parseInt(enrollmentCount.rows[0].count),
                coursesCompleted: parseInt(completedCount.rows[0].count),
                totalLearningTime: totalStudyHours,
                averageProgress: 0, // TODO: Calculate from progress
                certificatesEarned: parseInt(certificatesCount.rows[0].count)
              }
            }
          })
        };
      } catch (error) {
        console.error('User dashboard error:', error);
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
            message: 'Failed to load user dashboard',
            error: error.message
          })
        };
      }
    }

    // My courses endpoint (same as enrolled courses but different path)
    if (event.path === '/api/enrollments/my-courses' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          // Handle both UUID and simple ID formats
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
          }
        }
        
        // If no user ID from token, try to get from query parameter for testing
        if (!userId && event.queryStringParameters && event.queryStringParameters.userId) {
          userId = event.queryStringParameters.userId;
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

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
        
        // Query enrolled courses for the user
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
            c."isPublished",
            c."createdAt",
            c."updatedAt",
            u.id as instructor_id,
            u.name as instructor_name,
            u.email as instructor_email,
            u.avatar as instructor_avatar,
            u.title as instructor_title,
            e."enrolledAt",
            e."progress",
            e."completedAt"
          FROM "Enrollments" e
          JOIN "Courses" c ON e."courseId" = c.id
          LEFT JOIN "Users" u ON c."instructorId" = u.id
          WHERE e."studentId" = $1 AND c."isPublished" = true
          ORDER BY e."enrolledAt" DESC
        `, [userId]);
        
        await client.end();

        if (result.rows.length > 0) {
          // Transform enrolled courses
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
            isPublished: course.isPublished,
            createdAt: course.createdAt,
            updatedAt: course.updatedAt,
            enrolledAt: course.enrolledAt,
            progress: course.progress || 0,
            completedAt: course.completedAt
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
              data: [],
              message: 'No courses enrolled',
              source: 'database'
            })
          };
        }
      } catch (error) {
        console.error('My courses error:', error);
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

    // Course sections endpoint
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections$/) && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/')[3];
        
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
        
        const result = await client.query(
          'SELECT id, title, "order", "createdAt", "updatedAt" FROM "Sections" WHERE "courseId" = $1 ORDER BY "order"',
          [courseId]
        );
        
        await client.end();
        
        const sections = result.rows.map(section => ({
          id: section.id,
          title: section.title,
          orderIndex: section.order,
          createdAt: section.createdAt,
          updatedAt: section.updatedAt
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
            data: sections
          })
        };
      } catch (error) {
        console.error('Course sections error:', error);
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
            message: 'Failed to fetch course sections',
            error: error.message
          })
        };
      }
    }

    // Course lessons endpoint
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+\/lessons$/) && event.httpMethod === 'GET') {
      try {
        const pathParts = event.path.split('/');
        const courseId = pathParts[3];
        const sectionId = pathParts[5];
        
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
        
        const result = await client.query(
          'SELECT id, title, description, "videoUrl", duration, "order", "isPreview", "createdAt", "updatedAt" FROM "Lessons" WHERE "sectionId" = $1 ORDER BY "order"',
          [sectionId]
        );
        
        await client.end();
        
        const lessons = result.rows.map(lesson => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          videoUrl: lesson.videoUrl,
          duration: lesson.duration,
          orderIndex: lesson.order,
          isPreview: lesson.isPreview,
          createdAt: lesson.createdAt,
          updatedAt: lesson.updatedAt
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
            data: lessons
          })
        };
      } catch (error) {
        console.error('Course lessons error:', error);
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
            message: 'Failed to fetch course lessons',
            error: error.message
          })
        };
      }
    }

    // Course reviews endpoint
    if (event.path.match(/^\/api\/reviews\/course\/[^\/]+$/) && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/')[4];
        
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
        
        const result = await client.query(`
          SELECT r.id, r.rating, r.comment, r."createdAt", r."updatedAt",
                 u.id as "userId", u.name as "userName", u.avatar as "userAvatar"
          FROM "Reviews" r
          JOIN "Users" u ON r."studentId" = u.id
          WHERE r."courseId" = $1
          ORDER BY r."createdAt" DESC
        `, [courseId]);
        
        await client.end();
        
        const reviews = result.rows.map(review => ({
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          user: {
            id: review.userId,
            name: review.userName,
            avatar: review.userAvatar
          }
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
            data: reviews
          })
        };
      } catch (error) {
        console.error('Course reviews error:', error);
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
            message: 'Failed to fetch course reviews',
            error: error.message
          })
        };
      }
    }

    // Admin enrollments endpoint
    if (event.path === '/api/admin/enrollments' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('admin-jwt-token-')) {
            userId = token.replace('admin-jwt-token-', '');
          }
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

        // Verify user is admin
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
        
        // Verify user is admin
        const userResult = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (userResult.rows.length === 0 || userResult.rows[0].role !== 'admin') {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }
        
        // Get all enrollments with student and course details
        const enrollmentsResult = await client.query(`
          SELECT 
            e.id,
            e."enrolledAt",
            e."paymentAmount",
            e."paymentStatus",
            e."completedAt",
            u.id as student_id,
            u.name as student_name,
            u.email as student_email,
            c.id as course_id,
            c.title as course_title,
            c.price as course_price
          FROM "Enrollments" e
          JOIN "Users" u ON e."studentId" = u.id
          JOIN "Courses" c ON e."courseId" = c.id
          ORDER BY e."enrolledAt" DESC
        `);
        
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
            data: enrollmentsResult.rows.map(enrollment => ({
              id: enrollment.id,
              enrolledAt: enrollment.enrolledAt,
              paymentAmount: parseFloat(enrollment.paymentAmount || 0),
              paymentStatus: enrollment.paymentStatus,
              completedAt: enrollment.completedAt,
              student: {
                id: enrollment.student_id,
                name: enrollment.student_name,
                email: enrollment.student_email
              },
              course: {
                id: enrollment.course_id,
                title: enrollment.course_title,
                price: parseFloat(enrollment.course_price)
              }
            }))
          })
        };
      } catch (error) {
        console.error('Admin enrollments error:', error);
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
            message: 'Failed to load enrollments',
            error: error.message
          })
        };
      }
    }

    // Admin reviews endpoint
    if (event.path === '/api/admin/reviews' && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('admin-jwt-token-')) {
            userId = token.replace('admin-jwt-token-', '');
          }
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

        // Verify user is admin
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
        
        // Verify user is admin
        const userResult = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (userResult.rows.length === 0 || userResult.rows[0].role !== 'admin') {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }
        
        // Get all reviews with course and student details
        const reviewsResult = await client.query(`
          SELECT 
            r.id,
            r.rating,
            r.comment,
            r."createdAt",
            u.id as student_id,
            u.name as student_name,
            c.id as course_id,
            c.title as course_title
          FROM "Reviews" r
          JOIN "Users" u ON r."studentId" = u.id
          JOIN "Courses" c ON r."courseId" = c.id
          ORDER BY r."createdAt" DESC
        `);
        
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
            data: reviewsResult.rows.map(review => ({
              id: review.id,
              rating: parseInt(review.rating),
              comment: review.comment,
              createdAt: review.createdAt,
              student: {
                id: review.student_id,
                name: review.student_name
              },
              course: {
                id: review.course_id,
                title: review.course_title
              }
            }))
          })
        };
      } catch (error) {
        console.error('Admin reviews error:', error);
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
            message: 'Failed to load reviews',
            error: error.message
          })
        };
      }
    }

    // Admin analytics endpoints
    if (event.path.startsWith('/api/admin/analytics/') && event.httpMethod === 'GET') {
      try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
          } else if (token.startsWith('admin-jwt-token-')) {
            userId = token.replace('admin-jwt-token-', '');
          }
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

        // Verify user is admin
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
        
        // Verify user is admin
        const userResult = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (userResult.rows.length === 0 || userResult.rows[0].role !== 'admin') {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': 'https://joinnexora.com',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
              'Access-Control-Allow-Credentials': 'true'
            },
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }

        const analyticsType = event.path.split('/').pop();
        let data = [];

        switch (analyticsType) {
          case 'user-growth':
            // Real user growth data - users created by month
            const userGrowthResult = await client.query(`
              SELECT 
                TO_CHAR("createdAt", 'Mon') as month,
                COUNT(*) as users
              FROM "Users" 
              WHERE "createdAt" >= NOW() - INTERVAL '6 months'
              GROUP BY TO_CHAR("createdAt", 'Mon'), DATE_TRUNC('month', "createdAt")
              ORDER BY DATE_TRUNC('month', "createdAt")
            `);
            data = userGrowthResult.rows.map(row => ({
              month: row.month,
              users: parseInt(row.users)
            }));
            break;
          case 'enrollments-over-time':
            // Real enrollments data - enrollments by month
            const enrollmentsResult = await client.query(`
              SELECT 
                TO_CHAR("enrolledAt", 'Mon') as month,
                COUNT(*) as enrollments
              FROM "Enrollments" 
              WHERE "enrolledAt" >= NOW() - INTERVAL '6 months'
              GROUP BY TO_CHAR("enrolledAt", 'Mon'), DATE_TRUNC('month', "enrolledAt")
              ORDER BY DATE_TRUNC('month', "enrolledAt")
            `);
            data = enrollmentsResult.rows.map(row => ({
              month: row.month,
              enrollments: parseInt(row.enrollments)
            }));
            break;
          case 'revenue':
            // Real revenue data - payment amounts by month
            const revenueResult = await client.query(`
              SELECT 
                TO_CHAR("enrolledAt", 'Mon') as month,
                COALESCE(SUM("paymentAmount"), 0) as revenue
              FROM "Enrollments" 
              WHERE "enrolledAt" >= NOW() - INTERVAL '6 months'
                AND "paymentStatus" = 'completed'
              GROUP BY TO_CHAR("enrolledAt", 'Mon'), DATE_TRUNC('month', "enrolledAt")
              ORDER BY DATE_TRUNC('month', "enrolledAt")
            `);
            data = revenueResult.rows.map(row => ({
              month: row.month,
              revenue: parseFloat(row.revenue || 0)
            }));
            break;
          case 'completion-rates':
            // Real completion rates data - courses with completion percentages
            const completionResult = await client.query(`
              SELECT 
                c.title as course,
                ROUND(
                  (COUNT(CASE WHEN e."completedAt" IS NOT NULL THEN 1 END) * 100.0 / COUNT(*)), 
                  1
                ) as rate
              FROM "Courses" c
              LEFT JOIN "Enrollments" e ON c.id = e."courseId"
              GROUP BY c.id, c.title
              HAVING COUNT(*) > 0
              ORDER BY rate DESC
            `);
            data = completionResult.rows.map(row => ({
              course: row.course,
              rate: parseFloat(row.rate || 0)
            }));
            break;
          case 'top-courses':
            // Real top courses data - courses by enrollment count
            const topCoursesResult = await client.query(`
              SELECT 
                c.title as course,
                COUNT(e.id) as enrollments
              FROM "Courses" c
              LEFT JOIN "Enrollments" e ON c.id = e."courseId"
              GROUP BY c.id, c.title
              ORDER BY enrollments DESC
              LIMIT 10
            `);
            data = topCoursesResult.rows.map(row => ({
              course: row.course,
              enrollments: parseInt(row.enrollments)
            }));
            break;
          case 'certificates-issued':
            // Real certificates data - certificates issued by month
            const certificatesResult = await client.query(`
              SELECT 
                TO_CHAR("issuedAt", 'Mon') as month,
                COUNT(*) as certificates
              FROM "Certificates" 
              WHERE "issuedAt" >= NOW() - INTERVAL '6 months'
              GROUP BY TO_CHAR("issuedAt", 'Mon'), DATE_TRUNC('month', "issuedAt")
              ORDER BY DATE_TRUNC('month', "issuedAt")
            `);
            data = certificatesResult.rows.map(row => ({
              month: row.month,
              certificates: parseInt(row.certificates)
            }));
            break;
          default:
            data = [];
        }
        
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
            data: data
          })
        };
      } catch (error) {
        console.error('Admin analytics error:', error);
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
            message: 'Failed to load analytics',
            error: error.message
          })
        };
      }
    }

    // Payment create order endpoint
    if (event.path === '/api/payments/create-order' && event.httpMethod === 'POST') {
      try {
        let body = {};
        if (event.body) {
          try {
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
        
        const { courseId, amount } = body;

        if (!courseId || !amount) {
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
              message: 'Course ID and amount are required'
            })
          };
        }

        // Use fetch API to create Razorpay order (avoiding SDK dependency issues)
        const orderResponse = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Basic ' + Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64')
          },
          body: JSON.stringify({
            amount: amount * 100, // Convert to paise
            currency: 'INR',
            receipt: 'receipt_' + Date.now(),
            notes: {
              courseId: courseId
            }
          })
        });

        if (!orderResponse.ok) {
          const errorData = await orderResponse.text();
          throw new Error(`Razorpay API error: ${orderResponse.status} - ${errorData}`);
        }

        const order = await orderResponse.json();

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
            order: order
          })
        };
      } catch (error) {
        console.error('Create order error:', error);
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
            message: 'Failed to create payment order',
            error: error.message
          })
        };
      }
    }

    // Enrollment progress endpoint
    if (event.path.startsWith('/api/enrollments/') && event.path.endsWith('/progress') && event.httpMethod === 'GET') {
      try {
        // Extract course ID from path
        const courseId = event.path.split('/')[3];
        
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('🔍 Progress Debug - Token:', token);
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('🔍 Progress Debug - Extracted userId from real-jwt-token:', userId);
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
            console.log('🔍 Progress Debug - Extracted userId from google-jwt-token:', userId);
          }
        }

        if (!userId) {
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
              message: 'No valid authorization token provided'
            })
          };
        }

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
        
        // Get enrollment progress from EnrollmentProgress table
        const progressResult = await client.query(`
          SELECT "lessonId", "watchTime", "completedAt"
          FROM "EnrollmentProgress"
          WHERE "studentId" = $1 AND "courseId" = $2
        `, [userId, courseId]);
        
        // Get enrollment completion status
        const enrollmentResult = await client.query(`
          SELECT "completedAt"
          FROM "Enrollments"
          WHERE "studentId" = $1 AND "courseId" = $2
        `, [userId, courseId]);
        
        await client.end();

        if (enrollmentResult.rows.length === 0) {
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
              message: 'Enrollment not found'
            })
          };
        }

        const enrollment = enrollmentResult.rows[0];
        const progress = progressResult.rows;
        
        console.log('🔍 Progress Debug - Progress data:', progress);
        console.log('🔍 Progress Debug - Enrollment completion:', enrollment.completedAt);
        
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
            data: {
              progress: progress,
              completedAt: enrollment.completedAt,
              isCompleted: !!enrollment.completedAt
            }
          })
        };
      } catch (error) {
        console.error('Enrollment progress error:', error);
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
            message: 'Failed to fetch enrollment progress',
            error: error.message
          })
        };
      }
    }

    // Create Certificates table endpoint
    if (event.path === '/api/migrate/certificates' && event.httpMethod === 'POST') {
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
        console.log('🔍 Migration Debug - Database connected');
        
        // Create Certificates table
        await client.query(`
          CREATE TABLE IF NOT EXISTS "Certificates" (
            "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            "studentId" UUID NOT NULL,
            "courseId" UUID NOT NULL,
            "certificateUrl" TEXT NOT NULL,
            "issuedAt" TIMESTAMP NOT NULL,
            "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE("studentId", "courseId")
          )
        `);
        
        await client.end();
        console.log('🔍 Migration Debug - Certificates table created');
        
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
            message: 'Certificates table created successfully'
          })
        };
      } catch (error) {
        console.error('🔍 Migration Debug - Error:', error);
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
            message: 'Failed to create table',
            error: error.message
          })
        };
      }
    }

    // Certificate request endpoint
    if (event.path === '/api/certificates/request' && event.httpMethod === 'POST') {
      try {
        console.log('🔍 Certificate Request Debug - Starting email notification');
        
        // Parse request body
        let requestBody;
        if (event.isBase64Encoded) {
          requestBody = JSON.parse(Buffer.from(event.body, 'base64').toString());
        } else {
          requestBody = JSON.parse(event.body);
        }
        
        const { courseId } = requestBody;
        console.log('🔍 Certificate Request Debug - Course ID:', courseId);
        
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        console.log('🔍 Certificate Request Debug - Auth header:', authHeader);
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('🔍 Certificate Request Debug - Token:', token);
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('🔍 Certificate Request Debug - Extracted userId from real-jwt-token:', userId);
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
            console.log('🔍 Certificate Request Debug - Extracted userId from google-jwt-token:', userId);
          }
        }
        
        if (!userId) {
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
              message: 'User not authenticated'
            })
          };
        }
        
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
        console.log('🔍 Certificate Request Debug - Database connected');
        
        try {
          // Check if enrollment exists and is completed
          const enrollmentResult = await client.query(
            'SELECT e.*, c.title as courseTitle, c.description as courseDescription FROM "Enrollments" e JOIN "Courses" c ON e."courseId" = c.id WHERE e."studentId" = $1 AND e."courseId" = $2',
            [userId, courseId]
          );
          
          if (enrollmentResult.rows.length === 0) {
            await client.end();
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
                message: 'Enrollment not found'
              })
            };
          }
          
          const enrollment = enrollmentResult.rows[0];
          
          if (!enrollment.completedAt) {
            await client.end();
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
                message: 'Course not completed yet'
              })
            };
          }
          
          // Get user details
          const userResult = await client.query(
            'SELECT name, email FROM "Users" WHERE id = $1',
            [userId]
          );
          
          if (userResult.rows.length === 0) {
            await client.end();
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
                message: 'User not found'
              })
            };
          }
          
          const user = userResult.rows[0];
          
          // Create certificate record in database
          const certificateNumber = `CERT-${Date.now().toString().substring(0, 8).toUpperCase()}`;
          
          await client.query(`
            INSERT INTO "Certificates" ("studentId", "courseId", "certificateNumber", "certificateUrl", "issuedAt", "createdAt", "updatedAt")
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [
            userId,
            courseId,
            certificateNumber,
            'PENDING_ADMIN_APPROVAL',
            new Date(),
            new Date(),
            new Date()
          ]);
          
          console.log('🔍 Certificate Request Debug - Certificate record created in database');
          
          // Send email to admin
          const adminEmail = 'joinnexoralmsportal@gmail.com';
          const emailSubject = '🎓 New Certificate Request - JoinNexora LMS';
          
          // Send email to admin
          const emailResult = await sendEmail(adminEmail, emailSubject, emailHtml);
          
          if (emailResult.success) {
            console.log('🔍 Certificate Request Debug - Email sent successfully to admin');
            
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
                message: 'Certificate request sent to admin successfully! You will receive your certificate via email soon.',
                certificateNumber: certificateNumber
              })
            };
          } else {
            console.error('🔍 Certificate Request Debug - Email sending failed:', emailResult.error);
            
            await client.end();
            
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
                message: 'Certificate request created but failed to notify admin. Please contact support.',
                certificateNumber: certificateNumber
              })
            };
          }
                    

    // Enrollment progress endpoint
    if (event.path.match(/^\/api\/enrollments\/[^\/]+\/progress$/) && event.httpMethod === 'PUT') {
      try {
        const courseId = event.path.split('/')[3];
        console.log('🔍 Enrollment Progress Debug - Course ID:', courseId);
        
        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
            console.log('🔍 Enrollment Progress Debug - Request body:', body);
          } catch (parseError) {
            console.error('🔍 Enrollment Progress Debug - JSON parse error:', parseError);
            body = {};
          }
        }
        
        const { lessonId, watchTime } = body;
        console.log('🔍 Enrollment Progress Debug - Lesson ID:', lessonId);
        console.log('🔍 Enrollment Progress Debug - Watch time:', watchTime);
        
        if (!lessonId) {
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
              message: 'Lesson ID is required'
            })
          };
        }
        
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        console.log('🔍 Enrollment Progress Debug - Auth header:', authHeader);
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('🔍 Enrollment Progress Debug - Token:', token);
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('🔍 Enrollment Progress Debug - Extracted userId from real-jwt-token:', userId);
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
            console.log('🔍 Enrollment Progress Debug - Extracted userId from google-jwt-token:', userId);
          }
        }
        
        if (!userId) {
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
              message: 'User not authenticated'
            })
          };
        }
        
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
        console.log('🔍 Enrollment Progress Debug - Database connected');
        
        try {
          // Check if enrollment exists
          const enrollmentResult = await client.query(
            'SELECT * FROM "Enrollments" WHERE "studentId" = $1 AND "courseId" = $2',
            [userId, courseId]
          );
          
          if (enrollmentResult.rows.length === 0) {
            await client.end();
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
                message: 'Enrollment not found'
              })
            };
          }
          
          // Update or insert progress
          const progressId = uuidv4();
          console.log('🔍 Enrollment Progress Debug - Generated progress ID:', progressId);
          
          // Check if progress already exists for this lesson
          const existingProgress = await client.query(
            'SELECT * FROM "EnrollmentProgress" WHERE "studentId" = $1 AND "courseId" = $2 AND "lessonId" = $3',
            [userId, courseId, lessonId]
          );
          
          if (existingProgress.rows.length > 0) {
            // Update existing progress
            await client.query(
              'UPDATE "EnrollmentProgress" SET "watchTime" = $1, "completedAt" = NOW(), "updatedAt" = NOW() WHERE "studentId" = $2 AND "courseId" = $3 AND "lessonId" = $4',
              [watchTime || 0, userId, courseId, lessonId]
            );
            console.log('🔍 Enrollment Progress Debug - Updated existing progress');
          } else {
            // Insert new progress
            await client.query(
              'INSERT INTO "EnrollmentProgress" ("id", "studentId", "courseId", "lessonId", "watchTime", "completedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NOW())',
              [progressId, userId, courseId, lessonId, watchTime || 0]
            );
            console.log('🔍 Enrollment Progress Debug - Inserted new progress');
          }
          
          // Check if all lessons are completed
          const allLessonsResult = await client.query(
            'SELECT COUNT(*) as total FROM "Lessons" l JOIN "Sections" s ON l."sectionId" = s.id WHERE s."courseId" = $1',
            [courseId]
          );
          
          const completedLessonsResult = await client.query(
            'SELECT COUNT(*) as completed FROM "EnrollmentProgress" WHERE "studentId" = $1 AND "courseId" = $2 AND "completedAt" IS NOT NULL',
            [userId, courseId]
          );
          
          const totalLessons = parseInt(allLessonsResult.rows[0].total);
          const completedLessons = parseInt(completedLessonsResult.rows[0].completed);
          
          console.log('🔍 Enrollment Progress Debug - Total lessons:', totalLessons);
          console.log('🔍 Enrollment Progress Debug - Completed lessons:', completedLessons);
          
          // If all lessons are completed, mark course as completed
          if (totalLessons > 0 && completedLessons >= totalLessons) {
            await client.query(
              'UPDATE "Enrollments" SET "completedAt" = NOW(), "updatedAt" = NOW() WHERE "studentId" = $1 AND "courseId" = $2',
              [userId, courseId]
            );
            console.log('🔍 Enrollment Progress Debug - Course marked as completed');
          }
          
          await client.end();
          console.log('🔍 Enrollment Progress Debug - Database connection closed');
          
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
              message: 'Progress updated successfully',
              data: {
                lessonId,
                watchTime: watchTime || 0,
                completedAt: new Date().toISOString(),
                courseCompleted: totalLessons > 0 && completedLessons >= totalLessons
              }
            })
          };
        } catch (dbError) {
          console.error('🔍 Enrollment Progress Debug - Database error:', dbError);
          await client.end();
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
              message: 'Failed to update progress',
              error: dbError.message
            })
          };
        }
      } catch (error) {
        console.error('🔍 Enrollment Progress Debug - General error:', error);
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
            message: 'Failed to update progress',
            error: error.message
          })
        };
      }
    }

    // Payment verify endpoint
    if (event.path === '/api/payments/verify' && event.httpMethod === 'POST') {
      try {
        console.log('🔍 Payment Verify Debug - Endpoint called');
        console.log('🔍 Payment Verify Debug - Event body:', event.body);
        console.log('🔍 Payment Verify Debug - Is base64 encoded:', event.isBase64Encoded);
        
        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
            console.log('🔍 Payment Verify Debug - Parsed body:', body);
          } catch (parseError) {
            console.error('🔍 Payment Verify Debug - JSON parse error:', parseError);
            body = {};
          }
        }
        
        const { paymentId, orderId, signature, courseId } = body;
        console.log('🔍 Payment Verify Debug - Extracted data:', { paymentId, orderId, signature, courseId });

        if (!paymentId || !orderId || !signature || !courseId) {
          console.log('🔍 Payment Verify Debug - Missing required fields');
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
              message: 'Payment ID, Order ID, signature, and course ID are required'
            })
          };
        }

        // Verify Razorpay signature
        const crypto = require('crypto');
        console.log('🔍 Payment Verify Debug - RAZORPAY_KEY_SECRET available:', !!process.env.RAZORPAY_KEY_SECRET);
        
        const expectedSignature = crypto
          .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(orderId + '|' + paymentId)
          .digest('hex');
        
        console.log('🔍 Payment Verify Debug - Signature comparison:');
        console.log('🔍 Payment Verify Debug - Expected signature:', expectedSignature);
        console.log('🔍 Payment Verify Debug - Received signature:', signature);
        console.log('🔍 Payment Verify Debug - Signatures match:', expectedSignature === signature);

        if (expectedSignature === signature) {
          console.log('🔍 Payment Verify Debug - Signature verified, proceeding with enrollment');
          // Payment is verified, enroll the user in the course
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
          console.log('🔍 Payment Verify Debug - Database connected');

          try {
            // Extract user ID from token
            let userId = null;
            const authHeader = event.headers?.authorization || event.headers?.Authorization;
            console.log('🔍 Payment Verify Debug - Auth header:', authHeader);
            
            if (authHeader && authHeader.startsWith('Bearer ')) {
              const token = authHeader.replace('Bearer ', '');
              console.log('🔍 Payment Verify Debug - Token:', token);
              if (token.startsWith('real-jwt-token-')) {
                userId = token.replace('real-jwt-token-', '');
                console.log('🔍 Payment Verify Debug - Extracted userId from real-jwt-token:', userId);
              } else if (token.startsWith('google-jwt-token-')) {
                userId = token.replace('google-jwt-token-', '');
                console.log('🔍 Payment Verify Debug - Extracted userId from google-jwt-token:', userId);
              }
            }

            if (!userId) {
              console.log('🔍 Payment Verify Debug - No userId found');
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
                  message: 'User not authenticated'
                })
              };
            }

            // Check if user is already enrolled
            console.log('🔍 Payment Verify Debug - Checking existing enrollment');
            const existingEnrollment = await client.query(
              'SELECT * FROM "Enrollments" WHERE "studentId" = $1 AND "courseId" = $2',
              [userId, courseId]
            );
            console.log('🔍 Payment Verify Debug - Existing enrollment count:', existingEnrollment.rows.length);

            if (existingEnrollment.rows.length > 0) {
              console.log('🔍 Payment Verify Debug - User already enrolled');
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
                  message: 'User is already enrolled in this course'
                })
              };
            }

            // Get course details for price
            console.log('🔍 Payment Verify Debug - Getting course details');
            const courseResult = await client.query(
              'SELECT price FROM "Courses" WHERE id = $1',
              [courseId]
            );
            console.log('🔍 Payment Verify Debug - Course result:', courseResult.rows);
            
            const coursePrice = courseResult.rows.length > 0 ? courseResult.rows[0].price : 1100;
            console.log('🔍 Payment Verify Debug - Course price:', coursePrice);
            
            // Create enrollment
            console.log('🔍 Payment Verify Debug - Creating enrollment');
            const enrollmentId = uuidv4();
            console.log('🔍 Payment Verify Debug - Generated enrollment ID:', enrollmentId);
            
            await client.query(
              'INSERT INTO "Enrollments" ("id", "studentId", "courseId", "paymentId", "paymentAmount", "paymentStatus", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                enrollmentId,
                userId,
                courseId,
                paymentId,
                coursePrice,
                'completed',
                new Date(),
                new Date()
              ]
            );
            console.log('🔍 Payment Verify Debug - Enrollment created successfully');

            await client.end();
            console.log('🔍 Payment Verify Debug - Database connection closed');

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
                message: 'Payment verified and enrollment successful'
              })
            };
          } catch (dbError) {
            console.error('🔍 Payment Verify Debug - Database error during enrollment:', dbError);
            await client.end();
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
                message: 'Failed to enroll user in course',
                error: dbError.message
              })
            };
          }
        } else {
          console.log('🔍 Payment Verify Debug - Signature verification failed');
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
              message: 'Payment signature verification failed'
            })
          };
        }
      } catch (error) {
        console.error('🔍 Payment Verify Debug - General error:', error);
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
            message: 'Failed to verify payment',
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
          mode: 'neon_database_mode',
          status: 'connected_to_neon_db'
        })
      };
    }

    // Debug endpoint to check token format
    if (event.path === '/api/debug/token' && event.httpMethod === 'GET') {
      const authHeader = event.headers?.authorization || event.headers?.Authorization;
      console.log('Debug token endpoint called');
      console.log('All headers:', event.headers);
      console.log('Authorization header:', authHeader);
      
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
          message: 'Token debug info',
          authHeader: authHeader,
          allHeaders: event.headers,
          hasBearer: authHeader ? authHeader.startsWith('Bearer ') : false,
          tokenValue: authHeader ? authHeader.replace('Bearer ', '') : null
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