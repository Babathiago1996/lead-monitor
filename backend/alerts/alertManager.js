// Central alert management system
// Coordinates all alert channels (Telegram, Email, WhatsApp)
// Ensures at least one alert is sent before marking lead as alerted

const { sendTelegramAlert } = require('./telegramAlert');
const { sendEmailAlert } = require('./emailAlert');
const { sendWhatsAppAlert } = require('./whatsappAlert');

/**
 * Send alerts through all configured channels
 * Attempts all channels and tracks which ones succeed
 * Marks lead as alerted if at least one channel succeeds
 * 
 * @param {Object} lead - Lead object from database
 * @returns {Object} - { success: Boolean, channels: Object, errors: Array }
 */
const sendAlerts = async (lead) => {
  console.log(`\n📢 Sending alerts for: ${lead.title.substring(0, 60)}...`);

  const results = {
    telegram: { attempted: false, success: false, error: null },
    email: { attempted: false, success: false, error: null },
    whatsapp: { attempted: false, success: false, error: null }
  };

  const errors = [];

  // ========================================
  // TELEGRAM ALERT
  // ========================================
  try {
    results.telegram.attempted = true;
    const telegramResult = await sendTelegramAlert(lead);
    results.telegram.success = telegramResult.success;
    results.telegram.error = telegramResult.error;

    if (!telegramResult.success && telegramResult.error !== 'Telegram not configured') {
      errors.push(`Telegram: ${telegramResult.error}`);
    }
  } catch (error) {
    results.telegram.error = error.message;
    errors.push(`Telegram: ${error.message}`);
    console.error('❌ Telegram alert exception:', error);
  }

  // ========================================
  // EMAIL ALERT
  // ========================================
  try {
    results.email.attempted = true;
    const emailResult = await sendEmailAlert(lead);
    results.email.success = emailResult.success;
    results.email.error = emailResult.error;

    if (!emailResult.success && emailResult.error !== 'Email not configured') {
      errors.push(`Email: ${emailResult.error}`);
    }
  } catch (error) {
    results.email.error = error.message;
    errors.push(`Email: ${error.message}`);
    console.error('❌ Email alert exception:', error);
  }

  // ========================================
  // WHATSAPP ALERT
  // ========================================
  try {
    results.whatsapp.attempted = true;
    const whatsappResult = await sendWhatsAppAlert(lead);
    results.whatsapp.success = whatsappResult.success;
    results.whatsapp.error = whatsappResult.error;

    if (!whatsappResult.success && whatsappResult.error !== 'WhatsApp not configured') {
      errors.push(`WhatsApp: ${whatsappResult.error}`);
    }
  } catch (error) {
    results.whatsapp.error = error.message;
    errors.push(`WhatsApp: ${error.message}`);
    console.error('❌ WhatsApp alert exception:', error);
  }

  // ========================================
  // EVALUATE OVERALL SUCCESS
  // ========================================

  // At least one channel must succeed
  const overallSuccess = 
    results.telegram.success || 
    results.email.success || 
    results.whatsapp.success;

  // Log results
  console.log('\n📊 Alert Results:');
  console.log(`   Telegram: ${results.telegram.success ? '✅' : '❌'}`);
  console.log(`   Email: ${results.email.success ? '✅' : '❌'}`);
  console.log(`   WhatsApp: ${results.whatsapp.success ? '✅' : '❌'}`);
  console.log(`   Overall: ${overallSuccess ? '✅ SUCCESS' : '❌ FAILED'}\n`);

  // Mark lead as alerted if at least one channel succeeded
  if (overallSuccess) {
    try {
      await lead.markAsAlerted();
      console.log(`✅ Lead marked as alerted: ${lead._id}`);
    } catch (error) {
      console.error('❌ Failed to mark lead as alerted:', error);
    }
  } else {
    console.error('⚠️  All alert channels failed - lead NOT marked as alerted');
    console.error('   Errors:', errors);
  }

  return {
    success: overallSuccess,
    channels: results,
    errors
  };
};

/**
 * Test all alert channels
 * Sends test messages through all configured channels
 * 
 * @returns {Object} - Test results for all channels
 */
