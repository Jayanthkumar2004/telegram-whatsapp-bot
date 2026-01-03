const { Client, LocalAuth, MessageMedia } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");

// 🔐 TELEGRAM BOT TOKEN
const TELEGRAM_TOKEN = "8051971282:AAFs0VWGeYY3Q4_ZfLfzc4LkdAhllMi067Q";

// 📢 YOUR TELEGRAM CHANNEL ID
const TELEGRAM_CHANNEL_ID = -1002401874309;

// 👥 YOUR WHATSAPP GROUP ID
const WHATSAPP_GROUP_ID = "120363370627513754@g.us";

// ---------- WHATSAPP CLIENT (RAILWAY READY) ----------
const waClient = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage"
    ]
  }
});

waClient.on("qr", (qr) => {
  console.log("📲 Scan this QR (one time)");
  qrcode.generate(qr, { small: true });
});

waClient.on("ready", () => {
  console.log("✅ WhatsApp Bot Ready");
});

waClient.initialize();

// ---------- TELEGRAM BOT ----------
const tgBot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });
console.log("✅ Telegram Bot Ready");

// ---------- TELEGRAM → WHATSAPP ----------
tgBot.on("channel_post", async (msg) => {
  try {
    // ensure message is from YOUR channel only
    if (msg.chat.id !== TELEGRAM_CHANNEL_ID) return;

    const chat = await waClient.getChatById(WHATSAPP_GROUP_ID);

    // 🖼️ IMAGE + TEXT (CAPTION)
    if (msg.photo) {
      const caption = msg.caption || "";

      // get highest resolution image
      const photo = msg.photo[msg.photo.length - 1];
      const file = await tgBot.getFile(photo.file_id);
      const fileUrl = `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${file.file_path}`;

      // download image
      const response = await axios.get(fileUrl, {
        responseType: "arraybuffer"
      });

      const media = new MessageMedia(
        "image/jpeg",
        response.data.toString("base64")
      );

      await chat.sendMessage(media, { caption });
      console.log("📤 Image + caption posted to WhatsApp");
    }

    // 📝 TEXT ONLY
    else if (msg.text) {
      await chat.sendMessage(msg.text);
      console.log("📤 Text posted to WhatsApp");
    }

  } catch (err) {
    console.log("❌ Error:", err.message);
  }
});
