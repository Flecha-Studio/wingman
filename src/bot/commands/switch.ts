import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getConversationByName } from "../../db/queries/conversations.js";

// In-memory map of active conversation per user (telegramId -> conversationId)
export const activeConversations = new Map<number, string>();

export function registerSwitchCommand(bot: Bot): void {
  bot.command("switch", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const name = ctx.match?.trim();
    if (!name) {
      await ctx.reply("Usage: /switch <name>\nExample: /switch Maria");
      return;
    }

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const conversation = await getConversationByName(user.id, name);

    if (!conversation) {
      await ctx.reply(`No conversation found with "${name}". Use /new ${name} to create one.`);
      return;
    }

    activeConversations.set(telegramId, conversation.id);
    await ctx.reply(`Switched to conversation with "${name}".`);
  });
}
