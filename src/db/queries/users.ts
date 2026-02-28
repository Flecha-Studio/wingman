import { getSupabase } from "../client.js";

export interface User {
  id: string;
  telegram_id: number;
  username: string | null;
  tier: "free" | "premium";
  daily_message_count: number;
  created_at: string;
  updated_at: string;
}

export async function findUserByTelegramId(
  telegramId: number
): Promise<User | null> {
  const { data, error } = await getSupabase()
    .from("users")
    .select("*")
    .eq("telegram_id", telegramId)
    .single();
  if (error && error.code === "PGRST116") return null;
  if (error) throw error;
  return data;
}

export async function createUser(
  telegramId: number,
  username?: string
): Promise<User> {
  const { data, error } = await getSupabase()
    .from("users")
    .insert({ telegram_id: telegramId, username: username ?? null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function findOrCreateUser(
  telegramId: number,
  username?: string
): Promise<User> {
  const existing = await findUserByTelegramId(telegramId);
  if (existing) return existing;
  return createUser(telegramId, username);
}

export async function resetDailyCount(userId: string): Promise<void> {
  const { error } = await getSupabase()
    .from("users")
    .update({ daily_message_count: 0 })
    .eq("id", userId);
  if (error) throw error;
}
