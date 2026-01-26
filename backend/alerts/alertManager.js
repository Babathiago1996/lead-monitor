// alerts/index.js
// Central Alert Manager
// Coordinates Telegram, Email, and WhatsApp alerts
// Ensures at least one channel succeeds before marking lead as alerted

const { sendTelegramAlert } = require('./telegramAlert');
const { sendEmailAlert } = require('./emailAlert'); // Our new SMTP-ready email service
const { sendWhatsAppAlert } = require('./whatsappAlert');

/**
 * Send alerts through all configured channels for a single lead
 * @param {Object} lead - Lead object from DB
 * @returns {Object} - { success, channels, errors }
 */
const sendAlerts = async (lead) => {
  console.log(`\n📢 Sending alerts for: ${lead.title.substring(0, 60)}...`);

  const results = {
    telegram: { attempted: false, success: false, error: null },
    email: { attempted: false, success: false, error: null },
    whatsapp: { attempted: false, success: false, error: null }
  };

  const errors = [];

  // ===============================
  // TELEGRAM ALERT
  // ===============================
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

  // ===============================
  // EMAIL ALERT
  // ===============================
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

  // ===============================
  // WHATSAPP ALERT
  // ===============================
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

  // ===============================
  // OVERALL SUCCESS
  // ===============================
  const overallSuccess =
    results.telegram.success ||
    results.email.success ||
    results.whatsapp.success;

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
    console.warn('⚠️ All alert channels failed - lead NOT marked as alerted');
    console.warn('   Errors:', errors);
  }

  return { success: overallSuccess, channels: results, errors };
};

/**
 * Retry failed alerts for a lead
 * Ensures email, Telegram, WhatsApp are retried up to 3 times with delay
 */
const retryAlerts = async (lead, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`\n🔄 Retry attempt ${attempt} for lead: ${lead.title.substring(0, 60)}...`);
    const result = await sendAlerts(lead);

    if (result.success) {
      console.log(`✅ Retry successful on attempt ${attempt}`);
      return result;
    }

    console.warn(`⚠️ Retry attempt ${attempt} failed, waiting 5s before next try...`);
    await new Promise(r => setTimeout(r, 5000));
  }

  console.error(`❌ All ${maxRetries} retry attempts failed for lead: ${lead.title}`);
  return { success: false, errors: [`All retries failed`], channels: {} };
};

/**
 * Send bulk alerts for multiple leads
 * Includes delay to avoid rate limits
 */
const sendBulkAlerts = async (leads) => {
  console.log(`\n📢 Sending bulk alerts for ${leads.length} leads...`);
  const results = { total: leads.length, succeeded: 0, failed: 0, errors: [] };

  for (const lead of leads) {
    try {
      const alertResult = await sendAlerts(lead);
      if (!alertResult.success) {
        results.failed++;
        results.errors.push({ leadId: lead._id, title: lead.title, errors: alertResult.errors });
      } else {
        results.succeeded++;
      }

      // Delay 2s between alerts to prevent rate-limiting
      await new Promise(r => setTimeout(r, 2000));
    } catch (error) {
      results.failed++;
      results.errors.push({ leadId: lead._id, title: lead.title, errors: [error.message] });
      console.error(`❌ Bulk alert error for lead ${lead._id}:`, error);
    }
  }

  console.log(`\n✅ Bulk alerts complete: ${results.succeeded}/${results.total} succeeded`);
  return results;
};

/**
 * Test all channels
 */
const testAllAlerts = async () => {
  console.log('\n🧪 Testing all alert channels...');
  const results = { telegram: null, email: null, whatsapp: null };

  const { testTelegramConfig } = require('./telegram');
  const { testWhatsAppConfig } = require('./whatsapp');

  // Telegram
  try { results.telegram = await testTelegramConfig(); } catch (e) { results.telegram = { success: false, error: e.message }; }
  // Email
  try { results.email = await require('./email').testEmailConfig(); } catch (e) { results.email = { success: false, error: e.message }; }
  // WhatsApp
  try { results.whatsapp = await testWhatsAppConfig(); } catch (e) { results.whatsapp = { success: false, error: e.message }; }

  console.log('\n📊 Test Summary:');
  console.log(`   Telegram: ${results.telegram?.success ? '✅' : '❌'}`);
  console.log(`   Email: ${results.email?.success ? '✅' : '❌'}`);
  console.log(`   WhatsApp: ${results.whatsapp?.success ? '✅' : '❌'}`);

  return results;
};

/**
 * Get alert channel status
 */
const getAlertStatus = () => {
  const { isTelegramConfigured } = require('./telegram');
  const { isEmailConfigured } = require('./email');
  const { getWhatsAppStatus } = require('./whatsapp');

  return {
    telegram: { configured: isTelegramConfigured(), enabled: isTelegramConfigured() },
    email: { configured: isEmailConfigured(), enabled: isEmailConfigured() },
    whatsapp: getWhatsAppStatus()
  };
};

module.exports = {
  sendAlerts,
  retryAlerts,
  sendBulkAlerts,
  testAllAlerts,
  getAlertStatus
};
