require("dotenv").config();
const nodemailer = require("nodemailer");

// 1️⃣ Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT), // 587
  secure: false, // false for port 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// 2️⃣ Verify connection
transporter.verify(function (error, success) {
  if (error) {
    console.log("❌ SMTP connection error:", error);
  } else {
    console.log("✅ SMTP is ready to send messages");
  }
});

// 3️⃣ Optional: Send a test email
const testMail = {
  from: process.env.EMAIL_FROM,
  to: process.env.EMAIL_TO,
  subject: "Lead Monitor Email Test",
  text: "If you receive this email, your SMTP is working!",
};

transporter.sendMail(testMail, (err, info) => {
  if (err) {
    console.log("❌ Test email error:", err);
  } else {
    console.log("✅ Test email sent:", info.response);
  }
});
