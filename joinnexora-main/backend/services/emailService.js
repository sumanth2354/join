const SibApiV3Sdk = require('sib-api-v3-sdk');
require('dotenv').config();

const defaultClient = SibApiV3Sdk.ApiClient.instance;
const apiKey = defaultClient.authentications['api-key'];
apiKey.apiKey = process.env.BREVO_API_KEY;

const sendEmail = async (toEmail, subject, htmlContent) => {
  const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();
  const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

  sendSmtpEmail.subject = subject;
  sendSmtpEmail.htmlContent = htmlContent;
  sendSmtpEmail.sender = { name: 'Join Nexora', email: 'joinnexoralmsportal@gmail.com' }; // Use a verified sender
  sendSmtpEmail.to = [{ email: toEmail }];

  try {
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};

const sendContactNotification = async (contactData) => {
  const { name, email, subject, message } = contactData;
  
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
      <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        <h2 style="color: #2563eb; margin-bottom: 20px; text-align: center;">New Contact Message</h2>
        
        <div style="background-color: #f1f5f9; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h3 style="color: #1e293b; margin-top: 0;">Message Details:</h3>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Message:</strong></p>
          <div style="background-color: #ffffff; padding: 15px; border-radius: 5px; border-left: 4px solid #2563eb;">
            ${message.replace(/\n/g, '<br>')}
          </div>
        </div>
        
        <div style="text-align: center; color: #64748b; font-size: 14px;">
          <p>This message was sent from the Join Nexora contact form.</p>
        </div>
      </div>
    </div>
  `;
  
  return await sendEmail('joinnexoralmsportal@gmail.com', `New Contact Message: ${subject}`, htmlContent);
};

const sendFreelanceApplication = async (applicationData) => {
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
  } = applicationData;
  
  const htmlContent = `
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
          <h2 style="color: #1e293b; margin-top: 0; display: flex; align-items: center;">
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
  
  return await sendEmail('joinnexoralmsportal@gmail.com', `New Freelance Application: ${fullName}`, htmlContent);
};

module.exports = { 
  sendEmail, 
  sendContactNotification, 
  sendFreelanceApplication 
};
