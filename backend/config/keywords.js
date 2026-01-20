/**
 * Keyword Configuration
 * 
 * Central list of keywords to monitor across all platforms
 * All matches are case-insensitive
 * 
 * Add or remove keywords here to change what leads are captured
 */

const keywords = [
  'hiring developer',
  'need freelancer',
  'looking for MERN developer',
  'hiring react developer',
  'hiring node developer',
  'hiring full stack',
  'need web developer',
  'looking for programmer',
  'hiring software engineer',
  'need frontend developer',
  'need backend developer',
  'looking for coder',
  'project developer needed',
  'hiring javascript developer'
];

/**
 * Check if text matches any keyword (case-insensitive)
 * @param {string} text - Text to check
 * @returns {string|null} - Matched keyword or null
 */
export function matchKeyword(text) {
  if (!text) return null;
  
  const lowerText = text.toLowerCase();
  
  for (const keyword of keywords) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return keyword;
    }
  }
  
  return null;
}

export default keywords;