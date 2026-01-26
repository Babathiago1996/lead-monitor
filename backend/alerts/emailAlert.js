// Email integration using Nodemailer + Gmail SMTP
// Sends new opportunity alerts via email
// Free tier: 500 emails/day with Gmail

const nodemailer = require('nodemailer');

// Email configuration from environment
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS; // Gmail App Password
const EMAIL_TO = process.env.EMAIL_TO; // Recipient email

// Transporter instance (reused across requests)
let transporter = null;

/**
 * Check if email is configured
 * 
 * @returns {Boolean} - true if configured
 */
const isEmailConfigured = () => {
  return !!(EMAIL_USER && EMAIL_PASS && EMAIL_TO);
};

/**
 * Initialize email transporter
 * Creates nodemailer transporter with Gmail SMTP
 */
const initializeEmailTransporter = () => {
  if (!isEmailConfigured()) {
    console.log('⚠️  Email not configured - alerts disabled');
    return;
  }

  try {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS // This should be an App Password, not regular password
      },
      // Connection pooling for better performance
      pool: true,
      maxConnections: 5,
      maxMessages: 100
    });

    console.log('✅ Email transporter initialized');
  } catch (error) {
    console.error('❌ Email transporter initialization error:', error.message);
  }
};

/**
 * Format lead data into HTML email
 * Professional design optimized for mobile and desktop
 * 
 * @param {Object} lead - Lead object from database
 * @returns {String} - HTML email content
 */
