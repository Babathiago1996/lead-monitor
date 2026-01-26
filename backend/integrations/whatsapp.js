// server/integrations/whatsapp.js
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const fs = require("fs");
const path = require("path");

const AUTH_FOLDER = path.join(__dirname, "auth_info_baileys");

let sock = null;
let isReady = false;
let isInitializing = false;
let messageQueue = [];

/**
 * Clear stored auth files (hard reset)
 */
const clearAuth = () => {
  try {
    if (fs.existsSync(AUTH_FOLDER)) {
      fs.rmSync(AUTH_FOLDER, { recursive: true, force: true });
      console.log("🧹 WhatsApp auth cleared");
    }
  } catch (err) {
    console.error("❌ Failed to clear auth:", err.message);
  }
};

/**
 * Initialize WhatsApp socket
 */
const initializeWhatsApp = async () => {
  if (isInitializing) return console.log("⚠️ WhatsApp init already running");
  if (sock) return console.log("⚠️ WhatsApp socket already exists");

  isInitializing = true;
  isReady = false;

  try {
    console.log("🔄 Initializing WhatsApp (Baileys)...");

    const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      browser: ["Lead Monitor", "Chrome", "1.0.0"],
      version,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
    });

    sock.ev.on("creds.update", saveCreds);

    // Connection updates
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) console.log("📱 QR Code received. Scan it with WhatsApp.");

      if (connection === "open") {
        console.log("✅ WhatsApp is ready!");
        isReady = true;
        isInitializing = false;

        // Send queued messages
        while (messageQueue.length) {
          const { phone, message } = messageQueue.shift();
          await sendWhatsAppMessage(phone, message);
        }
      }

      if (connection === "close") {
        isReady = false;
        sock = null;

        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== 401;

        console.log(`⚠️ WhatsApp disconnected. Code: ${statusCode || "Unknown"}. Reconnect?`, shouldReconnect);

        if (shouldReconnect) setTimeout(() => initializeWhatsApp(), 5000);
        else console.log("❌ Cannot reconnect due to auth error. Clear auth and restart.");
      }
    });

    // Incoming messages
    sock.ev.on("messages.upsert", (m) => {
      const messages = m.messages;
      messages.forEach((msg) => {
        if (!msg.key.fromMe && msg.message) {
          const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
          console.log("📩 New incoming message:", text);
        }
      });
    });
  } catch (err) {
    console.error("❌ WhatsApp init error:", err.message);
    clearAuth();
    sock = null;
    isInitializing = false;
    setTimeout(() => initializeWhatsApp(), 5000);
  }
};

/**
 * Wait until WhatsApp is ready
 */
const waitForReady = async () => {
  if (isReady) return true;
  return new Promise((resolve) => {
    const interval = setInterval(() => {
      if (isReady) {
        clearInterval(interval);
        resolve(true);
      }
    }, 500);
  });
};

/**
 * Send a WhatsApp message
 */
const sendWhatsAppMessage = async (phone, message) => {
  try {
    await waitForReady();
    if (!sock) throw new Error("Socket not initialized");

    const jid = phone.replace(/\D/g, "") + "@s.whatsapp.net";
    await sock.sendMessage(jid, { text: message });
    console.log(`✅ WhatsApp sent to ${phone}`);
    return true;
  } catch (err) {
    console.error("❌ WhatsApp send error:", err.message);

    // Re-queue message
    messageQueue.push({ phone, message });
    return false;
  }
};

/**
 * Format lead message
 */
const formatLeadMessage = (lead) =>
  `
🔔 *New Lead Alert*

*Title:* ${lead.title || "N/A"}
*Source:* ${lead.source || "N/A"}
*Budget:* ${lead.budget || "N/A"}

${lead.description || "No description"}

⏰ ${new Date().toLocaleString()}
`.trim();

/**
 * Send lead notification
 */
const sendLeadNotification = async (lead, phone) => {
  const message = formatLeadMessage(lead);
  return sendWhatsAppMessage(phone, message);
};

module.exports = {
  initializeWhatsApp,
  sendWhatsAppMessage,
  sendLeadNotification,
  isReady: () => isReady,
  getClient: () => sock,
};
