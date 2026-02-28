import { Bot, webhookCallback } from "grammy";
import type { Env } from "../config/env.js";
import { registerCommands } from "./commands/start.js";

export function createBot(env: Env): Bot {
  const bot = new Bot(env.BOT_TOKEN);

  registerCommands(bot, env);

  bot.catch((err) => {
    console.error("Bot error:", err);
  });

  return bot;
}

export { webhookCallback };
