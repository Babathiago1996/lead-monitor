import express from 'express';
import Lead from '../models/Lead.js';
import { authenticateToken } from '../auth/authMiddleware.js';

/**
 * Lead Routes
 * 
 * All routes are protected with JWT authentication
 */

const router = express.Router();

/**
 * GET /api/leads
 * Get all leads with optional filtering
 * 
 * Query params:
 * - source: Filter by platform (twitter/telegram/discord)
 * - keyword: Filter by keyword
 * - startDate: Filter by start date
 * - endDate: Filter by end date
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { source, keyword, startDate, endDate } = req.query;
    
    // Build query
    const query = {};
    
    if (source) {
      query.source = source;
    }
    
    if (keyword) {
      query.keywordMatched = { $regex: keyword, $options: 'i' };
    }
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    
    // Fetch leads
    const leads = await Lead.find(query)
      .sort({ createdAt: -1 }) // Most recent first
      .limit(1000); // Limit to prevent overload
    
    res.json(leads);
    
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch leads' 
    });
  }
});

/**
 * GET /api/leads/:id
 * Get a single lead by ID
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    
    if (!lead) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lead not found' 
      });
    }
    
    res.json(lead);
    
  } catch (error) {
    console.error('Error fetching lead:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch lead' 
    });
  }
});

/**
 * DELETE /api/leads/:id
 * Delete a lead
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    
    if (!lead) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lead not found' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Lead deleted successfully' 
    });
    
  } catch (error) {
    console.error('Error deleting lead:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete lead' 
    });
  }
});

/**
 * GET /api/leads/stats/summary
 * Get lead statistics
 */
router.get('/stats/summary', authenticateToken, async (req, res) => {
  try {
    const stats = await Lead.aggregate([
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          alertsSent: { 
            $sum: { $cond: ['$alertSent', 1, 0] } 
          }
        }
      }
    ]);
    
    const total = await Lead.countDocuments();
    
    res.json({
      total,
      byPlatform: stats
    });
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch statistics' 
    });
  }
});

export default router;