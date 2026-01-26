// Lead management routes
// Handles CRUD operations, filtering, and dashboard queries
// All routes require authentication

const express = require('express');
const router = express.Router();
const Lead = require('../models/Lead');
const { authenticate } = require('../auth/middleware');
const { retryAlerts } = require('../alerts/alertManager');

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/leads
 * Get leads with pagination and filtering
 * Query params: page, limit, source, keyword, startDate, endDate
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      source,
      keyword,
      startDate,
      endDate
    } = req.query;

    // Build filters
    const filters = {};

    if (source) {
      filters.source = source;
    }

    if (keyword) {
      filters.keyword = keyword;
    }

    if (startDate || endDate) {
      filters.startDate = startDate;
      filters.endDate = endDate;
    }

    // Get leads with filters
    const result = await Lead.getLeadsWithFilters(
      filters,
      parseInt(page),
      parseInt(limit)
    );

    res.status(200).json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('Get leads error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leads',
      message: error.message
    });
  }
});

/**
 * GET /api/leads/stats
 * Get dashboard statistics
 * Returns counts by source, keyword, and time periods
 */
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get counts
    const [
      totalLeads,
      todayLeads,
      weekLeads,
      monthLeads,
      alertedLeads,
      sourceStats,
      keywordStats
    ] = await Promise.all([
      Lead.countDocuments(),
      Lead.countDocuments({ createdAt: { $gte: today } }),
      Lead.countDocuments({ createdAt: { $gte: thisWeek } }),
      Lead.countDocuments({ createdAt: { $gte: thisMonth } }),
      Lead.countDocuments({ alertSent: true }),
      Lead.aggregate([
        { $group: { _id: '$source', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      Lead.aggregate([
        { $group: { _id: '$keywordMatched', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total: totalLeads,
        today: todayLeads,
        week: weekLeads,
        month: monthLeads,
        alerted: alertedLeads,
        bySource: sourceStats,
        byKeyword: keywordStats
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

/**
 * GET /api/leads/sources
 * Get list of unique sources
 * Used for filter dropdown
 */
router.get('/sources', async (req, res) => {
  try {
    const sources = await Lead.distinct('source');
    
    res.status(200).json({
      success: true,
      sources: sources.sort()
    });

  } catch (error) {
    console.error('Get sources error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch sources',
      message: error.message
    });
  }
});

/**
 * GET /api/leads/keywords
 * Get list of unique keywords
 * Used for filter dropdown
 */
router.get('/keywords', async (req, res) => {
  try {
    const keywords = await Lead.distinct('keywordMatched');
    
    res.status(200).json({
      success: true,
      keywords: keywords.sort()
    });

  } catch (error) {
    console.error('Get keywords error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch keywords',
      message: error.message
    });
  }
});

/**
 * GET /api/leads/:id
 * Get single lead by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findById(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        error: 'Lead not found'
      });
    }

    res.status(200).json({
      success: true,
      lead
    });

  } catch (error) {
    console.error('Get lead error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch lead',
      message: error.message
    });
  }
});

/**
 * DELETE /api/leads/:id
 * Delete single lead by ID
 * This triggers automatic cleanup - when lead is deleted from DB, it's gone
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findByIdAndDelete(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        error: 'Lead not found'
      });
    }

    console.log(`🗑️  Lead deleted: ${lead.title.substring(0, 50)}... (ID: ${id})`);

    res.status(200).json({
      success: true,
      message: 'Lead deleted successfully',
      lead
    });

  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete lead',
      message: error.message
    });
  }
});

/**
 * DELETE /api/leads
 * Bulk delete leads
 * Body: { ids: [id1, id2, id3, ...] }
 */
router.delete('/', async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request',
        message: 'ids array is required'
      });
    }

    const result = await Lead.deleteMany({ _id: { $in: ids } });

    console.log(`🗑️  Bulk delete: ${result.deletedCount} leads deleted`);

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} leads deleted successfully`,
      deletedCount: result.deletedCount
    });

  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete leads',
      message: error.message
    });
  }
});

/**
 * POST /api/leads/:id/retry-alert
 * Retry sending alerts for a specific lead
 * Useful if alert failed initially
 */
router.post('/:id/retry-alert', async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findById(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        error: 'Lead not found'
      });
    }

    // Retry alerts
    const result = await retryAlerts(lead);

    res.status(200).json({
      success: result.success,
      message: result.success ? 'Alerts sent successfully' : 'Failed to send alerts',
      channels: result.channels,
      errors: result.errors
    });

  } catch (error) {
    console.error('Retry alert error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retry alerts',
      message: error.message
    });
  }
});

/**
 * GET /api/leads/recent/:count
 * Get most recent leads
 * Used for dashboard preview
 */
router.get('/recent/:count', async (req, res) => {
  try {
    const { count = 10 } = req.params;

    const leads = await Lead.find()
      .sort({ createdAt: -1 })
      .limit(parseInt(count))
      .lean();

    res.status(200).json({
      success: true,
      leads
    });

  } catch (error) {
    console.error('Get recent leads error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent leads',
      message: error.message
    });
  }
});

/**
 * POST /api/leads/search
 * Advanced search with text query
 * Body: { query: "search text" }
 * Searches in title and description
 */
router.post('/search', async (req, res) => {
  try {
    const { query, page = 1, limit = 20 } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const searchRegex = new RegExp(query, 'i');
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      Lead.find({
        $or: [
          { title: searchRegex },
          { description: searchRegex }
        ]
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Lead.countDocuments({
        $or: [
          { title: searchRegex },
          { description: searchRegex }
        ]
      })
    ]);

    res.status(200).json({
      success: true,
      leads,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });

  } catch (error) {
    console.error('Search leads error:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

module.exports = router;