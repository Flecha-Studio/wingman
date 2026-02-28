import { Bot } from "grammy";

export function registerHelpCommand(bot: Bot): void {
  bot.command("help", async (ctx) => {
    await ctx.reply(
      `Wingman Commands:\n\n` +
      `/new <name> — Start tracking a new conversation\n` +
      `/switch <name> — Switch to a different conversation\n` +
      `/list — View all your conversations\n` +
      `/status — Check your daily usage\n` +
      `/help — Show this message\n\n` +
      `How to use:\n` +
      `1. Create a conversation with /new\n` +
      `2. Send a screenshot or paste text from your chat\n` +
      `3. I'll suggest genuine, thoughtful replies`
    );
  });
}
