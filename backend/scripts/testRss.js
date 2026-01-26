// Test RSS feed parsing
// Run: node scripts/testRss.js
// Fetches and validates a sample RSS feed

require('dotenv').config();
const mongoose = require('mongoose');
const { testFeed, processMultipleFeeds } = require('../integrations/rssParser');
const { getAllFeeds, getFeedCount } = require('../utils/rssFeeds');

/**
 * Test RSS feed parsing
 */
const testRssParsing = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('RSS FEED PARSING TEST');
  console.log('='.repeat(80) + '\n');

  try {
    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('-'.repeat(80) + '\n');

    // Get all feeds
    const feeds = getAllFeeds();
    console.log(`📋 Total configured feeds: ${getFeedCount()}`);
    console.log(`\nFeed sources:`);
    feeds.forEach((feed, index) => {
      console.log(`  ${index + 1}. ${feed.source} (${feed.category})`);
    });

    console.log('\n' + '-'.repeat(80) + '\n');

    // Test single feed first
    console.log('🧪 Testing single feed (Upwork - JavaScript)...\n');
    const testFeedUrl = 'https://www.upwork.com/ab/feed/jobs/rss?q=javascript&sort=recency';
    await testFeed(testFeedUrl, 'Upwork - JavaScript Test');

    console.log('\n' + '-'.repeat(80) + '\n');

    // Ask user if they want to test all feeds
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const answer = await new Promise((resolve) => {
      rl.question('Do you want to test ALL feeds? This will take several minutes (y/n): ', (ans) => {
        rl.close();
        resolve(ans.toLowerCase());
      });
    });

    if (answer === 'y' || answer === 'yes') {
      console.log('\n' + '='.repeat(80));
      console.log('TESTING ALL RSS FEEDS');
      console.log('='.repeat(80) + '\n');
      console.log('⚠️  This will take 5-10 minutes depending on network speed.');
      console.log('⚠️  Each feed has a 2-second delay to avoid rate limits.\n');

      const stats = await processMultipleFeeds(feeds);

      console.log('\n' + '='.repeat(80));
      console.log('COMPLETE TEST RESULTS');
      console.log('='.repeat(80) + '\n');
      console.log(`Total Feeds: ${feeds.length}`);
      console.log(`Feeds Processed: ${stats.feedsProcessed}`);
      console.log(`Feeds Failed: ${stats.feedsFailed}`);
      console.log(`Total Items: ${stats.totalProcessed}`);
      console.log(`New Leads Created: ${stats.totalCreated}`);
      console.log(`Success Rate: ${((stats.feedsProcessed - stats.feedsFailed) / stats.feedsProcessed * 100).toFixed(1)}%`);

      if (stats.errors.length > 0) {
        console.log('\n⚠️  Errors encountered:');
        stats.errors.forEach((error, index) => {
          console.log(`  ${index + 1}. ${error}`);
        });
      }

      console.log('\n' + '='.repeat(80) + '\n');

      if (stats.totalCreated > 0) {
        console.log('✅ RSS feeds are working!');
        console.log(`${stats.totalCreated} new opportunities were found and saved.`);
        console.log('Alerts should have been sent for each new opportunity.\n');
      } else {
        console.log('⚠️  No new opportunities found.');
        console.log('This is normal if:');
        console.log('  - You ran this test recently (duplicates are filtered)');
        console.log('  - No matching opportunities were posted');
        console.log('  - All opportunities were filtered out (senior-level, etc.)\n');
      }
    } else {
      console.log('\n✅ Single feed test complete.');
      console.log('To test all feeds, run this script again and answer "y".\n');
    }

  } catch (error) {
    console.error('\n❌ Test error:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  } finally {
    // Cleanup
    await mongoose.connection.close();
    console.log('👋 MongoDB connection closed.');
    process.exit(0);
  }
};

// Run test
testRssParsing();