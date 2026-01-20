import TelegramBot from 'node-telegram-bot-api';

/**
 * Telegram Alert System
 * 
 * Sends instant alerts to your Telegram when new leads are found
 * 
 * SETUP:
 * 1. Get bot token from @BotFather (same as monitoring bot or create new one)
 * 2. Message @userinfobot on Telegram to get your chat ID
 * 3. Add to .env:
 *    TELEGRAM_BOT_TOKEN=your_bot_token
 *    TELEGRAM_CHAT_ID=your_chat_id
 */

let alertBot = null;

/**
 * Initialize Telegram alert bot
 */
function initAlertBot() {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    console.warn('⚠️ Telegram alerts: Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID - alerts disabled');
    return null;
  }
  
  try {
    alertBot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
    console.log('✅ Telegram alert bot initialized');
    return alertBot;
  } catch (error) {
    console.error('❌ Telegram alert initialization failed:', error.message);
    return null;
  }
}

/**
 * Send a lead alert to Telegram
 * @param {Object} lead - Lead object
 * @returns {Promise<boolean>} - Success status
 */
export async function sendTelegramAlert(lead) {
  const bot = alertBot || initAlertBot();
  
  if (!bot) {
    return false;
  }
  
  try {
    // Format alert message
    const message = `
🚨 *New Lead Found!*

📝 *${lead.title.substring(0, 100)}${lead.title.length > 100 ? '...' : ''}*

👤 Author: ${lead.author}
🔍 Keyword: ${lead.keywordMatched}
📱 Platform: ${lead.source.toUpperCase()}

🔗 [View Lead](${lead.url})

⏰ ${new Date(lead.createdAt).toLocaleString()}
    `.trim();
    
    // Send message
    await bot.sendMessage(process.env.TELEGRAM_CHAT_ID, message, {
      parse_mode: 'Markdown',
      disable_web_page_preview: false
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to send Telegram alert:', error.message);
    return false;
  }
}

/**
 * Send batch alerts (when multiple leads found)
 * @param {Array} leads - Array of lead objects
 * @returns {Promise<boolean>} - Success status
 */
export async function sendBatchTelegramAlert(leads) {
  const bot = alertBot || initAlertBot();
  
  if (!bot || leads.length === 0) {
    return false;
  }
  
  try {
    // Format batch message
    let message = `🚨 *${leads.length} New Leads Found!*\n\n`;
    
    leads.slice(0, 5).forEach((lead, index) => {
      message += `${index + 1}. ${lead.source.toUpperCase()}: ${lead.title.substring(0, 50)}...\n`;
      message += `   🔗 [View](${lead.url})\n\n`;
    });
    
    if (leads.length > 5) {
      message += `... and ${leads.length - 5} more leads in dashboard`;
    }
    
    // Send message
    await bot.sendMessage(process.env.TELEGRAM_CHAT_ID, message, {
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });
    
    return true;
    
  } catch (error) {
    console.error('❌ Failed to send batch Telegram alert:', error.message);
    return false;
  }
}