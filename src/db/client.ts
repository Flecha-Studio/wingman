import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "../config/env.js";

let supabase: SupabaseClient;

export function initSupabase(env: Env): SupabaseClient {
  supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  return supabase;
}

export function getSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase client not initialized. Call initSupabase first."
    );
  }
  return supabase;
}
