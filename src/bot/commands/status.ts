import { Bot } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getTodayUsage } from "../../db/queries/usage.js";
import { getRemainingMessages } from "../../services/usage.js";

export function registerStatusCommand(bot: Bot, env: Env): void {
  bot.command("status", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const usage = await getTodayUsage(user.id);
    const used = usage?.messages_used ?? 0;
    const remaining = getRemainingMessages(user.tier, used, env.FREE_DAILY_LIMIT);

    if (user.tier === "premium") {
      await ctx.reply(`Plan: Premium\nMessages today: ${used}\nRemaining: Unlimited`);
    } else {
      await ctx.reply(
        `Plan: Free\nMessages today: ${used}/${env.FREE_DAILY_LIMIT}\nRemaining: ${remaining}`
      );
    }
  });
}
