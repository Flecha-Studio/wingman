import { Context } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getRecentMessages, addMessage } from "../../db/queries/messages.js";
import { incrementUsage, getTodayUsage } from "../../db/queries/usage.js";
import { canSendMessage } from "../../services/usage.js";
import { activeConversations } from "../commands/switch.js";
import type { LLMService } from "../../services/llm/huggingface.js";

export function createTextHandler(env: Env, llm: LLMService) {
  return async (ctx: Context) => {
    const telegramId = ctx.from?.id;
    const text = ctx.message?.text;
    if (!telegramId || !text) return;

    const user = await findOrCreateUser(telegramId, ctx.from?.username);

    // Check usage limits
    const usage = await getTodayUsage(user.id);
    const usedCount = usage?.messages_used ?? 0;
    if (!canSendMessage(user.tier, usedCount, env.FREE_DAILY_LIMIT)) {
      await ctx.reply(
        "You've reached your daily limit. Upgrade to Premium for unlimited messages!"
      );
      return;
    }

    // Check active conversation
    const conversationId = activeConversations.get(telegramId);
    if (!conversationId) {
      await ctx.reply(
        "No active conversation. Use /new <name> to start one, or /switch <name> to select one."
      );
      return;
    }

    // Save user message
    await addMessage(conversationId, "user", text, "text");

    // Build context from history
    const history = await getRecentMessages(conversationId, 20);
    const conversationHistory = history.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? (m.suggested_reply ?? m.content) : m.content,
    }));

    // Generate reply
    await ctx.replyWithChatAction("typing");
    const reply = await llm.generateReply({ conversationHistory });

    // Save assistant message and track usage
    await addMessage(conversationId, "assistant", text, "text", reply);
    await incrementUsage(user.id, user.tier);

    await ctx.reply(reply);
  };
}
