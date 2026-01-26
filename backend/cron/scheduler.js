// Cron job scheduler for RSS polling
// Runs every 5 minutes to fetch new opportunities
// Sequential processing to avoid rate limits and ensure restart-safety

const cron = require('node-cron');
const { processMultipleFeeds } = require('../integrations/rssParser');
const { getAllFeeds } = require('../utils/rssFeeds');

// Track scheduler state
let isRunning = false;
let lastRunTime = null;
let cronJob = null;

/**
 * RSS polling job
 * Fetches all configured RSS feeds and processes them
 * Only runs if previous execution is complete (prevents overlap)
 */
const rssPollJob = async () => {
  // Prevent concurrent executions
  if (isRunning) {
    console.log('⏭️  Skipping RSS poll - previous job still running');
    return;
  }

  isRunning = true;
  const startTime = new Date();

  try {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`🚀 RSS POLL STARTED: ${startTime.toISOString()}`);
    console.log('='.repeat(80));

    // Get all feed configurations
    const feeds = getAllFeeds();
    console.log(`📋 Configured feeds: ${feeds.length}`);

    // Process all feeds sequentially
    const stats = await processMultipleFeeds(feeds);

    const endTime = new Date();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log(`\n${'='.repeat(80)}`);
    console.log(`✅ RSS POLL COMPLETED: ${endTime.toISOString()}`);
    console.log(`⏱️  Duration: ${duration}s`);
    console.log(`📊 Summary:`);
    console.log(`   - Feeds Processed: ${stats.feedsProcessed}/${feeds.length}`);
    console.log(`   - Total Items: ${stats.totalProcessed}`);
    console.log(`   - New Opportunities: ${stats.totalCreated}`);
    
    if (stats.feedsFailed > 0) {
      console.log(`   - Failed Feeds: ${stats.feedsFailed}`);
    }
    
    console.log('='.repeat(80) + '\n');

    lastRunTime = endTime;

  } catch (error) {
    console.error('❌ RSS poll job error:', error);
  } finally {
    isRunning = false;
  }
};

/**
 * Start cron jobs
 * Initializes the scheduler and runs initial poll
 */
const startCronJobs = () => {
  console.log('⏰ Starting cron scheduler...');

  // Validate cron expression
  const cronExpression = '*/5 * * * *'; // Every 5 minutes

  if (!cron.validate(cronExpression)) {
    throw new Error('Invalid cron expression');
  }

  // Create cron job
  cronJob = cron.schedule(cronExpression, rssPollJob, {
    scheduled: true,
    timezone: 'UTC' // Use UTC to avoid timezone confusion
  });

  console.log(`✅ Cron job scheduled: Every 5 minutes (UTC)`);
  console.log(`⏰ Next run: ${getNextRunTime()}`);

  // Run initial poll immediately on startup
  // This ensures fresh data after server restart
  console.log('\n🔄 Running initial RSS poll...');
  setTimeout(() => {
    rssPollJob();
  }, 5000); // 5 second delay to allow services to initialize
};

/**
 * Stop cron jobs
 * Used during graceful shutdown
 */
const stopCronJobs = () => {
  if (cronJob) {
    cronJob.stop();
    console.log('⏸️  Cron jobs stopped');
  }
};

/**
 * Get next scheduled run time
 * 
 * @returns {String} - ISO timestamp of next run
 */
const getNextRunTime = () => {
  if (!lastRunTime) {
    return 'Not yet run';
  }

  const next = new Date(lastRunTime);
  next.setMinutes(next.getMinutes() + 5);
  
  return next.toISOString();
};

/**
 * Get scheduler status
 * Used for monitoring and admin dashboard
 * 
 * @returns {Object} - Scheduler status
 */
const getSchedulerStatus = () => {
  return {
    isRunning,
    lastRunTime: lastRunTime ? lastRunTime.toISOString() : null,
    nextRunTime: getNextRunTime(),
    cronExpression: '*/5 * * * *',
    timezone: 'UTC'
  };
};

/**
 * Manually trigger RSS poll
 * Used for testing or immediate refresh
 * 
 * @returns {Promise<void>}
 */
const triggerManualPoll = async () => {
  console.log('🔧 Manual RSS poll triggered');
  await rssPollJob();
};

module.exports = {
  startCronJobs,
  stopCronJobs,
  getSchedulerStatus,
  triggerManualPoll
};