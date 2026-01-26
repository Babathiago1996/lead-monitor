// Lead model for storing job/gig opportunities
// Implements strict deduplication via platformId and contentHash
// Ensures no duplicate alerts are ever sent, even after restarts

const mongoose = require('mongoose');
const crypto = require('crypto');

const leadSchema = new mongoose.Schema({
  // Original title from RSS feed
  title: {
    type: String,
    required: true,
    trim: true
  },

  // RSS feed source (e.g., "Upwork - JavaScript", "RemoteOK - React")
  source: {
    type: String,
    required: true,
    trim: true
  },

  // Author/poster if available from RSS
  author: {
    type: String,
    default: 'Unknown'
  },

  // Which keyword triggered the match (javascript, react, api, etc.)
  keywordMatched: {
    type: String,
    required: true
  },

  // Direct URL to the opportunity
  url: {
    type: String,
    required: true,
    trim: true
  },

  // CRITICAL: Unique identifier from RSS feed (usually GUID or link)
  // This is our PRIMARY deduplication mechanism
  // If platformId exists in DB → skip entirely
  platformId: {
    type: String,
    required: true,
    unique: true, // Database enforces uniqueness
    index: true   // Fast lookups
  },

  // CRITICAL: SHA-256 hash of title + description
  // SECONDARY deduplication for when platformId changes but content is same
  // Some feeds regenerate GUIDs, this catches those cases
  contentHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  // Full description/summary from RSS feed
  description: {
    type: String,
    default: ''
  },

  // Tracks whether alert was successfully sent
  // true = alert sent to at least one channel (Telegram/Email/WhatsApp)
  // false = not yet sent (shouldn't happen in normal flow)
  alertSent: {
    type: Boolean,
    default: false,
    index: true
  },

  // ISO timestamp when opportunity was first discovered
  createdAt: {
    type: Date,
    default: Date.now,
    index: true // Allows efficient date-based queries in admin dashboard
  }
}, {
  // Automatically add updatedAt timestamp
  timestamps: true
});

// ============================================================================
// INDEXES FOR PERFORMANCE
// ============================================================================

// Compound index for dashboard filtering
// Allows fast queries like "all Upwork leads from last 7 days"
leadSchema.index({ source: 1, createdAt: -1 });

// Index for keyword analytics
leadSchema.index({ keywordMatched: 1, createdAt: -1 });

// ============================================================================
// STATIC METHODS
// ============================================================================

/**
 * Generate SHA-256 content hash for deduplication
 * Used to detect duplicate content even if platformId differs
 * 
 * @param {String} title - Opportunity title
 * @param {String} description - Opportunity description
 * @returns {String} - 64-character hex hash
 */
leadSchema.statics.generateContentHash = function(title, description = '') {
  // Normalize text to handle minor variations
  const normalizedContent = `${title.toLowerCase().trim()}${description.toLowerCase().trim()}`;
  
  return crypto
    .createHash('sha256')
    .update(normalizedContent)
    .digest('hex');
};

/**
 * Check if lead already exists (deduplication check)
 * Checks BOTH platformId and contentHash
 * 
 * @param {String} platformId - Unique ID from RSS feed
 * @param {String} contentHash - SHA-256 hash of content
 * @returns {Boolean} - true if duplicate, false if new
 */
leadSchema.statics.isDuplicate = async function(platformId, contentHash) {
  const existing = await this.findOne({
    $or: [
      { platformId },
      { contentHash }
    ]
  });

  return !!existing; // Convert to boolean
};

/**
 * Create new lead with automatic deduplication
 * Only saves if both platformId and contentHash are unique
 * 
 * @param {Object} leadData - Lead data object
 * @returns {Object|null} - Saved lead or null if duplicate
 */
leadSchema.statics.createIfUnique = async function(leadData) {
  try {
    // Generate content hash
    const contentHash = this.generateContentHash(
      leadData.title,
      leadData.description || ''
    );

    // Check for duplicates
    const isDupe = await this.isDuplicate(leadData.platformId, contentHash);
    
    if (isDupe) {
      console.log(`⏭️  Skipping duplicate: ${leadData.title.substring(0, 50)}...`);
      return null;
    }

    // Create new lead
    const lead = new this({
      ...leadData,
      contentHash
    });

    await lead.save();
    console.log(`✅ New lead saved: ${lead.title.substring(0, 50)}...`);
    
    return lead;
  } catch (error) {
    // Handle duplicate key errors gracefully
    if (error.code === 11000) {
      console.log(`⏭️  Duplicate key detected: ${leadData.title.substring(0, 50)}...`);
      return null;
    }
    
    throw error;
  }
};

/**
 * Get leads with pagination and filtering
 * Used by admin dashboard
 * 
 * @param {Object} filters - Filter criteria
 * @param {Number} page - Page number (1-indexed)
 * @param {Number} limit - Items per page
 * @returns {Object} - { leads, total, pages }
 */
leadSchema.statics.getLeadsWithFilters = async function(filters = {}, page = 1, limit = 20) {
  const query = {};

  // Filter by source
  if (filters.source) {
    query.source = filters.source;
  }

  // Filter by keyword
  if (filters.keyword) {
    query.keywordMatched = filters.keyword;
  }

  // Filter by date range
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) {
      query.createdAt.$gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      query.createdAt.$lte = new Date(filters.endDate);
    }
  }

  const skip = (page - 1) * limit;

  const [leads, total] = await Promise.all([
    this.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(query)
  ]);

  return {
    leads,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page
  };
};

// ============================================================================
// INSTANCE METHODS
// ============================================================================

/**
 * Mark lead as alerted
 * Called after successful alert delivery
 */
leadSchema.methods.markAsAlerted = async function() {
  this.alertSent = true;
  await this.save();
};

const Lead = mongoose.model('Lead', leadSchema);

module.exports = Lead;