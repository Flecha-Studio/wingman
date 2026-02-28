import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { createConversation, getConversationByName } from "../../db/queries/conversations.js";

export function registerNewCommand(bot: Bot): void {
  bot.command("new", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const name = ctx.match?.trim();
    if (!name) {
      await ctx.reply("Usage: /new <name>\nExample: /new Maria");
      return;
    }

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const existing = await getConversationByName(user.id, name);

    if (existing) {
      await ctx.reply(`You already have a conversation with "${name}". Use /switch ${name} to go there.`);
      return;
    }

    await createConversation(user.id, name);
    await ctx.reply(`Started tracking conversation with "${name}". Now send me screenshots or text from your chat!`);
  });
}
