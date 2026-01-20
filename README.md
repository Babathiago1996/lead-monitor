# Multi-Platform Lead Aggregator & Alert System

A production-ready MERN stack application that monitors Twitter, Telegram, and Discord for job opportunities and client requests, with instant alerts via Telegram and Email.

## Features

- **Multi-Platform Monitoring**: Twitter, Telegram, and Discord
- **Smart Deduplication**: Prevents duplicate leads across platforms
- **Instant Alerts**: Get notified via Telegram and Email
- **Secure Admin Panel**: JWT authentication with bcrypt password hashing
- **Rate Limiting**: Anti-ban protection for all platforms
- **Free to Operate**: Uses only free services and APIs

## Tech Stack

### Frontend

- React 18 (Vite)
- Tailwind CSS
- Axios

### Backend

- Node.js (LTS)
- Express.js
- MongoDB + Mongoose
- JWT Authentication
- bcrypt

### Integrations

- Twitter API v2
- Telegram Bot API
- Discord Bot API
- Nodemailer (Gmail SMTP)

## Project Structure

```
lead-monitor/
├── server/
│   ├── index.js              # Server entry point
│   ├── cron.js               # Scheduler
│   ├── config/
│   │   └── keywords.js       # Keyword configuration
│   ├── integrations/
│   │   ├── twitter.js        # Twitter integration
│   │   ├── telegram.js       # Telegram integration
│   │   └── discord.js        # Discord integration
│   ├── alerts/
│   │   ├── telegramAlert.js  # Telegram alerts
│   │   └── emailAlert.js     # Email alerts
│   ├── auth/
│   │   ├── authMiddleware.js # JWT middleware
│   │   └── authRoutes.js     # Auth routes
│   ├── models/
│   │   ├── Lead.js           # Lead model
│   │   └── User.js           # User model
│   ├── routes/
│   │   └── leads.js          # Lead routes
│   ├── utils/
│   │   └── dedup.js          # Deduplication utilities
│   ├── package.json
│   └── .env
├── client/
│   ├── src/
│   │   ├── App.jsx           # Main React component
│   │   ├── main.jsx          # React entry point
│   │   └── index.css         # Styles
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── README.md
```

## Installation

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- Twitter Developer Account
- Telegram Bot Token
- Discord Bot Token
- Gmail Account (for alerts)

### Step 1: Clone and Install

```bash
# Create project directory
mkdir lead-monitor
cd lead-monitor

# Create server and client directories
mkdir server client

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Step 2: Setup Environment Variables

Create `server/.env` file:

```bash
cp server/.env.example server/.env
```

Fill in all required variables (see API Setup sections below).

### Step 3: Setup MongoDB

**Option A: Local MongoDB**

```bash
# Install MongoDB locally
# macOS
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Use in .env
MONGODB_URI=
```

**Option B: MongoDB Atlas (Free)**

1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create free cluster
4. Get connection string
5. Add to .env: `MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lead-monitor`

### Step 4: Generate JWT Secret

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output to `JWT_SECRET` in .env

## API Setup

### Twitter API Setup

1. Go to https://developer.twitter.com/en/portal/dashboard
2. Click "Create Project" → "Create App"
3. Navigate to "Keys and tokens"
4. Generate "Bearer Token"
5. Add to .env:

```
TWITTER_BEARER_TOKEN=your_bearer_token_here
```

**Note**: Free tier allows 500,000 tweets/month

### Telegram Bot Setup

1. Open Telegram and message [@BotFather](https://t.me/BotFather)
2. Send `/newbot`
3. Follow instructions to create bot
4. Copy the token
5. Add to .env:

```
TELEGRAM_BOT_TOKEN=your_bot_token_here
```

**Get Your Chat ID:**

1. Message [@userinfobot](https://t.me/userinfobot) on Telegram
2. It will reply with your chat ID
3. Add to .env:

```
TELEGRAM_CHAT_ID=your_chat_id_here
```

**Add Bot to Channels (for monitoring):**

1. Add your bot to public channels you want to monitor
2. Make bot an admin (to read messages)

### Discord Bot Setup

1. Go to https://discord.com/developers/applications
2. Click "New Application"
3. Go to "Bot" section
4. Click "Add Bot"
5. Copy token and add to .env:

```
DISCORD_BOT_TOKEN=your_bot_token_here
```

**Enable Intents:**

1. In Bot section, scroll to "Privileged Gateway Intents"
2. Enable:
   - MESSAGE CONTENT INTENT
   - GUILD MESSAGES

**Invite Bot to Server:**

1. Go to OAuth2 → URL Generator
2. Select scopes: `bot`
3. Select permissions:
   - Read Messages/View Channels
   - Read Message History
4. Copy generated URL and open in browser
5. Select server to add bot

**Get Channel IDs:**

1. Enable Developer Mode in Discord (Settings → Advanced → Developer Mode)
2. Right-click channels → Copy ID
3. Add to .env (comma-separated):

```
DISCORD_CHANNEL_IDS=channel_id_1,channel_id_2,channel_id_3
```

### Gmail SMTP Setup

1. Go to https://myaccount.google.com/apppasswords
2. Sign in to your Google account
3. Under "Select app", choose "Mail"
4. Under "Select device", choose "Other"
5. Name it "Lead Monitor"
6. Click "Generate"
7. Copy the 16-character password
8. Add to .env:

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_char_app_password
EMAIL_FROM=your_email@gmail.com
EMAIL_TO=recipient@example.com
```

