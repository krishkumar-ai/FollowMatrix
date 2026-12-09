export type GalaxyMode = "vortex" | "helix" | "matrix";

export type GalaxyRelation =
  | "not_following_back"
  | "you_dont_follow_back"
  | "mutual";

export type GalaxyPerson = {
  username: string;
  full_name?: string;
  relation: GalaxyRelation;
};

/**
 * Generates non-spherical 3D coordinates for each person depending on the chosen Pro formation:
 * - vortex: multi-arm logarithmic spiral galaxy + tilted comet stream + funnel elevation
 * - helix: 3D double-helix DNA strand
 * - matrix: 3-tier architectural 3D cyber-matrix lattice
 */
export function computeFormationPositions(
  people: GalaxyPerson[],
  mode: GalaxyMode
): [number, number, number][] {
  const n = people.length;
  if (n === 0) return [];

  if (mode === "helix") {
    return people.map((p, i) => {
      const t = (i / Math.max(n - 1, 1)) * Math.PI * 6 - Math.PI * 3;
      const y = ((i / Math.max(n - 1, 1)) - 0.5) * 7.6;
      const strandOffset =
        p.relation === "not_following_back"
          ? 0
          : p.relation === "you_dont_follow_back"
            ? Math.PI
            : Math.PI * 0.5;
      const radius = p.relation === "mutual" ? 1.55 : 2.65;
      const angle = t + strandOffset;
      return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    });
  }

  if (mode === "matrix") {
    const cols = Math.max(Math.ceil(Math.sqrt(n)), 3);
    const spacing = Math.min(0.95, 7.2 / cols);
    return people.map((p, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = (col - (cols - 1) / 2) * spacing;
      const z = (row - (Math.ceil(n / cols) - 1) / 2) * spacing;
      const wave = Math.sin(x * 0.9) * Math.cos(z * 0.9) * 0.45;
      const tierY =
        p.relation === "not_following_back"
          ? 2.1 + wave
          : p.relation === "you_dont_follow_back"
            ? -2.1 + wave
            : wave * 0.8;
      return [x, tierY, z];
    });
  }

  // Default: "vortex" — 3D Logarithmic Spiral Galaxy + Funnel Accretion Vortex
  let nfbIdx = 0;
  let ydfbIdx = 0;
  let mutIdx = 0;

  return people.map((p, i) => {
    if (p.relation === "not_following_back") {
      const k = nfbIdx++;
      const arm = k % 3;
      const dist = 2.6 + ((k * 0.16) % 2.9);
      const angle = dist * 1.45 + (arm * Math.PI * 2) / 3;
      const funnelY = 0.85 + Math.sin(dist * 1.6) * 0.55 + (arm - 1) * 0.35;
      return [Math.cos(angle) * dist, funnelY, Math.sin(angle) * dist];
    }

    if (p.relation === "you_dont_follow_back") {
      const k = ydfbIdx++;
      const arm = k % 2;
      const dist = 2.1 + ((k * 0.18) % 2.7);
      const angle = -dist * 1.35 + arm * Math.PI;
      const tiltedY = -0.95 - Math.cos(dist * 1.4) * 0.5 + Math.sin(angle) * 0.7;
      return [Math.cos(angle) * dist, tiltedY, Math.sin(angle) * dist];
    }

    const k = mutIdx++;
    const arm = k % 4;
    const dist = 1.15 + ((k / Math.max(n, 1)) * 3.4 + (k % 7) * 0.14);
    const angle = dist * 2.1 + (arm * Math.PI) / 2 + i * 0.02;
    const diskY = Math.sin(angle * 2) * 0.25 * (1 - Math.min(dist / 5, 0.8));
    return [Math.cos(angle) * dist, diskY, Math.sin(angle) * dist];
  });
}
