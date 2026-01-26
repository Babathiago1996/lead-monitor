// // server/email.js
// const nodemailer = require('nodemailer');

// // Email SMTP Configuration
// // For Gmail: Use App Password (https://myaccount.google.com/apppasswords)
// // Steps: Enable 2FA -> Generate App Password -> Use that instead of regular password

// // SMTP Host (e.g., smtp.gmail.com for Gmail)
// const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.gmail.com';

// // SMTP Port (465 for SSL, 587 for TLS)
// const EMAIL_PORT = process.env.EMAIL_PORT || 587;

// // Your email address (sender)
// const EMAIL_USER = process.env.EMAIL_USER;

// // Your email password or App Password (for Gmail)
// const EMAIL_PASS = process.env.EMAIL_PASS;

// // Email to send alerts to (can be same as EMAIL_USER)
// const EMAIL_FROM = process.env.EMAIL_FROM || EMAIL_USER;
// const EMAIL_TO = process.env.EMAIL_TO || EMAIL_USER;

// let transporter = null;

// // Initialize email transporter
// function getTransporter() {
//   if (!transporter && EMAIL_USER && EMAIL_PASS) {
//     transporter = nodemailer.createTransport({
//       host: EMAIL_HOST,
//       port: EMAIL_PORT,
//       secure: EMAIL_PORT == 465, // true for 465, false for other ports
//       auth: {
//         user: EMAIL_USER,
//         pass: EMAIL_PASS,
//       },
//     });
//   }
//   return transporter;
// }

// // Function to send email alert
// async function sendEmailAlert(lead) {
//   const emailTransporter = getTransporter();
  
//   if (!emailTransporter) {
//     throw new Error('Email credentials not configured');
//   }

//   // Email subject
//   const subject = `🚨 New Lead Found - ${lead.source.toUpperCase()}`;

//   // Email HTML body
//   const html = `
//     <!DOCTYPE html>
//     <html>
//     <head>
//       <style>
//         body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
//         .container { max-width: 600px; margin: 0 auto; padding: 20px; }
//         .header { background: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 5px; }
//         .content { background: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 5px; }
//         .field { margin: 10px 0; }
//         .label { font-weight: bold; color: #555; }
//         .value { color: #000; }
//         .link { display: inline-block; margin-top: 15px; padding: 10px 20px; background: #2196F3; color: white; text-decoration: none; border-radius: 5px; }
//         .footer { margin-top: 20px; text-align: center; color: #999; font-size: 12px; }
//       </style>
//     </head>
//     <body>
//       <div class="container">
//         <div class="header">
//           <h1>🚨 New Lead Found!</h1>
//         </div>
        
//         <div class="content">
//           <div class="field">
//             <span class="label">📝 Title:</span><br>
//             <span class="value">${lead.title}</span>
//           </div>
          
//           <div class="field">
//             <span class="label">🌐 Source:</span>
//             <span class="value">${lead.source.toUpperCase()}</span>
//           </div>
          
//           <div class="field">
//             <span class="label">👤 Author:</span>
//             <span class="value">${lead.author}</span>
//           </div>
          
//           <div class="field">
//             <span class="label">🔑 Keyword Matched:</span>
//             <span class="value">${lead.keywordMatched}</span>
//           </div>
          
//           <div class="field">
//             <span class="label">⏰ Found At:</span>
//             <span class="value">${new Date(lead.createdAt).toLocaleString()}</span>
//           </div>
          
//           <a href="${lead.url}" class="link" target="_blank">🔗 View Lead</a>
//         </div>
        
//         <div class="footer">
//           Lead Monitor System | Automated Alert
//         </div>
//       </div>
//     </body>
//     </html>
//   `;

//   // Plain text version (fallback)
//   const text = `
// NEW LEAD FOUND!

// Title: ${lead.title}
// Source: ${lead.source.toUpperCase()}
// Author: ${lead.author}
// Keyword: ${lead.keywordMatched}
// Link: ${lead.url}
// Found at: ${new Date(lead.createdAt).toLocaleString()}
//   `.trim();

//   try {
//     await emailTransporter.sendMail({
//       from: `"Lead Monitor" <${EMAIL_FROM}>`,
//       to: EMAIL_TO,
//       subject: subject,
//       text: text,
//       html: html,
//     });
//   } catch (error) {
//     throw new Error(`Email error: ${error.message}`);
//   }
// }

// module.exports = { sendEmailAlert };