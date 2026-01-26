// Seed database with sample admin user
// Run: node scripts/seed.js
// CAUTION: This will create a default admin user (for testing only)

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

/**
 * Seed database with default admin user
 * WARNING: Only use for development/testing
 */
const seedDatabase = async () => {
  console.log('\n' + '='.repeat(80));
  console.log('DATABASE SEEDING');
  console.log('='.repeat(80) + '\n');

  console.log('⚠️  WARNING: This will create a default admin user');
  console.log('⚠️  Only use this in development/testing environments\n');

  try {
    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Check if user already exists
    const existingUser = await User.findByUsername('admin');
    
    if (existingUser) {
      console.log('⚠️  Admin user already exists');
      console.log('\nExisting user details:');
      console.log(`  Username: ${existingUser.username}`);
      console.log(`  Display Name: ${existingUser.displayName}`);
      console.log(`  Created: ${existingUser.createdAt.toISOString()}\n`);
      
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

      const answer = await new Promise((resolve) => {
        rl.question('Delete and recreate? (y/n): ', (ans) => {
          rl.close();
          resolve(ans.toLowerCase());
        });
      });

      if (answer !== 'y' && answer !== 'yes') {
        console.log('\n❌ Seeding cancelled\n');
        process.exit(0);
      }

      // Delete existing user
      await User.findByIdAndDelete(existingUser._id);
      console.log('✅ Existing user deleted\n');
    }

    // Create default admin user
    console.log('⏳ Creating default admin user...');
    const user = await User.createUser({
      username: 'admin',
      password: 'admin123',
      displayName: 'Administrator'
    });

    console.log('\n' + '='.repeat(80));
    console.log('✅ DATABASE SEEDED SUCCESSFULLY');
    console.log('='.repeat(80) + '\n');
    console.log('Default admin user created:');
    console.log('  Username: admin');
    console.log('  Password: admin123');
    console.log('  Display Name: Administrator');
    console.log(`  Created: ${user.createdAt.toISOString()}\n`);
    
    console.log('⚠️  SECURITY WARNING:');
    console.log('  Change this password immediately in production!');
    console.log('  Login to the dashboard and change your password.\n');
    console.log('='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ Seeding error:', error.message);
    console.error('\nStack trace:', error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 MongoDB connection closed\n');
    process.exit(0);
  }
};

// Run seeding
seedDatabase();