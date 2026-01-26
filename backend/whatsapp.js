// // server/whatsapp.js
// const twilio = require('twilio');

// // Twilio Account SID - GET THIS FROM https://console.twilio.com
// // Steps: Sign up -> Get Account SID and Auth Token -> Copy to .env
// const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;

// // Twilio Auth Token - Found on same page as Account SID
// const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;

// // Twilio WhatsApp number (format: whatsapp:+14155238886 for sandbox)
// // OR your purchased Twilio WhatsApp number
// const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM;

// // Your personal WhatsApp number (format: whatsapp:+1234567890)
// // IMPORTANT: Must include country code and 'whatsapp:' prefix
// const WHATSAPP_TO = process.env.WHATSAPP_TO_NUMBER;

// let twilioClient = null;

// // Initialize Twilio client
// function getTwilioClient() {
//   if (!twilioClient && ACCOUNT_SID && AUTH_TOKEN) {
//     twilioClient = twilio(ACCOUNT_SID, AUTH_TOKEN);
//   }
//   return twilioClient;
// }

// // Function to send WhatsApp alert
// async function sendWhatsAppAlert(lead) {
//   const client = getTwilioClient();
  
//   if (!client) {
//     throw new Error('Twilio credentials not configured');
//   }

//   if (!TWILIO_WHATSAPP_FROM || !WHATSAPP_TO) {
//     throw new Error('WhatsApp numbers not configured');
//   }

//   // Format the alert message
//   const message = `
// 🚨 NEW LEAD FOUND!

// 📝 Title: ${lead.title}

// 🌐 Source: ${lead.source.toUpperCase()}
// 👤 Author: ${lead.author}
// 🔑 Keyword: ${lead.keywordMatched}
// 🔗 Link: ${lead.url}

// ⏰ Found at: ${new Date(lead.createdAt).toLocaleString()}
//   `.trim();

//   try {
//     await client.messages.create({
//       body: message,
//       from: TWILIO_WHATSAPP_FROM,
//       to: WHATSAPP_TO,
//     });
//   } catch (error) {
//     throw new Error(`Twilio error: ${error.message}`);
//   }
// }

// module.exports = { sendWhatsAppAlert };