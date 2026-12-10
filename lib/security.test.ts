import { describe, expect, it } from "vitest";
import { checkRateLimit } from "./rateLimit";
import { deriveExtensionUserId, isUuid, sha256Hex } from "./security";

describe("security and rateLimit helpers", () => {
  it("derives deterministic valid UUIDs for extension user IDs", () => {
    const a = deriveExtensionUserId("65206244892");
    const b = deriveExtensionUserId("65206244892");
    const c = deriveExtensionUserId("123456789");
    expect(isUuid(a)).toBe(true);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("hashes tokens deterministically with SHA-256", () => {
    const h1 = sha256Hex("sample-token");
    const h2 = sha256Hex("sample-token");
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
  });

  it("enforces sliding window rate limits", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });
});
