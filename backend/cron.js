import cron from 'node-cron';
import Lead from './models/Lead.js';
import { fetchTwitterLeads } from './integrations/twitter.js';
import { fetchTelegramLeads } from './integrations/telegram.js';
import { fetchDiscordLeads } from './integrations/discord.js';
import { sendTelegramAlert, sendBatchTelegramAlert } from './alerts/telegramAlert.js';
import { sendEmailAlert, sendBatchEmailAlert } from './alerts/emailAlert.js';

/**
 * Cron Scheduler
 * 
 * Runs every 10 minutes to:
 * 1. Fetch leads from all platforms
 * 2. Save new leads to database (deduplication handled by unique indexes)
 * 3. Send alerts for new leads
 * 
 * Schedule format: * * * * *
 * ┬ ┬ ┬ ┬ ┬
 * │ │ │ │ │
 * │ │ │ │ └── Day of week (0 - 7) (0 or 7 is Sunday)
 * │ │ │ └──── Month (1 - 12)
 * │ │ └────── Day of month (1 - 31)
 * │ └──────── Hour (0 - 23)
 * └────────── Minute (0 - 59)
 */

let isProcessing = false; // Prevent concurrent runs

/**
 * Process and save leads from all platforms
 */
async function processLeads() {
  // Prevent concurrent processing
  if (isProcessing) {
    console.log('⏭️ Skipping - previous job still running');
    return;
  }
  
  isProcessing = true;
  console.log('\n🔄 Starting lead collection cycle...');
  
  try {
    const allLeads = [];
    
    // Fetch from all platforms (sequential to avoid rate limits)
    console.log('📱 Fetching from Twitter...');
    const twitterLeads = await fetchTwitterLeads();
    allLeads.push(...twitterLeads);
    
    console.log('💬 Fetching from Telegram...');
    const telegramLeads = await fetchTelegramLeads();
    allLeads.push(...telegramLeads);
    
    console.log('🎮 Fetching from Discord...');
    const discordLeads = await fetchDiscordLeads();
    allLeads.push(...discordLeads);
    
    console.log(`📊 Total leads found: ${allLeads.length}`);
    
    // Save leads and send alerts
    const newLeads = [];
    
    for (const leadData of allLeads) {
      try {
        // Try to save lead
        const lead = new Lead(leadData);
        await lead.save();
        
        console.log(`✅ New lead saved: ${lead.source} - ${lead.title.substring(0, 50)}...`);
        newLeads.push(lead);
        
      } catch (error) {
        // Duplicate lead (caught by unique indexes) - skip silently
        if (error.code === 11000) {
          // This is expected for duplicates
          continue;
        }
        
        console.error('❌ Error saving lead:', error.message);
      }
    }
    
    // Send alerts for new leads
    if (newLeads.length > 0) {
      console.log(`\n📢 Sending alerts for ${newLeads.length} new lead(s)...`);
      await sendAlerts(newLeads);
    } else {
      console.log('ℹ️ No new leads to alert');
    }
    
    console.log('✅ Lead collection cycle completed\n');
    
  } catch (error) {
    console.error('❌ Error in lead processing:', error);
  } finally {
    isProcessing = false;
  }
}

/**
 * Send alerts for new leads
 * @param {Array} leads - Array of new Lead documents
 */
async function sendAlerts(leads) {
  // Use batch alerts if more than 3 leads
  if (leads.length > 3) {
    // Send batch alerts
    const telegramSent = await sendBatchTelegramAlert(leads);
    const emailSent = await sendBatchEmailAlert(leads);
    
    // Mark all as alerted if at least one alert method succeeded
    if (telegramSent || emailSent) {
      for (const lead of leads) {
        lead.alertSent = true;
        await lead.save();
      }
      console.log('✅ Batch alerts sent successfully');
    }
  } else {
    // Send individual alerts
    for (const lead of leads) {
      const telegramSent = await sendTelegramAlert(lead);
      const emailSent = await sendEmailAlert(lead);
      
      // Mark as alerted if at least one alert method succeeded
      if (telegramSent || emailSent) {
        lead.alertSent = true;
        await lead.save();
        console.log(`✅ Alert sent for: ${lead.title.substring(0, 50)}...`);
      }
    }
  }
}

/**
 * Start the cron scheduler
 */
export function startScheduler() {
  // Run every 10 minutes: */10 * * * *
  // For testing, use: */1 * * * * (every minute)
  cron.schedule('*/10 * * * *', processLeads);
  
  console.log('⏰ Scheduler started - running every 10 minutes');
  
  // Run immediately on startup (optional)
  console.log('🚀 Running initial lead collection...');
  processLeads();
}

/**
 * Run a manual lead collection (for testing)
 */
export async function runManualCollection() {
  await processLeads();
}