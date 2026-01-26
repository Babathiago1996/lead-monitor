// Test WhatsApp configuration
// Run: node scripts/testWhatsApp.js
// Initializes WhatsApp connection and sends test message

require('dotenv').config();
const { initializeWhatsApp, testWhatsAppConfig, getWhatsAppStatus } = require('../alerts/whatsapp');

/**
 * Test WhatsApp configuration
 */
const testWhatsApp = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('WHATSAPP CONFIGURATION TEST');
  console.log('='.repeat(80) + '\n');

  // Check if configured
  if (!process.env.WHATSAPP_RECIPIENT) {
    console.error('❌ WhatsApp not configured');
    console.log('\nPlease set the following in your .env file:');
    console.log('  WHATSAPP_RECIPIENT=countrycode+number@s.whatsapp.net');
    console.log('\nExamples:');
    console.log('  Nigeria: WHATSAPP_RECIPIENT=2348012345678@s.whatsapp.net');
    console.log('  US: WHATSAPP_RECIPIENT=12025551234@s.whatsapp.net');
    console.log('  UK: WHATSAPP_RECIPIENT=447911123456@s.whatsapp.net');
    console.log('\nFormat: [country code][number]@s.whatsapp.net (no + or spaces)\n');
    process.exit(1);
  }

  console.log('📱 WhatsApp Recipient:', process.env.WHATSAPP_RECIPIENT);
  console.log('\n⏳ Initializing WhatsApp connection...');
  console.log('This may take 30-60 seconds on first run.\n');

  try {
    // Initialize WhatsApp
    await initializeWhatsApp();

    console.log('\n⏳ Waiting for connection to establish...');
    console.log('If you see a QR code above, scan it with WhatsApp on your phone:');
    console.log('  1. Open WhatsApp on your phone');
    console.log('  2. Tap Menu (⋮) > Linked Devices');
    console.log('  3. Tap "Link a Device"');
    console.log('  4. Scan the QR code displayed above');
    console.log('\nIf already connected, this will use saved session.\n');

    // Wait for connection (up to 60 seconds)
    let attempts = 0;
    const maxAttempts = 60;
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const status = getWhatsAppStatus();
      
      if (status.connected) {
        console.log('✅ WhatsApp connected successfully!\n');
        break;
      }
      
      attempts++;
      
      // Show progress every 10 seconds
      if (attempts % 10 === 0) {
        console.log(`⏳ Still waiting... (${attempts}s elapsed)`);
      }
    }

    // Check final status
    const finalStatus = getWhatsAppStatus();

    if (!finalStatus.connected) {
      console.error('\n❌ Connection timeout');
      console.log('\nTroubleshooting:');
      console.log('  1. Make sure you scanned the QR code');
      console.log('  2. Check your phone has internet connection');
      console.log('  3. Try running the script again');
      console.log('  4. Delete whatsapp_auth folder and restart\n');
      process.exit(1);
    }

    // Send test message
    console.log('📤 Sending test message...');
    const result = await testWhatsAppConfig();

    if (result.success) {
      console.log('\n' + '='.repeat(80));
      console.log('✅ TEST SUCCESSFUL');
      console.log('='.repeat(80));
      console.log('\nCheck WhatsApp on your phone for the test message.');
      console.log('If you received it, your WhatsApp alerts are working correctly!');
      console.log('\nSession saved - future runs won\'t need QR code.\n');
    } else {
      console.log('\n' + '='.repeat(80));
      console.log('❌ TEST FAILED');
      console.log('='.repeat(80));
      console.error('\nError:', result.error);
      console.log('\nTroubleshooting:');
      console.log('  1. Verify WHATSAPP_RECIPIENT format is correct');
      console.log('  2. Make sure the number is registered on WhatsApp');
      console.log('  3. Check your phone has internet connection');
      console.log('  4. Try sending a message to the number manually first\n');
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    console.error('\nStack trace:', error.stack);
    console.log('\nIf issues persist:');
    console.log('  1. Delete the whatsapp_auth folder');
    console.log('  2. Restart the script');
    console.log('  3. Scan QR code again\n');
    process.exit(1);
  }
};

// Run test
testWhatsApp();