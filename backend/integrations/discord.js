import { Client, GatewayIntentBits } from 'discord.js';
import { matchKeyword } from '../config/keywords.js';
import { generateContentHash, generatePlatformId } from '../utils/dedup.js';

/**
 * Discord Integration
 * 
 * Monitors Discord servers for keyword matches
 * 
 * SETUP:
 * 1. Go to https://discord.com/developers/applications
 * 2. Click "New Application"
 * 3. Go to "Bot" section and create a bot
 * 4. Copy token and add to .env: DISCORD_BOT_TOKEN=your_token
 * 5. Under "Privileged Gateway Intents", enable:
 *    - MESSAGE CONTENT INTENT
 *    - GUILD MESSAGES
 * 6. Go to OAuth2 → URL Generator
 * 7. Select scopes: bot
 * 8. Select permissions: Read Messages, Read Message History
 * 9. Copy the generated URL and use it to invite bot to your servers
 * 10. Right-click channels (with Developer Mode on) to copy channel IDs
 * 11. Add to .env: DISCORD_CHANNEL_IDS=id1,id2,id3
 */

let discordClient = null;
let monitoredMessages = [];

/**
 * Initialize Discord client
 */
function initDiscordClient() {
  if (!process.env.DISCORD_BOT_TOKEN) {
    console.warn('⚠️ Discord: DISCORD_BOT_TOKEN not configured - skipping Discord monitoring');
    return null;
  }
  
  try {
    // Create Discord client with necessary intents
    discordClient = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent // Required to read message content
      ]
    });
    
    // Login to Discord
    discordClient.login(process.env.DISCORD_BOT_TOKEN);
    
    console.log('✅ Discord client initialized');
    return discordClient;
  } catch (error) {
    console.error('❌ Discord initialization failed:', error.message);
    return null;
  }
}

/**
 * Fetch recent messages from monitored Discord channels
 * @returns {Array} - Array of lead objects
 */
export async function fetchDiscordLeads() {
  if (!discordClient || !discordClient.isReady()) {
    return [];
  }
  
  const leads = [];
  
  try {
    // Process buffered messages
    for (const msg of monitoredMessages) {
      const keyword = matchKeyword(msg.content);
      
      if (keyword) {
        leads.push({
          title: msg.content.substring(0, 200),
          source: 'discord',
          author: msg.author.username,
          keywordMatched: keyword,
          url: msg.url, // Discord message URL
          platformId: generatePlatformId('discord', msg.id),
          contentHash: generateContentHash(msg.content)
        });
      }
    }
    
    // Clear processed messages
    monitoredMessages = [];
    
    console.log(`✅ Discord: Found ${leads.length} leads`);
    
  } catch (error) {
    console.error('❌ Discord error:', error.message);
  }
  
  return leads;
}

/**
 * Start monitoring Discord channels
 * This runs continuously in the background
 */
export function startDiscordMonitoring() {
  const client = discordClient || initDiscordClient();
  
  if (!client) {
    return;
  }
  
  // Wait for client to be ready
  client.once('ready', () => {
    console.log(`✅ Discord bot logged in as ${client.user.tag}`);
    
    // Get channel IDs from environment
    const channelIds = process.env.DISCORD_CHANNEL_IDS?.split(',').map(id => id.trim()) || [];
    
    if (channelIds.length === 0) {
      console.warn('⚠️ Discord: No channel IDs configured in DISCORD_CHANNEL_IDS');
      return;
    }
    
    console.log(`✅ Discord: Monitoring ${channelIds.length} channel(s)`);
  });
  
  // Listen for new messages
  client.on('messageCreate', (message) => {
    // Ignore bot messages
    if (message.author.bot) return;
    
    // Check if message is in monitored channels
    const channelIds = process.env.DISCORD_CHANNEL_IDS?.split(',').map(id => id.trim()) || [];
    
    if (channelIds.includes(message.channel.id)) {
      monitoredMessages.push(message);
    }
  });
  
  console.log('✅ Discord monitoring started');
}