const testAllAlerts = async () => {
  console.log('\n🧪 Testing all alert channels...\n');

  const { testTelegramConfig } = require('./telegram');
  const { testEmailConfig } = require('./email');
  const { testWhatsAppConfig } = require('./whatsapp');

  const results = {
    telegram: null,
    email: null,
    whatsapp: null
  };

  // Test Telegram
  try {
    console.log('📱 Testing Telegram...');
    results.telegram = await testTelegramConfig();
    console.log(results.telegram.success ? '✅ Telegram OK' : `❌ Telegram Failed: ${results.telegram.error}`);
  } catch (error) {
    results.telegram = { success: false, error: error.message };
    console.error('❌ Telegram test exception:', error);
  }

  // Test Email
  try {
    console.log('\n📧 Testing Email...');
    results.email = await testEmailConfig();
    console.log(results.email.success ? '✅ Email OK' : `❌ Email Failed: ${results.email.error}`);
  } catch (error) {
    results.email = { success: false, error: error.message };
    console.error('❌ Email test exception:', error);
  }

  // Test WhatsApp
  try {
    console.log('\n💬 Testing WhatsApp...');
    results.whatsapp = await testWhatsAppConfig();
    console.log(results.whatsapp.success ? '✅ WhatsApp OK' : `❌ WhatsApp Failed: ${results.whatsapp.error}`);
  } catch (error) {
    results.whatsapp = { success: false, error: error.message };
    console.error('❌ WhatsApp test exception:', error);
  }

  console.log('\n📊 Test Summary:');
  console.log(`   Telegram: ${results.telegram?.success ? '✅' : '❌'}`);
  console.log(`   Email: ${results.email?.success ? '✅' : '❌'}`);
  console.log(`   WhatsApp: ${results.whatsapp?.success ? '✅' : '❌'}\n`);

  return results;
};

/**
 * Get status of all alert channels
 * 
 * @returns {Object} - Status of each channel
 */
const getAlertStatus = () => {
  const { isTelegramConfigured } = require('./telegram');
  const { isEmailConfigured } = require('./email');
  const { getWhatsAppStatus } = require('./whatsapp');

  return {
    telegram: {
      configured: isTelegramConfigured(),
      enabled: isTelegramConfigured()
    },
    email: {
      configured: isEmailConfigured(),
      enabled: isEmailConfigured()
    },
    whatsapp: getWhatsAppStatus()
  };
};

/**
 * Retry failed alerts for a lead
 * Attempts to send alerts again for leads that failed
 * 
 * @param {Object} lead - Lead object
 * @returns {Object} - Retry results
 */
const retryAlerts = async (lead) => {
  console.log(`\n🔄 Retrying alerts for: ${lead.title.substring(0, 60)}...`);
  
  // Temporarily unmark as alerted to allow retry
  lead.alertSent = false;
  
  const result = await sendAlerts(lead);
  
  return result;
};

/**
 * Send bulk alerts for multiple leads
 * Used when processing many opportunities at once
 * Includes delays to avoid rate limits
 * 
 * @param {Array} leads - Array of lead objects
 * @returns {Object} - Bulk alert results
 */
const sendBulkAlerts = async (leads) => {
  console.log(`\n📢 Sending bulk alerts for ${leads.length} leads...`);

  const results = {
    total: leads.length,
    succeeded: 0,
    failed: 0,
    errors: []
  };

  for (const lead of leads) {
    try {
      const alertResult = await sendAlerts(lead);
      
      if (alertResult.success) {
        results.succeeded++;
      } else {
        results.failed++;
        results.errors.push({
          leadId: lead._id,
          title: lead.title,
          errors: alertResult.errors
        });
      }

      // Delay between alerts to avoid rate limits
      // 2 seconds between alerts
      await new Promise(resolve => setTimeout(resolve, 2000));

    } catch (error) {
      results.failed++;
      results.errors.push({
        leadId: lead._id,
        title: lead.title,
        errors: [error.message]
      });
      console.error(`❌ Bulk alert error for lead ${lead._id}:`, error);
    }
  }

  console.log(`\n✅ Bulk alerts complete: ${results.succeeded}/${results.total} succeeded`);

  return results;
};

module.exports = {
  sendAlerts,
  testAllAlerts,
  getAlertStatus,
  retryAlerts,
  sendBulkAlerts
};