import { describe, expect, it } from "vitest";
import { computeFollowDiff } from "./followStats";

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

  it("handles empty inputs", () => {
    const diff = computeFollowDiff([], []);
    expect(diff).toEqual({
      notFollowingBack: [],
      youDontFollowBack: [],
      mutuals: [],
    });
  });
});
