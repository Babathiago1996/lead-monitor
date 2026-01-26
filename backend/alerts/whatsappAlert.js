// WhatsApp integration using Baileys library
// Provides personal WhatsApp messaging without Business API fees
// Session persistence ensures restart-safety

const makeWASocket = require('@whiskeysockets/baileys').default;
const {
  DisconnectReason,
  useMultiFileAuthState,
  makeInMemoryStore,
  Browsers
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');

// WhatsApp socket instance
let sock = null;
let isConnected = false;
let qrGenerated = false;

// Recipient phone number from environment (format: 2348012345678@s.whatsapp.net)
const WHATSAPP_RECIPIENT = process.env.WHATSAPP_RECIPIENT;

// Auth state directory for session persistence
const AUTH_DIR = path.join(__dirname, '..', 'whatsapp_auth');

/**
 * Check if WhatsApp is configured
 * 
 * @returns {Boolean} - true if configured
 */
const isWhatsAppConfigured = () => {
  return !!WHATSAPP_RECIPIENT;
};

/**
 * Ensure auth directory exists
 * Creates directory if it doesn't exist
 */
const ensureAuthDir = () => {
  if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    console.log('📁 WhatsApp auth directory created');
  }
};

/**
 * Format lead data into WhatsApp message
 * Uses WhatsApp formatting (bold, italic)
 * 
 * @param {Object} lead - Lead object from database
 * @returns {String} - Formatted message
 */
const formatWhatsAppMessage = (lead) => {
  let message = `🎯 *NEW OPPORTUNITY*\n\n`;
  message += `*${lead.title}*\n\n`;
  message += `📍 *Source:* ${lead.source}\n`;
  message += `💼 *Matched Skill:* ${lead.keywordMatched}\n`;
  message += `⏰ *Posted:* ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' })}\n\n`;
  
  if (lead.description) {
    const desc = lead.description.substring(0, 200);
    message += `📝 ${desc}${lead.description.length > 200 ? '...' : ''}\n\n`;
  }
  
  message += `🔗 *Apply Now:*\n${lead.url}\n\n`;
  message += `_Act fast - opportunities fill quickly!_`;

  return message;
};

/**
 * Initialize WhatsApp connection
 * Sets up Baileys socket with session persistence
 * Displays QR code for first-time authentication
 */
const initializeWhatsApp = async () => {
  if (!isWhatsAppConfigured()) {
    console.log('⚠️  WhatsApp not configured - alerts disabled');
    console.log('   Set WHATSAPP_RECIPIENT in .env (format: 2348012345678@s.whatsapp.net)');
    return;
  }

  try {
    ensureAuthDir();

    // Load authentication state
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);

    // Create WhatsApp socket
    sock = makeWASocket({
      auth: state,
      // Reduce logging noise
      logger: pino({ level: 'silent' }),
      // Browser identification
      browser: Browsers.macOS('Desktop'),
      // Print QR in terminal
      printQRInTerminal: false,
      // Connection options
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 30000
    });

    // ========================================
    // CONNECTION EVENT HANDLERS
    // ========================================

    // Handle QR code generation
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      // Display QR code
      if (qr && !qrGenerated) {
        console.log('\n' + '='.repeat(80));
        console.log('📱 WHATSAPP QR CODE - Scan with your phone:');
        console.log('='.repeat(80));
        qrcode.generate(qr, { small: true });
        console.log('='.repeat(80));
        console.log('1. Open WhatsApp on your phone');
        console.log('2. Tap Menu (⋮) > Linked Devices');
        console.log('3. Tap "Link a Device"');
        console.log('4. Scan the QR code above');
        console.log('='.repeat(80) + '\n');
        qrGenerated = true;
      }

      // Handle connection state changes
      if (connection === 'close') {
        isConnected = false;
        
        const shouldReconnect = 
          lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;

        console.log('❌ WhatsApp connection closed');
        
        if (shouldReconnect) {
          console.log('🔄 Reconnecting to WhatsApp...');
          setTimeout(() => initializeWhatsApp(), 5000);
        } else {
          console.log('⚠️  WhatsApp logged out - please scan QR code again');
          qrGenerated = false;
        }
      } else if (connection === 'open') {
        isConnected = true;
        qrGenerated = false;
        console.log('✅ WhatsApp connected successfully');
      }
    });

    // Save credentials when updated
    sock.ev.on('creds.update', saveCreds);

    // Handle messages (optional - for debugging)
    sock.ev.on('messages.upsert', async (m) => {
      // Can be used to handle incoming messages if needed
      // Currently not required for alert-only functionality
    });

  } catch (error) {
    console.error('❌ WhatsApp initialization error:', error.message);
    isConnected = false;
  }
};

/**
 * Send alert via WhatsApp
 * Uses Baileys to send message to configured recipient
 * 
 * @param {Object} lead - Lead object
 * @returns {Object} - { success: Boolean, error: String }
 */
const sendWhatsAppAlert = async (lead) => {
  // Check configuration
  if (!isWhatsAppConfigured()) {
    console.log('⚠️  WhatsApp not configured - skipping alert');
    return {
      success: false,
      error: 'WhatsApp not configured'
    };
  }

  // Check connection status
  if (!isConnected || !sock) {
    console.log('⚠️  WhatsApp not connected - skipping alert');
    return {
      success: false,
      error: 'WhatsApp not connected'
    };
  }

  try {
    const message = formatWhatsAppMessage(lead);

    // Send message
    await sock.sendMessage(WHATSAPP_RECIPIENT, {
      text: message
    });

    console.log(`✅ WhatsApp alert sent: ${lead.title.substring(0, 50)}...`);

    return {
      success: true,
      error: null
    };

  } catch (error) {
    console.error('❌ WhatsApp alert error:', error.message);
    
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Test WhatsApp configuration
 * Sends a test message to verify setup
 * 
 * @returns {Object} - { success: Boolean, error: String }
 */
const testWhatsAppConfig = async () => {
  if (!isWhatsAppConfigured()) {
    return {
      success: false,
      error: 'WhatsApp not configured. Set WHATSAPP_RECIPIENT in .env'
    };
  }

  if (!isConnected || !sock) {
    return {
      success: false,
      error: 'WhatsApp not connected. Please scan QR code first.'
    };
  }

  try {
    const testMessage = `✅ *WhatsApp Alert System Test*\n\n` +
                       `Your job alert system is configured correctly!\n\n` +
                       `You will receive new opportunities here.\n\n` +
                       `_Test Time: ${new Date().toISOString()}_`;

    await sock.sendMessage(WHATSAPP_RECIPIENT, {
      text: testMessage
    });

    console.log('✅ WhatsApp test message sent successfully');

    return {
      success: true,
      error: null
    };

  } catch (error) {
    console.error('❌ WhatsApp test error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Get WhatsApp connection status
 * 
 * @returns {Object} - Status information
 */
const getWhatsAppStatus = () => {
  return {
    configured: isWhatsAppConfigured(),
    connected: isConnected,
    recipient: WHATSAPP_RECIPIENT || 'Not configured'
  };
};

/**
 * Disconnect WhatsApp
 * Used during graceful shutdown
 */
const disconnectWhatsApp = async () => {
  if (sock) {
    try {
      await sock.logout();
      console.log('✅ WhatsApp disconnected');
    } catch (error) {
      console.error('❌ WhatsApp disconnect error:', error.message);
    }
  }
};

module.exports = {
  initializeWhatsApp,
  sendWhatsAppAlert,
  testWhatsAppConfig,
  getWhatsAppStatus,
  disconnectWhatsApp,
  isWhatsAppConfigured
};