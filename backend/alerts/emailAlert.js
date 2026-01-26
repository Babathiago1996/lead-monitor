// alerts/email.js
// Email integration using Nodemailer + Gmail SMTP
// Sends new opportunity alerts via email

const nodemailer = require('nodemailer');
require('dotenv').config();

// Environment variables
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS; // Gmail App Password
const EMAIL_TO   = process.env.EMAIL_TO;

// Transporter singleton
let transporter = null;

/**
 * Check if email is properly configured
 */
const isEmailConfigured = () => {
  return !!(EMAIL_USER && EMAIL_PASS && EMAIL_TO);
};

/**
 * Initialize Nodemailer transporter (singleton)
 */
const initializeTransporter = () => {
  if (transporter) return transporter; // Already initialized
  if (!isEmailConfigured()) {
    console.warn('⚠️ Email not configured. Skipping email alerts.');
    return null;
  }

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100
  });

  console.log('✅ Email transporter initialized');
  return transporter;
};

/**
 * Send email alert for a lead
 * @param {Object} lead
 */
const sendEmailAlert = async (lead) => {
  if (!isEmailConfigured()) {
    return { success: false, error: 'Email not configured' };
  }

  const tr = initializeTransporter();
  if (!tr) return { success: false, error: 'Transporter failed to initialize' };

  const mailOptions = {
    from: `"Lead Monitor" <${EMAIL_USER}>`,
    to: EMAIL_TO,
    subject: `🎯 New Opportunity: ${lead.title.substring(0, 60)}${lead.title.length > 60 ? '...' : ''}`,
    text: formatEmailText(lead),
    html: formatEmailHtml(lead),
    priority: 'high'
  };

  try {
    const info = await tr.sendMail(mailOptions);
    console.log(`✅ Email alert sent: ${lead.title.substring(0, 50)}...`);
    console.log(`   Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email alert error:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Test email configuration by sending a test email
 */
const testEmailConfig = async () => {
  if (!isEmailConfigured()) {
    return { success: false, error: 'Email not configured' };
  }

  const tr = initializeTransporter();
  if (!tr) return { success: false, error: 'Transporter failed to initialize' };

  const testMessage = {
    from: `"Lead Monitor" <${EMAIL_USER}>`,
    to: EMAIL_TO,
    subject: '✅ Lead Monitor Test Email',
    text: 'If you received this email, your SMTP is working perfectly!',
    html: `<p>If you received this email, your SMTP is working perfectly!</p>`
  };

  try {
    const info = await tr.sendMail(testMessage);
    console.log('✅ Test email sent successfully');
    console.log(`   Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Test email failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Verify SMTP connection without sending email
 */
const verifyEmailConnection = async () => {
  const tr = initializeTransporter();
  if (!tr) return { success: false, error: 'Transporter failed to initialize' };

  try {
    await tr.verify();
    console.log('✅ SMTP connection verified');
    return { success: true };
  } catch (error) {
    console.error('❌ SMTP verification failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Helper: Format plain text email
 */
const formatEmailText = (lead) => {
  let text = `🎯 NEW INCOME OPPORTUNITY\n\n`;
  text += `${lead.title}\n📍 Source: ${lead.source}\n💼 Matched Skill: ${lead.keywordMatched}\n⏰ Posted: ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })}\n\n`;
  if (lead.description) text += `Description:\n${lead.description.substring(0, 300)}${lead.description.length > 300 ? '...' : ''}\n\n`;
  text += `Apply here: ${lead.url}\n\n---\nThis is an automated alert from Lead Monitor.`;
  return text;
};

/**
 * Helper: Format HTML email
 */
const formatEmailHtml = (lead) => {
  return `
    <div style="font-family: Arial, sans-serif; padding:20px; max-width:600px; margin:auto; background:#f5f5f5;">
      <h2>🎯 New Opportunity</h2>
      <p><strong>Title:</strong> ${lead.title}</p>
      <p><strong>Source:</strong> ${lead.source}</p>
      <p><strong>Matched Skill:</strong> ${lead.keywordMatched}</p>
      ${lead.description ? `<p><strong>Description:</strong><br>${lead.description.substring(0, 300)}${lead.description.length > 300 ? '...' : ''}</p>` : ''}
      <p><a href="${lead.url}" style="display:inline-block; padding:10px 20px; background:#667eea; color:#fff; text-decoration:none; border-radius:5px;">Apply Now</a></p>
      <p style="font-size:12px; color:#888;">This is an automated alert from Lead Monitor.</p>
    </div>
  `;
};

module.exports = {
  sendEmailAlert,
  testEmailConfig,
  verifyEmailConnection,
  isEmailConfigured
};
