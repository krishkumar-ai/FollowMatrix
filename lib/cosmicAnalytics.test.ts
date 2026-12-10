import { describe, expect, it } from "vitest";
import {
  buildSmoothSvgPath,
  computeCosmicMetrics,
  computeYAxisScale,
} from "./cosmicAnalytics";

describe("cosmicAnalytics", () => {
  it("computes percentages, deltas from snapshot history, and trend points", () => {
    const metrics = computeCosmicMetrics(248, 312, 225, [
      {
        syncedAt: "2026-12-10T10:00:00.000Z",
        notFollowingBackCount: 248,
        youDontFollowBackCount: 312,
        mutualsCount: 225,
      },
      {
        syncedAt: "2026-12-03T10:00:00.000Z",
        notFollowingBackCount: 240,
        youDontFollowBackCount: 320,
        mutualsCount: 215,
      },
    ]);

    expect(metrics.totalInteractions).toBe(785);
    expect(metrics.nfbPct).toBeCloseTo(31.6, 1);
    expect(metrics.ydfbPct).toBeCloseTo(39.7, 1);
    expect(metrics.mutualsPct).toBeCloseTo(28.7, 1);
    expect(metrics.hasRealHistory).toBe(true);
    expect(metrics.nfbDelta.positive).toBe(true);
    expect(metrics.ydfbDelta.positive).toBe(false);
    expect(metrics.trends).toHaveLength(2);
  });

  it("generates smooth SVG curves and Y-axis ticks", () => {
    const path = buildSmoothSvgPath([
      [0, 100],
      [50, 60],
      [100, 40],
    ]);
    expect(path.startsWith("M 0.0 100.0 C ")).toBe(true);
    const scale = computeYAxisScale(360);
    expect(scale.max).toBeGreaterThanOrEqual(360);
    expect(scale.ticks[0]).toBe(0);
  });
});
