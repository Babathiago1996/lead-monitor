import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

// Import routes
import authRoutes from './auth/authRoutes.js';
import leadRoutes from './routes/leads.js';

// Import scheduler
import { startScheduler } from './cron.js';

// Import monitoring (starts Discord/Telegram listeners)
import { startTelegramMonitoring } from './integrations/telegram.js';
import { startDiscordMonitoring } from './integrations/discord.js';

/**
 * Multi-Platform Lead Aggregator - Server
 * 
 * This is the main entry point for the backend server
 * 
 * BEFORE RUNNING:
 * 1. Copy .env.example to .env
 * 2. Fill in all required environment variables
 * 3. Make sure MongoDB is running
 * 4. Install dependencies: npm install
 * 5. Run: npm start
 */

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Initialize Express
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Enable CORS for frontend
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Lead Monitor API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth/login',
      leads: '/api/leads'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error' 
  });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`📍 API available at http://localhost:${PORT}`);
      
      // Start background monitoring
      console.log('\n🚀 Starting platform monitors...');
      startTelegramMonitoring();
      startDiscordMonitoring();
      
      // Start cron scheduler
      console.log('\n⏰ Starting scheduler...');
      startScheduler();
      
      console.log('\n✨ Lead Monitor is now running!');
      console.log('📊 Check http://localhost:${PORT}/health for status\n');
    });
  })
  .catch((error) => {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️ SIGTERM received, shutting down gracefully...');
  mongoose.connection.close(() => {
    console.log('✅ MongoDB connection closed');
    process.exit(0);
  });
});