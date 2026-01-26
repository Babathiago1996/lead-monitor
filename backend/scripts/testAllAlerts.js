// Test all alert channels at once
// Run: node scripts/testAllAlerts.js
// Comprehensive test of Telegram, Email, and WhatsApp

require('dotenv').config();
const { testAllAlerts, getAlertStatus } = require('../alerts/alertManager');
const { initializeWhatsApp } = require('../alerts/whatsapp');

/**
 * Test all alert channels
 */
const runTests = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('COMPREHENSIVE ALERT SYSTEM TEST');
  console.log('='.repeat(80) + '\n');

  try {
    // Get current status
    console.log('📊 Checking alert channel status...\n');
    const status = getAlertStatus();

    console.log('Configuration Status:');
    console.log(`  Telegram: ${status.telegram.configured ? '✅ Configured' : '❌ Not configured'}`);
    console.log(`  Email: ${status.email.configured ? '✅ Configured' : '❌ Not configured'}`);
    console.log(`  WhatsApp: ${status.whatsapp.configured ? '✅ Configured' : '❌ Not configured'}`);

    // Check if at least one channel is configured
    const hasAnyChannel = status.telegram.configured || status.email.configured || status.whatsapp.configured;

    if (!hasAnyChannel) {
      console.log('\n❌ No alert channels configured!');
      console.log('\nPlease configure at least one channel in .env:');
      console.log('\nTelegram:');
      console.log('  TELEGRAM_BOT_TOKEN=your-bot-token');
      console.log('  TELEGRAM_CHAT_ID=your-chat-id');
      console.log('\nEmail:');
      console.log('  EMAIL_USER=your-email@gmail.com');
      console.log('  EMAIL_PASS=your-app-password');
      console.log('  EMAIL_TO=recipient@email.com');
      console.log('\nWhatsApp:');
      console.log('  WHATSAPP_RECIPIENT=2348012345678@s.whatsapp.net\n');
      process.exit(1);
    }

    console.log('\n' + '-'.repeat(80) + '\n');

    // Initialize WhatsApp if configured
    if (status.whatsapp.configured) {
      console.log('🔄 Initializing WhatsApp...');
      console.log('This may take 30-60 seconds if not already connected.\n');
      
      await initializeWhatsApp();
      
      // Wait for WhatsApp connection
      console.log('⏳ Waiting for WhatsApp connection...');
      let attempts = 0;
      const maxAttempts = 60;
      
      while (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const whatsappStatus = require('../alerts/whatsapp').getWhatsAppStatus();
        
        if (whatsappStatus.connected) {
          console.log('✅ WhatsApp connected\n');
          break;
        }
        
        attempts++;
        
        if (attempts % 15 === 0) {
          console.log(`⏳ Still connecting... (${attempts}s elapsed)`);
        }
      }
      
      console.log('-'.repeat(80) + '\n');
    }

    // Run all tests
    console.log('🧪 Running comprehensive tests...\n');
    const results = await testAllAlerts();

    // Display results
    console.log('\n' + '='.repeat(80));
    console.log('TEST RESULTS');
    console.log('='.repeat(80) + '\n');

    // Telegram results
    if (status.telegram.configured) {
      console.log('📱 TELEGRAM:');
      if (results.telegram?.success) {
        console.log('   ✅ SUCCESS - Check Telegram for test message');
      } else {
        console.log('   ❌ FAILED');
        console.log(`   Error: ${results.telegram?.error}`);
      }
      console.log('');
    }

    // Email results
    if (status.email.configured) {
      console.log('📧 EMAIL:');
      if (results.email?.success) {
        console.log('   ✅ SUCCESS - Check email inbox (and spam folder)');
        console.log(`   Recipient: ${process.env.EMAIL_TO}`);
      } else {
        console.log('   ❌ FAILED');
        console.log(`   Error: ${results.email?.error}`);
      }
      console.log('');
    }

    // WhatsApp results
    if (status.whatsapp.configured) {
      console.log('💬 WHATSAPP:');
      if (results.whatsapp?.success) {
        console.log('   ✅ SUCCESS - Check WhatsApp for test message');
        console.log(`   Recipient: ${process.env.WHATSAPP_RECIPIENT}`);
      } else {
        console.log('   ❌ FAILED');
        console.log(`   Error: ${results.whatsapp?.error}`);
      }
      console.log('');
    }

    // Overall summary
    const successCount = [
      results.telegram?.success,
      results.email?.success,
      results.whatsapp?.success
    ].filter(Boolean).length;

    const totalConfigured = [
      status.telegram.configured,
      status.email.configured,
      status.whatsapp.configured
    ].filter(Boolean).length;

    console.log('-'.repeat(80));
    console.log(`SUMMARY: ${successCount}/${totalConfigured} channels working`);
    console.log('-'.repeat(80) + '\n');

    if (successCount === totalConfigured) {
      console.log('🎉 All configured channels are working correctly!');
      console.log('Your alert system is ready to send real-time notifications.\n');
    } else if (successCount > 0) {
      console.log('⚠️  Some channels failed, but at least one is working.');
      console.log('Alerts will still be sent through working channels.\n');
    } else {
      console.log('❌ All configured channels failed!');
      console.log('Please check the errors above and fix configuration.\n');
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  }
};

// Run tests
runTests();