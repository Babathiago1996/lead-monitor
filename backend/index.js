// server/index.js
// Main Express server entry point
// Stable WhatsApp + Mongo + Cron initialization

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
require("dotenv").config();

// Routes
const authRoutes = require("./routes/auth");
const leadsRoutes = require("./routes/leads");

// Services
const { startCronJobs } = require("./cron/scheduler");
const { initializeWhatsApp } = require("./integrations/whatsapp");

const app = express();

// ============================================================================
// MIDDLEWARE
// ============================================================================

app.use(helmet());
const allowedOrigins = [
  "http://localhost:5173", // local dev
  "https://lead-monitor-rho.vercel.app", // Vercel frontend
];

app.use(
  cors({
    origin: function (origin, callback) {
      // allow requests with no origin (like Postman or curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) === -1) {
        const msg = `The CORS policy for this site does not allow access from the specified Origin: ${origin}`;
        return callback(new Error(msg), false);
      }
      return callback(null, true);
    },
    credentials: true, // allow cookies/auth headers
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ============================================================================
// ROUTES
// ============================================================================
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/leads", leadsRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error("Global error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// ============================================================================
// DATABASE
// ============================================================================

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = process.env.PORT || 5002;
let server;

const startServer = async () => {
  // 1️⃣ Connect DB first
  await connectDB();

  // 2️⃣ Initialize WhatsApp ONCE (non-blocking)
  console.log("🔄 Starting WhatsApp service...");
  initializeWhatsApp();

  // 3️⃣ Start cron AFTER WhatsApp init trigger
  startCronJobs();
  console.log("⏰ Cron jobs started");

  // 4️⃣ Start HTTP server LAST
  server = app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
  });
};

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

const gracefulShutdown = async (signal) => {
  console.log(`\n⚠️ ${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      console.log("✅ HTTP server closed");

      try {
        await mongoose.connection.close();
        console.log("✅ MongoDB connection closed");
        process.exit(0);
      } catch (err) {
        console.error("❌ Shutdown error:", err);
        process.exit(1);
      }
    });

    setTimeout(() => {
      console.error("⏱ Force shutdown");
      process.exit(1);
    }, 10000);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

process.on("uncaughtException", (err) => {
  console.error("❌ Uncaught Exception:", err);
  gracefulShutdown("UNCAUGHT_EXCEPTION");
});

process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled Rejection:", reason);
  gracefulShutdown("UNHANDLED_REJECTION");
});

// ============================================================================
// START APP
// ============================================================================

startServer();

module.exports = app;
