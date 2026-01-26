import { Client, GatewayIntentBits } from 'discord.js';
import crypto from 'crypto';
import Lead from '../models/Lead.js';
import { findMatchingKeyword } from '../config/keywords.js';

/**
 * DISCORD MONITORING CONFIGURATION
 * 
 * This module monitors Discord servers and channels for job opportunities.
 * 
 * SETUP REQUIREMENTS:
 * 1. Create a Discord bot at https://discord.com/developers/applications
 * 2. Enable necessary intents: Guilds, Guild Messages, Message Content
 * 3. Get bot token from Bot section
 * 4. Invite bot to your servers with proper permissions
 * 5. Get channel IDs (right-click channel in Discord > Copy ID)
 * 6. Add bot token and channel IDs to .env file
 * 
 * IMPORTANT:
 * - Bot must have MESSAGE CONTENT intent enabled
 * - Bot must be a member of servers you want to monitor
 * - Uses official Discord.js library (100% free)
 */

let discordClient = null;
let isConnected = false;
let messageCache = new Set(); // Prevent processing same message twice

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
 * Processes a Discord message and saves as lead if it matches keywords
 * 
 * @param {Object} message - Discord message object
 * @returns {Promise<Object|null>} - Saved lead or null
 */
async function processDiscordMessage(message) {
  try {
    // Skip if already processed
    if (messageCache.has(message.id)) {
      return null;
    }
    
    // Add to cache (limit cache size to prevent memory issues)
    messageCache.add(message.id);
    if (messageCache.size > 1000) {
      const firstItem = messageCache.values().next().value;
      messageCache.delete(firstItem);
    }
    
    const text = message.content || '';
    
    if (!text || text.length < 10) {
      return null;
    }
    
    // Check for keyword match
    const matchedKeyword = findMatchingKeyword(text);
    
    if (!matchedKeyword) {
      return null;
    }
    
    // Generate unique identifiers
    const platformId = `discord_${message.id}`;
    const contentHash = generateContentHash(text);
    
    // Get channel name and server name
    const channelName = message.channel.name || 'Unknown Channel';
    const serverName = message.guild?.name || 'DM';
    const author = `${serverName} - ${channelName}`;
    
    // Prepare lead object
    const leadData = {
      title: text.substring(0, 500),
      source: 'discord',
      author: author,
      keywordMatched: matchedKeyword,
      url: message.url || `https://discord.com/channels/${message.guildId}/${message.channelId}/${message.id}`,
      platformId: platformId,
      contentHash: contentHash,
      alertSent: false
    };
    
    // Attempt to save
    try {
      const lead = new Lead(leadData);
      await lead.save();
      console.log(`[Discord] New lead saved from ${author}`);
      return lead;
    } catch (err) {
      if (err.code === 11000) {
        // Duplicate, skip silently
        return null;
      }
      throw err;
    }
    
  } catch (err) {
    console.error(`[Discord] Error processing message:`, err.message);
    return null;
  }
}

/**
 * Initializes Discord bot client
 * 
 * @returns {Promise<boolean>} - True if connected successfully
 */
async function initializeDiscordClient() {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  
  if (!botToken) {
    console.log('[Discord] Bot token not configured, skipping');
    return false;
  }
  
  if (isConnected && discordClient) {
    return true;
  }
  
  try {
    // Create Discord client with necessary intents
    discordClient = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
      ]
    });
    
    // Set up event handlers
    discordClient.on('ready', () => {
      console.log(`[Discord] Bot connected as ${discordClient.user.tag}`);
      isConnected = true;
    });
    
    discordClient.on('error', (error) => {
      console.error('[Discord] Client error:', error.message);
    });
    
    // Listen for new messages (real-time monitoring)
    discordClient.on('messageCreate', async (message) => {
      // Skip bot messages
      if (message.author.bot) return;
      
      // Check if message is from monitored channel
      const channelIds = (process.env.DISCORD_CHANNEL_IDS || '').split(',').map(id => id.trim());
      if (channelIds.length > 0 && !channelIds.includes(message.channelId)) {
        return;
      }
      
      // Process message
      await processDiscordMessage(message);
    });
    
    // Login to Discord
    await discordClient.login(botToken);
    
    // Wait for ready state
    await new Promise((resolve) => {
      if (isConnected) {
        resolve();
      } else {
        discordClient.once('ready', resolve);
      }
    });
    
    return true;
    
  } catch (err) {
    console.error('[Discord] Failed to initialize client:', err.message);
    isConnected = false;
    return false;
  }
}

/**
 * Fetches recent messages from monitored channels
 * 
 * NOTE: This is a backup/catch-up mechanism.
 * Real-time monitoring happens via messageCreate event.
 * 
 * @returns {Promise<Array>} - Array of new leads
 */
export async function monitorDiscordChannels() {
  const channelIds = (process.env.DISCORD_CHANNEL_IDS || '').split(',').map(id => id.trim());
  
  if (channelIds.length === 0 || channelIds[0] === '') {
    console.log('[Discord] No channels configured, skipping');
    return [];
  }
  
  // Initialize client if not connected
  const connected = await initializeDiscordClient();
  if (!connected) {
    return [];
  }
  
  console.log(`[Discord] Fetching recent messages from ${channelIds.length} channels`);
  const allNewLeads = [];
  
  // Fetch recent messages from each channel
  for (const channelId of channelIds) {
    try {
      const channel = await discordClient.channels.fetch(channelId);
      
      if (!channel || !channel.isTextBased()) {
        console.log(`[Discord] Channel ${channelId} not found or not text-based`);
        continue;
      }
      
      // Fetch last 50 messages (Discord API limit per request)
      const messages = await channel.messages.fetch({ limit: 50 });
      
      console.log(`[Discord] Processing ${messages.size} messages from ${channel.name}`);
      
      for (const [, message] of messages) {
        // Skip bot messages
        if (message.author.bot) continue;
        
        const lead = await processDiscordMessage(message);
        if (lead) {
          allNewLeads.push(lead);
        }
      }
      
      // Wait 2 seconds between channels
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (err) {
      console.error(`[Discord] Error fetching from channel ${channelId}:`, err.message);
    }
  }
  
  console.log(`[Discord] Monitoring complete. New leads: ${allNewLeads.length}`);
  return allNewLeads;
}

/**
 * Closes Discord client connection
 */
export async function closeDiscordClient() {
  if (discordClient) {
    discordClient.destroy();
    discordClient = null;
    isConnected = false;
    console.log('[Discord] Client disconnected');
  }
}

export default monitorDiscordChannels;