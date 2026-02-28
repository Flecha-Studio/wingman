import { getSupabase } from "../client.js";

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content_type: "text" | "image";
  content: string;
  suggested_reply: string | null;
  created_at: string;
}

export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  contentType: "text" | "image" = "text",
  suggestedReply?: string
): Promise<Message> {
  const { data, error } = await getSupabase()
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role,
      content_type: contentType,
      content,
      suggested_reply: suggestedReply ?? null,
    })
    .select()
    .single();
  if (error) throw error;

  await getSupabase()
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);

  return data;
}

export async function getRecentMessages(
  conversationId: string,
  limit: number = 20
): Promise<Message[]> {
  const { data, error } = await getSupabase()
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
