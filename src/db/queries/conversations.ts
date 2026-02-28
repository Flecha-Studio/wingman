import { getSupabase } from "../client.js";

export interface Conversation {
  id: string;
  user_id: string;
  girl_name: string;
  context_notes: string | null;
  created_at: string;
  updated_at: string;
}

export async function createConversation(
  userId: string,
  girlName: string,
  contextNotes?: string
): Promise<Conversation> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .insert({
      user_id: userId,
      girl_name: girlName,
      context_notes: contextNotes ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getConversationsByUser(
  userId: string
): Promise<Conversation[]> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getConversationByName(
  userId: string,
  girlName: string
): Promise<Conversation | null> {
  const { data, error } = await getSupabase()
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .ilike("girl_name", girlName)
    .single();
  if (error && error.code === "PGRST116") return null;
  if (error) throw error;
  return data;
}
