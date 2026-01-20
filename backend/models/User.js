import mongoose from 'mongoose';

/**
 * User Model for Admin Authentication
 * 
 * Stores admin users with bcrypt-hashed passwords
 * for secure access to the dashboard
 */

const userSchema = new mongoose.Schema({
  // Email address (used for login)
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  
  // Password (stored as bcrypt hash)
  password: {
    type: String,
    required: true
  },
  
  // User role: admin | viewer
  role: {
    type: String,
    enum: ['admin', 'viewer'],
    default: 'admin'
  },
  
  // Timestamp
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster email lookups during login
userSchema.index({ email: 1 });

const User = mongoose.model('User', userSchema);

export default User;