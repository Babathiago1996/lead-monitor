// Test Telegram bot configuration
// Run: node scripts/testTelegram.js
// Sends a test message to verify setup

require('dotenv').config();
const { testTelegramConfig, getBotInfo } = require('../alerts/telegram');

/**
 * Test Telegram configuration
 */
const testTelegram = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('TELEGRAM BOT TEST');
  console.log('='.repeat(80) + '\n');

  // Check if configured
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    console.error('❌ Telegram not configured');
    console.log('\nPlease set the following in your .env file:');
    console.log('  TELEGRAM_BOT_TOKEN=your-bot-token');
    console.log('  TELEGRAM_CHAT_ID=your-chat-id');
    console.log('\nHow to get these values:');
    console.log('  1. Message @BotFather on Telegram');
    console.log('  2. Send /newbot and follow instructions');
    console.log('  3. Copy the bot token');
    console.log('  4. Message @userinfobot to get your chat ID\n');
    process.exit(1);
  }

  try {
    // Get bot info
    console.log('📡 Fetching bot information...');
    const botInfo = await getBotInfo();

    if (botInfo.success) {
      console.log('✅ Bot information retrieved:');
      console.log(`   Username: @${botInfo.bot.username}`);
      console.log(`   Name: ${botInfo.bot.first_name}`);
      console.log(`   ID: ${botInfo.bot.id}`);
    } else {
      console.error('❌ Failed to get bot info:', botInfo.error);
      process.exit(1);
    }

    // Send test message
    console.log('\n📤 Sending test message...');
    const result = await testTelegramConfig();

    if (result.success) {
      console.log('\n' + '='.repeat(80));
      console.log('✅ TEST SUCCESSFUL');
      console.log('='.repeat(80));
      console.log('\nCheck your Telegram app for the test message.');
      console.log('If you received it, your Telegram alerts are working correctly!\n');
    } else {
      console.log('\n' + '='.repeat(80));
      console.log('❌ TEST FAILED');
      console.log('='.repeat(80));
      console.error('\nError:', result.error);
      console.log('\nTroubleshooting:');
      console.log('  1. Verify your TELEGRAM_BOT_TOKEN is correct');
      console.log('  2. Verify your TELEGRAM_CHAT_ID is correct');
      console.log('  3. Make sure you\'ve started a chat with the bot');
      console.log('  4. Send /start to your bot on Telegram');
      console.log('  5. Check your internet connection\n');
      process.exit(1);
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    process.exit(1);
  }
};

// Run test
testTelegram();