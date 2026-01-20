import jwt from 'jsonwebtoken';

/**
 * JWT Authentication Middleware
 * 
 * Protects routes by verifying JWT tokens
 * Add this middleware to any route that requires authentication
 */

/**
 * Verify JWT token from Authorization header
 * @param {Request} req - Express request
 * @param {Response} res - Express response
 * @param {Function} next - Next middleware
 */
export function authenticateToken(req, res, next) {
  // Get token from Authorization header
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access denied. No token provided.' 
    });
  }
  
  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request
    req.user = decoded;
    
    // Continue to next middleware/route
    next();
    
  } catch (error) {
    // Token is invalid or expired
    return res.status(403).json({ 
      success: false, 
      message: 'Invalid or expired token.' 
    });
  }
}

/**
 * Generate JWT token
 * @param {Object} payload - Data to encode in token
 * @returns {string} - JWT token
 */
export function generateToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '7d' // Token expires in 7 days
  });
}