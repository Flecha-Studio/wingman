export interface Env {
  BOT_TOKEN: string;
  WEBHOOK_SECRET: string;
  WEBHOOK_DOMAIN: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  HF_API_TOKEN: string;
  HF_INFERENCE_ENDPOINT: string;
  HF_OCR_MODEL: string;
  PORT: number;
  NODE_ENV: string;
  FREE_DAILY_LIMIT: number;
}

const REQUIRED = [
  "BOT_TOKEN",
  "WEBHOOK_SECRET",
  "WEBHOOK_DOMAIN",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "HF_API_TOKEN",
  "HF_INFERENCE_ENDPOINT",
] as const;

export function loadEnv(): Env {
  for (const key of REQUIRED) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    BOT_TOKEN: process.env.BOT_TOKEN!,
    WEBHOOK_SECRET: process.env.WEBHOOK_SECRET!,
    WEBHOOK_DOMAIN: process.env.WEBHOOK_DOMAIN!,
    SUPABASE_URL: process.env.SUPABASE_URL!,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY!,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    HF_API_TOKEN: process.env.HF_API_TOKEN!,
    HF_INFERENCE_ENDPOINT: process.env.HF_INFERENCE_ENDPOINT!,
    HF_OCR_MODEL: process.env.HF_OCR_MODEL ?? "microsoft/trocr-large-printed",
    PORT: parseInt(process.env.PORT ?? "3000", 10),
    NODE_ENV: process.env.NODE_ENV ?? "development",
    FREE_DAILY_LIMIT: parseInt(process.env.FREE_DAILY_LIMIT ?? "5", 10),
  };
}
