import crypto from 'crypto';

/**
 * Deduplication Utilities
 * 
 * Provides content hashing for cross-platform deduplication
 */

/**
 * Normalize text for consistent hashing
 * - Converts to lowercase
 * - Removes extra whitespace
 * - Removes special characters
 * @param {string} text - Text to normalize
 * @returns {string} - Normalized text
 */
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/[^\w\s]/g, '') // Remove special characters
    .trim();
}

/**
 * Generate SHA-256 hash of normalized content
 * This prevents duplicate content across platforms
 * @param {string} text - Text to hash
 * @returns {string} - SHA-256 hash
 */
export function generateContentHash(text) {
  const normalized = normalizeText(text);
  return crypto
    .createHash('sha256')
    .update(normalized)
    .digest('hex');
}

/**
 * Generate platform-specific unique ID
 * @param {string} source - Platform name (twitter/telegram/discord)
 * @param {string} id - Platform-specific ID
 * @returns {string} - Unique platform ID
 */
export function generatePlatformId(source, id) {
  return `${source}_${id}`;
}