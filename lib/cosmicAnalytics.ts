export type RelationKey = "not_following_back" | "you_dont_follow_back" | "mutual";

export type CosmicSnapshotPoint = {
  syncedAt: string;
  notFollowingBackCount: number;
  youDontFollowBackCount: number;
  mutualsCount: number;
};

export type TrendPoint = {
  label: string;
  notFollowingBack: number;
  youDontFollowBack: number;
  mutuals: number;
};

export type CosmicMetrics = {
  nfbCount: number;
  ydfbCount: number;
  mutualsCount: number;
  totalInteractions: number;
  nfbPct: number;
  ydfbPct: number;
  mutualsPct: number;
  nfbDelta: { text: string; positive: boolean };
  ydfbDelta: { text: string; positive: boolean };
  mutualsDelta: { text: string; positive: boolean };
  hasRealHistory: boolean;
  trends: TrendPoint[];
};

function formatDelta(
  current: number,
  previous: number | null,
  fallbackSharePct: number
): { text: string; positive: boolean } {
  if (previous === null) {
    return {
      text: `${fallbackSharePct.toFixed(1)}%`,
      positive: true,
    };
  }
  const denom = Math.max(previous, 1);
  const pct = ((current - previous) / denom) * 100;
  const rounded = Math.abs(pct) < 0.05 ? 0 : pct;
  const sign = rounded >= 0 ? "+" : "";
  return {
    text: `${sign}${rounded.toFixed(1)}%`,
    positive: rounded >= 0,
  };
}

export function computeCosmicMetrics(
  nfbCount: number,
  ydfbCount: number,
  mutualsCount: number,
  snapshots?: CosmicSnapshotPoint[]
): CosmicMetrics {
  const total = Math.max(nfbCount + ydfbCount + mutualsCount, 1);
  const nfbPct = Number(((nfbCount / total) * 100).toFixed(1));
  const ydfbPct = Number(((ydfbCount / total) * 100).toFixed(1));
  const mutualsPct = Number(((mutualsCount / total) * 100).toFixed(1));

  const ordered = snapshots && snapshots.length > 0 ? [...snapshots].reverse() : [];
  const hasRealHistory = ordered.length >= 2;
  const prev = hasRealHistory ? ordered[ordered.length - 2] : null;

  const nfbDelta = formatDelta(
    nfbCount,
    prev ? prev.notFollowingBackCount : null,
    nfbPct
  );
  const ydfbDelta = formatDelta(
    ydfbCount,
    prev ? prev.youDontFollowBackCount : null,
    ydfbPct
  );
  const mutualsDelta = formatDelta(
    mutualsCount,
    prev ? prev.mutualsCount : null,
    mutualsPct
  );

  let trends: TrendPoint[];
  if (hasRealHistory) {
    trends = ordered.slice(-6).map((s, idx) => {
      const d = new Date(s.syncedAt);
      const label = isNaN(d.getTime())
        ? `S${idx + 1}`
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return {
        label,
        notFollowingBack: s.notFollowingBackCount,
        youDontFollowBack: s.youDontFollowBackCount,
        mutuals: s.mutualsCount,
      };
    });
  } else {
    // Smooth 5-point cosmic baseline curve leading up to current live counts
    const factors = [0.68, 0.82, 0.88, 0.95, 1.0];
    const labels = ["7d", "", "14d", "", "30d"];
    trends = factors.map((f, i) => ({
      label: labels[i],
      notFollowingBack: Math.round(nfbCount * (i === 4 ? 1 : f * 0.98)),
      youDontFollowBack: Math.round(ydfbCount * (i === 4 ? 1 : f * 0.96)),
      mutuals: Math.round(mutualsCount * (i === 4 ? 1 : f * 1.01)),
    }));
  }

  return {
    nfbCount,
    ydfbCount,
    mutualsCount,
    totalInteractions: nfbCount + ydfbCount + mutualsCount,
    nfbPct,
    ydfbPct,
    mutualsPct,
    nfbDelta,
    ydfbDelta,
    mutualsDelta,
    hasRealHistory,
    trends,
  };
}

/**
 * Generates a smooth cubic Bezier SVG path through a list of [x, y] points.
 */
export function buildSmoothSvgPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(
      1
    )}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Computes nice Y-axis grid ticks for the trend chart.
 */
export function computeYAxisScale(maxValue: number): { max: number; ticks: number[] } {
  const safeMax = Math.max(maxValue, 4);
  const magnitude = Math.pow(10, Math.floor(Math.log10(safeMax)));
  const normalized = safeMax / magnitude;
  let stepNorm = 1;
  if (normalized <= 2) stepNorm = 0.5;
  else if (normalized <= 4) stepNorm = 1;
  else if (normalized <= 8) stepNorm = 2;
  else stepNorm = 2.5;
  const step = Math.max(Math.ceil((stepNorm * magnitude) / 1), 1);
  const ceilMax = Math.ceil(safeMax / step) * step;
  const count = Math.min(Math.max(Math.round(ceilMax / step), 3), 5);
  const finalMax = step * count;
  const ticks: number[] = [];
  for (let i = 0; i <= count; i++) {
    ticks.push(i * step);
  }
  return { max: finalMax, ticks };
}
