// Telegram Bot API integration for instant alerts
// Sends new opportunities to configured Telegram chat
// Uses official Bot API (free, no limits for personal use)

const axios = require('axios');

// Telegram Bot configuration from environment
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

/**
 * Check if Telegram is configured
 * 
 * @returns {Boolean} - true if configured
 */
const isTelegramConfigured = () => {
  return !!(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);
};

/**
 * Format lead data into Telegram message
 * Uses Telegram MarkdownV2 formatting for better readability
 * 
 * @param {Object} lead - Lead object from database
 * @returns {String} - Formatted message
 */
const formatTelegramMessage = (lead) => {
  // Escape special characters for MarkdownV2
  const escape = (text) => {
    return text.replace(/[_*\[\]()~`>#+\-=|{}.!]/g, '\\$&');
  };

  const title = escape(lead.title);
  const source = escape(lead.source);
  const keyword = escape(lead.keywordMatched);
  const url = lead.url; // URLs don't need escaping in links

  // Build message with clear structure
  let message = `🎯 *NEW OPPORTUNITY*\n\n`;
  message += `📌 *${title}*\n\n`;
  message += `🔍 *Source:* ${source}\n`;
  message += `💼 *Matched Skill:* ${keyword}\n`;
  message += `🔗 [Apply Now](${url})\n\n`;
  message += `⏰ Posted: ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })}`;

  return message;
};

/**
 * Send alert via Telegram
 * Uses sendMessage API endpoint
 * 
 * @param {Object} lead - Lead object
 * @returns {Object} - { success: Boolean, error: String }
 */
const sendTelegramAlert = async (lead) => {
  // Check configuration
  if (!isTelegramConfigured()) {
    console.log('⚠️  Telegram not configured - skipping alert');
    return {
      success: false,
      error: 'Telegram not configured'
    };
  }

  try {
    const message = formatTelegramMessage(lead);
    const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

    const response = await axios.post(apiUrl, {
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'MarkdownV2',
      disable_web_page_preview: false, // Show preview for job links
      disable_notification: false // Enable notification sound
    }, {
      timeout: 10000 // 10 second timeout
    });

    if (response.data && response.data.ok) {
      console.log(`✅ Telegram alert sent: ${lead.title.substring(0, 50)}...`);
      return {
        success: true,
        error: null
      };
    } else {
      console.error('❌ Telegram API error:', response.data);
      return {
        success: false,
        error: 'Telegram API returned non-ok response'
      };
    }

  } catch (error) {
    console.error('❌ Telegram alert error:', error.message);
    
    // Log specific error details
    if (error.response) {
      console.error('Response error:', error.response.data);
    }

    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Test Telegram configuration
 * Sends a test message to verify setup
 * 
 * @returns {Object} - { success: Boolean, error: String }
 */
const testTelegramConfig = async () => {
  if (!isTelegramConfigured()) {
    return {
      success: false,
      error: 'Telegram not configured. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env'
    };
  }

  try {
    const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    
    const testMessage = `✅ *Telegram Alert System Test*\n\n` +
                       `Your job alert system is configured correctly\\!\n` +
                       `You will receive new opportunities here\\.\n\n` +
                       `Time: ${new Date().toISOString()}`;

    const response = await axios.post(apiUrl, {
      chat_id: TELEGRAM_CHAT_ID,
      text: testMessage,
      parse_mode: 'MarkdownV2'
    }, {
      timeout: 10000
    });

    if (response.data && response.data.ok) {
      console.log('✅ Telegram test message sent successfully');
      return {
        success: true,
        error: null
      };
    } else {
      return {
        success: false,
        error: 'Telegram API returned non-ok response'
      };
    }

  } catch (error) {
    console.error('❌ Telegram test error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Get bot information
 * Useful for debugging and verification
 * 
 * @returns {Object} - Bot info or error
 */
const getBotInfo = async () => {
  if (!TELEGRAM_BOT_TOKEN) {
    return {
      success: false,
      error: 'Bot token not configured'
    };
  }

  try {
    const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe`;
    const response = await axios.get(apiUrl, { timeout: 5000 });

    if (response.data && response.data.ok) {
      return {
        success: true,
        bot: response.data.result
      };
    } else {
      return {
        success: false,
        error: 'Failed to get bot info'
      };
    }

  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  sendTelegramAlert,
  testTelegramConfig,
  getBotInfo,
  isTelegramConfigured
};