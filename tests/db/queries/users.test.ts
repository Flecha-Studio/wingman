import { describe, it, expect, vi, beforeEach } from "vitest";

describe("user queries", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("findOrCreateUser returns existing user if found", async () => {
    const mockUser = {
      id: "uuid-1",
      telegram_id: 12345,
      username: "testuser",
      tier: "free",
      daily_message_count: 0,
      created_at: "2026-01-01",
      updated_at: "2026-01-01",
    };

    vi.doMock("../../../src/db/client.js", () => ({
      getSupabase: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: mockUser, error: null }),
            }),
          }),
        }),
      }),
    }));

    const { findOrCreateUser } = await import(
      "../../../src/db/queries/users.js"
    );
    const user = await findOrCreateUser(12345, "testuser");
    expect(user.telegram_id).toBe(12345);
  });
});
