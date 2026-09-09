require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
const port = Number(process.env.PORT) || 3000;

const allowedOrigins = (process.env.CORS_ORIGINS ||
  "https://elevateweb.md,https://www.elevateweb.md,http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json({ limit: "25kb" }));

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function sendTelegramNotification(data) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    throw new Error("Telegram is not configured (missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID).");
  }

  const text = [
    "рџ”” <b>Cerere nouă de proiect</b>",
    "",
    `рџ‘¤ Nume: ${escapeHtml(data.name)}`,
    `рџ“§ Email: ${escapeHtml(data.email)}`,
    `рџ“± Telefon: ${escapeHtml(data.phone || "-")}`,
    `рџ›  Serviciu: ${escapeHtml(data.service)}`,
    `рџ’° Buget: ${escapeHtml(data.budget)}`,
    "",
    "рџ’¬ Mesaj:",
    escapeHtml(data.message),
  ].join("\n");

  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        parse_mode: "HTML",
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`Telegram API error ${response.status}: ${errorBody}`);
  }
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validateContactPayload(payload) {
  const data = {
    name: cleanString(payload.name),
    email: cleanString(payload.email),
    phone: cleanString(payload.phone),
    service: cleanString(payload.service),
    budget: cleanString(payload.budget),
    message: cleanString(payload.message),
  };

  if (!data.name || !data.email || !data.service || !data.budget || !data.message) {
    return { error: "Please complete all required fields." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { error: "Please enter a valid email address." };
  }

  if (data.name.length > 120 || data.email.length > 190 || data.phone.length > 50) {
    return { error: "Some fields are too long." };
  }

  if (data.message.length > 3000) {
    return { error: "Please keep your message under 3000 characters." };
  }

  return { data };
}

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/api/contact", async (req, res) => {
  const validation = validateContactPayload(req.body || {});

  if (validation.error) {
    res.status(400).json({ error: validation.error });
    return;
  }

  try {
    await sendTelegramNotification(validation.data);

    res.status(201).json({
      message: "Message sent successfully. We will contact you soon.",
    });
  } catch (error) {
    console.error("Contact form error:", error);
    res.status(500).json({
      error: "We could not send your request right now. Please try again or use the WhatsApp/Telegram buttons below.",
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error, req, res, next) => {
  if (error.message === "Not allowed by CORS") {
    res.status(403).json({ error: "Origin not allowed." });
    return;
  }

  console.error("API error:", error);
  res.status(500).json({ error: "Internal server error." });
});

app.listen(port, () => {
  console.log(`Elevate Web API running on port ${port}`);
});

