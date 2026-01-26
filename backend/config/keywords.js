/**
 * KEYWORD CONFIGURATION
 * 
 * These keywords are used to filter job opportunities across all platforms:
 * - RSS feeds
 * - Telegram messages
 * - Discord messages
 * 
 * All matching is CASE-INSENSITIVE
 * 
 * HOW TO MODIFY:
 * 1. Add new keywords to the array below
 * 2. Restart the server
 * 3. Keywords will be applied to all future fetches
 * 
 * BEST PRACTICES:
 * - Use specific terms to reduce false positives
 * - Include variations (e.g., 'freelance', 'freelancer')
 * - Balance between broad and narrow terms
 */

export const keywords = [
  // Freelance & Contract Work
  'freelance',
  'freelancer',
  'contract',
  'contractor',
  'gig',
  'side project',
  'part-time',
  'part time',
  
  // Web Development & Design
  'web developer',
  'web development',
  'frontend',
  'front-end',
  'backend',
  'back-end',
  'full stack',
  'fullstack',
  'web design',
  'website design',
  'ui designer',
  'ux designer',
  'react developer',
  'node developer',
  
  // Remote Work
  'remote',
  'work from home',
  'distributed team',
  'remote job',
  'remote work',
  'anywhere',
  
  // Crypto & Web3
  'crypto',
  'web3',
  'blockchain',
  'solidity',
  'smart contract',
  'defi',
  'nft',
  'ethereum',
  'bitcoin',
  
  // General Tech Jobs
  'software engineer',
  'software developer',
  'programmer',
  'coding',
  'developer',
  'engineer',
  
  // Specific Opportunities
  'hiring',
  'job opening',
  'opportunity',
  'looking for',
  'seeking',
  'we are hiring',
  "we're hiring",
  
  // Nigeria-specific
  'nigeria',
  'nigerian',
  'lagos',
  'abuja',
  'usa',
  
  // Platforms
  'upwork',
  'fiverr',
  'toptal',
  'freelancer.com'
];

/**
 * Checks if text contains any of the configured keywords
 * 
 * @param {string} text - Text to search
 * @returns {string|null} - Matched keyword or null
 */
export function findMatchingKeyword(text) {
  if (!text || typeof text !== 'string') {
    return null;
  }
  
  // Convert text to lowercase for case-insensitive matching
  const lowerText = text.toLowerCase();
  
  // Find first matching keyword
  for (const keyword of keywords) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return keyword;
    }
  }
  
  return null;
}

/**
 * Checks if text matches any keyword
 * 
 * @param {string} text - Text to check
 * @returns {boolean} - True if any keyword matches
 */
export function hasKeywordMatch(text) {
  return findMatchingKeyword(text) !== null;
}

export default keywords;