**Note**: Use App Password, NOT your regular Gmail password

## Running the Application

### Start MongoDB (if local)

```bash
mongod
```

### Start Backend Server

```bash
cd server
npm start

# Or with auto-reload during development
npm run dev
```

Server runs on http://localhost:5000

### Start Frontend

```bash
cd client
npm run dev
```

Frontend runs on http://localhost:3000

## Creating Admin User

### Option 1: Via API

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "your_secure_password",
    "role": "admin"
  }'
```

### Option 2: Via MongoDB Shell

```bash
mongosh
use lead-monitor

# Hash password first (in Node.js REPL)
node
const bcrypt = require('bcryptjs');
bcrypt.hash('your_password', 10).then(console.log);
# Copy the hash

# Then in MongoDB
db.users.insertOne({
  email: "admin@example.com",
  password: "paste_hashed_password_here",
  role: "admin",
  createdAt: new Date()
})
```

## Configuration

### Modify Keywords

Edit `server/config/keywords.js`:

```javascript
const keywords = [
  "hiring developer",
  "need freelancer",
  // Add your keywords here
];
```

### Adjust Scheduler Frequency

Edit `server/cron.js`:

```javascript
// Current: Every 10 minutes
cron.schedule("*/10 * * * *", processLeads);

// Every 5 minutes
cron.schedule("*/5 * * * *", processLeads);

// Every hour
cron.schedule("0 * * * *", processLeads);
```

## How It Works

### 1. Monitoring

- Scheduler runs every 10 minutes
- Fetches data from Twitter, Telegram, Discord
- Applies keyword matching

### 2. Deduplication

- **Platform ID**: Unique ID per post (prevents same post twice)
- **Content Hash**: SHA-256 of normalized text (prevents duplicate content across platforms)
- MongoDB unique indexes ensure no duplicates

### 3. Alert System

- New leads trigger alerts
- Sends via Telegram AND Email
- Marks leads as alerted to prevent duplicate alerts
- Batch alerts if >3 leads found simultaneously

### 4. Dashboard

- JWT-protected admin panel
- View all leads
- Filter by platform, keyword, date
- Manual deletion
- Alert status tracking

## Security Features

- **JWT Authentication**: Secure token-based auth
- **bcrypt Password Hashing**: Industry-standard password security
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS Protection**: Configured for frontend origin
- **Input Validation**: All inputs validated
- **Unique Indexes**: Database-level duplicate prevention

## Troubleshooting

### MongoDB Connection Failed

```bash
# Check if MongoDB is running
brew services list  # macOS
sudo systemctl status mongod  # Linux

# Check connection string in .env
MONGODB_URI=mongodb://localhost:27017/lead-monitor
```

### Twitter API Rate Limit

- Free tier: 500K tweets/month
- Adjust scheduler frequency if hitting limits
- Use more specific keywords to reduce results

### Telegram Bot Not Receiving Messages

- Ensure bot is admin in channels
- Check bot token is correct
- Verify channels are public

### Discord Bot Not Working

- Ensure MESSAGE CONTENT INTENT is enabled
- Check bot has correct permissions
- Verify channel IDs are correct

### Email Alerts Not Sending

- Use Gmail App Password, not regular password
- Check spam folder
- Verify SMTP settings

### No Leads Found

- Check keywords match content
- Verify API credentials
- Check platform integrations are enabled
- Look at server logs for errors

## Development Tips

### View Logs

```bash
# Server logs
cd server
npm run dev

# MongoDB logs
tail -f /usr/local/var/log/mongodb/mongo.log
```

### Test Alerts Manually

```javascript
// In Node.js REPL
import { sendTelegramAlert } from "./alerts/telegramAlert.js";

const testLead = {
  title: "Test Lead",
  source: "twitter",
  author: "Test User",
  keywordMatched: "hiring",
  url: "https://twitter.com",
  createdAt: new Date(),
};

await sendTelegramAlert(testLead);
```

### Clear Database

```bash
mongosh
use lead-monitor
db.leads.deleteMany({})  # Clear all leads
db.users.deleteMany({})  # Clear all users
```

## Production Deployment

### Environment Variables

- Never commit `.env` to git
- Use environment variables in production
- Generate new JWT_SECRET for production

### MongoDB

- Use MongoDB Atlas for production
- Enable IP whitelist
- Use strong credentials

### Security

- Use HTTPS in production
- Set secure CORS origins
- Enable rate limiting
- Regular security audits

### Monitoring

- Set up error logging (e.g., Sentry)
- Monitor API usage
- Track alert delivery rates

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Leads

- `GET /api/leads` - Get all leads (with filters)
- `GET /api/leads/:id` - Get single lead
- `DELETE /api/leads/:id` - Delete lead
- `GET /api/leads/stats/summary` - Get statistics

### Health

- `GET /health` - Check server status

## Contributing

This is a complete, production-ready system. Customize as needed for your use case.

## License

MIT

## Support

For issues or questions, check:

1. Server logs for errors
2. MongoDB connection
3. API credentials validity
4. Rate limits not exceeded

---

**Made with ❤️ for lead generation automation**
