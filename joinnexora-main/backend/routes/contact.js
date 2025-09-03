const express = require('express');
const ContactMessage = require('../models/ContactMessage');
const emailService = require('../services/emailService');

const router = express.Router();

// @route   POST /api/contact
// @desc    Send contact message
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required' 
      });
    }

    // Save to database
    const contactMessage = await ContactMessage.create({
      name,
      email,
      subject,
      message
    });

    // Send email notification
    await emailService.sendContactNotification({
      name,
      email,
      subject,
      message
    });

    res.json({ 
      success: true, 
      message: 'Message sent successfully! We will get back to you soon.',
      data: contactMessage
    });

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send message. Please try again later.' 
    });
  }
});

// @route   POST /api/contact/freelance
// @desc    Send freelance application
// @access  Public
router.post('/freelance', async (req, res) => {
  try {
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
    } = req.body;

    // Validate required fields
            if (!fullName || !email || !whatsappNumber || !location || !skills || !portfolioLink || !experience || !availability || !certificateLink || !whySelect) {
      return res.status(400).json({ 
        success: false, 
        message: 'Required fields are missing' 
      });
    }

    // Send email to admin
    await emailService.sendFreelanceApplication({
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
    });

    res.json({ 
      success: true, 
      message: 'Freelance application submitted successfully! We will review and get back to you soon.'
    });

  } catch (error) {
    console.error('Freelance application error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to submit application. Please try again later.' 
    });
  }
});

module.exports = router; 