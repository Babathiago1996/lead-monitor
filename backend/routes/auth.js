// Authentication routes
// Handles login, registration, and token validation

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken } = require('../auth/jwt');
const { authenticate, loginRateLimit } = require('../auth/middleware');

/**
 * POST /api/auth/register
 * Create new admin user
 * Body: { username, password, displayName }
 */
router.post('/register', async (req, res) => {
  try {
    const { username, password, displayName } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Username and password are required'
      });
    }

    if (username.length < 3) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Username must be at least 3 characters'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Password must be at least 6 characters'
      });
    }

    // Create user
    const user = await User.createUser({
      username,
      password,
      displayName: displayName || username
    });

    // Generate token
    const token = generateToken(user);

    // Return user info (without password) and token
    res.status(201).json({
      message: 'User created successfully',
      user: user.toSafeObject(),
      token
    });

  } catch (error) {
    console.error('Registration error:', error);

    // Handle duplicate username error
    if (error.message === 'Username already exists') {
      return res.status(409).json({
        error: 'Registration failed',
        message: error.message
      });
    }

    res.status(500).json({
      error: 'Registration failed',
      message: error.message
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 * Body: { username, password }
 * Rate limited: 5 attempts per 15 minutes
 */
router.post('/login', loginRateLimit, async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Username and password are required'
      });
    }

    // Authenticate user
    const user = await User.authenticate(username, password);

    if (!user) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid username or password'
      });
    }

    // Reset login attempts on successful login
    if (req.resetLoginAttempts) {
      req.resetLoginAttempts();
    }

    // Generate token
    const token = generateToken(user);

    // Return user info and token
    res.status(200).json({
      message: 'Login successful',
      user: user.toSafeObject(),
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      message: 'Internal server error'
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user info
 * Requires authentication
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    // User is already attached by authenticate middleware
    res.status(200).json({
      user: req.user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user',
      message: 'Internal server error'
    });
  }
});

/**
 * POST /api/auth/validate
 * Validate JWT token
 * Body: { token }
 * Returns user info if token is valid
 */
router.post('/validate', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Token is required'
      });
    }

    const { verifyToken } = require('../auth/jwt');
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'Token is invalid or expired'
      });
    }

    // Find user
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'User not found'
      });
    }

    res.status(200).json({
      valid: true,
      user: user.toSafeObject()
    });

  } catch (error) {
    console.error('Token validation error:', error);
    res.status(500).json({
      error: 'Validation failed',
      message: 'Internal server error'
    });
  }
});

/**
 * PUT /api/auth/password
 * Change password for authenticated user
 * Body: { currentPassword, newPassword }
 * Requires authentication
 */
router.put('/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'New password must be at least 6 characters'
      });
    }

    // Verify current password
    const user = await User.findById(req.userId);
    const isValid = await user.comparePassword(currentPassword);

    if (!isValid) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      message: 'Password updated successfully'
    });

  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      error: 'Password change failed',
      message: 'Internal server error'
    });
  }
});

module.exports = router;