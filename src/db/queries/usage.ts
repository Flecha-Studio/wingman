import { getSupabase } from "../client.js";

export interface UsageRecord {
  id: string;
  user_id: string;
  date: string;
  messages_used: number;
  tier_at_time: string;
}

export async function getTodayUsage(
  userId: string
): Promise<UsageRecord | null> {
  const today = new Date().toISOString().split("T")[0];
  const { data, error } = await getSupabase()
    .from("usage_tracking")
    .select("*")
    .eq("user_id", userId)
    .eq("date", today)
    .single();
  if (error && error.code === "PGRST116") return null;
  if (error) throw error;
  return data;
}

export async function incrementUsage(
  userId: string,
  tier: string
): Promise<UsageRecord> {
  const today = new Date().toISOString().split("T")[0];
  const existing = await getTodayUsage(userId);

  if (existing) {
    const { data, error } = await getSupabase()
      .from("usage_tracking")
      .update({ messages_used: existing.messages_used + 1 })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await getSupabase()
    .from("usage_tracking")
    .insert({
      user_id: userId,
      date: today,
      messages_used: 1,
      tier_at_time: tier,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