const formatEmailHtml = (lead) => {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .container {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 30px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      border-radius: 8px 8px 0 0;
      margin: -30px -30px 20px -30px;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
    }
    .opportunity-title {
      font-size: 20px;
      font-weight: bold;
      color: #2d3748;
      margin: 20px 0;
    }
    .info-row {
      display: flex;
      padding: 12px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .info-label {
      font-weight: 600;
      color: #4a5568;
      min-width: 120px;
    }
    .info-value {
      color: #2d3748;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 14px 32px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      margin: 20px 0;
      text-align: center;
    }
    .footer {
      text-align: center;
      color: #718096;
      font-size: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
    }
    @media only screen and (max-width: 600px) {
      body { padding: 10px; }
      .container { padding: 20px; }
      .header { margin: -20px -20px 20px -20px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 New Income Opportunity</h1>
    </div>
    
    <div class="opportunity-title">
      ${lead.title}
    </div>
    
    <div class="info-row">
      <div class="info-label">📍 Source:</div>
      <div class="info-value">${lead.source}</div>
    </div>
    
    <div class="info-row">
      <div class="info-label">💼 Matched Skill:</div>
      <div class="info-value">${lead.keywordMatched}</div>
    </div>
    
    <div class="info-row">
      <div class="info-label">⏰ Posted:</div>
      <div class="info-value">${new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })}</div>
    </div>
    
    ${lead.description ? `
    <div style="margin: 20px 0; padding: 15px; background-color: #f7fafc; border-radius: 6px;">
      <strong>Description:</strong><br>
      ${lead.description.substring(0, 300)}${lead.description.length > 300 ? '...' : ''}
    </div>
    ` : ''}
    
    <center>
      <a href="${lead.url}" class="cta-button">
        🚀 Apply Now
      </a>
    </center>
    
    <div class="footer">
      This is an automated alert from your Job Alert System.<br>
      Act fast - opportunities fill quickly!
    </div>
  </div>
</body>
</html>
  `;

  return html;
};

/**
 * Format plain text version of email
 * Fallback for email clients that don't support HTML
 * 
 * @param {Object} lead - Lead object
 * @returns {String} - Plain text content
 */
const formatEmailText = (lead) => {
  let text = `🎯 NEW INCOME OPPORTUNITY\n\n`;
  text += `${lead.title}\n\n`;
  text += `📍 Source: ${lead.source}\n`;
  text += `💼 Matched Skill: ${lead.keywordMatched}\n`;
  text += `⏰ Posted: ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })}\n\n`;
  
  if (lead.description) {
    text += `Description:\n${lead.description.substring(0, 300)}${lead.description.length > 300 ? '...' : ''}\n\n`;
  }
  
  text += `🔗 Apply now: ${lead.url}\n\n`;
  text += `---\n`;
  text += `This is an automated alert from your Job Alert System.\n`;
  text += `Act fast - opportunities fill quickly!`;

  return text;
};

/**
 * Send alert via email
 * Uses nodemailer with Gmail SMTP
 * 
 * @param {Object} lead - Lead object
 * @returns {Object} - { success: Boolean, error: String }
 */
const sendEmailAlert = async (lead) => {
  // Check configuration
  if (!isEmailConfigured()) {
    console.log('⚠️  Email not configured - skipping alert');
    return {
      success: false,
      error: 'Email not configured'
    };
  }

  // Initialize transporter if not already done
  if (!transporter) {
    initializeEmailTransporter();
  }

  if (!transporter) {
    return {
      success: false,
      error: 'Failed to initialize email transporter'
    };
  }

  try {
    const mailOptions = {
      from: {
        name: 'Job Alert System',
        address: EMAIL_USER
      },
      to: EMAIL_TO,
      subject: `🎯 New Opportunity: ${lead.title.substring(0, 60)}${lead.title.length > 60 ? '...' : ''}`,
      text: formatEmailText(lead),
      html: formatEmailHtml(lead),
      // High priority for job alerts
      priority: 'high'
    };

    const info = await transporter.sendMail(mailOptions);

    console.log(`✅ Email alert sent: ${lead.title.substring(0, 50)}...`);
    console.log(`   Message ID: ${info.messageId}`);

    return {
      success: true,
      error: null,
      messageId: info.messageId
    };

  } catch (error) {
    console.error('❌ Email alert error:', error.message);
    
    // Specific error handling
    if (error.code === 'EAUTH') {
      console.error('   Authentication failed - check EMAIL_USER and EMAIL_PASS');
    } else if (error.code === 'ESOCKET') {
      console.error('   Network error - check internet connection');
    }

    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Test email configuration
 * Sends a test email to verify setup
 * 
 * @returns {Object} - { success: Boolean, error: String }
 */
const testEmailConfig = async () => {
  if (!isEmailConfigured()) {
    return {
      success: false,
      error: 'Email not configured. Set EMAIL_USER, EMAIL_PASS, and EMAIL_TO in .env'
    };
  }

  if (!transporter) {
    initializeEmailTransporter();
  }

  try {
    const testMessage = {
      from: {
        name: 'Job Alert System',
        address: EMAIL_USER
      },
      to: EMAIL_TO,
      subject: '✅ Email Alert System Test',
      text: `Your email alert system is configured correctly!\n\nYou will receive new income opportunities at this address.\n\nTest Time: ${new Date().toISOString()}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>✅ Email Alert System Test</h2>
          <p>Your email alert system is configured correctly!</p>
          <p>You will receive new income opportunities at this address.</p>
          <p><small>Test Time: ${new Date().toISOString()}</small></p>
        </div>
      `
    };

    const info = await transporter.sendMail(testMessage);

    console.log('✅ Email test message sent successfully');
    console.log(`   Message ID: ${info.messageId}`);

    return {
      success: true,
      error: null,
      messageId: info.messageId
    };

  } catch (error) {
    console.error('❌ Email test error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Verify transporter connection
 * Tests SMTP connection without sending email
 * 
 * @returns {Object} - { success: Boolean, error: String }
 */
const verifyEmailConnection = async () => {
  if (!transporter) {
    initializeEmailTransporter();
  }

  if (!transporter) {
    return {
      success: false,
      error: 'Transporter not initialized'
    };
  }

  try {
    await transporter.verify();
    console.log('✅ Email server connection verified');
    return {
      success: true,
      error: null
    };
  } catch (error) {
    console.error('❌ Email connection verification failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  sendEmailAlert,
  testEmailConfig,
  verifyEmailConnection,
  isEmailConfigured,
  initializeEmailTransporter
};