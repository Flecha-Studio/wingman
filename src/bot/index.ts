import { Bot, webhookCallback } from "grammy";
import type { Env } from "../config/env.js";
import { registerCommands } from "./commands/start.js";
import { createTextHandler } from "./handlers/text.js";
import { createImageHandler } from "./handlers/image.js";
import type { LLMService } from "../services/llm/huggingface.js";
import type { OCRService } from "../services/llm/ocr.js";

export function createBot(env: Env, llm: LLMService, ocr: OCRService): Bot {
  const bot = new Bot(env.BOT_TOKEN);

  registerCommands(bot, env);

  // Message handlers
  bot.on("message:photo", createImageHandler(env, llm, ocr));
  bot.on("message:text", createTextHandler(env, llm));

  bot.catch((err) => {
    console.error("Bot error:", err);
  });

  return bot;
}

export { webhookCallback };
