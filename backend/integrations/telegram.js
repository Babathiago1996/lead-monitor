import TelegramBot from 'node-telegram-bot-api';
import { matchKeyword } from '../config/keywords.js';
import { generateContentHash, generatePlatformId } from '../utils/dedup.js';

/**
 * Telegram Integration
 * 
 * Monitors public Telegram channels for keyword matches
 * 
 * SETUP:
 * 1. Message @BotFather on Telegram
 * 2. Send /newbot and follow instructions
 * 3. Copy the token and add to .env: TELEGRAM_BOT_TOKEN=your_token
 * 4. Add your bot to the channels you want to monitor
 * 
 * NOTE: Bot must be admin in channels to read messages
 */

let telegramBot = null;
let monitoredMessages = [];

/**
 * Initialize Telegram bot
 */
function initTelegramBot() {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.warn('⚠️ Telegram: TELEGRAM_BOT_TOKEN not configured - skipping Telegram monitoring');
    return null;
  }
  
  try {
    // Initialize bot in polling mode
    telegramBot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: false });
    
    console.log('✅ Telegram bot initialized');
    return telegramBot;
  } catch (error) {
    console.error('❌ Telegram initialization failed:', error.message);
    return null;
  }
}

/**
 * Fetch recent messages from monitored channels
 * @returns {Array} - Array of lead objects
 */
export async function fetchTelegramLeads() {
  const bot = telegramBot || initTelegramBot();
  
  if (!bot) {
    return [];
  }
  
  const leads = [];
  
  try {
    // Get bot info to verify connection
    await bot.getMe();
    
    // Process buffered messages
    for (const msg of monitoredMessages) {
      const keyword = matchKeyword(msg.text);
      
      if (keyword) {
        const chatId = msg.chat.id;
        const messageId = msg.message_id;
        const chatTitle = msg.chat.title || msg.chat.username || 'Unknown Channel';
        const author = msg.from?.username || msg.from?.first_name || 'Unknown';
        
        // Generate channel link (works for public channels)
        let url = `https://t.me/${msg.chat.username}/${messageId}`;
        if (!msg.chat.username) {
          url = `https://t.me/c/${String(chatId).replace('-100', '')}/${messageId}`;
        }
        
        leads.push({
          title: msg.text.substring(0, 200),
          source: 'telegram',
          author: author,
          keywordMatched: keyword,
          url: url,
          platformId: generatePlatformId('telegram', `${chatId}_${messageId}`),
          contentHash: generateContentHash(msg.text)
        });
      }
    }
    
    // Clear processed messages
    monitoredMessages = [];
    
    console.log(`✅ Telegram: Found ${leads.length} leads`);
    
  } catch (error) {
    console.error('❌ Telegram error:', error.message);
  }
  
  return leads;
}

/**
 * Start listening to Telegram channels
 * This runs continuously in the background
 */
export function startTelegramMonitoring() {
  const bot = telegramBot || initTelegramBot();
  
  if (!bot) {
    return;
  }
  
  // Listen for channel messages
  bot.on('channel_post', (msg) => {
    if (msg.text) {
      monitoredMessages.push(msg);
    }
  });
  
  // Listen for group messages (if bot is in groups)
  bot.on('message', (msg) => {
    if (msg.text && msg.chat.type !== 'private') {
      monitoredMessages.push(msg);
    }
  });
  
  // Start polling
  bot.startPolling();
  
  console.log('✅ Telegram monitoring started');
}