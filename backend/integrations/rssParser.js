// RSS feed parsing and processing
// Fetches RSS feeds, validates opportunities, creates leads
// Triggers alerts immediately after successful creation

const Parser = require('rss-parser');
const Lead = require('../models/Lead');
const {
  validateOpportunity,
  cleanText,
  extractPlatformId,
  validateLeadData
} = require('../utils/validators');
const { sendAlerts } = require('../alerts/alertManager');

// -------------------------------------
// RSS PARSER CONFIG
// -------------------------------------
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
  timeout: 10000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (LeadMonitorBot)',
    'Accept': 'application/rss+xml, application/xml, text/xml'
  }
});

// -------------------------------------
// FETCH FEED
// -------------------------------------
const parseFeed = async (feedUrl, sourceName) => {
  try {
    console.log(`📡 Fetching RSS: ${sourceName}`);
    const feed = await parser.parseURL(feedUrl);

    if (!feed?.items?.length) {
      console.log(`⚠️ No items in feed: ${sourceName}`);
      return { success: true, items: [], error: null };
    }

    console.log(`✅ ${feed.items.length} items fetched from ${sourceName}`);
    return { success: true, items: feed.items, error: null };

  } catch (error) {
    console.error(`❌ RSS fetch failed (${sourceName}):`, error.message);
    return { success: false, items: [], error: error.message };
  }
};

// -------------------------------------
// PROCESS SINGLE ITEM
// -------------------------------------
const processRssItem = async (item, sourceName) => {
  try {
    const title = cleanText(item.title || '');
    const description = cleanText(item.description || item.contentEncoded || '');
    const url = item.link || item.guid || '';
    const author = item.author || item.creator || 'Unknown';
    const platformId = extractPlatformId(item);

    if (!platformId || !title || !url) {
      return null;
    }

    const validation = validateOpportunity({ title, description });
    if (!validation.isValid) {
      return null;
    }

    const leadData = {
      title,
      source: sourceName,
      author,
      keywordMatched: validation.matchedKeyword,
      url,
      platformId,
      description,
      alertSent: false
    };

    const dataValidation = validateLeadData(leadData);
    if (!dataValidation.isValid) {
      console.error('⚠️ Invalid lead data:', dataValidation.errors);
      return null;
    }

    // -------------------------------------
    // DEDUPLICATED CREATE
    // -------------------------------------
    const lead = await Lead.createIfUnique(leadData);

    if (!lead) {
      return null; // duplicate
    }

    console.log(`🎯 NEW LEAD CREATED`);
    console.log(`   Title: ${lead.title}`);
    console.log(`   Source: ${lead.source}`);
    console.log(`   Keyword: ${lead.keywordMatched}`);

    // -------------------------------------
    // SEND ALERTS (SAFE)
    // -------------------------------------
    try {
      await sendAlerts(lead);
    } catch (alertError) {
      console.error('❌ Alert dispatch failed:', alertError.message);
    }

    return lead;

  } catch (error) {
    console.error('❌ RSS item processing error:', error.message);
    return null;
  }
};

// -------------------------------------
// PROCESS SINGLE FEED
// -------------------------------------
const processFeed = async (feedConfig) => {
  const { url, source } = feedConfig;

  const stats = {
    processed: 0,
    created: 0,
    errors: []
  };

  const result = await parseFeed(url, source);
  if (!result.success) {
    stats.errors.push(result.error);
    return stats;
  }

  for (const item of result.items) {
    stats.processed++;

    const lead = await processRssItem(item, source);
    if (lead) stats.created++;

    await new Promise(r => setTimeout(r, 150));
  }

  console.log(`📊 ${source}: ${stats.created}/${stats.processed} new leads`);
  return stats;
};

// -------------------------------------
// PROCESS MULTIPLE FEEDS
// -------------------------------------
const processMultipleFeeds = async (feedConfigs) => {
  console.log(`\n🔄 Processing ${feedConfigs.length} feeds`);

  const aggregate = {
    totalProcessed: 0,
    totalCreated: 0,
    feedsProcessed: 0,
    feedsFailed: 0,
    errors: []
  };

  for (const feed of feedConfigs) {
    const stats = await processFeed(feed);

    aggregate.totalProcessed += stats.processed;
    aggregate.totalCreated += stats.created;
    aggregate.feedsProcessed++;

    if (stats.errors.length) {
      aggregate.feedsFailed++;
      aggregate.errors.push(...stats.errors);
    }

    await new Promise(r => setTimeout(r, 2000));
  }

  console.log(`\n✅ RSS RUN COMPLETE`);
  console.log(`   Items Checked: ${aggregate.totalProcessed}`);
  console.log(`   New Leads: ${aggregate.totalCreated}`);
  console.log(`   Feeds Failed: ${aggregate.feedsFailed}`);

  return aggregate;
};

// -------------------------------------
// TEST HELPER
// -------------------------------------
const testFeed = async (feedUrl, sourceName = 'Test Feed') => {
  console.log(`🧪 Testing RSS: ${sourceName}`);
  return processFeed({ url: feedUrl, source: sourceName });
};

module.exports = {
  parseFeed,
  processRssItem,
  processFeed,
  processMultipleFeeds,
  testFeed
};
