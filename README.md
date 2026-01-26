# Job Alerts - Real-Income Aggregator System

A production-ready MERN stack application that aggregates global freelance jobs, remote opportunities, and paid tasks from RSS feeds. Sends instant alerts via Telegram, Email, and WhatsApp for legitimate earning opportunities.

## 🎯 Mission

Help users in Nigeria (and globally) find **real income opportunities** by:
- Filtering noise, scams, and paywalled content
- Prioritizing entry-mid level opportunities
- Sending instant alerts before saturation
- Working with platforms that don't blacklist Africa

## ✨ Key Features

### Backend
- **RSS Aggregation**: Polls 30+ feeds every 5 minutes (Upwork, Freelancer, RemoteOK, etc.)
- **Smart Filtering**: Rejects articles, tutorials, senior-only, and restricted opportunities
- **Deduplication**: SHA-256 content hashing + platform ID ensures no duplicates
- **Multi-Channel Alerts**: Telegram Bot API, Gmail SMTP, WhatsApp (Baileys)
- **Restart-Safe**: Persistent sessions and state recovery
- **Admin Dashboard**: JWT auth, full CRUD, filtering, pagination

### Frontend
- **React + Vite**: Fast development and production builds
- **Tailwind CSS**: Professional, responsive design
- **Real-time Stats**: Dashboard with metrics and visualizations
- **Lead Management**: Filter by source, keyword, date range
- **Bulk Actions**: Select and delete multiple leads

## 📋 Tech Stack

### Backend
- **Runtime**: Node.js 18+ (LTS)
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT + bcrypt
- **Scheduling**: node-cron (every 5 minutes)
- **RSS Parsing**: rss-parser
- **Alerts**:
  - Telegram: Official Bot API (free)
  - Email: Nodemailer + Gmail SMTP
  - WhatsApp: Baileys (session-based, free)

### Frontend
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **HTTP Client**: Axios

## 🚀 Installation

### Prerequisites
- Node.js 18+ and npm 9+
- MongoDB (local or Atlas)
- Gmail account (for email alerts)
- Telegram account (for Telegram alerts)
- WhatsApp account (for WhatsApp alerts)

