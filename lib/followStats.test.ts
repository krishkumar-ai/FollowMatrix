import { describe, expect, it } from "vitest";
import {
  computeAdvancedMetrics,
  computeFollowDiff,
  computeHistoryDiff,
  isValidProKey,
} from "./followStats";

describe("computeFollowDiff", () => {
  it("separates notFollowingBack, youDontFollowBack, and mutuals case-insensitively", () => {
    const followers = [
      { username: "Alice", full_name: "Alice" },
      { username: "fan_one", full_name: "Fan One" },
      { username: "alice", full_name: "Alice Dup" },
    ];
    const following = [
      { username: "alice", full_name: "Alice" },
      { username: "celeb_x", full_name: "Celeb X" },
    ];

    const diff = computeFollowDiff(followers, following);

    expect(diff.notFollowingBack.map((u) => u.username)).toEqual(["celeb_x"]);
    expect(diff.youDontFollowBack.map((u) => u.username)).toEqual(["fan_one"]);
    expect(diff.mutuals.map((u) => u.username)).toEqual(["alice"]);
  });

  it("computes scan-to-scan unfollowers and new followers", () => {
    const prev = [{ username: "a" }, { username: "b" }];
    const curr = [{ username: "b" }, { username: "c" }];
    const hist = computeHistoryDiff(curr, prev);
    expect(hist.newUnfollowers).toEqual(["a"]);
    expect(hist.newFollowers).toEqual(["c"]);
  });

  it("computes advanced metrics and validates pro keys", () => {
    const metrics = computeAdvancedMetrics(150, 100, 80);
    expect(metrics.followBackRate).toBe(80);
    expect(metrics.fanRatio).toBe(1.5);
    expect(isValidProKey("FM-PRO-2026")).toBe(true);
    expect(isValidProKey("invalid")).toBe(false);
  });
});
