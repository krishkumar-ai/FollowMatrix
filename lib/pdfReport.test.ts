import { describe, expect, it } from "vitest";
import { generatePdfBytes } from "./pdfReport";

describe("generatePdfBytes", () => {
  it("creates a valid multi-page PDF binary with header and EOF", () => {
    const manyUsers = Array.from({ length: 180 }, (_, i) => ({
      username: `user_${i}`,
    }));

    const bytes = generatePdfBytes({
      accountName: "krish_test",
      syncedAt: "2026-12-10T04:00:00.000Z",
      followersCount: 300,
      followingCount: 250,
      notFollowingBack: manyUsers,
      youDontFollowBack: [{ username: "fan_1" }],
      mutuals: [{ username: "friend_1" }],
      newUnfollowers: ["old_friend"],
      newFollowers: ["new_fan"],
      followBackRate: 62,
      reciprocityScore: 54,
      fanRatio: 1.2,
    });

    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("FOLLOWMATRIX");
    expect(text).toContain("Page 2 of");
  });
});
