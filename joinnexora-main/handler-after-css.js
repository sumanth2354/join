
    // Enrollment progress endpoint
    if (event.path.match(/^\/api\/enrollments\/[^\/]+\/progress$/) && event.httpMethod === 'PUT') {
      try {
        const courseId = event.path.split('/')[3];
        console.log('ðŸ” Enrollment Progress Debug - Course ID:', courseId);
        
        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
            console.log('ðŸ” Enrollment Progress Debug - Request body:', body);
          } catch (parseError) {
            console.error('ðŸ” Enrollment Progress Debug - JSON parse error:', parseError);
            body = {};
          }
        }
        
        const { lessonId, watchTime } = body;
        console.log('ðŸ” Enrollment Progress Debug - Lesson ID:', lessonId);
        console.log('ðŸ” Enrollment Progress Debug - Watch time:', watchTime);
        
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
        console.log('ðŸ” Enrollment Progress Debug - Auth header:', authHeader);
        
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.replace('Bearer ', '');
          console.log('ðŸ” Enrollment Progress Debug - Token:', token);
          if (token.startsWith('real-jwt-token-')) {
            userId = token.replace('real-jwt-token-', '');
            console.log('ðŸ” Enrollment Progress Debug - Extracted userId from real-jwt-token:', userId);
          } else if (token.startsWith('google-jwt-token-')) {
            userId = token.replace('google-jwt-token-', '');
            console.log('ðŸ” Enrollment Progress Debug - Extracted userId from google-jwt-token:', userId);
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
        console.log('ðŸ” Enrollment Progress Debug - Database connected');
        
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
          console.log('ðŸ” Enrollment Progress Debug - Generated progress ID:', progressId);
          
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
            console.log('ðŸ” Enrollment Progress Debug - Updated existing progress');
          } else {
            // Insert new progress
            await client.query(
              'INSERT INTO "EnrollmentProgress" ("id", "studentId", "courseId", "lessonId", "watchTime", "completedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NOW())',
              [progressId, userId, courseId, lessonId, watchTime || 0]
            );
            console.log('ðŸ” Enrollment Progress Debug - Inserted new progress');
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
          
          console.log('ðŸ” Enrollment Progress Debug - Total lessons:', totalLessons);
          console.log('ðŸ” Enrollment Progress Debug - Completed lessons:', completedLessons);
          
          // If all lessons are completed, mark course as completed
          if (totalLessons > 0 && completedLessons >= totalLessons) {
            await client.query(
              'UPDATE "Enrollments" SET "completedAt" = NOW(), "updatedAt" = NOW() WHERE "studentId" = $1 AND "courseId" = $2',
              [userId, courseId]
            );
            console.log('ðŸ” Enrollment Progress Debug - Course marked as completed');
          }
          
          await client.end();
          console.log('ðŸ” Enrollment Progress Debug - Database connection closed');
          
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
          console.error('ðŸ” Enrollment Progress Debug - Database error:', dbError);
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
        console.error('ðŸ” Enrollment Progress Debug - General error:', error);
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
        console.log('ðŸ” Payment Verify Debug - Endpoint called');
        console.log('ðŸ” Payment Verify Debug - Event body:', event.body);
        console.log('ðŸ” Payment Verify Debug - Is base64 encoded:', event.isBase64Encoded);
        
        let body = {};
        if (event.body) {
          try {
            let bodyString = event.body;
            if (event.isBase64Encoded) {
              bodyString = Buffer.from(event.body, 'base64').toString('utf8');
            }
            body = JSON.parse(bodyString);
            console.log('ðŸ” Payment Verify Debug - Parsed body:', body);
          } catch (parseError) {
            console.error('ðŸ” Payment Verify Debug - JSON parse error:', parseError);
            body = {};
          }
        }
        
        const { paymentId, orderId, signature, courseId } = body;
        console.log('ðŸ” Payment Verify Debug - Extracted data:', { paymentId, orderId, signature, courseId });

        if (!paymentId || !orderId || !signature || !courseId) {
          console.log('ðŸ” Payment Verify Debug - Missing required fields');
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
        console.log('ðŸ” Payment Verify Debug - RAZORPAY_KEY_SECRET available:', !!process.env.RAZORPAY_KEY_SECRET);
        
        const expectedSignature = crypto
          .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(orderId + '|' + paymentId)
          .digest('hex');
        
        console.log('ðŸ” Payment Verify Debug - Signature comparison:');
        console.log('ðŸ” Payment Verify Debug - Expected signature:', expectedSignature);
        console.log('ðŸ” Payment Verify Debug - Received signature:', signature);
        console.log('ðŸ” Payment Verify Debug - Signatures match:', expectedSignature === signature);

        if (expectedSignature === signature) {
          console.log('ðŸ” Payment Verify Debug - Signature verified, proceeding with enrollment');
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
          console.log('ðŸ” Payment Verify Debug - Database connected');

          try {
            // Extract user ID from token
            let userId = null;
            const authHeader = event.headers?.authorization || event.headers?.Authorization;
            console.log('ðŸ” Payment Verify Debug - Auth header:', authHeader);
            
            if (authHeader && authHeader.startsWith('Bearer ')) {
              const token = authHeader.replace('Bearer ', '');
              console.log('ðŸ” Payment Verify Debug - Token:', token);
              if (token.startsWith('real-jwt-token-')) {
                userId = token.replace('real-jwt-token-', '');
                console.log('ðŸ” Payment Verify Debug - Extracted userId from real-jwt-token:', userId);
              } else if (token.startsWith('google-jwt-token-')) {
                userId = token.replace('google-jwt-token-', '');
                console.log('ðŸ” Payment Verify Debug - Extracted userId from google-jwt-token:', userId);
              }
            }

            if (!userId) {
              console.log('ðŸ” Payment Verify Debug - No userId found');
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
            console.log('ðŸ” Payment Verify Debug - Checking existing enrollment');
            const existingEnrollment = await client.query(
              'SELECT * FROM "Enrollments" WHERE "studentId" = $1 AND "courseId" = $2',
              [userId, courseId]
            );
            console.log('ðŸ” Payment Verify Debug - Existing enrollment count:', existingEnrollment.rows.length);

            if (existingEnrollment.rows.length > 0) {
              console.log('ðŸ” Payment Verify Debug - User already enrolled');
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
            console.log('ðŸ” Payment Verify Debug - Getting course details');
            const courseResult = await client.query(
              'SELECT price FROM "Courses" WHERE id = $1',
              [courseId]
            );
            console.log('ðŸ” Payment Verify Debug - Course result:', courseResult.rows);
            
            const coursePrice = courseResult.rows.length > 0 ? courseResult.rows[0].price : 1100;
            console.log('ðŸ” Payment Verify Debug - Course price:', coursePrice);
            
            // Create enrollment
            console.log('ðŸ” Payment Verify Debug - Creating enrollment');
            const enrollmentId = uuidv4();
            console.log('ðŸ” Payment Verify Debug - Generated enrollment ID:', enrollmentId);
            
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
            console.log('ðŸ” Payment Verify Debug - Enrollment created successfully');

            await client.end();
            console.log('ðŸ” Payment Verify Debug - Database connection closed');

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
            console.error('ðŸ” Payment Verify Debug - Database error during enrollment:', dbError);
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
          console.log('ðŸ” Payment Verify Debug - Signature verification failed');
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
        console.error('ðŸ” Payment Verify Debug - General error:', error);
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
