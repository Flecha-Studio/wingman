import { describe, it, expect, beforeEach, vi } from "vitest";

describe("env config", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it("should load all required env vars", async () => {
    vi.stubEnv("BOT_TOKEN", "test-bot-token");
    vi.stubEnv("WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WEBHOOK_DOMAIN", "https://test.com");
    vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "test-anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
    vi.stubEnv("HF_API_TOKEN", "test-hf-token");
    vi.stubEnv("HF_INFERENCE_ENDPOINT", "https://test.endpoints.huggingface.cloud");
    vi.stubEnv("PORT", "4000");
    vi.stubEnv("FREE_DAILY_LIMIT", "10");

    const { loadEnv } = await import("../../src/config/env.js");
    const env = loadEnv();

    expect(env.BOT_TOKEN).toBe("test-bot-token");
    expect(env.PORT).toBe(4000);
    expect(env.FREE_DAILY_LIMIT).toBe(10);
  });

  it("should throw if required var is missing", async () => {
    vi.stubEnv("BOT_TOKEN", "");

    const { loadEnv } = await import("../../src/config/env.js");
    expect(() => loadEnv()).toThrow();
  });

  it("should use defaults for optional vars", async () => {
    vi.stubEnv("BOT_TOKEN", "test-bot-token");
    vi.stubEnv("WEBHOOK_SECRET", "test-secret");
    vi.stubEnv("WEBHOOK_DOMAIN", "https://test.com");
    vi.stubEnv("SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "test-anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-key");
    vi.stubEnv("HF_API_TOKEN", "test-hf-token");
    vi.stubEnv("HF_INFERENCE_ENDPOINT", "https://test.endpoints.huggingface.cloud");

    const { loadEnv } = await import("../../src/config/env.js");
    const env = loadEnv();

    expect(env.PORT).toBe(3000);
    expect(env.FREE_DAILY_LIMIT).toBe(5);
  });
});
