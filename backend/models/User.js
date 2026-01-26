// server/models/User.js
// User model for admin authentication
// Username-based auth (NOT email)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    // Username for login (NOT email)
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      index: true
    },

    // OPTIONAL email field
    // Included ONLY to prevent MongoDB unique-null index crashes
    // Not used for authentication
    email: {
      type: String,
      unique: true,
      sparse: true, // ✅ CRITICAL FIX
      trim: true,
      lowercase: true,
      default: undefined
    },

    // Bcrypt hashed password
    password: {
      type: String,
      required: true,
      minlength: 6
    },

    // Display name (optional)
    displayName: {
      type: String,
      trim: true,
      default: ''
    },

    // Account creation timestamp
    createdAt: {
      type: Date,
      default: Date.now
    },

    // Last login timestamp
    lastLogin: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// ============================================================================
// PRE-SAVE MIDDLEWARE
// ============================================================================

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// INSTANCE METHODS
// ============================================================================

userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    console.error('Password comparison error:', error);
    return false;
  }
};

userSchema.methods.updateLastLogin = async function () {
  this.lastLogin = new Date();
  await this.save();
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// ============================================================================
// STATIC METHODS
// ============================================================================

userSchema.statics.findByUsername = async function (username) {
  return this.findOne({ username: username.toLowerCase().trim() });
};

userSchema.statics.createUser = async function (userData) {
  const { username, password, displayName } = userData;

  if (username.length < 3) {
    throw new Error('Username must be at least 3 characters');
  }

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  const existingUser = await this.findByUsername(username);
  if (existingUser) {
    throw new Error('Username already exists');
  }

  const user = new this({
    username: username.toLowerCase().trim(),
    password,
    displayName: displayName || username
    // email intentionally omitted
  });

  await user.save();

  console.log(`✅ New user created: ${user.username}`);
  return user;
};

userSchema.statics.authenticate = async function (username, password) {
  try {
    const user = await this.findByUsername(username);
    if (!user) return null;

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return null;

    await user.updateLastLogin();
    return user;
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
};

const User = mongoose.model('User', userSchema);

module.exports = User;
