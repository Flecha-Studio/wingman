import { describe, it, expect } from "vitest";
import { canSendMessage, getRemainingMessages } from "../../src/services/usage.js";

describe("usage service", () => {
  it("canSendMessage returns true for free user under limit", () => {
    expect(canSendMessage("free", 3, 5)).toBe(true);
  });

  it("canSendMessage returns false for free user at limit", () => {
    expect(canSendMessage("free", 5, 5)).toBe(false);
  });

  it("canSendMessage always returns true for premium user", () => {
    expect(canSendMessage("premium", 999, 5)).toBe(true);
  });

  it("getRemainingMessages returns correct count for free tier", () => {
    expect(getRemainingMessages("free", 3, 5)).toBe(2);
  });

  it("getRemainingMessages returns Infinity for premium tier", () => {
    expect(getRemainingMessages("premium", 50, 5)).toBe(Infinity);
  });
});
