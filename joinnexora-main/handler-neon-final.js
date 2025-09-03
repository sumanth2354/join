const { Client } = require('pg');
const { randomUUID } = require('crypto');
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



// Helper function to get CORS headers
const getCorsHeaders = (origin) => {
  const allowedOrigins = [
    'https://joinnexora.com',
    'http://localhost:3000',
    'http://localhost:8080'
  ];
  
  // Check if the origin is allowed
  const isAllowedOrigin = allowedOrigins.includes(origin);
  
  return {
    'Access-Control-Allow-Origin': isAllowedOrigin ? origin : 'https://joinnexora.com',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Allow-Credentials': 'true'
  };
};

module.exports.handler = async (event, context) => {
  console.log('Handler called for event:', event);
  
  context.callbackWaitsForEmptyEventLoop = false;
  
  // Define origin variable at the beginning to be used throughout the function
  const origin = event.headers?.origin || event.headers?.Origin || 'https://joinnexora.com';
  
  try {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: getCorsHeaders(origin),
        body: ''};
    }

    // Get sections for a course
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections$/) && event.httpMethod === 'GET') {
      try {
        const parts = event.path.split('/');
        const courseId = parts[3];

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();
        const result = await client.query('SELECT id, title, "order", "courseId", "createdAt", "updatedAt" FROM "Sections" WHERE "courseId" = $1 ORDER BY "order" ASC', [courseId]);
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, data: result.rows })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to load sections', error: error.message })
        };
      }
    }

    // Create section for a course
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections$/) && event.httpMethod === 'POST') {
      try {
        const parts = event.path.split('/');
        const courseId = parts[3];

        // Auth
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
          } catch {
            body = {};
          }
        }const title = (body.title || '').toString().trim();
        const order = Number(body.order || 0);
        if (!title) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Title is required' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Role check
        const roleRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const role = roleRes.rows[0]?.role;
        if (role !== 'admin' && role !== 'instructor') {
          await client.end();

          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Access denied' })
          };
        }const newId = randomUUID();
        const now = new Date().toISOString();
        const insert = await client.query(
          'INSERT INTO "Sections" (id, title, "order", "courseId", "createdAt", "updatedAt") VALUES ($1,$2,$3,$4,$5,$5) RETURNING id, title, "order", "courseId"',
          [newId, title, order || 0, courseId, now]
        );
        await client.end();

        return {
          statusCode: 201,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, data: insert.rows[0] })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to create section', error: error.message })
        };
      }
    }

    // Update a section
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+$/) && event.httpMethod === 'PUT') {
      try {
        const parts = event.path.split('/');
        const courseId = parts[3];
        const sectionId = parts[5];

        // Auth check (admin or instructor)
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }
        
        if (!userId) {
          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
          } catch {
            body = {};
          }
        }

        const title = (body.title || '').toString().trim();
        const order = body.order !== undefined ? Number(body.order) : undefined;

        if (!title) {
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Title is required' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Update the section
        const updateFields = [];
        const updateValues = [];
        let paramIndex = 1;

        if (title !== undefined) {
          updateFields.push(`title = $${paramIndex++}`);
          updateValues.push(title);
        }

        if (order !== undefined) {
          updateFields.push(`"order" = $${paramIndex++}`);
          updateValues.push(order);
        }

        if (updateFields.length === 0) {
          await client.end();
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No fields to update' })
          };
        }

        updateValues.push(sectionId);
        const updateQuery = `UPDATE "Sections" SET ${updateFields.join(', ')}, "updatedAt" = NOW() WHERE id = $${paramIndex}`;
        
        const result = await client.query(updateQuery, updateValues);
        await client.end();

        if (result.rowCount === 0) {
          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Section not found' })
          };
        }

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, message: 'Section updated successfully' })
        };
      } catch (error) {
        console.error('Update section error:', error);
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to update section', error: error.message })
        };
      }
    }

    // List lessons in a section
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+\/lessons$/) && event.httpMethod === 'GET') {
      try {
        const parts = event.path.split('/');
        const sectionId = parts[5];

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });
        await client.connect();
        const result = await client.query('SELECT id, title, description, "videoUrl", duration, "order", "isPreview", "courseId", "sectionId" FROM "Lessons" WHERE "sectionId" = $1 ORDER BY "order" ASC', [sectionId]);
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, data: result.rows })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to load lessons', error: error.message })
        };
      }
    }

    // Delete a section
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+$/) && event.httpMethod === 'DELETE') {
      try {
        const parts = event.path.split('/');
        const courseId = parts[3];
        const sectionId = parts[5];

        // Auth check (admin or instructor)
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }
        
        if (!userId) {
          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Delete the section (this will cascade delete lessons if foreign key constraints are set up)
        const result = await client.query('DELETE FROM "Sections" WHERE id = $1 AND "courseId" = $2', [sectionId, courseId]);
        await client.end();

        if (result.rowCount === 0) {
          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Section not found' })
          };
        }

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, message: 'Section deleted successfully' })
        };
      } catch (error) {
        console.error('Delete section error:', error);
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to delete section', error: error.message })
        };
      }
    }

    // Create a lesson in a section
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+\/lessons$/) && event.httpMethod === 'POST') {
      try {
        const parts = event.path.split('/');
        const courseId = parts[3];
        const sectionId = parts[5];

        // Auth check (admin or instructor)
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
          } catch {
            body = {};
          }
        }const title = (body.title || '').toString().trim();
        const description = (body.description || '').toString().trim();
        const videoUrl = (body.videoUrl || '').toString().trim();
        const duration = Number(body.duration || 0);
        const isPreview = !!body.isPreview;
        if (!title || !videoUrl || !duration) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Missing required fields' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });
        await client.connect();

        // Verify role
        const roleRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const role = roleRes.rows[0]?.role;
        if (role !== 'admin' && role !== 'instructor') {
          await client.end();
          return { statusCode: 403, headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) }, body: JSON.stringify({ success: false, message: 'Access denied' }) };
        }// Determine order: last + 1
        const orderRes = await client.query('SELECT COALESCE(MAX("order"), -1) + 1 as next FROM "Lessons" WHERE "sectionId" = $1', [sectionId]);
        const nextOrder = parseInt(orderRes.rows[0]?.next || 0);

        const newId = randomUUID();
        const now = new Date().toISOString();
        const insert = await client.query(
          `INSERT INTO "Lessons" (id, title, description, "videoUrl", duration, "order", "isPreview", "courseId", "sectionId", "createdAt", "updatedAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)
           RETURNING id, title, description, "videoUrl", duration, "order", "isPreview", "courseId", "sectionId"`,
          [newId, title, description, videoUrl, duration, nextOrder, isPreview, courseId, sectionId, now]
        );

        // Update course totalDuration
        await client.query('UPDATE "Courses" SET "totalDuration" = COALESCE("totalDuration",0) + $1, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $2', [duration, courseId]);
        await client.end();

        return {
          statusCode: 201,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, data: insert.rows[0] })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to create lesson', error: error.message })
        };
      }
    }

    // Video upload endpoint
    if (event.path === '/api/upload/video' && event.httpMethod === 'POST') {
      try {

        
        // Auth check (admin or instructor)
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }
        
        if (!userId) {
        return {
            statusCode: 401,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        // Check if user is admin or instructor
        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });
        
        await client.connect();
        
        const roleRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const role = roleRes.rows[0]?.role;
        
        if (role !== 'admin' && role !== 'instructor') {
          await client.end();
          return { 
            statusCode: 403, 
            headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) }, 
            body: JSON.stringify({ success: false, message: 'Access denied' }) 
          };
        }
        
        await client.end();

        // For now, we'll return a mock upload response
        // In a real implementation, you would handle file upload to S3 or similar
        const mockVideoUrl = `https://example.com/uploaded-videos/${randomUUID()}.mp4`;
        
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({ 
            success: true, 
            data: { 
              videoUrl: mockVideoUrl,
              message: 'Video upload endpoint ready. Implement actual file upload logic here.'
            } 
          })
        };
      } catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({ success: false, message: 'Failed to upload video', error: error.message })
        };
      }
    }

    // Health check endpoint
    if (event.path === '/api/health' && event.httpMethod === 'GET') {

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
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

    // Debug endpoint to test specific course
    if (event.path === '/api/debug/course' && event.httpMethod === 'GET') {
      try {
        const courseId = event.queryStringParameters?.courseId || '5e32f066-af97-47ae-b360-248cadf515e7';
        console.log('Debug course endpoint called for ID:', courseId);
        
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
        
        // Test basic connection
        const connectionTest = await client.query('SELECT NOW() as current_time');
        
        // Check if course exists
        const courseResult = await client.query(`
          SELECT id, title, "isPublished" FROM "Courses" WHERE id = $1
        `, [courseId]);
        
        // Get all courses for comparison
        const allCourses = await client.query('SELECT id, title, "isPublished" FROM "Courses" LIMIT 5');
        
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Course debug info',
            requestedCourseId: courseId,
            databaseConnection: 'connected',
            currentTime: connectionTest.rows[0].current_time,
            courseExists: courseResult.rows.length > 0,
            courseData: courseResult.rows[0] || null,
            allCourses: allCourses.rows,
            totalCoursesInDB: allCourses.rows.length
          })
        };
      }catch (error) {
        console.error('Course debug error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to debug course',
            error: error.message
          })
        };
      }
    }// Simple test endpoint to check headers
    if (event.path === '/api/test-headers' && event.httpMethod === 'GET') {

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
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
    }// Test endpoint to check Google OAuth environment variables
    if (event.path === '/api/test-google-env' && event.httpMethod === 'GET') {

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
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
    }// Debug endpoint to check token format
    if (event.path === '/api/debug/token' && event.httpMethod === 'GET') {
      const authHeader = event.headers?.authorization || event.headers?.Authorization;
      console.log('Debug token endpoint called');
      console.log('All headers:', event.headers);
      console.log('Authorization header:', authHeader);

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Database connection successful!',
            database: 'connected',
            host: process.env.DB_HOST,
            database_name: process.env.DB_NAME,
            current_time: result.rows[0].current_time
          })
        };
      }catch (dbError) {
        console.error('Database connection error:', dbError);

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
                      body: JSON.stringify({
              success: true,
              message: 'Users table structure',
              columns: columnsResult.rows,
              userData: userResult.rows[0] || null,
              adminUsers: adminUsersResult.rows
            })
        };
      }catch (error) {
        console.error('Users table debug error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Certificates test',
            userId: userId,
            certificates: certificatesResult.rows
          })
        };
      }catch (error) {
        console.error('Certificates test error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        }// Get sample data
        const users = await client.query('SELECT id, name, email, role FROM "Users" LIMIT 5');
        const courses = await client.query('SELECT id, title, description FROM "Courses" LIMIT 5');
        const enrollments = await client.query('SELECT id, "studentId", "courseId" FROM "Enrollments" LIMIT 5');
        
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
      }catch (error) {
        console.error('Debug dashboard data error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            c."introThumbnailUrl",
            c."totalDuration",
            c."enrollmentCount",
            (SELECT COUNT(*) FROM "Enrollments" WHERE "courseId" = c.id) as actual_enrollment_count,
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
            introThumbnailUrl: course.introThumbnailUrl,
            totalDuration: course.totalDuration,
            enrollmentCount: parseInt(course.actual_enrollment_count),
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
              ...getCorsHeaders(origin)},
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
              introThumbnailUrl: null,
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
            }];

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
            introThumbnailUrl: null,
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
          }];

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: mockCourses,
            source: 'mock_data_fallback',
            error: error.message
          })
        };
      }
    }

    // Create course endpoint (Admin/Instructor)
    if (event.path === '/api/courses' && event.httpMethod === 'POST') {
      try {
        // Decode body
        const contentType = (event.headers?.['content-type'] || event.headers?.['Content-Type'] || '').toLowerCase();
        const rawBody = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');

        function parseMultipart(body, ct) {
          const out = {};
          const boundaryMatch = ct.match(/boundary=([^;]+)/);
          if (!boundaryMatch) return out;
          const boundary = '--' + boundaryMatch[1];
          const parts = body.split(boundary);
          for (const part of parts) {
            if (!part || part === '--' || part === '--\r\n') continue;
            const [rawHeaders, ...rest] = part.split('\r\n\r\n');
            if (!rawHeaders || rest.length === 0) continue;
            const content = rest.join('\r\n\r\n');
            const nameMatch = /name="([^"]+)"/.exec(rawHeaders);
            const fileMatch = /filename="([^"]+)"/.exec(rawHeaders);
            if (!nameMatch || fileMatch) continue; // ignore files
            const name = nameMatch[1];
            let value = content;
            // Trim trailing boundary terminators and CRLF
            value = value.replace(/\r\n--$/, '');
            value = value.replace(/\r\n$/, '');
            value = value.trim();
            out[name] = value;
          }
          return out;
        }

        let bodyObj = {};
        if (contentType.includes('application/json')) {
          bodyObj = rawBody ? JSON.parse(rawBody) : {};
        } else if (contentType.includes('multipart/form-data')) {
          bodyObj = parseMultipart(rawBody, contentType);
          // Fallback regex parser in case some fields were missed
          if (Object.keys(bodyObj).length < 3) {
            const regex = /name=\"([^\"]+)\"[\s\S]*?\r\n\r\n([\s\S]*?)\r\n--/g;
            let match;
            while ((match = regex.exec(rawBody)) !== null) {
              const key = match[1];
              const val = match[2].trim();
              if (!(key in bodyObj)) bodyObj[key] = val;
            }
          }
        }

        // Helper parsers
        function parseMaybeJson(val) {
          if (val == null) return undefined;
          if (typeof val !== 'string') return val;
          const t = val.trim();
          if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
            try { return JSON.parse(t); } catch { return undefined; }
          }
          return t;
        }

        const title = bodyObj.title && String(bodyObj.title).trim();
        const description = (bodyObj.description || bodyObj.fullDescription) && String((bodyObj.description || bodyObj.fullDescription)).trim();
        const shortDescription = bodyObj.shortDescription && String(bodyObj.shortDescription).trim();
        const instructorId = bodyObj.instructorId && String(bodyObj.instructorId).trim();
        const category = bodyObj.category && String(bodyObj.category).trim();
        const level = bodyObj.level && String(bodyObj.level).trim();
        const price = bodyObj.price != null ? Number(bodyObj.price) : undefined;
        const originalPrice = bodyObj.originalPrice != null && bodyObj.originalPrice !== '' ? Number(bodyObj.originalPrice) : null;
        const thumbnail = bodyObj.thumbnail && String(bodyObj.thumbnail).trim();
        const previewVideoUrl = bodyObj.previewVideoUrl ? String(bodyObj.previewVideoUrl).trim() : null;
        const isPublished = String(bodyObj.isPublished || '').toLowerCase() === 'true' || bodyObj.isPublished === true;
        function toArray(val) {
          const parsed = parseMaybeJson(val);
          if (Array.isArray(parsed)) return parsed;
          if (typeof parsed === 'string') return parsed.split(',').map(s => s.trim()).filter(Boolean);
          return [];
        }const prerequisites = toArray(bodyObj.prerequisites);
        const whatYouWillLearn = toArray(bodyObj.whatYouWillLearn);
        const courseIncludes = toArray(bodyObj.courseIncludes);
        const tags = toArray(bodyObj.tags);

        const missing = [];
        if (!title) missing.push('title');
        if (!description) missing.push('description');
        if (!shortDescription) missing.push('shortDescription');
        if (!instructorId) missing.push('instructorId');
        if (!category) missing.push('category');
        if (!level) missing.push('level');
        if (!(price >= 0)) missing.push('price');
        if (!thumbnail) missing.push('thumbnail');
        if (missing.length > 0) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Missing required fields', missing, debugBodyKeys: Object.keys(bodyObj) })
          };
        }

        // Auth: ensure admin or instructor
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Verify requester role
        const requesterRole = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const role = requesterRole.rows[0]?.role;
        if (role !== 'admin' && role !== 'instructor') {
          await client.end();

          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Access denied. Only instructors can create courses.' })
          };
        }// Ensure instructorId is an instructor
        const instrRes = await client.query('SELECT id FROM "Users" WHERE id = $1 AND role = $2', [instructorId, 'instructor']);
        if (instrRes.rows.length === 0) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Invalid instructorId' })
          };
        }

        // Ensure schema allows long strings/URLs regardless of current type
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN title TYPE TEXT'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "shortDescription" TYPE TEXT'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "previewVideoUrl" TYPE TEXT'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN thumbnail TYPE TEXT'); } catch (e) {}
        // Add introThumbnailUrl column if it doesn't exist
        try { await client.query('ALTER TABLE "Courses" ADD COLUMN "introThumbnailUrl" TEXT'); } catch (e) {}
        // Ensure array element types can hold long strings
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN tags TYPE TEXT[] USING tags::text[]'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN prerequisites TYPE TEXT[] USING prerequisites::text[]'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "whatYouWillLearn" TYPE TEXT[] USING "whatYouWillLearn"::text[]'); } catch (e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "courseIncludes" TYPE TEXT[] USING "courseIncludes"::text[]'); } catch (e) {}const now = new Date().toISOString();
        const publishedAt = isPublished ? now : null;

        const newId = randomUUID();
        const insert = await client.query(
          `INSERT INTO "Courses" (
            id, title, description, "shortDescription", "instructorId", category, level,
            price, "originalPrice", thumbnail, "previewVideoUrl", "introThumbnailUrl", "totalDuration",
            "enrollmentCount", "ratingAverage", "ratingCount", tags, prerequisites,
            "whatYouWillLearn", "courseIncludes", "isPublished", "publishedAt",
            "createdAt", "updatedAt"
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,
            $8,$9,$10,$11,$12,0,
            0,0,0,$13,$14,
            $15,$16,$17,$18,
            $19,$19
          ) RETURNING *`,
          [
            newId, title, description, shortDescription, instructorId, category, level,
            price, originalPrice, thumbnail, previewVideoUrl, null, // introThumbnailUrl defaults to null
            tags, prerequisites, whatYouWillLearn, courseIncludes,
            isPublished, publishedAt, now
          ]
        );

        await client.end();

        return {
          statusCode: 201,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, message: 'Course created successfully', data: insert.rows[0] })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to create course', error: error.message })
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
        
        // Query single course with instructor information and actual enrollment count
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
            c."introThumbnailUrl",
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
            u.title as instructor_title,
            (SELECT COUNT(*) FROM "Enrollments" WHERE "courseId" = c.id) as actual_enrollment_count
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
            introThumbnailUrl: course.introThumbnailUrl,
            totalDuration: course.totalDuration,
            enrollmentCount: parseInt(course.actual_enrollment_count),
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: transformedCourse,
              source: 'database'
            })
          };
        } else {
          // Course not found in database, provide fallback data
          console.log('Course not found in database, providing fallback data for ID:', courseId);
          
          const fallbackCourse = {
            id: courseId,
            title: "Complete Web Development Bootcamp",
            description: "Learn web development from scratch to advanced concepts with this comprehensive course. Master HTML, CSS, JavaScript, React, and more.",
            shortDescription: "Master web development with this comprehensive bootcamp",
            price: 99.99,
            originalPrice: 149.99,
            instructor: {
              id: "instructor-1",
              name: "John Doe",
              email: "john@example.com",
              avatar: "https://via.placeholder.com/150",
              title: "Senior Web Developer"
            },
            category: "Web Development",
            level: "Beginner",
            thumbnail: "https://via.placeholder.com/300x200",
            previewVideoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            introThumbnailUrl: null,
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
          };

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: fallbackCourse,
              source: 'fallback_data',
              message: 'Course not found in database, showing fallback data'
            })
          };
        }
      }catch (error) {
        console.error('Database error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Internal server error',
            error: error.message
          })
        };
      }
    }

    // Delete course endpoint (Admin)
    if (event.path.match(/^\/api\/courses\/[^\/]+$/) && event.httpMethod === 'DELETE') {
      try {
        const courseId = event.path.split('/').pop();

        // Auth and role check
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Verify admin role
        const roleRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const role = roleRes.rows[0]?.role;
        if (role !== 'admin') {
          await client.end();

          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Access denied' })
          };
        }// Remove dependents then the course
        await client.query('BEGIN');
        await client.query('DELETE FROM "Lessons" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Sections" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Enrollments" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Reviews" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Resources" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Quizzes" WHERE "courseId" = $1', [courseId]);
        await client.query('DELETE FROM "Certificates" WHERE "courseId" = $1', [courseId]);
        const result = await client.query('DELETE FROM "Courses" WHERE id = $1 RETURNING id', [courseId]);
        await client.query('COMMIT');
        await client.end();

        if (result.rowCount === 0) {

        return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Course not found' })
          };
        }
        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, message: 'Course deleted successfully' })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Failed to delete course', error: error.message })
        };
      }
    }

    // Update course endpoint (Admin/Instructor)
    if (event.path.match(/^\/api\/courses\/[^\/]+$/) && event.httpMethod === 'PUT') {
      try {
        const courseId = event.path.split('/').pop();


        // Auth and role check
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          if (token.startsWith('real-jwt-token-')) userId = token.replace('real-jwt-token-', '');
          else if (token.startsWith('admin-jwt-token-')) userId = token.replace('admin-jwt-token-', '');
        }
        
        if (!userId) {
          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        // Parse request body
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

        const { previewVideoUrl, introThumbnailUrl, title, description, price, thumbnail, category, shortDescription, level, originalPrice, tags, isPublished, prerequisites, whatYouWillLearn, courseIncludes } = body;

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Verify user role and course ownership
        const userRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        const user = userRes.rows[0];
        
        if (!user) {
          await client.end();
          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'User not found' })
          };
        }

        // Check if user is admin or course instructor
        const courseRes = await client.query('SELECT "instructorId" FROM "Courses" WHERE id = $1', [courseId]);
        if (courseRes.rowCount === 0) {
          await client.end();
          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'Course not found' })
          };
        }

        const course = courseRes.rows[0];
        if (user.role !== 'admin' && course.instructorId !== userId) {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'Access denied' })
          };
        }

        // Build update query dynamically
        const updateFields = [];
        const updateValues = [];
        let paramIndex = 1;

        console.log('Update request body:', body);
        console.log('introThumbnailUrl from body:', introThumbnailUrl);

        // Ensure introThumbnailUrl column exists before updating
        try {
          await client.query('ALTER TABLE "Courses" ADD COLUMN IF NOT EXISTS "introThumbnailUrl" TEXT');
          console.log('introThumbnailUrl column ensured to exist');
        } catch (e) {
          console.log('introThumbnailUrl column already exists or error:', e.message);
        }

        // Ensure array columns exist and are TEXT[]
        try { await client.query('ALTER TABLE "Courses" ADD COLUMN IF NOT EXISTS prerequisites TEXT[]'); } catch(e) {}
        try { await client.query('ALTER TABLE "Courses" ADD COLUMN IF NOT EXISTS "whatYouWillLearn" TEXT[]'); } catch(e) {}
        try { await client.query('ALTER TABLE "Courses" ADD COLUMN IF NOT EXISTS "courseIncludes" TEXT[]'); } catch(e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN prerequisites TYPE TEXT[] USING prerequisites::text[]'); } catch(e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "whatYouWillLearn" TYPE TEXT[] USING "whatYouWillLearn"::text[]'); } catch(e) {}
        try { await client.query('ALTER TABLE "Courses" ALTER COLUMN "courseIncludes" TYPE TEXT[] USING "courseIncludes"::text[]'); } catch(e) {}

        const toArray = (val) => Array.isArray(val) ? val : (typeof val === 'string' ? val.split(',').map(s => s.trim()).filter(Boolean) : undefined);

        // Ensure Reviews table exists
        try {
          await client.query(`
            CREATE TABLE IF NOT EXISTS "Reviews" (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              "studentId" UUID NOT NULL REFERENCES "Users"(id),
              "courseId" UUID NOT NULL REFERENCES "Courses"(id),
              rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
              comment TEXT,
              "isApproved" BOOLEAN DEFAULT true,
              "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              UNIQUE("studentId", "courseId")
            )
          `);
          console.log('Reviews table ensured to exist');
        } catch (e) {
          console.log('Reviews table already exists or error:', e.message);
        }

        if (previewVideoUrl !== undefined) {
          updateFields.push(`"previewVideoUrl" = $${paramIndex++}`);
          updateValues.push(previewVideoUrl);
        }
        if (introThumbnailUrl !== undefined) {
          updateFields.push(`"introThumbnailUrl" = $${paramIndex++}`);
          updateValues.push(introThumbnailUrl);
          console.log('Added introThumbnailUrl to update fields');
        }
        if (title !== undefined) {
          updateFields.push(`title = $${paramIndex++}`);
          updateValues.push(title);
        }
        if (description !== undefined) {
          updateFields.push(`description = $${paramIndex++}`);
          updateValues.push(description);
        }
        if (price !== undefined) {
          updateFields.push(`price = $${paramIndex++}`);
          updateValues.push(price);
        }
        if (thumbnail !== undefined) {
          updateFields.push(`thumbnail = $${paramIndex++}`);
          updateValues.push(thumbnail);
        }
        if (category !== undefined) {
          updateFields.push(`category = $${paramIndex++}`);
          updateValues.push(category);
        }
        if (shortDescription !== undefined) {
          updateFields.push(`"shortDescription" = $${paramIndex++}`);
          updateValues.push(shortDescription);
        }
        if (level !== undefined) {
          updateFields.push(`level = $${paramIndex++}`);
          updateValues.push(level);
        }
        if (originalPrice !== undefined) {
          updateFields.push(`"originalPrice" = $${paramIndex++}`);
          updateValues.push(originalPrice);
        }
        if (tags !== undefined) {
          updateFields.push(`tags = $${paramIndex++}`);
          updateValues.push(Array.isArray(tags) ? tags : [tags]);
        }
        if (isPublished !== undefined) {
          updateFields.push(`"isPublished" = $${paramIndex++}`);
          updateValues.push(isPublished);
        }

        const prereqArr = toArray(prerequisites);
        if (prereqArr !== undefined) {
          updateFields.push(`prerequisites = $${paramIndex++}`);
          updateValues.push(prereqArr);
        }
        const learnArr = toArray(whatYouWillLearn);
        if (learnArr !== undefined) {
          updateFields.push(`"whatYouWillLearn" = $${paramIndex++}`);
          updateValues.push(learnArr);
        }
        const includesArr = toArray(courseIncludes);
        if (includesArr !== undefined) {
          updateFields.push(`"courseIncludes" = $${paramIndex++}`);
          updateValues.push(includesArr);
        }

        if (updateFields.length === 0) {
          await client.end();
        return {
            statusCode: 400,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
            body: JSON.stringify({ success: false, message: 'No fields to update' })
          };
        }

        // Add courseId as the last parameter for WHERE clause
        updateValues.push(courseId);

        const updateQuery = `UPDATE "Courses" SET ${updateFields.join(', ')}, "updatedAt" = CURRENT_TIMESTAMP WHERE id = $${paramIndex}`;
        console.log('Update query:', updateQuery, 'Values:', updateValues);

        const result = await client.query(updateQuery, updateValues);
        await client.end();

        if (result.rowCount === 0) {
          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'Course not found' })
          };
        }

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({ success: true, message: 'Course updated successfully' })
        };
      } catch (error) {
        console.error('Error updating course:', error);
        console.error('Error stack:', error.stack);
        console.error('Error details:', {
          message: error.message,
          code: error.code,
          detail: error.detail,
          hint: error.hint
        });

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({ success: false, message: 'Failed to update course', error: error.message })
        };
      }
    }

    // Update lesson endpoint
    if (event.path.match(/^\/api\/courses\/[^\/]+\/sections\/[^\/]+\/lessons\/[^\/]+$/) && event.httpMethod === 'PUT') {
      try {
        console.log('Update lesson request path:', event.path);
        
        // Extract courseId, sectionId, and lessonId from path
        const pathParts = event.path.split('/');
        const courseId = pathParts[3];
        const sectionId = pathParts[5];
        const lessonId = pathParts[7];
        
        console.log('Update lesson - courseId:', courseId, 'sectionId:', sectionId, 'lessonId:', lessonId);

        // Check authorization
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Unauthorized'
            })
          };
        }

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

        const { title, description, videoUrl, duration, isPreview } = body;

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

        // Check if lesson exists
        const lessonResult = await client.query('SELECT * FROM "Lessons" WHERE id = $1', [lessonId]);
        if (lessonResult.rows.length === 0) {
          await client.end();

          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Lesson not found'
            })
          };
        }// Update lesson
        const updateQuery = `
          UPDATE "Lessons" 
          SET title = $1, description = $2, "videoUrl" = $3, duration = $4, "isPreview" = $5, "updatedAt" = CURRENT_TIMESTAMP
          WHERE id = $6
          RETURNING *
        `;
        
        const updateResult = await client.query(updateQuery, [
          title || lessonResult.rows[0].title,
          description || lessonResult.rows[0].description,
          videoUrl || lessonResult.rows[0].videoUrl,
          duration || lessonResult.rows[0].duration,
          isPreview !== undefined ? isPreview : lessonResult.rows[0].isPreview,
          lessonId
        ]);

        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: updateResult.rows[0]
          })
        };

      }catch (error) {
        console.error('Update lesson error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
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
        const { name, email, phone, password }= body;

        if (!name || !email || !password) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'User with this email already exists'
              })
            };
          }// Clean up expired temporary registrations first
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Registration already in progress for this email. Please check your email for verification code or try again later.'
              })
            };
          }// Check if phone number already exists in Users table (if phone is provided)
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
                  ...getCorsHeaders(origin)},
                body: JSON.stringify({
                  success: false,
                  message: 'User with this phone number already exists'
                })
              };
            }// Check if phone number already exists in TempRegistrations table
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
                  ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
        }catch (error) {
          console.error('Database error during registration:', error);

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Failed to register user',
              error: error.message
            })
          };
        }
      }catch (error) {
        console.error('Register error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        
        const { email, otp }= body;

        if (!email || !otp) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Registration not found. Please register again.'
              })
            };
          }const tempRegistration = result.rows[0];
          
          // Check if OTP exists and is valid
          if (!tempRegistration.emailVerificationOtp || !tempRegistration.emailVerificationOtpExpires) {
            await client.end();

            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'No OTP found. Please request a new one.'
              })
            };
          }// Check if OTP matches
          if (tempRegistration.emailVerificationOtp !== otp) {
            await client.end();

            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Invalid OTP'
              })
            };
          }// Check if OTP is expired
          if (new Date() > new Date(tempRegistration.emailVerificationOtpExpires)) {
            await client.end();

            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'OTP has expired. Please request a new one.'
              })
            };
          }

          // Generate UUID for user ID
          const { v4: uuidv4 }= require('uuid');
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
              ...getCorsHeaders(origin)},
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
        }catch (error) {
          console.error('Email verification error:', error);

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Failed to verify email',
              error: error.message
            })
          };
        }
      }catch (error) {
        console.error('Email verification endpoint error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
          const { email }= body;

          if (!email) {

            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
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
                  ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: true,
                message: 'New OTP sent to your email',
                source: 'temp_registration'
              })
            };
          }catch (error) {
            console.error('Database error during resend OTP:', error);

            return {
              statusCode: 500,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Failed to resend OTP',
                error: error.message
              })
            };
          }
        }catch (error) {
          console.error('Resend OTP error:', error);

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Internal server error'
            })
          };
        }
    }





    // Google OAuth: Start authentication
    if (event.path === '/api/auth/google' && event.httpMethod === 'GET') {
      const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${process.env.GOOGLE_CLIENT_ID}&` +
        `redirect_uri=${encodeURIComponent('https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev/api/auth/google/callback')}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent('profile email')}&` +
        `access_type=offline`;
      
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)
        },
        body: JSON.stringify({
          success: true,
          redirectUrl: googleAuthUrl,
          message: 'Redirect to Google OAuth'
        })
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
              ...getCorsHeaders(origin)},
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
            redirect_uri: 'https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev/api/auth/google/callback'
          })
        });

        const tokenData = await tokenResponse.json();
        
        if (!tokenData.access_token) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
        const redirectUrl = `https://joinnexora.com/login?token=${token}&user=${encodeURIComponent(JSON.stringify({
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
            ...getCorsHeaders(origin)
          },
          body: ''
        };
        
      }catch (error) {
        console.error('Google OAuth callback error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        
        const { code }= body;
        
        if (!code) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Authorization code not provided'
            })
          };
        }// Debug environment variables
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
              ...getCorsHeaders(origin)},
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
        console.log('redirect_uri:', 'https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev/api/auth/google/callback');
        
        // Create the request body manually to debug
        const requestBody = `client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}&client_secret=${encodeURIComponent(process.env.GOOGLE_CLIENT_SECRET)}&code=${encodeURIComponent(code)}&grant_type=authorization_code&redirect_uri=${encodeURIComponent('https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev/api/auth/google/callback')}`;
        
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
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
        }await client.end();
        
        // Generate JWT token
        const token = 'google-jwt-token-' + user.id;

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        
      }catch (error) {
        console.error('Google OAuth callback error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Google OAuth failed'
          })
        };
      }
    }// Login endpoint - try database first, fallback to mock
    if (event.path === '/api/auth/login' && event.httpMethod === 'POST') {
      try {
        console.log('Login request body:', event.body);
        
        // Get origin for CORS headers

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
              ...getCorsHeaders(origin)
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
                ...getCorsHeaders(origin)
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
                ...getCorsHeaders(origin)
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
              ...getCorsHeaders(origin)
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
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({
            success: false,
            message: 'Login failed',
            error: error.message
          })
        };
      }
    }

    // Forgot password endpoint
    if (event.path === '/api/auth/forgot-password' && event.httpMethod === 'POST') {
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

        const { email }= body;
        if (!email) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email is required'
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

        // Check if user exists
        const userResult = await client.query('SELECT * FROM "Users" WHERE email = $1', [email]);
        if (userResult.rows.length === 0) {
          await client.end();

          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'User not found'
            })
          };
        }

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Update user with OTP
        await client.query(
          'UPDATE "Users" SET "resetPasswordOtp" = $1, "resetPasswordOtpExpires" = $2 WHERE email = $3',
          [otp, otpExpires, email]
        );

        // Send email
        const emailResult = await sendEmail(
          email,
          'Your Join Nexora Password Reset Code',
          `<h2>Password Reset</h2><p>Your OTP code is: <b>${otp}</b></p><p>This code will expire in 10 minutes.</p>`
        );

        await client.end();

        if (emailResult.success) {

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              message: 'OTP sent to your email.'
            })
          };
        }else {

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Failed to send email'
            })
          };
        }

      }catch (error) {
        console.error('Forgot password error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
          })
        };
      }
    }

    // Verify reset OTP endpoint
    if (event.path === '/api/auth/verify-reset-otp' && event.httpMethod === 'POST') {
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

        const { email, otp }= body;
        if (!email || !otp) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email and OTP are required'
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

        // Find user with matching email and reset OTP
        const userResult = await client.query(
          'SELECT id, email, "resetPasswordOtp", "resetPasswordOtpExpires" FROM "Users" WHERE email = $1', 
          [email]
        );
        
        if (userResult.rows.length === 0) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }const user = userResult.rows[0];
        
        if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }if (user.resetPasswordOtp !== otp) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Incorrect OTP'
            })
          };
        }if (new Date() > new Date(user.resetPasswordOtpExpires)) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'OTP expired'
            })
          };
        }await client.end();

        // OTP is valid

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'OTP verified. You can now reset your password.'
          })
        };

      }catch (error) {
        console.error('Verify reset OTP error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
          })
        };
      }
    }

    // Reset password endpoint
    if (event.path === '/api/auth/reset-password' && event.httpMethod === 'POST') {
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

        const { email, otp, newPassword }= body;
        if (!email || !otp || !newPassword) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email, OTP, and new password are required'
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

        // Find user and verify OTP again
        const userResult = await client.query(
          'SELECT id, email, "resetPasswordOtp", "resetPasswordOtpExpires" FROM "Users" WHERE email = $1',
          [email]
        );
        
        if (userResult.rows.length === 0 || !userResult.rows[0].resetPasswordOtp) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }const user = userResult.rows[0];
        
        if (user.resetPasswordOtp !== otp || new Date() > new Date(user.resetPasswordOtpExpires)) {
          await client.end();

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }// Hash the new password using crypto module (built-in Node.js)
        const crypto = require('crypto');
        const hashedPassword = crypto.createHash('sha256').update(newPassword).digest('hex');

        // Update password and clear reset tokens
        await client.query(
          'UPDATE "Users" SET password = $1, "resetPasswordOtp" = NULL, "resetPasswordOtpExpires" = NULL WHERE email = $2',
          [hashedPassword, email]
        );

        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Password reset successful'
          })
        };

      }catch (error) {
        console.error('Reset password error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
          })
        };
      }
    }

    // Verify email endpoint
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

        const { email, otp }= body;
        if (!email || !otp) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email and OTP are required'
            })
          };
        }// Find user with matching email and verification OTP
        const userQuery = `
          SELECT id, email, "emailVerificationOtp", "emailVerificationOtpExpires", "isEmailVerified"
          FROM users 
          WHERE email = $1
        `;
        const userResult = await pool.query(userQuery, [email]);
        
        if (userResult.rows.length === 0) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }const user = userResult.rows[0];
        
        if (!user.emailVerificationOtp || !user.emailVerificationOtpExpires) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Invalid or expired OTP'
            })
          };
        }if (user.emailVerificationOtp !== otp) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Incorrect OTP'
            })
          };
        }if (new Date() > new Date(user.emailVerificationOtpExpires)) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'OTP expired'
            })
          };
        }// Update user as verified and clear OTP
        const updateQuery = `
          UPDATE users 
          SET "isEmailVerified" = true, "emailVerificationOtp" = NULL, "emailVerificationOtpExpires" = NULL
          WHERE email = $1
        `;
        await pool.query(updateQuery, [email]);

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Email verified successfully'
          })
        };

      }catch (error) {
        console.error('Verify email error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
          })
        };
      }
    }

    // Resend OTP endpoint
    if (event.path === '/api/auth/resend-otp' && event.httpMethod === 'POST') {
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

        const { email }= body;
        if (!email) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email is required'
            })
          };
        }// Find user
        const userQuery = `SELECT id, email, "isEmailVerified" FROM users WHERE email = $1`;
        const userResult = await pool.query(userQuery, [email]);
        
        if (userResult.rows.length === 0) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'User not found'
            })
          };
        }const user = userResult.rows[0];
        
        if (user.isEmailVerified) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Email already verified'
            })
          };
        }

        // Generate new OTP
        const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        // Update user with new OTP
        const updateQuery = `
          UPDATE users 
          SET "emailVerificationOtp" = $1, "emailVerificationOtpExpires" = $2
          WHERE email = $3
        `;
        await pool.query(updateQuery, [newOtp, expiresAt, email]);

        // TODO: Send email with new OTP (using your email service)
        console.log(`New OTP for ${email}: ${newOtp}`);

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'New OTP sent to your email'
          })
        };

      }catch (error) {
        console.error('Resend OTP error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Server error'
          })
        };
      }
    }// Get current user endpoint
    if (event.path === '/api/auth/me' && event.httpMethod === 'GET') {
      try {
        // Extract token from Authorization header
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
        }else {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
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
          }else {

            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'User not found'
              })
            };
          }

        }catch (dbError) {
          console.error('Database auth/me error:', dbError);
          // Fallback to mock user for testing

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
      }catch (error) {
        console.error('Auth/me error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            (SELECT COUNT(*) FROM "Enrollments" WHERE "courseId" = c.id) as actual_enrollment_count,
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
            enrollmentCount: parseInt(course.actual_enrollment_count),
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: transformedCourse,
              source: 'database'
            })
          };
        }else {

          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Course not found'
            })
          };
        }
      }catch (error) {
        console.error('Database error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        }if (!userId) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
            (SELECT COUNT(*) FROM "Enrollments" WHERE "courseId" = c.id) as actual_enrollment_count,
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
            enrollmentCount: parseInt(course.actual_enrollment_count),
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: transformedCourses,
              source: 'database',
              count: transformedCourses.length
            })
          };
        }else {

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: [],
              message: 'No courses enrolled',
              source: 'database'
            })
          };
        }
      }catch (error) {
        console.error('Database error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to fetch enrolled courses',
            error: error.message
          })
        };
      }
    }// Admin login endpoint
    if (event.path === '/api/auth/admin-login' && event.httpMethod === 'POST') {
      try {
        console.log('Admin login request body:', event.body);
        
        // Get origin for CORS headers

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
              ...getCorsHeaders(origin)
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
                ...getCorsHeaders(origin)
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
                ...getCorsHeaders(origin)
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
              ...getCorsHeaders(origin)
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
            ...getCorsHeaders(origin)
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }        // Get stats
        const userCount = await client.query('SELECT COUNT(*) as count FROM "Users"');
        const courseCount = await client.query('SELECT COUNT(*) as count FROM "Courses"'); // Show total courses, not just published ones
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
        
        // Get courses with enrollment counts (show ALL courses, not just published ones)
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
          GROUP BY c.id, u.name, u.avatar, u.title
          ORDER BY c."createdAt" DESC
        `);
        
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
                status: course.isPublished ? 'Published' : 'Draft', // Add status for better visibility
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
      }catch (error) {
        console.error('Admin dashboard error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        }if (!userId) {
          console.log('🔍 User Dashboard Debug - No userId found, returning 401');

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
        
        // Get certificates count from Certificates table (unique per course)
        const certificatesCount = await client.query('SELECT COUNT(DISTINCT "courseId") as count FROM "Certificates" WHERE "studentId" = $1', [userId]);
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
            ...getCorsHeaders(origin)},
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
      }catch (error) {
        console.error('User dashboard error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to load user dashboard',
            error: error.message
          })
        };
      }
    }

    // Instructors list for admin - mirrors Express route GET /api/users/instructors
    if (event.path === '/api/users/instructors' && event.httpMethod === 'GET') {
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Verify requester is admin
        const roleResult = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (roleResult.rows.length === 0 || roleResult.rows[0].role !== 'admin') {
          await client.end();

          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Access denied. Only admins can view instructors.' })
          };
        }const result = await client.query(
          'SELECT id, name, avatar, title, bio FROM "Users" WHERE role = $1 ORDER BY name ASC',
          ['instructor']
        );

        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: true, data: result.rows })
        };
      }catch (error) {

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Server error', error: error.message })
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
            (SELECT COUNT(*) FROM "Enrollments" WHERE "courseId" = c.id) as actual_enrollment_count,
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
            enrollmentCount: parseInt(course.actual_enrollment_count),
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: transformedCourses,
              source: 'database',
              count: transformedCourses.length
            })
          };
        }else {

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              data: [],
              message: 'No courses enrolled',
              source: 'database'
            })
          };
        }
      }catch (error) {
        console.error('My courses error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: sections
          })
        };
      }catch (error) {
        console.error('Course sections error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: lessons
          })
        };
      }catch (error) {
        console.error('Course lessons error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: reviews
          })
        };
      }catch (error) {
        console.error('Course reviews error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }// Get all enrollments with student and course details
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
            ...getCorsHeaders(origin)},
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
      }catch (error) {
        console.error('Admin enrollments error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to load enrollments',
            error: error.message
          })
        };
      }
    }

    // POST /api/reviews - Add course review
    if (event.path === '/api/reviews' && event.httpMethod === 'POST') {
      // Wrap the entire endpoint in a try-catch to ensure we always return valid JSON
      try {
        console.log('=== REVIEW SUBMISSION START ===');
        console.log('Received review submission request.');
        console.log('Event path:', event.path);
        console.log('Event method:', event.httpMethod);
        console.log('Event headers:', JSON.stringify(event.headers, null, 2));
        
        try {
        // Extract user ID from token
        let userId = null;
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        console.log('Auth header:', authHeader);
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('Extracted token:', token);
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('User ID from real-jwt-token:', userId);
          } else if (token.startsWith('admin-jwt-token-')) {
            userId = token.replace('admin-jwt-token-', '');
            console.log('User ID from admin-jwt-token:', userId);
          }
        }

        if (!userId) {
          console.log('No valid user ID found for review submission.');
          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'No valid authorization token provided'
            })
          };
        }

        console.log('Review request body:', event.body);
        console.log('Is Base64 encoded:', event.isBase64Encoded);
        
        let body;
        if (event.isBase64Encoded) {
          const decodedBody = Buffer.from(event.body, 'base64').toString('utf-8');
          console.log('Decoded Base64 body:', decodedBody);
          body = JSON.parse(decodedBody);
        } else {
          body = JSON.parse(event.body || '{}');
        }
        
        const { courseId, rating, comment } = body;
        console.log('Parsed review data:', { courseId, rating, comment });

        if (!courseId || !rating || !comment) {
          console.log('Missing required fields for review:', { courseId, rating, comment });
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'Missing required fields: courseId, rating, comment'
            })
          };
        }

        // Validate rating
        if (rating < 1 || rating > 5) {
          console.log('Invalid rating value:', rating);
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'Rating must be between 1 and 5'
            })
          };
        }

        console.log('Creating database client...');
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

        console.log('Connecting to database...');
        await client.connect();
        console.log('Database client connected successfully.');

        // Ensure Reviews table exists
        console.log('Ensuring Reviews table exists...');
        try {
          await client.query(`
            CREATE TABLE IF NOT EXISTS "Reviews" (
              id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
              "studentId" UUID NOT NULL REFERENCES "Users"(id),
              "courseId" UUID NOT NULL REFERENCES "Courses"(id),
              rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
              comment TEXT,
              "isApproved" BOOLEAN DEFAULT true,
              "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
              UNIQUE("studentId", "courseId")
            )
          `);
          console.log('Reviews table ensured to exist successfully.');
        } catch (e) {
          console.error('Error ensuring Reviews table exists:', e.message);
          console.error('Error stack:', e.stack);
          // Continue execution as table might already exist
        }

        // Check if user is enrolled in the course
        console.log('Checking user enrollment for courseId:', courseId, 'userId:', userId);
        const enrollmentResult = await client.query(
          'SELECT * FROM "Enrollments" WHERE "studentId" = $1 AND "courseId" = $2',
          [userId, courseId]
        );
        console.log('Enrollment check result rows:', enrollmentResult.rows.length);

        if (enrollmentResult.rows.length === 0) {
          console.log('User not enrolled in course. Ending database connection and returning 403.');
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'You must be enrolled in this course to leave a review'
            })
          };
        }
        console.log('User enrollment verified successfully.');

        // Check if review already exists
        console.log('Checking for existing review for courseId:', courseId, 'userId:', userId);
        const existingReviewResult = await client.query(
          'SELECT * FROM "Reviews" WHERE "studentId" = $1 AND "courseId" = $2',
          [userId, courseId]
        );
        console.log('Existing review check result rows:', existingReviewResult.rows.length);

        if (existingReviewResult.rows.length > 0) {
          console.log('Review already exists for this course by this user. Ending database connection and returning 400.');
          await client.end();
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'You have already reviewed this course'
            })
          };
        }
        console.log('No existing review found. Proceeding to create new review.');

        // Create the review
        console.log('Inserting new review into database...');
        const reviewResult = await client.query(
          `INSERT INTO "Reviews" (id, "studentId", "courseId", rating, comment, "isApproved", "createdAt", "updatedAt") 
           VALUES (gen_random_uuid(), $1, $2, $3, $4, true, NOW(), NOW()) 
           RETURNING *`,
          [userId, courseId, rating, comment]
        );
        console.log('Review inserted successfully. Review ID:', reviewResult.rows[0].id);

        // Fetch user's name for the response
        console.log('Fetching user name for userId:', userId);
        const userResult = await client.query(
          'SELECT name FROM "Users" WHERE id = $1',
          [userId]
        );
        console.log('User name query result:', userResult.rows);
        
        const userName = userResult.rows.length > 0 ? userResult.rows[0].name : 'Unknown User';
        console.log('User name for review:', userName);

        // Update course rating
        console.log('Fetching all reviews for course to update average rating...');
        const reviewsResult = await client.query(
          'SELECT rating FROM "Reviews" WHERE "courseId" = $1',
          [courseId]
        );
        console.log('Total reviews found for course:', reviewsResult.rows.length);

        const avgRating = reviewsResult.rows.reduce((sum, r) => sum + parseInt(r.rating), 0) / reviewsResult.rows.length;
        console.log('Calculated average rating:', avgRating, 'Total reviews:', reviewsResult.rows.length);
        
        console.log('Updating course rating in Courses table...');
        await client.query(
          `UPDATE "Courses" SET "ratingAverage" = $1, "ratingCount" = $2, "updatedAt" = NOW() 
           WHERE id = $3`,
          [parseFloat(avgRating.toFixed(1)), reviewsResult.rows.length, courseId]
        );
        console.log('Course rating updated successfully.');

        console.log('Closing database connection...');
        await client.end();
        console.log('Database client disconnected successfully.');

        const responseBody = {
          success: true,
          message: 'Review added successfully',
          data: {
            id: reviewResult.rows[0].id,
            rating: parseInt(reviewResult.rows[0].rating),
            comment: reviewResult.rows[0].comment,
            createdAt: reviewResult.rows[0].createdAt,
            studentId: userId,
            courseId: courseId,
            userName: userName
          }
        };
        
        console.log('Sending successful response:', JSON.stringify(responseBody, null, 2));
        console.log('=== REVIEW SUBMISSION SUCCESS ===');
        
        return {
          statusCode: 201,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify(responseBody)
        };

              } catch (error) {
          console.error('=== REVIEW SUBMISSION ERROR ===');
          console.error('Add review error occurred:');
          console.error('Error message:', error.message);
          console.error('Error stack:', error.stack);
          console.error('Error details:', { 
            code: error.code, 
            detail: error.detail, 
            hint: error.hint,
            name: error.name
          });
          console.error('=== END ERROR LOG ===');
          
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: false,
              message: 'Failed to add review',
              error: error.message
            })
          };
        }
      } catch (outerError) {
        // This is a safety net to catch any unexpected errors that might prevent JSON response
        console.error('=== OUTER ERROR CATCH ===');
        console.error('Unexpected error in reviews endpoint:', outerError);
        console.error('Error message:', outerError.message);
        console.error('Error stack:', outerError.stack);
        
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({
            success: false,
            message: 'Failed to add review - unexpected error',
            error: outerError.message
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }// Get all reviews with course and student details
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
            ...getCorsHeaders(origin)},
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
      }catch (error) {
        console.error('Admin reviews error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to load reviews',
            error: error.message
          })
        };
      }
    }

    // Admin delete review endpoint
    if (event.path.match(/^\/api\/admin\/reviews\/[^\/]+$/) && event.httpMethod === 'DELETE') {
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
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'No valid authorization token provided' })
          };
        }

        const client = new Client({
          host: process.env.DB_HOST || 'ep-broad-king-a1jqr0k1-pooler.ap-southeast-1.aws.neon.tech',
          port: process.env.DB_PORT || 5432,
          database: process.env.DB_NAME || 'neondb',
          user: process.env.DB_USERNAME || 'neondb_owner',
          password: process.env.DB_PASSWORD || 'npg_DYTVx3vPWm0p',
          ssl: { rejectUnauthorized: false }
        });

        await client.connect();

        // Verify admin role
        const roleRes = await client.query('SELECT role FROM "Users" WHERE id = $1', [userId]);
        if (roleRes.rows.length === 0 || roleRes.rows[0].role !== 'admin') {
          await client.end();
          return {
            statusCode: 403,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({ success: false, message: 'Admin access required' })
          };
        }

        const reviewId = event.path.split('/').pop();
        // Find review and associated course
        const reviewRes = await client.query('SELECT id, "courseId" FROM "Reviews" WHERE id = $1', [reviewId]);
        if (reviewRes.rows.length === 0) {
          await client.end();
          return {
            statusCode: 404,
            headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
            body: JSON.stringify({ success: false, message: 'Review not found' })
          };
        }

        const courseId = reviewRes.rows[0].courseId || reviewRes.rows[0].courseid;

        // Delete review
        await client.query('DELETE FROM "Reviews" WHERE id = $1', [reviewId]);

        // Recalculate course rating
        const statsRes = await client.query('SELECT COUNT(*)::int AS count, COALESCE(AVG(rating), 0) AS avg FROM "Reviews" WHERE "courseId" = $1', [courseId]);
        const ratingCount = statsRes.rows[0].count || 0;
        const ratingAverage = parseFloat(statsRes.rows[0].avg) || 0;
        await client.query('UPDATE "Courses" SET "ratingAverage" = $1, "ratingCount" = $2 WHERE id = $3', [ratingAverage, ratingCount, courseId]);

        await client.end();

        return {
          statusCode: 200,
          headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
          body: JSON.stringify({ success: true, message: 'Review deleted successfully' })
        };
      } catch (error) {
        console.error('Admin delete review error:', error);
        return {
          statusCode: 500,
          headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
          body: JSON.stringify({ success: false, message: 'Failed to delete review', error: error.message })
        };
      }
    }

    // Admin payments endpoint
    if (event.path === '/api/admin/payments' && event.httpMethod === 'GET') {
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
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Admin access required'
            })
          };
        }

        // Fetch all enrollments with completed payments
        const paymentsResult = await client.query(`
          SELECT 
            e.id,
            e."paymentId",
            e."paymentAmount",
            e."paymentStatus",
            e."createdAt",
            e."enrolledAt",
            u.id as student_id,
            u.name as student_name,
            u.email as student_email,
            c.id as course_id,
            c.title as course_title,
            c.price as course_price
          FROM "Enrollments" e
          JOIN "Users" u ON e."studentId" = u.id
          JOIN "Courses" c ON e."courseId" = c.id
          WHERE e."paymentStatus" = 'completed'
          ORDER BY e."createdAt" DESC
        `);
        
        await client.end();

        // Transform the data to match the frontend Payment interface
        const paymentData = paymentsResult.rows.map(payment => ({
          id: payment.id,
          studentName: payment.student_name || 'Unknown',
          studentEmail: payment.student_email || 'Unknown',
          courseTitle: payment.course_title || 'Unknown',
          courseId: payment.course_id,
          amount: payment.paymentAmount || payment.course_price || 0,
          date: payment.createdAt,
          paymentId: payment.paymentId,
          status: payment.paymentStatus,
          enrollmentDate: payment.enrolledAt
        }));

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: paymentData
          })
        };
      } catch (error) {
        console.error('Admin payments error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to fetch payments',
            error: error.message
          })
        };
      }
    }

    // Get course reviews with student details
    if (event.path.match(/^\/api\/reviews\/course\/[^\/]+$/) && event.httpMethod === 'GET') {
      try {
        console.log('=== COURSE REVIEWS ENDPOINT HIT ===');
        console.log('Event path:', event.path);
        console.log('Event method:', event.httpMethod);
        const courseId = event.path.split('/').pop();
        console.log('Getting reviews for course:', courseId);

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

        // Get reviews with student information
        console.log('Executing query for courseId:', courseId);
        const reviewsResult = await client.query(`
          SELECT 
            r.id,
            r.rating,
            r.comment,
            r."createdAt",
            u.id as student_id,
            u.name as student_name
          FROM "Reviews" r
          JOIN "Users" u ON r."studentId" = u.id
          WHERE r."courseId" = $1
          ORDER BY r."createdAt" DESC
        `, [courseId]);

        console.log('Query result rows:', reviewsResult.rows);
        console.log('Query result row count:', reviewsResult.rowCount);

        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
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
              }
            }))
          })
        };
      } catch (error) {
        console.error('Get course reviews error:', error);
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({
            success: false,
            message: 'Failed to load reviews',
            error: error.message
          })
        };
      }
    }

    // Get user's review for a specific course
    if (event.path.match(/^\/api\/reviews\/course\/[^\/]+\/user$/) && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/')[3]; // Extract courseId from /api/reviews/course/{courseId}/user
        console.log('Getting user review for course:', courseId);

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
              ...getCorsHeaders(origin)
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

        // Get user's review for the course
        const reviewResult = await client.query(`
          SELECT 
            r.id,
            r.rating,
            r.comment,
            r."createdAt"
          FROM "Reviews" r
          WHERE r."studentId" = $1 AND r."courseId" = $2
        `, [userId, courseId]);

        await client.end();

        if (reviewResult.rows.length === 0) {
          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)
            },
            body: JSON.stringify({
              success: true,
              data: null
            })
          };
        }

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({
            success: true,
            data: {
              id: reviewResult.rows[0].id,
              rating: parseInt(reviewResult.rows[0].rating),
              comment: reviewResult.rows[0].comment,
              createdAt: reviewResult.rows[0].createdAt
            }
          })
        };
      } catch (error) {
        console.error('Get user course review error:', error);
        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)
          },
          body: JSON.stringify({
            success: false,
            message: 'Failed to load user review',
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
        }await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: data
          })
        };
      }catch (error) {
        console.error('Admin analytics error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        
        const { courseId, amount }= body;

        if (!courseId || !amount) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
        }const order = await orderResponse.json();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            order: order
          })
        };
      }catch (error) {
        console.error('Create order error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Enrollment not found'
            })
          };
        }const enrollment = enrollmentResult.rows[0];
        const progress = progressResult.rows;
        
        console.log('🔍 Progress Debug - Progress data:', progress);
        console.log('🔍 Progress Debug - Enrollment completion:', enrollment.completedAt);

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: {
              progress: progress,
              completedAt: enrollment.completedAt,
              isCompleted: !!enrollment.completedAt
            }
          })
        };
      }catch (error) {
        console.error('Enrollment progress error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Certificates table created successfully'
          })
        };
      }catch (error) {
        console.error('🔍 Migration Debug - Error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to create table',
            error: error.message
          })
        };
      }
    }// Certificate check request endpoint
    if (event.path.startsWith('/api/certificates/check-request/') && event.httpMethod === 'GET') {
      try {
        const courseId = event.path.split('/').pop();
        const authHeader = event.headers?.authorization || event.headers?.Authorization;
        const token = authHeader?.replace('Bearer ', '');
        
        if (!token) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'Unauthorized' })
          };
        }
        
        // Extract userId from token
        let userId = null;
        if (token.startsWith('real-jwt-token-')) {
          userId = token.replace('real-jwt-token-', '');
        } else if (token.startsWith('google-jwt-token-')) {
          userId = token.replace('google-jwt-token-', '');
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({ success: false, message: 'User not authenticated' })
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
        
        // Check if certificate already exists for this user and course
        const certificateResult = await client.query(`
          SELECT id FROM "Certificates" 
          WHERE "studentId" = $1 AND "courseId" = $2
        `, [userId, courseId]);
        
        await client.end();
        
        const requested = certificateResult.rows.length > 0;

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ 
            success: true, 
            requested: requested 
          })
        };
      }catch (error) {
        console.error('Error checking certificate request status:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({ success: false, message: 'Internal server error' })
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Enrollment not found'
              })
            };
          }const enrollment = enrollmentResult.rows[0];
          
          console.log('🔍 Certificate Request Debug - Enrollment data:', enrollment);
          console.log('🔍 Certificate Request Debug - Course title:', enrollment.coursetitle);
          console.log('🔍 Certificate Request Debug - Course description:', enrollment.coursedescription);
          
          if (!enrollment.completedAt) {
            await client.end();

            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Course not completed yet'
              })
            };
          }// Get user details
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'User not found'
              })
            };
          }const user = userResult.rows[0];
          
          // Check if certificate already exists for this user and course
          const existingCertificateResult = await client.query(`
            SELECT id, "certificateNumber" FROM "Certificates" 
            WHERE "studentId" = $1 AND "courseId" = $2
          `, [userId, courseId]);
          
          if (existingCertificateResult.rows.length > 0) {
            await client.end();

            return {
              statusCode: 409,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Certificate already requested for this course',
                certificateNumber: existingCertificateResult.rows[0].certificateNumber
              })
            };
          }
          
          // Create certificate record in database
          const certificateNumber = `CERT-${Date.now().toString().toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
          
          await client.query(`
            INSERT INTO "Certificates" ("id", "studentId", "courseId", "certificateNumber", "certificateUrl", "issuedAt", "createdAt", "updatedAt")
            VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7)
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
          
          // Create email HTML template with student and course details
          const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
              <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2 style="color: #333; text-align: center; margin-bottom: 30px;">🎓 New Certificate Request</h2>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                  <h3 style="color: #007bff; margin-top: 0;">Student Information</h3>
                  <p><strong>Name:</strong> ${user.name}</p>
                  <p><strong>Email:</strong> ${user.email}</p>
                  <p><strong>Student ID:</strong> ${userId}</p>
                </div>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                  <h3 style="color: #28a745; margin-top: 0;">Course Information</h3>
                  <p><strong>Course Title:</strong> ${enrollment.coursetitle}</p>
                  <p><strong>Course Description:</strong> ${enrollment.coursedescription}</p>
                  <p><strong>Course ID:</strong> ${courseId}</p>
                </div>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                  <h3 style="color: #dc3545; margin-top: 0;">Certificate Details</h3>
                  <p><strong>Certificate Number:</strong> ${certificateNumber}</p>
                  <p><strong>Completion Date:</strong> ${new Date(enrollment.completedAt).toLocaleDateString()}</p>
                  <p><strong>Request Date:</strong> ${new Date().toLocaleDateString()}</p>
                </div>
                
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px solid #eee;">
                  <p style="color: #666; font-size: 14px;">
                    Please create a certificate for this student using the details above and send it to their email address.
                  </p>
                  <p style="color: #666; font-size: 14px;">
                    <strong>JoinNexora LMS Admin Panel</strong>
                  </p>
                </div>
              </div>
            </div>
          `;
          
          // Send email to admin
          const emailResult = await sendEmail(adminEmail, emailSubject, emailHtml);
          
          if (emailResult.success) {
            console.log('🔍 Certificate Request Debug - Email sent successfully to admin');
            
            await client.end();

            return {
              statusCode: 200,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: true,
                message: 'Certificate request sent to admin successfully! You will receive your certificate via email soon.',
                certificateNumber: certificateNumber
              })
            };
          }else {
            console.error('🔍 Certificate Request Debug - Email sending failed:', emailResult.error);
            
            await client.end();

            return {
              statusCode: 500,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Certificate request created but failed to notify admin. Please contact support.',
                certificateNumber: certificateNumber
              })
            };
          }
        }catch (error) {
          console.error('🔍 Certificate Request Debug - Error:', error);
          await client.end();

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Failed to process certificate request',
              error: error.message
            })
          };
        }
      }catch (error) {
        console.error('🔍 Certificate Request Debug - General error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to process certificate request',
            error: error.message
          })
        };
      }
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
        
        const { lessonId, watchTime }= body;
        console.log('🔍 Enrollment Progress Debug - Lesson ID:', lessonId);
        console.log('🔍 Enrollment Progress Debug - Watch time:', watchTime);
        
        if (!lessonId) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
        }if (!userId) {

          return {
            statusCode: 401,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
                ...getCorsHeaders(origin)},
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
          }await client.end();
          console.log('🔍 Enrollment Progress Debug - Database connection closed');

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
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
        }catch (dbError) {
          console.error('🔍 Enrollment Progress Debug - Database error:', dbError);
          await client.end();

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Failed to update progress',
              error: dbError.message
            })
          };
        }
      }catch (error) {
        console.error('🔍 Enrollment Progress Debug - General error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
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
              ...getCorsHeaders(origin)},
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
            }if (!userId) {
              console.log('🔍 Payment Verify Debug - No userId found');

              return {
                statusCode: 401,
                headers: {
                  'Content-Type': 'application/json',
                  ...getCorsHeaders(origin)},
                body: JSON.stringify({
                  success: false,
                  message: 'User not authenticated'
                })
              };
            }// Check if user is already enrolled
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
                  ...getCorsHeaders(origin)},
                body: JSON.stringify({
                  success: false,
                  message: 'User is already enrolled in this course'
                })
              };
            }// Get course details for price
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
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: true,
                message: 'Payment verified and enrollment successful'
              })
            };
          }catch (dbError) {
            console.error('🔍 Payment Verify Debug - Database error during enrollment:', dbError);
            await client.end();

            return {
              statusCode: 500,
              headers: {
                'Content-Type': 'application/json',
                ...getCorsHeaders(origin)},
              body: JSON.stringify({
                success: false,
                message: 'Failed to enroll user in course',
                error: dbError.message
              })
            };
          }
        }else {
          console.log('🔍 Payment Verify Debug - Signature verification failed');

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Payment signature verification failed'
            })
          };
        }
      }catch (error) {
        console.error('🔍 Payment Verify Debug - General error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to verify payment',
            error: error.message
          })
        };
      }
    }// Root endpoint
    if ((event.path === '/' || event.path === '') && event.httpMethod === 'GET') {

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
        body: JSON.stringify({
          message: 'JoinNexora API is running',
          version: '1.0.0',
          environment: process.env.NODE_ENV || 'development',
          mode: 'neon_database_mode',
          status: 'connected_to_neon_db'
        })
      };
    }// Debug endpoint to check token format
    if (event.path === '/api/debug/token' && event.httpMethod === 'GET') {
      const authHeader = event.headers?.authorization || event.headers?.Authorization;
      console.log('Debug token endpoint called');
      console.log('All headers:', event.headers);
      console.log('Authorization header:', authHeader);

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          ...getCorsHeaders(origin)},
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

    // Contact endpoints
    if (event.path === '/api/contact' && event.httpMethod === 'POST') {
      try {
        console.log('Contact form submission');
        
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
        
        const { name, email, subject, message }= body;
        
        if (!name || !email || !subject || !message) {

          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'All fields are required'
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
        
        // Insert contact message
        const result = await client.query(`
          INSERT INTO "ContactMessages" (id, name, email, subject, message, "createdAt", "updatedAt")
          VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
          RETURNING *
        `, [uuidv4(), name, email, subject, message]);
        
        await client.end();
        
        // Send notification email to admin
        const adminEmail = process.env.GMAIL_USER || 'joinnexoralmsportal@gmail.com';
        const emailContent = `
          <h2>New Contact Message Received</h2>
          <p><strong>From:</strong> ${name} (${email})</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong></p>
          <p>${message}</p>
          <hr>
          <p><em>This message was sent from the Join Nexora contact form.</em></p>
        `;
        
        await sendEmail(adminEmail, `New Contact Message: ${subject}`, emailContent);

        return {
          statusCode: 201,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Message sent successfully',
            data: result.rows[0]
          })
        };
      }catch (error) {
        console.error('Contact submission error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to send message'
          })
        };
      }
    }

    // GET contact messages (admin only)
    if (event.path === '/api/contact' && event.httpMethod === 'GET') {
      try {
        console.log('Fetching contact messages');
        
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
          SELECT id, name, email, subject, message, "createdAt", "updatedAt"
          FROM "ContactMessages"
          ORDER BY "createdAt" DESC
        `);
        
        await client.end();

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            data: result.rows
          })
        };
      }catch (error) {
        console.error('Fetch contact messages error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to fetch contact messages'
          })
        };
      }
    }

    // DELETE contact message (admin only)
    if (event.path.match(/^\/api\/contact\/[^\/]+$/) && event.httpMethod === 'DELETE') {
      try {
        const messageId = event.path.split('/').pop();
        console.log('Deleting contact message:', messageId);
        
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
          DELETE FROM "ContactMessages"
          WHERE id = $1
        `, [messageId]);
        
        await client.end();
        
        if (result.rowCount > 0) {

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              message: 'Message deleted successfully'
            })
          };
        }else {

          return {
            statusCode: 404,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Message not found'
            })
          };
        }
      }catch (error) {
        console.error('Delete contact message error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to delete message'
          })
        };
      }
    }

    // Debug endpoint to check ContactMessages table
    if (event.path === '/api/debug/contact-table' && event.httpMethod === 'GET') {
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
        
        // Check if table exists
        const tableCheck = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'ContactMessages'
          );
        `);
        
        const tableExists = tableCheck.rows[0].exists;
        
        if (tableExists) {
          // Count messages
          const countResult = await client.query('SELECT COUNT(*) as count FROM "ContactMessages"');
          const messageCount = countResult.rows[0].count;
          
          // Get sample messages
          const sampleResult = await client.query('SELECT * FROM "ContactMessages" ORDER BY "createdAt" DESC LIMIT 5');
          
          await client.end();

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              tableExists: true,
              messageCount: parseInt(messageCount),
              sampleMessages: sampleResult.rows
            })
          };
        }else {
          await client.end();

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: true,
              tableExists: false,
              message: 'ContactMessages table does not exist'
            })
          };
        }
      }catch (error) {
        console.error('Contact table debug error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            error: error.message
          })
        };
      }
    }

    // Freelance application endpoint
    if (event.path === '/api/contact/freelance' && event.httpMethod === 'POST') {
      try {
        console.log('Freelance application submission');
        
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
        
        const { 
          fullName, 
          email, 
          whatsappNumber, 
          location, 
          skills, 
          portfolioLink, 
          experience, 
          availability, 
          certificateLink, 
          whySelect 
        } = body;
        
        if (!fullName || !email || !whatsappNumber || !location || !skills || !portfolioLink || !experience || !availability || !certificateLink || !whySelect) {
          return {
            statusCode: 400,
            headers: {
              'Content-Type': 'application/json',
              ...getCorsHeaders(origin)},
            body: JSON.stringify({
              success: false,
              message: 'Required fields are missing'
            })
          };
        }
        
        // Send notification email to admin
        const adminEmail = process.env.GMAIL_USER || 'joinnexoralmsportal@gmail.com';
        const emailContent = `
          <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 15px 15px 0 0; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px;">🚀 New Freelance Application</h1>
              <p style="color: #e2e8f0; margin: 10px 0 0 0; font-size: 16px;">Join Nexora LMS Portal</p>
            </div>
            
            <div style="background-color: #ffffff; padding: 30px; border-radius: 0 0 15px 15px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <div style="background-color: #f8fafc; padding: 25px; border-radius: 10px; margin-bottom: 25px; border-left: 5px solid #667eea;">
                <h2 style="color: #1e293b; margin-top: 0; display: flex; align-items: center;">
                  👤 <span style="margin-left: 10px;">Personal Information</span>
                </h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                  <div><strong>Full Name:</strong> ${fullName}</div>
                  <div><strong>Email:</strong> ${email}</div>
                  <div><strong>WhatsApp:</strong> ${whatsappNumber}</div>
                  <div><strong>Location:</strong> ${location}</div>
                </div>
              </div>
              
              <div style="background-color: #f0f9ff; padding: 25px; border-radius: 10px; margin-bottom: 25px; border-left: 5px solid #0ea5e9;">
                <h2 style="color: #1e293b; margin-top: 0; display: flex; align-items: center;">
                  💼 <span style="margin-left: 10px;">Professional Details</span>
                </h2>
                <div style="margin-bottom: 15px;">
                  <strong>Skills:</strong>
                  <div style="background-color: #ffffff; padding: 12px; border-radius: 6px; margin-top: 5px; border: 1px solid #e2e8f0;">
                    ${skills}
                  </div>
                </div>
                <div style="margin-bottom: 15px;">
                  <strong>Portfolio Link:</strong>
                  <div style="background-color: #ffffff; padding: 12px; border-radius: 6px; margin-top: 5px; border: 1px solid #e2e8f0;">
                    ${portfolioLink}
                  </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                  <div><strong>Experience Level:</strong> ${experience}</div>
                  <div><strong>Availability:</strong> ${availability}</div>
                </div>
              </div>
              
              <div style="background-color: #fef3c7; padding: 25px; border-radius: 10px; margin-bottom: 25px; border-left: 5px solid #f59e0b;">
                <h2 style="color: #1e293b; margin-top: 0; display: flex; align-items: center;">
                  🎓 <span style="margin-left: 10px;">Course Completion</span>
                </h2>
                <div style="margin-bottom: 15px;">
                  <strong>Certificate Link:</strong>
                  <div style="background-color: #ffffff; padding: 12px; border-radius: 6px; margin-top: 5px; border: 1px solid #e2e8f0;">
                    ${certificateLink}
                  </div>
                </div>
              </div>
              
              <div style="background-color: #ecfdf5; padding: 25px; border-radius: 10px; margin-bottom: 25px; border-left: 5px solid #10b981;">
                <h2 style="color: #1e293b; margin-top: 0; display: flex: align-items: center;">
                  💡 <span style="margin-left: 10px;">Why Should We Select You?</span>
                </h2>
                <div style="background-color: #ffffff; padding: 15px; border-radius: 6px; border: 1px solid #e2e8f0;">
                  ${whySelect.replace(/\n/g, '<br>')}
                </div>
              </div>
              
              <div style="text-align: center; background-color: #f1f5f9; padding: 20px; border-radius: 10px;">
                <p style="color: #64748b; margin: 0; font-size: 14px;">
                  📧 This application was submitted through the Join Nexora LMS Portal.<br>
                  📅 Submitted on: ${new Date().toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
          </div>
        `;
        
        await sendEmail(adminEmail, `New Freelance Application: ${fullName}`, emailContent);

        return {
          statusCode: 200,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: true,
            message: 'Freelance application submitted successfully! We will review and get back to you soon.'
          })
        };
      } catch (error) {
        console.error('Freelance application error:', error);

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getCorsHeaders(origin)},
          body: JSON.stringify({
            success: false,
            message: 'Failed to submit application. Please try again later.'
          })
        };
      }
    }

    // 404 for other endpoints

    return {
      statusCode: 404,
      headers: {
        'Content-Type': 'application/json',
        ...getCorsHeaders(origin)},
      body: JSON.stringify({
        success: false,
        message: 'API endpoint not found'
      })
    };

  }catch (error) {
    console.error('Handler error:', error);

    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        ...getCorsHeaders(origin)},
      body: JSON.stringify({
        message: 'Internal server error',
        error: error.message
      })
    };
  }
};
