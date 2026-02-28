import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRateLimiter } from "../../src/middleware/rateLimit.js";

describe("rate limiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("allows requests under limit", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 3 });
    expect(limiter.check("user-1")).toBe(true);
    expect(limiter.check("user-1")).toBe(true);
    expect(limiter.check("user-1")).toBe(true);
  });

  it("blocks requests over limit", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2 });
    limiter.check("user-1");
    limiter.check("user-1");
    expect(limiter.check("user-1")).toBe(false);
  });

  it("resets after window expires", () => {
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 1 });
    limiter.check("user-1");
    expect(limiter.check("user-1")).toBe(false);

    vi.advanceTimersByTime(61000);
    expect(limiter.check("user-1")).toBe(true);
  });
});
