//Test email configuration
// Run: node scripts/testEmail.js
// Sends a test email to verify Gmail SMTP setup

require('dotenv').config();
const { testEmailConfig, verifyEmailConnection } = require('../alerts/email');

/**
 * Test email configuration
 */
const testEmail = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('EMAIL CONFIGURATION TEST');
  console.log('='.repeat(80) + '\n');

  // Check if configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.EMAIL_TO) {
    console.error('❌ Email not configured');
    console.log('\nPlease set the following in your .env file:');
    console.log('  EMAIL_USER=your-email@gmail.com');
    console.log('  EMAIL_PASS=your-app-password');
    console.log('  EMAIL_TO=recipient@email.com');
    console.log('\nHow to get Gmail App Password:');
    console.log('  1. Go to https://myaccount.google.com/security');
    console.log('  2. Enable 2-Factor Authentication');
    console.log('  3. Go to https://myaccount.google.com/apppasswords');
    console.log('  4. Create an app password for "Mail"');
    console.log('  5. Copy the 16-character password (no spaces)');
    console.log('  6. Use this as EMAIL_PASS in .env\n');
    process.exit(1);
  }

  try {
    // Verify SMTP connection
    console.log('📡 Verifying SMTP connection...');
    const connectionResult = await verifyEmailConnection();

    if (connectionResult.success) {
      console.log('✅ SMTP connection verified');
      console.log('   Server: Gmail SMTP (smtp.gmail.com:587)');
      console.log(`   User: ${process.env.EMAIL_USER}`);
    } else {
      console.error('❌ SMTP connection failed:', connectionResult.error);
      console.log('\nCommon issues:');
      console.log('  - Check EMAIL_USER is a valid Gmail address');
      console.log('  - Check EMAIL_PASS is an App Password (not regular password)');
      console.log('  - Ensure 2FA is enabled on Gmail account');
      console.log('  - Check internet connection\n');
      process.exit(1);
    }

    // Send test email
    console.log('\n📤 Sending test email...');
    console.log(`   From: ${process.env.EMAIL_USER}`);
    console.log(`   To: ${process.env.EMAIL_TO}`);

    const result = await testEmailConfig();

    if (result.success) {
      console.log('\n' + '='.repeat(80));
      console.log('✅ TEST SUCCESSFUL');
      console.log('='.repeat(80));
      console.log(`\nMessage ID: ${result.messageId}`);
      console.log(`\nCheck ${process.env.EMAIL_TO} for the test email.`);
      console.log('If you received it, your email alerts are working correctly!');
      console.log('\nNote: Check spam folder if you don\'t see it in inbox.\n');
    } else {
      console.log('\n' + '='.repeat(80));
      console.log('❌ TEST FAILED');
      console.log('='.repeat(80));
      console.error('\nError:', result.error);
      console.log('\nTroubleshooting:');
      console.log('  1. Verify EMAIL_USER is correct Gmail address');
      console.log('  2. Verify EMAIL_PASS is App Password (16 chars, no spaces)');
      console.log('  3. Verify EMAIL_TO is a valid email address');
      console.log('  4. Check 2FA is enabled on Gmail account');
      console.log('  5. Regenerate App Password if issues persist');
      console.log('  6. Check Gmail "Less secure app access" settings');
      console.log('  7. Check internet connection\n');
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
};

// Run test
testEmail();