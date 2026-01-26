// RSS feed parsing and processing
// Fetches RSS feeds, validates opportunities, creates leads
// Implements strict deduplication and filtering

const Parser = require('rss-parser');
const Lead = require('../models/Lead');
const { 
  validateOpportunity, 
  cleanText, 
  extractPlatformId,
  validateLeadData 
} = require('../utils/validators');
const { sendAlerts } = require('../alerts/alertManager');

// Initialize RSS parser with custom fields
const parser = new Parser({
  customFields: {
    item: [
      ['guid', 'guid'],
      ['link', 'link'],
      ['pubDate', 'pubDate'],
      ['description', 'description'],
      ['content:encoded', 'contentEncoded'],
      ['author', 'author'],
      ['dc:creator', 'creator']
    ]
  },
  // Timeout after 10 seconds
  timeout: 10000,
  // Custom headers to avoid bot detection
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/rss+xml, application/xml, text/xml'
  }
});

/**
 * Parse a single RSS feed
 * Extracts items and validates them
 * 
 * @param {String} feedUrl - RSS feed URL
 * @param {String} sourceName - Display name for source
 * @returns {Object} - { success: Boolean, items: Array, error: String }
 */
const parseFeed = async (feedUrl, sourceName) => {
  try {
    console.log(`📡 Fetching feed: ${sourceName}`);
    
    const feed = await parser.parseURL(feedUrl);
    
    if (!feed || !feed.items || feed.items.length === 0) {
      console.log(`⚠️  No items found in feed: ${sourceName}`);
      return {
        success: true,
        items: [],
        error: null
      };
    }

    console.log(`✅ Fetched ${feed.items.length} items from ${sourceName}`);
    
    return {
      success: true,
      items: feed.items,
      error: null
    };
  } catch (error) {
    console.error(`❌ Error parsing feed ${sourceName}:`, error.message);
    
    return {
      success: false,
      items: [],
      error: error.message
    };
  }
};

/**
 * Process a single RSS item
 * Validates, deduplicates, and creates lead if valid
 * 
 * @param {Object} item - RSS feed item
 * @param {String} sourceName - Source display name
 * @returns {Object|null} - Created lead or null
 */
const processRssItem = async (item, sourceName) => {
  try {
    // Extract basic fields
    const title = cleanText(item.title || '');
    const description = cleanText(item.description || item.contentEncoded || '');
    const url = item.link || item.guid || '';
    const author = item.author || item.creator || 'Unknown';
    const platformId = extractPlatformId(item);

    // Validate platform ID exists
    if (!platformId) {
      console.log(`⏭️  Skipping item without platform ID: ${title.substring(0, 50)}...`);
      return null;
    }

    // Validate opportunity against filtering rules
    const validation = validateOpportunity({ title, description });
    
    if (!validation.isValid) {
      console.log(`⏭️  Rejected: ${title.substring(0, 50)}... - Reason: ${validation.reason}`);
      return null;
    }

    // Prepare lead data
    const leadData = {
      title,
      source: sourceName,
      author,
      keywordMatched: validation.matchedKeyword,
      url,
      platformId,
      description
    };

    // Validate lead data structure
    const dataValidation = validateLeadData(leadData);
    if (!dataValidation.isValid) {
      console.error(`⚠️  Invalid lead data:`, dataValidation.errors);
      return null;
    }

    // Create lead (with automatic deduplication)
    const lead = await Lead.createIfUnique(leadData);
    
    if (!lead) {
      // Duplicate detected, already logged in model
      return null;
    }

    // SUCCESS: New valid lead created
    console.log(`🎯 NEW OPPORTUNITY: ${title.substring(0, 60)}...`);
    console.log(`   Source: ${sourceName}`);
    console.log(`   Keyword: ${validation.matchedKeyword}`);
    console.log(`   URL: ${url}`);

    // Send alerts immediately
    await sendAlerts(lead);

    return lead;
  } catch (error) {
    console.error(`❌ Error processing RSS item:`, error.message);
    return null;
  }
};

/**
 * Process entire RSS feed
 * Fetches feed, validates all items, creates leads
 * 
 * @param {Object} feedConfig - Feed configuration { url, source, category }
 * @returns {Object} - { processed: Number, created: Number, errors: Array }
 */
const processFeed = async (feedConfig) => {
  const { url, source } = feedConfig;
  
  const stats = {
    processed: 0,
    created: 0,
    errors: []
  };

  try {
    // Parse feed
    const result = await parseFeed(url, source);
    
    if (!result.success) {
      stats.errors.push(result.error);
      return stats;
    }

    // Process each item sequentially (avoid race conditions)
    for (const item of result.items) {
      stats.processed++;
      
      const lead = await processRssItem(item, source);
      
      if (lead) {
        stats.created++;
      }
      
      // Small delay to avoid overwhelming database
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`📊 Feed stats for ${source}: ${stats.created} new leads from ${stats.processed} items`);
    
  } catch (error) {
    console.error(`❌ Error processing feed ${source}:`, error.message);
    stats.errors.push(error.message);
  }

  return stats;
};

/**
 * Process multiple feeds sequentially
 * Avoids parallel requests that could trigger rate limits
 * 
 * @param {Array} feedConfigs - Array of feed configurations
 * @returns {Object} - Aggregate stats
 */
const processMultipleFeeds = async (feedConfigs) => {
  console.log(`\n🔄 Processing ${feedConfigs.length} RSS feeds...`);
  
  const aggregateStats = {
    totalProcessed: 0,
    totalCreated: 0,
    feedsProcessed: 0,
    feedsFailed: 0,
    errors: []
  };

  // Process feeds one at a time
  for (const feedConfig of feedConfigs) {
    const stats = await processFeed(feedConfig);
    
    aggregateStats.totalProcessed += stats.processed;
    aggregateStats.totalCreated += stats.created;
    aggregateStats.feedsProcessed++;
    
    if (stats.errors.length > 0) {
      aggregateStats.feedsFailed++;
      aggregateStats.errors.push(...stats.errors);
    }
    
    // Delay between feeds to be polite to servers
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log(`\n✅ RSS Processing Complete:`);
  console.log(`   Feeds Processed: ${aggregateStats.feedsProcessed}`);
  console.log(`   Items Checked: ${aggregateStats.totalProcessed}`);
  console.log(`   New Leads: ${aggregateStats.totalCreated}`);
  if (aggregateStats.feedsFailed > 0) {
    console.log(`   Feeds Failed: ${aggregateStats.feedsFailed}`);
  }

  return aggregateStats;
};

/**
 * Test single feed (for debugging)
 * 
 * @param {String} feedUrl - RSS feed URL
 * @param {String} sourceName - Source name
 */
const testFeed = async (feedUrl, sourceName = 'Test Feed') => {
  console.log(`\n🧪 Testing feed: ${sourceName}`);
  
  const stats = await processFeed({ url: feedUrl, source: sourceName });
  
  console.log('\n📊 Test Results:');
  console.log(`   Items Processed: ${stats.processed}`);
  console.log(`   Leads Created: ${stats.created}`);
  console.log(`   Errors: ${stats.errors.length}`);
  
  if (stats.errors.length > 0) {
    console.log('\n❌ Errors encountered:');
    stats.errors.forEach(error => console.log(`   - ${error}`));
  }
};

module.exports = {
  parseFeed,
  processRssItem,
  processFeed,
  processMultipleFeeds,
  testFeed
};