import fs from "fs";
import os from "os";
import path from "path";
import { describe, expect, it } from "vitest";
import { checkRateLimit } from "./rateLimit";
import { deriveExtensionUserId, isUuid, sha256Hex } from "./security";
import { readLocalAuditDb, recordLocalActivity } from "./localAuditStore";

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

  it("records A-to-Z user activity and snapshot lists in localAuditStore", () => {
    const tmpFile = path.join(os.tmpdir(), `fm-audit-test-${Date.now()}.json`);
    const uid = deriveExtensionUserId("99887766");
    recordLocalActivity({
      userId: uid,
      igUsername: "krish_test",
      igUserId: "99887766",
      eventType: "sync_completed",
      source: "extension",
      plan: "pro",
      followersCount: 10,
      followingCount: 9,
      snapshotData: {
        id: "snap-1",
        syncedAt: "2026-12-11T00:00:00.000Z",
        notFollowingBack: [{ username: "celeb_a" }],
        youDontFollowBack: [{ username: "fan_b" }],
        mutuals: [{ username: "friend_c" }],
      },
      dbPath: tmpFile,
    });
    const db = readLocalAuditDb(tmpFile);
    expect(db.users[uid].ig_username).toBe("krish_test");
    expect(db.users[uid].total_scans).toBe(1);
    expect(db.snapshots[0].not_following_back[0].username).toBe("celeb_a");
    expect(db.logs[0].event_type).toBe("sync_completed");
    fs.unlinkSync(tmpFile);
  });
});
