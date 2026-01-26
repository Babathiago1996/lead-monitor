// server/utils/validators.js
// Validation utilities for filtering opportunities
// Implements STRICT filtering rules to ensure only real income opportunities pass through
// Rejects noise, articles, tutorials, scams, and irrelevant content

/**
 * Keywords that indicate REAL income opportunities
 * These must appear in title or description for opportunity to be considered
 */
const VALID_SKILLS = [
  'html',
  'css',
  'javascript',
  'react',
  'node',
  'nodejs',
  'website',
  'landing page',
  'api',
  'integration',
  'bug fix',
  'bugfix',
  'frontend',
  'backend',
  'full stack',
  'fullstack',
  'web development',
  'web developer',
  'crypto',
  'blockchain',
  'smart contract',
  'web3',
  'solidity',
  'bounty',
  'freelance',
  'contract',
  'gig',
  'task',
  'project'
];

/**
 * HARD REJECT keywords
 * If ANY of these appear in title or description → IMMEDIATE REJECTION
 * These indicate content/noise, not real opportunities
 */
const REJECT_KEYWORDS = [
  'article',
  'blog',
  'guide',
  'tutorial',
  'course',
  'learning',
  'lesson',
  'webinar',
  'newsletter',
  'podcast',
  'video',
  'youtube',
  'payment required',
  'pay to apply',
  'subscription',
  'premium only',
  'members only',
  'unpaid',
  'volunteer',
  'internship',
  'senior only',
  'principal',
  'staff engineer',
  'lead engineer',
  'resume database',
  'talent pool',
  'invite only',
  'waitlist',
  'coming soon',
  'expired',
  'filled',
  'closed'
];

/**
 * Location-based reject terms
 * Platforms/listings that explicitly exclude Nigeria or Africa
 */
const LOCATION_REJECTS = [
  'us only',
  'usa only',
  'uk only',
  'eu only',
  'europe only',
  'no africa',
  'no nigeria',
  'excluding africa',
  'african applicants not eligible',
  'restricted to',
  'citizens only'
];

/**
 * Senior-level indicators
 * Opportunities requiring 5+ years or senior titles
 */
const SENIOR_INDICATORS = [
  'senior',
  'sr.',
  'staff',
  'principal',
  'lead',
  'architect',
  'director',
  'head of',
  '5+ years',
  '5 years+',
  '7+ years',
  '10+ years',
  'experienced',
  'expert level'
];

/**
 * Check if text contains any keyword from array
 * Case-insensitive search
 * 
 * @param {String} text - Text to search in
 * @param {Array} keywords - Keywords to search for
 * @returns {Boolean} - true if any keyword found
 */
const containsAny = (text, keywords) => {
  if (!text) return false;
  
  const lowerText = text.toLowerCase();
  return keywords.some(keyword => lowerText.includes(keyword.toLowerCase()));
};

/**
 * Check if opportunity matches valid skill keywords
 * Must match at least ONE skill to proceed
 * 
 * @param {String} title - Opportunity title
 * @param {String} description - Opportunity description
 * @returns {String|null} - Matched keyword or null
 */
const getMatchedSkill = (title, description) => {
  const combinedText = `${title} ${description}`.toLowerCase();
  
  for (const skill of VALID_SKILLS) {
    if (combinedText.includes(skill.toLowerCase())) {
      return skill;
    }
  }
  
  return null;
};

/**
 * MAIN VALIDATION FUNCTION
 * Applies ALL filtering rules
 * Returns validation result with reason if rejected
 * 
 * @param {Object} item - RSS feed item
 * @param {String} item.title - Opportunity title
 * @param {String} item.description - Opportunity description
 * @returns {Object} - { isValid: Boolean, reason: String, matchedKeyword: String }
 */
const validateOpportunity = (item) => {
  const { title = '', description = '' } = item;
  
  const combinedText = `${title} ${description}`;

  // ========================================
  // RULE 1: Check for hard reject keywords
  // ========================================
  if (containsAny(combinedText, REJECT_KEYWORDS)) {
    return {
      isValid: false,
      reason: 'Contains reject keyword (article/blog/tutorial/etc)',
      matchedKeyword: null
    };
  }

  // ========================================
  // RULE 2: Check for location restrictions
  // ========================================
  if (containsAny(combinedText, LOCATION_REJECTS)) {
    return {
      isValid: false,
      reason: 'Location restricted (excludes Nigeria/Africa)',
      matchedKeyword: null
    };
  }

  // ========================================
  // RULE 3: Check for senior-only positions
  // ========================================
  if (containsAny(combinedText, SENIOR_INDICATORS)) {
    return {
      isValid: false,
      reason: 'Senior-level only',
      matchedKeyword: null
    };
  }

  // ========================================
  // RULE 4: Must match at least one valid skill
  // ========================================
  const matchedKeyword = getMatchedSkill(title, description);
  
  if (!matchedKeyword) {
    return {
      isValid: false,
      reason: 'No matching skills found',
      matchedKeyword: null
    };
  }

  // ========================================
  // PASSED ALL CHECKS
  // ========================================
  return {
    isValid: true,
    reason: 'Valid opportunity',
    matchedKeyword
  };
};

/**
 * Validate RSS feed URL
 * Ensures URL is properly formatted
 * 
 * @param {String} url - RSS feed URL
 * @returns {Boolean} - true if valid
 */
const isValidRssUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return false;
  }

  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch (error) {
    return false;
  }
};

/**
 * Clean and normalize text
 * Removes extra whitespace, special characters
 * 
 * @param {String} text - Text to clean
 * @returns {String} - Cleaned text
 */
const cleanText = (text) => {
  if (!text) return '';
  
  return text
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/[^\w\s\-.,!?@#$%&()'":;]/g, '') // Remove special chars except common punctuation
    .trim();
};

/**
 * Extract platform ID from RSS item
 * Tries multiple common fields in priority order
 * 
 * @param {Object} item - RSS feed item
 * @returns {String|null} - Platform ID or null
 */
const extractPlatformId = (item) => {
  // Priority order: guid > id > link
  return item.guid || item.id || item.link || null;
};

/**
 * Validate lead data before saving
 * Ensures all required fields are present
 * 
 * @param {Object} leadData - Lead data object
 * @returns {Object} - { isValid: Boolean, errors: Array }
 */
const validateLeadData = (leadData) => {
  const errors = [];

  if (!leadData.title || leadData.title.trim().length === 0) {
    errors.push('Title is required');
  }

  if (!leadData.source || leadData.source.trim().length === 0) {
    errors.push('Source is required');
  }

  if (!leadData.url || !isValidRssUrl(leadData.url)) {
    errors.push('Valid URL is required');
  }

  if (!leadData.platformId || leadData.platformId.trim().length === 0) {
    errors.push('Platform ID is required');
  }

  if (!leadData.keywordMatched || leadData.keywordMatched.trim().length === 0) {
    errors.push('Keyword match is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateOpportunity,
  isValidRssUrl,
  cleanText,
  extractPlatformId,
  validateLeadData,
  VALID_SKILLS,
  REJECT_KEYWORDS,
  LOCATION_REJECTS,
  SENIOR_INDICATORS
};