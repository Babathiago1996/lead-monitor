import nodemailer from 'nodemailer';

/**
 * Email Alert System
 * 
 * Sends email notifications when new leads are found
 * 
 * SETUP (Gmail):
 * 1. Go to https://myaccount.google.com/apppasswords
 * 2. Sign in to your Google account
 * 3. Create a new app password for "Mail"
 * 4. Copy the 16-character password
 * 5. Add to .env:
 *    EMAIL_USER=your_email@gmail.com
 *    EMAIL_PASS=your_app_password (16 characters, no spaces)
 *    EMAIL_TO=recipient@example.com
 */

let transporter = null;

/**
 * Initialize email transporter
 */
function initTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️ Email alerts: Missing EMAIL_USER or EMAIL_PASS - alerts disabled');
    return null;
  }
  
  try {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false, // Use TLS
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
    
    console.log('✅ Email transporter initialized');
    return transporter;
    
  } catch (error) {
    console.error('❌ Email initialization failed:', error.message);
    return null;
  }
}

/**
 * Send a lead alert via email
 * @param {Object} lead - Lead object
 * @returns {Promise<boolean>} - Success status
 */
export async function sendEmailAlert(lead) {
  const transport = transporter || initTransporter();
  
  if (!transport) {
    return false;
  }
  
  try {
    // Create HTML email
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
          .lead-info { margin: 15px 0; }
          .label { font-weight: bold; color: #4F46E5; }
          .button { display: inline-block; background: #4F46E5; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 6px; margin-top: 15px; }
          .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">🚨 New Lead Found!</h1>
          </div>
          <div class="content">
            <div class="lead-info">
              <p class="label">Title:</p>
              <p>${lead.title}</p>
            </div>
            <div class="lead-info">
              <p class="label">Platform:</p>
              <p>${lead.source.toUpperCase()}</p>
            </div>
            <div class="lead-info">
              <p class="label">Author:</p>
              <p>${lead.author}</p>
            </div>
            <div class="lead-info">
              <p class="label">Keyword Matched:</p>
              <p>${lead.keywordMatched}</p>
            </div>
            <div class="lead-info">
              <p class="label">Date:</p>
              <p>${new Date(lead.createdAt).toLocaleString()}</p>
            </div>
            <a href="${lead.url}" class="button">View Lead →</a>
          </div>
          <div class="footer">
            <p>Lead Monitor Alert System</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    // Send email
    await transport.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: process.env.EMAIL_TO || process.env.EMAIL_USER,
      subject: `New Lead Found – ${lead.source.toUpperCase()}`,
      html: htmlContent,
      text: `New Lead Found!

Title: ${lead.title}
Platform: ${lead.source.toUpperCase()}
Author: ${lead.author}
Keyword: ${lead.keywordMatched}
Link: ${lead.url}
Date: ${new Date(lead.createdAt).toLocaleString()}`
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to send email alert:', error.message);
    return false;
  }
}

/**
 * Send batch email alert (when multiple leads found)
 * @param {Array} leads - Array of lead objects
 * @returns {Promise<boolean>} - Success status
 */
export async function sendBatchEmailAlert(leads) {
  const transport = transporter || initTransporter();
  
  if (!transport || leads.length === 0) {
    return false;
  }
  
  try {
    // Create HTML for batch alert
    let leadsHtml = '';
    leads.forEach((lead, index) => {
      leadsHtml += `
        <div style="margin: 15px 0; padding: 15px; background: white; border-radius: 6px;">
          <h3 style="margin: 0 0 10px 0;">${index + 1}. ${lead.source.toUpperCase()}</h3>
          <p style="margin: 5px 0;"><strong>Title:</strong> ${lead.title.substring(0, 100)}...</p>
          <p style="margin: 5px 0;"><strong>Author:</strong> ${lead.author}</p>
          <p style="margin: 5px 0;"><strong>Keyword:</strong> ${lead.keywordMatched}</p>
          <a href="${lead.url}" style="color: #4F46E5;">View Lead →</a>
        </div>
      `;
    });
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
          .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">🚨 ${leads.length} New Leads Found!</h1>
          </div>
          <div class="content">
            ${leadsHtml}
          </div>
        </div>
      </body>
      </html>
    `;
    
    await transport.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: process.env.EMAIL_TO || process.env.EMAIL_USER,
      subject: `${leads.length} New Leads Found`,
      html: htmlContent
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to send batch email alert:', error.message);
    return false;
  }
}