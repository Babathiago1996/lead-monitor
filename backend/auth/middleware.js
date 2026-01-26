// Authentication middleware for protected routes
// Verifies JWT tokens and attaches user info to request

const { verifyToken, extractTokenFromHeader } = require('./jwt');
const User = require('../models/User');

/**
 * Authentication middleware
 * Protects routes by verifying JWT token
 * Attaches authenticated user to req.user
 * 
 * Usage: app.get('/api/protected', authenticate, handler)
 */
const authenticate = async (req, res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'No token provided'
      });
    }

    // Verify token
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid or expired token'
      });
    }

    // Find user by ID from token payload
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'User not found'
      });
    }

    // Attach user to request object
    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    return res.status(500).json({
      error: 'Authentication error',
      message: 'Internal server error'
    });
  }
};

/**
 * Optional authentication middleware
 * Attaches user if token is valid, but doesn't block if missing
 * Useful for routes that work differently for authenticated users
 * 
 * Usage: app.get('/api/optional', optionalAuth, handler)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      // No token - proceed without user
      req.user = null;
      req.userId = null;
      return next();
    }

    const decoded = verifyToken(token);

    if (!decoded) {
      // Invalid token - proceed without user
      req.user = null;
      req.userId = null;
      return next();
    }

    const user = await User.findById(decoded.userId).select('-password');

    if (user) {
      req.user = user;
      req.userId = user._id;
    } else {
      req.user = null;
      req.userId = null;
    }

    next();
  } catch (error) {
    console.error('Optional auth middleware error:', error);
    // Don't block on error - proceed without user
    req.user = null;
    req.userId = null;
    next();
  }
};

/**
 * Rate limiting middleware
 * Simple rate limiter to prevent brute force attacks
 * Tracks login attempts by IP address
 */
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

const loginRateLimit = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  // Get attempt record for this IP
  const attempts = loginAttempts.get(ip) || { count: 0, lockedUntil: 0 };

  // Check if locked out
  if (attempts.lockedUntil > now) {
    const remainingTime = Math.ceil((attempts.lockedUntil - now) / 1000 / 60);
    return res.status(429).json({
      error: 'Too many attempts',
      message: `Account locked. Try again in ${remainingTime} minutes.`
    });
  }

  // Reset if lockout expired
  if (attempts.lockedUntil > 0 && attempts.lockedUntil <= now) {
    attempts.count = 0;
    attempts.lockedUntil = 0;
  }

  // Increment attempt counter
  attempts.count++;

  // Lock account if max attempts reached
  if (attempts.count >= MAX_ATTEMPTS) {
    attempts.lockedUntil = now + LOCKOUT_DURATION;
    loginAttempts.set(ip, attempts);
    
    return res.status(429).json({
      error: 'Too many attempts',
      message: `Too many failed login attempts. Account locked for 15 minutes.`
    });
  }

  // Store updated attempts
  loginAttempts.set(ip, attempts);

  // Attach reset function to request (called on successful login)
  req.resetLoginAttempts = () => {
    loginAttempts.delete(ip);
  };

  next();
};

/**
 * Clean up old login attempt records
 * Runs periodically to prevent memory leak
 */
const cleanupLoginAttempts = () => {
  const now = Date.now();
  
  for (const [ip, attempts] of loginAttempts.entries()) {
    // Remove if lockout expired and no recent activity
    if (attempts.lockedUntil > 0 && attempts.lockedUntil + (60 * 60 * 1000) < now) {
      loginAttempts.delete(ip);
    }
  }
};

// Run cleanup every hour
setInterval(cleanupLoginAttempts, 60 * 60 * 1000);

module.exports = {
  authenticate,
  optionalAuth,
  loginRateLimit
};