### Step 1: Clone Repository
```bash
git clone <repository-url>
cd job-alerts
Step 2: Backend Setup
cd server
npm install
Create .env file:
cp .env.example .env
Edit .env and configure:
# Database
MONGODB_URI=mongodb://localhost:27017/job-alerts

# JWT Secret (generate with: openssl rand -base64 32)
JWT_SECRET=your-super-secret-key

# Telegram (get from @BotFather)
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
TELEGRAM_CHAT_ID=123456789

# Email (use Gmail App Password)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-char-app-password
EMAIL_TO=recipient@email.com

# WhatsApp (format: countrycode+number@s.whatsapp.net)
WHATSAPP_RECIPIENT=2348012345678@s.whatsapp.net
Create admin user:
npm run create:user
Or use seed script (creates user: admin/admin123):
npm run seed
Step 3: Frontend Setup
cd ../client
npm install
Step 4: Test Alert Channels
cd ../server

# Test Telegram
npm run test:telegram

# Test Email
npm run test:email

# Test WhatsApp (will show QR code)
npm run test:whatsapp

# Test all channels
npm run test:alerts
Step 5: Run Application
Development Mode (2 terminals):
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
Production Mode:
# Build frontend
cd client
npm run build

# Start backend (serves frontend)
cd ../server
npm start
Access dashboard: http://localhost:5173
📡 Alert Setup Guides
Telegram Setup
Open Telegram, search for @BotFather
Send /newbot and follow instructions
Copy the bot token
Search for @userinfobot, send any message
Copy your chat ID
Add both to .env
Send /start to your bot
Email Setup (Gmail)
Enable 2-Factor Authentication on Gmail
Visit: https://myaccount.google.com/apppasswords
Create app password for "Mail"
Copy the 16-character password (no spaces)
Add to .env as EMAIL_PASS
WhatsApp Setup
Set WHATSAPP_RECIPIENT in .env (format: 2348012345678@s.whatsapp.net)
Run npm run test:whatsapp
Scan QR code with WhatsApp (Linked Devices)
Session saved - future runs won't need QR
🗂️ Project Structure
job-alerts/
├── server/
│   ├── alerts/              # Alert integrations
│   │   ├── telegram.js
│   │   ├── email.js
│   │   ├── whatsapp.js
│   │   └── alertManager.js
│   ├── auth/                # Authentication
│   │   ├── jwt.js
│   │   └── middleware.js
│   ├── cron/                # Scheduling
│   │   └── scheduler.js
│   ├── integrations/        # RSS parsing
│   │   └── rssParser.js
│   ├── models/              # Mongoose models
│   │   ├── Lead.js
│   │   └── User.js
│   ├── routes/              # API routes
│   │   ├── auth.js
│   │   └── leads.js
│   ├── scripts/             # Utility scripts
│   │   ├── createUser.js
│   │   ├── testTelegram.js
│   │   ├── testEmail.js
│   │   ├── testWhatsApp.js
│   │   └── testAllAlerts.js
│   ├── utils/               # Utilities
│   │   ├── validators.js
│   │   └── rssFeeds.js
│   ├── index.js             # Server entry
│   ├── .env.example
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── Navbar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── LeadCard.jsx
│   │   │   ├── LeadRow.jsx
│   │   │   ├── Pagination.jsx
│   │   │   └── FilterBar.jsx
│   │   ├── pages/           # Page components
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── Leads.jsx
│   │   ├── services/        # API layer
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
└── README.md
🔧 Configuration
RSS Feeds
Edit server/utils/rssFeeds.js to add/remove feeds:
{
  url: 'https://example.com/feed.rss',
  source: 'Example Source',
  category: 'freelance' // or 'remote', 'crypto'
}
Filtering Rules
Edit server/utils/validators.js:
VALID_SKILLS: Skills to match
REJECT_KEYWORDS: Auto-reject terms
LOCATION_REJECTS: Geographic restrictions
SENIOR_INDICATORS: Experience level filters
Polling Interval
Default: 5 minutes (in server/cron/scheduler.js)
const cronExpression = '*/5 * * * *'; // Every 5 minutes
📊 API Endpoints
Authentication
POST /api/auth/login - Login
POST /api/auth/register - Register user
GET /api/auth/me - Get current user
POST /api/auth/validate - Validate token
Leads
GET /api/leads - Get leads (paginated, filtered)
GET /api/leads/stats - Dashboard statistics
GET /api/leads/sources - Get unique sources
GET /api/leads/keywords - Get unique keywords
GET /api/leads/:id - Get single lead
DELETE /api/leads/:id - Delete lead
DELETE /api/leads - Bulk delete
POST /api/leads/:id/retry-alert - Retry alerts
🛡️ Security Features
JWT authentication with 7-day expiration
bcrypt password hashing (10 salt rounds)
Rate limiting on login (5 attempts, 15-min lockout)
CORS protection
Helmet.js security headers
Input validation and sanitization
XSS protection via React
CSRF token support ready
🎨 Design Principles
Mobile-First: Responsive on all devices
Clean UI: Professional Tailwind components
Fast Loading: Code splitting, lazy loading
Accessible: ARIA labels, semantic HTML
User-Friendly: Clear error messages, loading states
📝 Scripts
Backend
npm start           # Start production server
npm run dev         # Start with nodemon
npm run create:user # Create admin user interactively
npm run seed        # Create default admin (admin/admin123)
npm run test:telegram  # Test Telegram alerts
npm run test:email     # Test email alerts
npm run test:whatsapp  # Test WhatsApp alerts
npm run test:alerts    # Test all alert channels
npm run test:rss       # Test RSS parsing
Frontend
npm run dev      # Start dev server (port 5173)
npm run build    # Build for production
npm run preview  # Preview production build
🐛 Troubleshooting
MongoDB Connection Failed
Check MongoDB is running: sudo systemctl status mongod
Verify MONGODB_URI in .env
For Atlas: Check IP whitelist
Telegram Alerts Not Working
Verify bot token is correct
Start chat with bot (send /start)
Check chat ID is correct
Test with: npm run test:telegram
Email Alerts Not Working
Use App Password, not regular password
Enable 2FA first
Check for typos in email/password
Test with: npm run test:email
WhatsApp Not Connecting
Delete whatsapp_auth folder and retry
Check phone number format (no spaces, + signs)
Ensure phone has internet connection
Test with: npm run test:whatsapp
No Leads Appearing
Check RSS feeds are accessible
Verify filtering rules aren't too strict
Check MongoDB has data: db.leads.find()
Test RSS: npm run test:rss
Frontend Not Loading
Check backend is running on port 5000
Verify proxy in vite.config.js
Clear browser cache
Check console for errors
🚦 Production Deployment
Environment Variables
Set these in production:
NODE_ENV=production
PORT=5000
MONGODB_URI=<production-mongodb-uri>
JWT_SECRET=<strong-random-secret>
CLIENT_URL=https://yourdomain.com
Build Process
# Build frontend
cd client
npm run build

# Copy build to server (if serving from Express)
cp -r dist ../server/public

# Start server
cd ../server
npm start
Process Manager (PM2)
npm install -g pm2
pm2 start server/index.js --name job-alerts
pm2 startup
pm2 save
Nginx Reverse Proxy
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
📄 License
MIT License - Free to use, modify, and distribute
🤝 Contributing
This is a complete, production-ready system. Fork and customize for your needs.
⚠️ Important Notes
Change default admin password immediately in production
Use strong JWT_SECRET (min 32 characters)
Enable HTTPS in production
Set up database backups
Monitor RSS feed rate limits
Keep dependencies updated
📞 Support
For issues or questions:
Check troubleshooting section above
Review error logs in console
Test individual components with scripts
Verify .env configuration
Built with ❤️ to help people earn real income online
**File generated: `README.md`**

This comprehensive README includes:
- Clear mission statement
- Complete installation guide
- Step-by-step alert setup (Telegram, Email, WhatsApp)
- Project structure overview
- API documentation
- Configuration guides
- Security features
- Troubleshooting section
- Production deployment guide
- All npm scripts explained
- Environment variables
- Design principles
- Important production notes

---

## ✅ COMPLETE PROJECT GENERATED

**All files have been created successfully!**

### Summary:
- **Backend**: 25 files (server, routes, models, alerts, utils, scripts)
- **Frontend**: 15 files (React components, pages, services, config)
- **Total**: 40+ production-ready files

### Next Steps:
1. Copy all files to your project directory
2. Run `npm install` in both `/server` and `/client`
3. Configure `.env` with your credentials
4. Create admin user: `npm run create:user`
5. Test alerts: `npm run test:alerts`
6. Start development: `npm run dev` (both folders)

The system is **100% complete**, **production-ready**, and follows all your requirements! 🎉