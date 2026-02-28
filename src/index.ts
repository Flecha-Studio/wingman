import "dotenv/config";
import express from "express";
import { loadEnv } from "./config/env.js";
import { initSupabase } from "./db/client.js";
import { createBot, webhookCallback } from "./bot/index.js";
import { createHFService } from "./services/llm/huggingface.js";
import { createOCRService } from "./services/llm/ocr.js";

async function main() {
  const env = loadEnv();

  // Init services
  initSupabase(env);

  const llm = createHFService({
    apiToken: env.HF_API_TOKEN,
    endpointUrl: env.HF_INFERENCE_ENDPOINT,
  });

  const ocr = createOCRService({
    apiToken: env.HF_API_TOKEN,
    model: env.HF_OCR_MODEL,
  });

  // Init bot
  const bot = createBot(env, llm, ocr);

  // Express server
  const app = express();

  // Webhook endpoint
  app.use(express.json());
  app.post(`/webhook/${env.WEBHOOK_SECRET}`, webhookCallback(bot, "express"));

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.listen(env.PORT, () => {
    console.log(`Wingman server running on port ${env.PORT}`);
    console.log(`Webhook path: /webhook/${env.WEBHOOK_SECRET}`);
  });

  // Set webhook URL
  if (env.NODE_ENV === "production") {
    await bot.api.setWebhook(`${env.WEBHOOK_DOMAIN}/webhook/${env.WEBHOOK_SECRET}`);
    console.log(`Webhook set to ${env.WEBHOOK_DOMAIN}`);
  } else {
    // In dev, use long polling
    console.log("Starting bot in long polling mode (dev)...");
    bot.start();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
