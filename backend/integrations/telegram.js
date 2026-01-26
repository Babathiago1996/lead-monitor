import axios from 'axios';
import crypto from 'crypto';
import Lead from '../models/Lead.js';
import { findMatchingKeyword } from '../config/keywords.js';

/**
 * TELEGRAM MONITORING CONFIGURATION
 * 
 * This module monitors public Telegram channels for job opportunities.
 * 
 * SETUP REQUIREMENTS:
 * 1. Create a bot via @BotFather on Telegram
 * 2. Get bot token from BotFather
 * 3. Add bot to channels you want to monitor
 * 4. Get channel/chat IDs (use @userinfobot or forward a message to see ID)
 * 5. Add credentials to .env file
 * 
 * IMPORTANT:
 * - Only monitors PUBLIC channels where bot is a member
 * - Uses official Telegram Bot API (100% free)
 * - Rate limited to prevent bans
 */

/**
 * List of Telegram channels to monitor
 * 
 * FORMAT: Add channel usernames or numeric IDs
 * Examples:
 * - '@jobchannel' (public channel username)
 * - '-1001234567890' (numeric channel ID)
 * 
 * HOW TO GET CHANNEL ID:
 * 1. Forward a message from the channel to @userinfobot
 * 2. Bot will reply with the channel ID
 */
const TELEGRAM_CHANNELS = [
  // Add your Telegram channel IDs here
  // Example: '@remotejobs', '@webdevjobs', '@cryptojobs'
];

/**
 * Normalizes text for content hashing
 */
function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Generates SHA-256 hash of content
 */
function generateContentHash(text) {
  const normalized = normalizeText(text);
  return crypto
    .createHash('sha256')
    .update(normalized)
    .digest('hex');
}

/**
 * Fetches recent messages from a Telegram channel
 * 
 * NOTE: Telegram Bot API has limitations on reading channel history.
 * This implementation works best when the bot receives updates in real-time.
 * For historical messages, consider using getUpdates with a webhook.
 * 
 * @param {string} botToken - Telegram bot token
 * @param {string} channelId - Channel ID or username
 * @returns {Promise<Array>} - Array of messages
 */
async function fetchChannelMessages(botToken, channelId) {
  try {
    // Use getUpdates to get recent messages
    // In production, consider using webhooks for real-time updates
    const response = await axios.get(
      `https://api.telegram.org/bot${botToken}/getUpdates`,
      {
        params: {
          timeout: 10,
          allowed_updates: ['message', 'channel_post']
        }
      }
    );
    
    if (!response.data.ok) {
      throw new Error('Telegram API request failed');
    }
    
    // Filter messages from the target channel
    const updates = response.data.result || [];
    const messages = updates
      .map(update => update.channel_post || update.message)
      .filter(msg => msg && msg.chat && (
        msg.chat.id === parseInt(channelId) ||
        msg.chat.username === channelId.replace('@', '')
      ));
    
    return messages;
    
  } catch (err) {
    console.error(`[Telegram] Error fetching from ${channelId}:`, err.message);
    return [];
  }
}

/**
 * Processes a Telegram message and saves as lead if it matches keywords
 * 
 * @param {Object} message - Telegram message object
 * @param {string} channelName - Channel name for attribution
 * @returns {Promise<Object|null>} - Saved lead or null
 */
async function processMessage(message, channelName) {
  try {
    const text = message.text || message.caption || '';
    
    if (!text) {
      return null;
    }
    
    // Check for keyword match
    const matchedKeyword = findMatchingKeyword(text);
    
    if (!matchedKeyword) {
      return null;
    }
    
    // Generate unique identifiers
    const platformId = `telegram_${message.chat.id}_${message.message_id}`;
    const contentHash = generateContentHash(text);
    
    // Prepare lead object
    const leadData = {
      title: text.substring(0, 500), // Use first 500 chars as title
      source: 'telegram',
      author: channelName,
      keywordMatched: matchedKeyword,
      url: message.forward_from_message_id 
        ? `https://t.me/${channelName}/${message.forward_from_message_id}`
        : `https://t.me/c/${Math.abs(message.chat.id)}/${message.message_id}`,
      platformId: platformId,
      contentHash: contentHash,
      alertSent: false
    };
    
    // Attempt to save
    try {
      const lead = new Lead(leadData);
      await lead.save();
      console.log(`[Telegram] New lead saved from ${channelName}`);
      return lead;
    } catch (err) {
      if (err.code === 11000) {
        // Duplicate, skip silently
        return null;
      }
      throw err;
    }
    
  } catch (err) {
    console.error(`[Telegram] Error processing message:`, err.message);
    return null;
  }
}

/**
 * Monitors all configured Telegram channels
 * 
 * RATE LIMITING:
 * - Fetches ONE channel at a time
 * - 2 second delay between channels
 * - Called once per cron cycle (every 10 minutes)
 * 
 * @returns {Promise<Array>} - Array of new leads
 */
export async function monitorTelegramChannels() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  
  if (!botToken) {
    console.log('[Telegram] Bot token not configured, skipping');
    return [];
  }
  
  if (TELEGRAM_CHANNELS.length === 0) {
    console.log('[Telegram] No channels configured, skipping');
    return [];
  }
  
  console.log(`[Telegram] Starting channel monitoring`);
  const allNewLeads = [];
  
  // Monitor each channel sequentially
  for (const channelId of TELEGRAM_CHANNELS) {
    try {
      const messages = await fetchChannelMessages(botToken, channelId);
      
      for (const message of messages) {
        const lead = await processMessage(message, channelId);
        if (lead) {
          allNewLeads.push(lead);
        }
      }
      
      // Wait 2 seconds between channels
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (err) {
      console.error(`[Telegram] Error monitoring ${channelId}:`, err.message);
    }
  }
  
  console.log(`[Telegram] Monitoring complete. New leads: ${allNewLeads.length}`);
  return allNewLeads;
}

export default monitorTelegramChannels;