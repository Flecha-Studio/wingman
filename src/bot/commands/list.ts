import { Bot } from "grammy";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getConversationsByUser } from "../../db/queries/conversations.js";
import { activeConversations } from "./switch.js";

export function registerListCommand(bot: Bot): void {
  bot.command("list", async (ctx) => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);
    const conversations = await getConversationsByUser(user.id);

    if (conversations.length === 0) {
      await ctx.reply("No conversations yet. Use /new <name> to start one.");
      return;
    }

    const activeId = activeConversations.get(telegramId);
    const lines = conversations.map(
      (c) => `${c.id === activeId ? "→ " : "  "}${c.girl_name}`
    );

    await ctx.reply(`Your conversations:\n${lines.join("\n")}\n\nUse /switch <name> to change.`);
  });
}
