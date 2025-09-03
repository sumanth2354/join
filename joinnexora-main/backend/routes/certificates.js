const express = require('express');
const { Enrollment, Course, Certificate, User } = require('../models');
const auth = require('../middleware/auth');
const emailService = require('../services/emailService');

const router = express.Router();

// @route   POST /api/certificates/request
// @desc    Send email notification to admin for certificate request
// @access  Private
router.post('/request', auth, async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) {
      return res.status(400).json({ success: false, message: 'courseId is required' });
    }
    
    const userId = req.user.id;
    const enrollment = await Enrollment.findOne({
      where: { studentId: userId, courseId },
      include: [{ model: Course, as: 'course' }]
    });
    
    if (!enrollment) {
      return res.status(404).json({ success: false, message: 'Enrollment not found' });
    }
    
    // Check if all lessons are completed
    const course = enrollment.course;
    const sections = await course.getSections({ include: ['lessons'] });
    const allLessons = sections.flatMap(s => s.lessons);
    const completedLessonIds = (enrollment.progress || []).map(p => p.lessonId);
    const allCompleted = allLessons.length > 0 && allLessons.every(l => completedLessonIds.includes(l.id));
    
    if (!allCompleted) {
      return res.status(400).json({ success: false, message: 'All lessons must be completed to request certificate.' });
    }
    
    // Check if certificate request already exists
    let certificate = await Certificate.findOne({ where: { studentId: userId, courseId } });
    if (certificate) {
      return res.json({ 
        success: true, 
        message: 'Certificate request already submitted. You will receive your certificate via email soon.',
        certificateNumber: certificate.certificateNumber 
      });
    }
    
    // Get user details
    const user = await User.findByPk(userId);
    
    // Create certificate record with pending status
    const certificateNumber = `CERT-${Date.now().toString().substring(0, 8).toUpperCase()}`;
    certificate = await Certificate.create({
      studentId: userId,
      courseId: courseId,
      certificateNumber: certificateNumber,
      certificateUrl: 'PENDING_ADMIN_APPROVAL',
      issuedAt: new Date()
    });
    
    // Send email notification to admin
    const adminEmail = 'joinnexoralmsportal@gmail.com';
    const emailSubject = '🎓 New Certificate Request - JoinNexora LMS';
    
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
            A student has completed a course and requested a certificate!
          </div>
          
          <div class="info-row">
            <span class="label">Student Name:</span>
            <span class="value">${user.name}</span>
          </div>
          
          <div class="info-row">
            <span class="label">Student Email:</span>
            <span class="value">${user.email}</span>
          </div>
          
          <div class="info-row">
            <span class="label">Course Name:</span>
            <span class="value">${course.title}</span>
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
            <p>Please create a beautiful certificate using Canva or your preferred design tool with the above details and send it to the student at: <strong>${user.email}</strong></p>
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
    
    return res.json({ 
      success: true, 
      message: 'Certificate request sent to admin successfully! You will receive your certificate via email soon.',
      certificateNumber: certificateNumber 
    });
    
  } catch (error) {
    console.error('Certificate request error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router; 