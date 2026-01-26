import Parser from 'rss-parser';
import crypto from 'crypto';
import Lead from '../models/Lead.js';
import { findMatchingKeyword } from '../config/keywords.js';

/**
 * RSS FEED CONFIGURATION
 * 
 * Add or remove RSS feeds here. Each feed is fetched once per cron cycle.
 * 
 * IMPORTANT NOTES:
 * - All feeds are fetched sequentially (not in parallel) to avoid rate limits
 * - Feeds must be publicly accessible (no authentication required)
 * - Nigeria-friendly and global remote job sources prioritized
 * 
 * HOW TO ADD NEW FEEDS:
 * 1. Find the RSS feed URL (usually ends in .rss, .xml, or /feed)
 * 2. Add to the array below with a descriptive name
 * 3. Test the feed URL in a browser first to ensure it's accessible
 */
const RSS_FEEDS = [
  // Remote Job Boards
  { name: 'RemoteOK', url: 'https://remoteok.com/remote-dev-jobs.rss' },
  { name: 'We Work Remotely', url: 'https://weworkremotely.com/remote-jobs.rss' },
  
  // Tech Communities
  { name: 'Hacker News Jobs', url: 'https://hnrss.org/jobs' },
  { name: 'Indie Hackers', url: 'https://www.indiehackers.com/feed' },
  
  // Dev Communities
  { name: 'Dev.to Jobs', url: 'https://dev.to/feed/tag/jobs' },
  { name: 'Dev.to Remote', url: 'https://dev.to/feed/tag/remote' },
  { name: 'Dev.to Freelance', url: 'https://dev.to/feed/tag/freelance' },
  
  // Medium Tags
  { name: 'Medium Web Dev', url: 'https://medium.com/feed/tag/web-development' },
  { name: 'Medium Freelance', url: 'https://medium.com/feed/tag/freelancing' },
  { name: 'Medium Remote Work', url: 'https://medium.com/feed/tag/remote-work' }
];

// Initialize RSS parser
const parser = new Parser({
  timeout: 10000, // 10 second timeout per feed
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; JobAggregator/1.0)'
  }
});

/**
 * Normalizes text for content hashing
 * Removes special characters, extra spaces, and converts to lowercase
 * 
 * @param {string} text - Text to normalize
 * @returns {string} - Normalized text
 */
function normalizeText(text) {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '') // Remove special characters
    .replace(/\s+/g, ' '); // Collapse multiple spaces
}

/**
 * Generates SHA-256 hash of content for deduplication
 * 
 * @param {string} title - Lead title
 * @param {string} content - Lead content/description
 * @returns {string} - SHA-256 hash
 */
function generateContentHash(title, content = '') {
  const normalizedContent = normalizeText(title + ' ' + content);
  return crypto
    .createHash('sha256')
    .update(normalizedContent)
    .digest('hex');
}

/**
 * Fetches and processes a single RSS feed
 * 
 * @param {Object} feed - Feed configuration {name, url}
 * @returns {Promise<Array>} - Array of new leads saved
 */
async function fetchFeed(feed) {
  try {
    console.log(`[RSS] Fetching feed: ${feed.name}`);
    
    // Parse RSS feed
    const rssFeed = await parser.parseURL(feed.url);
    
    if (!rssFeed || !rssFeed.items || rssFeed.items.length === 0) {
      console.log(`[RSS] No items found in feed: ${feed.name}`);
      return [];
    }
    
    const newLeads = [];
    
    // Process each RSS item
    for (const item of rssFeed.items) {
      try {
        // Extract title and content
        const title = item.title || '';
        const content = item.contentSnippet || item.content || '';
        const combinedText = title + ' ' + content;
        
        // Check if any keyword matches
        const matchedKeyword = findMatchingKeyword(combinedText);
        
        if (!matchedKeyword) {
          continue; // Skip items that don't match any keyword
        }
        
        // Generate unique identifiers
        const platformId = item.guid || item.link || item.id;
        const contentHash = generateContentHash(title, content);
        
        if (!platformId) {
          console.log(`[RSS] Skipping item without identifier in ${feed.name}`);
          continue;
        }
        
        // Prepare lead object
        const leadData = {
          title: title.substring(0, 500), // Limit title length
          source: 'rss',
          author: feed.name,
          keywordMatched: matchedKeyword,
          url: item.link || '',
          platformId: `rss_${platformId}`,
          contentHash: contentHash,
          alertSent: false
        };
        
        // Attempt to save (will fail silently if duplicate due to unique indexes)
        try {
          const lead = new Lead(leadData);
          await lead.save();
          newLeads.push(lead);
          console.log(`[RSS] New lead saved: "${title.substring(0, 50)}..." from ${feed.name}`);
        } catch (err) {
          // Duplicate key error (11000) - expected, skip silently
          if (err.code === 11000) {
            // Lead already exists, skip
            continue;
          }
          // Log other errors
          console.error(`[RSS] Error saving lead from ${feed.name}:`, err.message);
        }
      } catch (itemErr) {
        console.error(`[RSS] Error processing item in ${feed.name}:`, itemErr.message);
      }
    }
    
    console.log(`[RSS] ${feed.name}: ${newLeads.length} new leads saved`);
    return newLeads;
    
  } catch (err) {
    console.error(`[RSS] Error fetching feed ${feed.name}:`, err.message);
    return [];
  }
}

/**
 * Fetches all configured RSS feeds sequentially
 * 
 * RATE LIMITING:
 * - Fetches ONE feed at a time (sequential, not parallel)
 * - 1 second delay between feeds
 * - Called once per cron cycle (every 10 minutes)
 * 
 * @returns {Promise<Array>} - Array of all new leads from all feeds
 */
export async function fetchAllRSSFeeds() {
  console.log(`[RSS] Starting RSS feed fetch cycle`);
  const allNewLeads = [];
  
  // Fetch each feed sequentially with delay
  for (const feed of RSS_FEEDS) {
    const leads = await fetchFeed(feed);
    allNewLeads.push(...leads);
    
    // Wait 1 second between feeds to be polite to servers
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log(`[RSS] Feed cycle complete. Total new leads: ${allNewLeads.length}`);
  return allNewLeads;
}

export default fetchAllRSSFeeds;