
const express = require('express');
const { Quiz, QuizAttempt, Course, Certificate } = require('../models');
const auth = require('../middleware/auth');

const emailService = require('../services/emailService');

const router = express.Router();

// @route   POST /api/quizzes/:quizId/attempt
// @desc    Submit quiz attempt
// @access  Private
router.post('/:quizId/attempt', auth, async (req, res) => {
  try {
    const { answers, timeSpent } = req.body;
    const { quizId } = req.params;

    const quiz = await Quiz.findByPk(quizId, {
      include: [{ model: Course, as: 'course' }]
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Calculate score
    let correctAnswers = 0;
    const totalQuestions = quiz.questions.length;

    quiz.questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correctAnswers++;
      }
    });

    const score = (correctAnswers / totalQuestions) * 100;
    const passed = score >= quiz.passingScore;

    // Get attempt number
    const previousAttempts = await QuizAttempt.count({
      where: { studentId: req.user.id, quizId }
    });

    const attempt = await QuizAttempt.create({
      studentId: req.user.id,
      quizId,
      answers,
      score,
      passed,
      timeSpent,
      attemptNumber: previousAttempts + 1
    });

    // If passed and no certificate exists, send email notification to admin
    if (passed) {
      const existingCertificate = await Certificate.findOne({
        where: { studentId: req.user.id, courseId: quiz.course.id }
      });

      if (!existingCertificate) {
        // Create certificate record with pending status
        const certificateNumber = `CERT-${Date.now().toString().substring(0, 8).toUpperCase()}`;
        await Certificate.create({
          studentId: req.user.id,
          courseId: quiz.course.id,
          certificateNumber: certificateNumber,
          certificateUrl: 'PENDING_ADMIN_APPROVAL',
          issuedAt: new Date()
        });

        // Send email notification to admin
        const adminEmail = 'joinnexoralmsportal@gmail.com';
        const emailSubject = '🎓 New Certificate Request - JoinNexora LMS (Quiz Passed)';
        
        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <title>Certificate Request</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
              }
              .header {
                background: linear-gradient(135deg, #0a1d4e 0%, #1a2d5e 100%);
                color: white;
                padding: 30px;
                text-align: center;
                border-radius: 10px 10px 0 0;
              }
              .content {
                background: #f9f9f9;
                padding: 30px;
                border-radius: 0 0 10px 10px;
              }
              .info-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 15px;
                padding: 10px;
                background: white;
                border-radius: 5px;
                border-left: 4px solid #FFD700;
              }
              .label {
                font-weight: bold;
                color: #0a1d4e;
              }
              .value {
                color: #666;
              }
              .highlight {
                background: #FFD700;
                color: #0a1d4e;
                padding: 15px;
                border-radius: 5px;
                text-align: center;
                font-weight: bold;
                margin: 20px 0;
              }
              .footer {
                text-align: center;
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                color: #666;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>🎓 Certificate Request</h1>
              <p>JoinNexora Learning Management System</p>
            </div>
            
            <div class="content">
              <div class="highlight">
                A student has passed a quiz and requested a certificate!
              </div>
              
              <div class="info-row">
                <span class="label">Student Name:</span>
                <span class="value">${req.user.name}</span>
              </div>
              
              <div class="info-row">
                <span class="label">Student Email:</span>
                <span class="value">${req.user.email}</span>
              </div>
              
              <div class="info-row">
                <span class="label">Course Name:</span>
                <span class="value">${quiz.course.title}</span>
              </div>
              
              <div class="info-row">
                <span class="label">Quiz Score:</span>
                <span class="value">${score.toFixed(1)}%</span>
              </div>
              
              <div class="info-row">
                <span class="label">Completion Date:</span>
                <span class="value">${new Date().toLocaleDateString('en-GB')}</span>
              </div>
              
              <div class="info-row">
                <span class="label">Certificate ID:</span>
                <span class="value">${certificateNumber}</span>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #e8f4fd; border-radius: 5px; border-left: 4px solid #2196F3;">
                <h3>📧 Action Required:</h3>
                <p>Please create a beautiful certificate using Canva or your preferred design tool with the above details and send it to the student at: <strong>${req.user.email}</strong></p>
              </div>
              
              <div style="margin-top: 20px; padding: 15px; background: #fff3cd; border-radius: 5px; border-left: 4px solid #ffc107;">
                <h4>💡 Certificate Design Suggestions:</h4>
                <ul>
                  <li>Use the JoinNexora brand colors (#0a1d4e, #FFD700)</li>
                  <li>Include the student name prominently</li>
                  <li>Add the course title and completion date</li>
                  <li>Include the certificate ID: ${certificateNumber}</li>
                  <li>Add your signature and company logo</li>
                </ul>
              </div>
            </div>
            
            <div class="footer">
              <p>This is an automated notification from JoinNexora LMS</p>
              <p>Generated on ${new Date().toLocaleString('en-GB')}</p>
            </div>
          </body>
          </html>
        `;
        
        await emailService.sendEmail(adminEmail, emailSubject, emailHtml);
      }
    }

    res.json({
      success: true,
      data: {
        attempt,
        passed,
        score,
        correctAnswers,
        totalQuestions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/quizzes/course/:courseId
// @desc    Get course quiz
// @access  Private
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const quiz = await Quiz.findOne({
      where: { courseId: req.params.courseId, isActive: true }
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'No quiz found for this course'
      });
    }

    // Remove correct answers from questions for students
    const sanitizedQuestions = quiz.questions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options,
      type: q.type
    }));

    res.json({
      success: true,
      data: {
        ...quiz.toJSON(),
        questions: sanitizedQuestions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
