// Script to create initial admin user
// Run: node scripts/createUser.js
// Interactive prompts for username and password

const mongoose = require('mongoose');
const readline = require('readline');
require('dotenv').config();

const User = require('../models/User');

/**
 * Create readline interface
 */
const createReadline = () =>
  readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

let rl = createReadline();

/**
 * Prompt user for input
 * 
 * @param {String} question
 * @returns {Promise<String>}
 */
const prompt = (question) => {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
};

/**
 * Prompt for password (hidden input)
 * 
 * @param {String} question
 * @returns {Promise<String>}
 */
const promptPassword = (question) => {
  return new Promise((resolve) => {
    const stdin = process.stdin;

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    process.stdout.write(question);

    let password = '';

    const onData = (char) => {
      char = char.toString('utf8');

      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(password);
          break;

        case '\u0003':
          process.exit();

        case '\u007f':
        case '\b':
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;

        default:
          password += char;
          process.stdout.write('*');
          break;
      }
    };

    stdin.on('data', onData);
  });
};

/**
 * Main function
 */
const createUser = async () => {
  try {
    console.log('\n' + '='.repeat(80));
    console.log('CREATE ADMIN USER');
    console.log('='.repeat(80) + '\n');

    console.log('📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const username = await prompt('Username (min 3 characters): ');
    const password = await promptPassword('Password (min 6 characters): ');
    const confirmPassword = await promptPassword('Confirm password: ');

    // 🔥 CRITICAL FIX: reset readline after raw mode usage
    rl.close();
    rl = createReadline();

    const displayName = await prompt(
      'Display name (optional, press Enter to skip): '
    );

    // Validation
    if (username.trim().length < 3) {
      console.error('\n❌ Username must be at least 3 characters');
      process.exit(1);
    }

    if (password.length < 6) {
      console.error('\n❌ Password must be at least 6 characters');
      process.exit(1);
    }

    if (password !== confirmPassword) {
      console.error('\n❌ Passwords do not match');
      process.exit(1);
    }

    const existingUser = await User.findByUsername(username);
    if (existingUser) {
      console.error('\n❌ Username already exists');
      process.exit(1);
    }

    console.log('\n⏳ Creating user...');
    const user = await User.createUser({
      username: username.trim(),
      password,
      displayName: displayName.trim() || username.trim()
    });

    console.log('\n' + '='.repeat(80));
    console.log('✅ USER CREATED SUCCESSFULLY');
    console.log('='.repeat(80));
    console.log(`\nUsername: ${user.username}`);
    console.log(`Display Name: ${user.displayName}`);
    console.log(`Created: ${user.createdAt.toISOString()}`);
    console.log('\n' + '='.repeat(80) + '\n');

    console.log('You can now login with these credentials.\n');

  } catch (error) {
    console.error('\n❌ Error creating user:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    await mongoose.connection.close();
    process.exit(0);
  }
};

// Run script
createUser();
