import mongoose from 'mongoose';

/**
 * Lead Model with Deduplication
 * 
 * This model stores leads from Twitter, Telegram, and Discord
 * with built-in deduplication through unique indexes on:
 * - platformId: prevents duplicate posts from the same platform
 * - contentHash: prevents duplicate content across platforms
 */

const leadSchema = new mongoose.Schema({
  // Lead content
  title: {
    type: String,
    required: true,
    trim: true
  },
  
  // Platform source: twitter | telegram | discord
  source: {
    type: String,
    required: true,
    enum: ['twitter', 'telegram', 'discord']
  },
  
  // Author/user who posted
  author: {
    type: String,
    required: true
  },
  
  // Keyword that matched this lead
  keywordMatched: {
    type: String,
    required: true
  },
  
  // URL to the original post
  url: {
    type: String,
    required: true
  },
  
  // DEDUP: Platform-specific unique ID
  // Twitter: tweet ID
  // Telegram: chatId_messageId
  // Discord: message ID
  platformId: {
    type: String,
    required: true,
    unique: true // Prevents duplicate posts from same platform
  },
  
  // DEDUP: SHA-256 hash of normalized content
  // Prevents cross-platform duplicates
  contentHash: {
    type: String,
    required: true,
    unique: true // Prevents duplicate content across platforms
  },
  
  // Alert status - true if alert has been sent
  alertSent: {
    type: Boolean,
    default: false
  },
  
  // Timestamp
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// MANDATORY INDEXES for deduplication and performance
leadSchema.index({ platformId: 1 }, { unique: true });
leadSchema.index({ contentHash: 1 }, { unique: true });
leadSchema.index({ source: 1 }); // For filtering by platform
leadSchema.index({ createdAt: -1 }); // For date sorting
leadSchema.index({ alertSent: 1 }); // For finding unsent alerts

const Lead = mongoose.model('Lead', leadSchema);

export default Lead;