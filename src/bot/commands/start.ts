import { Bot } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { registerNewCommand } from "./new.js";
import { registerSwitchCommand } from "./switch.js";
import { registerListCommand } from "./list.js";
import { registerStatusCommand } from "./status.js";
import { registerHelpCommand } from "./help.js";

export function registerCommands(bot: Bot, env: Env): void {
  bot.command("start", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);

    await ctx.reply(
      `Welcome to Wingman! I'm here to help you have genuine, meaningful conversations.\n\n` +
      `Here's how to get started:\n` +
      `1. Use /new <name> to start tracking a conversation\n` +
      `2. Send me a screenshot or paste the text from your chat\n` +
      `3. I'll suggest thoughtful replies\n\n` +
      `You have ${env.FREE_DAILY_LIMIT} free messages per day. Use /status to check.\n\n` +
      `Type /help for all commands.`
    );
  });

  registerNewCommand(bot);
  registerSwitchCommand(bot);
  registerListCommand(bot);
  registerStatusCommand(bot, env);
  registerHelpCommand(bot);
}
