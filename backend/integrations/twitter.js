// import { TwitterApi } from 'twitter-api-v2';
// import { matchKeyword } from '../config/keywords.js';
// import { generateContentHash, generatePlatformId } from '../utils/dedup.js';

// /**
//  * Twitter Integration
//  * 
//  * Fetches tweets matching keywords using Twitter API v2
//  * 
//  * SETUP:
//  * 1. Go to https://developer.twitter.com/en/portal/dashboard
//  * 2. Create a new project and app
//  * 3. Generate Bearer Token
//  * 4. Add to .env: TWITTER_BEARER_TOKEN=your_token
//  */

// let twitterClient = null;

// /**
//  * Initialize Twitter client
//  */
// function initTwitterClient() {
//   if (!process.env.TWITTER_BEARER_TOKEN) {
//     console.warn('⚠️ Twitter: TWITTER_BEARER_TOKEN not configured - skipping Twitter monitoring');
//     return null;
//   }
  
//   try {
//     twitterClient = new TwitterApi(process.env.TWITTER_BEARER_TOKEN);
//     console.log('✅ Twitter client initialized');
//     return twitterClient.readOnly;
//   } catch (error) {
//     console.error('❌ Twitter initialization failed:', error.message);
//     return null;
//   }
// }

// /**
//  * Fetch recent tweets matching keywords
//  * Rate limit: Max 450 requests per 15 minutes
//  * @returns {Array} - Array of lead objects
//  */
// export async function fetchTwitterLeads() {
//   const client = twitterClient || initTwitterClient();
  
//   if (!client) {
//     return [];
//   }
  
//   const leads = [];
  
//   try {
//     // Search for tweets with common job-related keywords
//     // Using OR operator to search multiple keywords in one request (saves API calls)
//     const searchQuery = 'hiring developer OR need freelancer OR looking for developer -is:retweet';
    
//     // Fetch recent tweets (last 7 days)
//     const tweets = await client.v2.search(searchQuery, {
//       'tweet.fields': ['created_at', 'author_id', 'text'],
//       'user.fields': ['username'],
//       expansions: ['author_id'],
//       max_results: 50 // Limit to avoid rate limits
//     });
    
//     // Process each tweet
//     for await (const tweet of tweets) {
//       const keyword = matchKeyword(tweet.text);
      
//       // Only save if it matches our exact keywords
//       if (keyword) {
//         const author = tweets.includes.users?.find(u => u.id === tweet.author_id);
        
//         leads.push({
//           title: tweet.text.substring(0, 200), // Limit title length
//           source: 'twitter',
//           author: author?.username || 'unknown',
//           keywordMatched: keyword,
//           url: `https://twitter.com/i/web/status/${tweet.id}`,
//           platformId: generatePlatformId('twitter', tweet.id),
//           contentHash: generateContentHash(tweet.text)
//         });
//       }
//     }
    
//     console.log(`✅ Twitter: Found ${leads.length} leads`);
    
//   } catch (error) {
//     // Handle rate limiting gracefully
//     if (error.code === 429) {
//       console.warn('⚠️ Twitter: Rate limit reached - will retry next cycle');
//     } else {
//       console.error('❌ Twitter error:', error.message);
//     }
//   }
  
//   return leads;
// }