// JWT token generation and verification
// Used for admin dashboard authentication
// Tokens expire after 7 days

const jwt = require('jsonwebtoken');

// JWT secret from environment
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN = '7d'; // Token valid for 7 days

/**
 * Generate JWT token for authenticated user
 * 
 * @param {Object} user - User object from database
 * @returns {String} - JWT token
 */
const generateToken = (user) => {
  const payload = {
    userId: user._id,
    username: user.username
  };

  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  });

  return token;
};

/**
 * Verify JWT token
 * Checks if token is valid and not expired
 * 
 * @param {String} token - JWT token
 * @returns {Object|null} - Decoded payload or null if invalid
 */
const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded;
  } catch (error) {
    // Token invalid or expired
    return null;
  }
};

/**
 * Decode JWT token without verification
 * Useful for debugging or extracting info from expired tokens
 * 
 * @param {String} token - JWT token
 * @returns {Object|null} - Decoded payload or null
 */
const decodeToken = (token) => {
  try {
    const decoded = jwt.decode(token);
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Extract token from Authorization header
 * Supports "Bearer <token>" format
 * 
 * @param {String} authHeader - Authorization header value
 * @returns {String|null} - Extracted token or null
 */
const extractTokenFromHeader = (authHeader) => {
  if (!authHeader) {
    return null;
  }

  // Check if header starts with "Bearer "
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7); // Remove "Bearer " prefix
  }

  // Return as-is if no Bearer prefix
  return authHeader;
};

/**
 * Check if token is expired
 * 
 * @param {String} token - JWT token
 * @returns {Boolean} - true if expired
 */
const isTokenExpired = (token) => {
  const decoded = decodeToken(token);
  
  if (!decoded || !decoded.exp) {
    return true;
  }

  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.exp < currentTime;
};

/**
 * Get token expiration time
 * 
 * @param {String} token - JWT token
 * @returns {Date|null} - Expiration date or null
 */
const getTokenExpiration = (token) => {
  const decoded = decodeToken(token);
  
  if (!decoded || !decoded.exp) {
    return null;
  }

  return new Date(decoded.exp * 1000);
};

module.exports = {
  generateToken,
  verifyToken,
  decodeToken,
  extractTokenFromHeader,
  isTokenExpired,
  getTokenExpiration,
  JWT_SECRET,
  JWT_EXPIRES_IN
};