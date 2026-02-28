import { Context } from "grammy";
import type { Env } from "../../config/env.js";
import { findOrCreateUser } from "../../db/queries/users.js";
import { getRecentMessages, addMessage } from "../../db/queries/messages.js";
import { incrementUsage, getTodayUsage } from "../../db/queries/usage.js";
import { canSendMessage } from "../../services/usage.js";
import { activeConversations } from "../commands/switch.js";
import type { LLMService } from "../../services/llm/huggingface.js";
import type { OCRService } from "../../services/llm/ocr.js";

export function createImageHandler(env: Env, llm: LLMService, ocr: OCRService) {
  return async (ctx: Context) => {
    const telegramId = ctx.from?.id;
    const photo = ctx.message?.photo;
    if (!telegramId || !photo || photo.length === 0) return;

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

    await ctx.replyWithChatAction("typing");

    // Download the largest photo
    const file = await ctx.api.getFile(photo[photo.length - 1].file_id);
    const fileUrl = `https://api.telegram.org/file/bot${env.BOT_TOKEN}/${file.file_path}`;
    const response = await fetch(fileUrl);
    const imageBuffer = Buffer.from(await response.arrayBuffer());

    // Extract text via OCR
    const extractedText = await ocr.extractText(imageBuffer);

    if (!extractedText) {
      await ctx.reply("I couldn't read the text in that screenshot. Try sending the text directly.");
      return;
    }

    // Save user message (with extracted text)
    await addMessage(conversationId, "user", extractedText, "image");

    // Build context from history
    const history = await getRecentMessages(conversationId, 20);
    const conversationHistory = history.map((m) => ({
      role: m.role,
      content: m.role === "assistant" ? (m.suggested_reply ?? m.content) : m.content,
    }));

    // Generate reply
    const reply = await llm.generateReply({ conversationHistory });

    // Save assistant message and track usage
    await addMessage(conversationId, "assistant", extractedText, "image", reply);
    await incrementUsage(user.id, user.tier);

    await ctx.reply(reply);
  };
}
