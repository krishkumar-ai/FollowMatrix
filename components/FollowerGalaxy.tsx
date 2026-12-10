"use client";

import { useMemo, useState } from "react";
import {
  buildSmoothSvgPath,
  computeCosmicMetrics,
  computeYAxisScale,
  CosmicSnapshotPoint,
} from "@/lib/cosmicAnalytics";
import type { GalaxyMode, GalaxyPerson, GalaxyRelation } from "@/lib/galaxyFormations";

export type { GalaxyMode, GalaxyPerson, GalaxyRelation };

const CATEGORY_META: Record<
  GalaxyRelation,
  {
    label: string;
    shortLabel: string;
    hex: string;
    glow: string;
  }
> = {
  not_following_back: {
    label: "Doesn't Follow You Back",
    shortLabel: "Doesn't Follow Back",
    hex: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.7)",
  },
  you_dont_follow_back: {
    label: "You Don't Follow Back",
    shortLabel: "You Don't Follow Back",
    hex: "#3b82f6",
    glow: "rgba(59, 130, 246, 0.7)",
  },
  mutual: {
    label: "Mutuals",
    shortLabel: "Mutuals",
    hex: "#22c55e",
    glow: "rgba(34, 197, 94, 0.7)",
  },
};

// Deterministic subtle star positions so SSR/client hydration never mismatches
const COSMIC_STARS = Array.from({ length: 28 }, (_, i) => ({
  left: `${((i * 37 + 11) % 96) + 2}%`,
  top: `${((i * 53 + 7) % 94) + 3}%`,
  size: (i % 3) + 1,
  opacity: 0.22 + ((i * 19) % 45) / 100,
}));

export default function FollowerGalaxy({
  people,
  snapshots,
  onSelectRelation,
}: {
  people: GalaxyPerson[];
  mode?: GalaxyMode;
  onModeChange?: (mode: GalaxyMode) => void;
  accentColor?: string;
  snapshots?: CosmicSnapshotPoint[];
  onSelectRelation?: (relation: GalaxyRelation) => void;
}) {
  const [hoveredRelation, setHoveredRelation] = useState<GalaxyRelation | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const grouped = useMemo(() => {
    const nfb: GalaxyPerson[] = [];
    const ydfb: GalaxyPerson[] = [];
    const mut: GalaxyPerson[] = [];
    for (const p of people) {
      if (p.relation === "not_following_back") nfb.push(p);
      else if (p.relation === "you_dont_follow_back") ydfb.push(p);
      else mut.push(p);
    }
    return { nfb, ydfb, mut };
  }, [people]);

  const metrics = useMemo(
    () =>
      computeCosmicMetrics(
        grouped.nfb.length,
        grouped.ydfb.length,
        grouped.mut.length,
        snapshots
      ),
    [grouped, snapshots]
  );

  if (people.length === 0) {
    return (
      <div className="h-[460px] flex items-center justify-center text-gray-400 border border-purple-500/25 rounded-2xl bg-[#050612]">
        No sync data yet — sync or load demo data to view Cosmic Follow Matrix.
      </div>
    );
  }

  const activeFocus: GalaxyRelation = hoveredRelation ?? "mutual";
  const centerPct =
    activeFocus === "not_following_back"
      ? metrics.nfbPct
      : activeFocus === "you_dont_follow_back"
        ? metrics.ydfbPct
        : metrics.mutualsPct;
  const centerLabel = CATEGORY_META[activeFocus].label;

  const sampleHandles =
    hoveredRelation === "not_following_back"
      ? grouped.nfb.slice(0, 4)
      : hoveredRelation === "you_dont_follow_back"
        ? grouped.ydfb.slice(0, 4)
        : hoveredRelation === "mutual"
          ? grouped.mut.slice(0, 4)
          : [];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-[#040614] p-4 sm:p-6 text-white shadow-[0_0_60px_rgba(124,58,237,0.18)]">
      <style>{`
        @keyframes fmOrbitSpinA {
          from { transform: rotateX(68deg) rotateY(-18deg) rotateZ(0deg); }
          to   { transform: rotateX(68deg) rotateY(-18deg) rotateZ(360deg); }
        }
        @keyframes fmOrbitSpinB {
          from { transform: rotateX(64deg) rotateY(22deg) rotateZ(360deg); }
          to   { transform: rotateX(64deg) rotateY(22deg) rotateZ(0deg); }
        }
        @keyframes fmOrbitSpinC {
          from { transform: rotateX(72deg) rotateY(-8deg) rotateZ(0deg); }
          to   { transform: rotateX(72deg) rotateY(-8deg) rotateZ(360deg); }
        }
        @keyframes fmIgFloat3d {
          0%, 100% { transform: rotate(-11deg) perspective(600px) rotateX(10deg) translateY(0px); }
          50%      { transform: rotate(-8deg) perspective(600px) rotateX(16deg) translateY(-6px); }
        }
        @keyframes fmOrbBob {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-4px); }
        }
      `}</style>
      {/* Subtle Starfield + Ambient Nebula Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {COSMIC_STARS.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-indigo-200"
            style={{
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
            }}
          />
        ))}
        <div className="absolute -top-24 left-12 h-72 w-72 rounded-full bg-purple-600/20 blur-[90px]" />
        <div className="absolute top-1/3 right-10 h-64 w-64 rounded-full bg-blue-600/15 blur-[95px]" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-pink-600/15 blur-[95px]" />
      </div>

      {/* 2x2 Neon Cosmic Bento Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* TOP-LEFT: Cosmic Orbital Instagram Core */}
        <div
          className="relative min-h-[330px] sm:min-h-[340px] flex items-center justify-center rounded-2xl overflow-hidden"
          style={{ perspective: "950px", transformStyle: "preserve-3d" }}
        >
          {/* 3D Animated Rotating Elliptical Orbits */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Outer Neon Pink/Cyan Ring */}
            <div
              className="absolute w-[310px] h-[310px] sm:w-[360px] sm:h-[360px] rounded-full"
              style={{
                border: "1.8px solid rgba(236, 72, 153, 0.55)",
                boxShadow:
                  "0 0 18px rgba(236, 72, 153, 0.35), inset 0 0 16px rgba(56, 189, 248, 0.25)",
                animation: "fmOrbitSpinA 16s linear infinite",
                transformStyle: "preserve-3d",
              }}
            >
              <span
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 32% 30%, #fbcfe8 0%, #f43f5e 60%, #881337 100%)",
                  boxShadow: "0 0 18px rgba(244,63,94,0.95)",
                }}
              />
              <span
                className="absolute -bottom-1.5 left-1/4 w-2.5 h-2.5 rounded-full bg-sky-300"
                style={{ boxShadow: "0 0 12px rgba(56,189,248,0.95)" }}
              />
            </div>

            {/* Middle Emerald/Blue Ring */}
            <div
              className="absolute w-[245px] h-[245px] sm:w-[285px] sm:h-[285px] rounded-full"
              style={{
                border: "1.6px solid rgba(56, 189, 248, 0.58)",
                boxShadow:
                  "0 0 16px rgba(56, 189, 248, 0.3), inset 0 0 14px rgba(34, 197, 94, 0.22)",
                animation: "fmOrbitSpinB 12s linear infinite",
                transformStyle: "preserve-3d",
              }}
            >
              <span
                className="absolute top-1/2 -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 32% 30%, #bbf7d0 0%, #22c55e 60%, #064e3b 100%)",
                  boxShadow: "0 0 16px rgba(34,197,94,0.95)",
                }}
              />
            </div>

            {/* Inner Dashed Violet Gyro Ring */}
            <div
              className="absolute w-[178px] h-[178px] sm:w-[210px] sm:h-[210px] rounded-full"
              style={{
                border: "1.4px dashed rgba(167, 139, 250, 0.65)",
                boxShadow: "0 0 12px rgba(139, 92, 246, 0.35)",
                animation: "fmOrbitSpinC 9s linear infinite",
                transformStyle: "preserve-3d",
              }}
            >
              <span
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-purple-300"
                style={{ boxShadow: "0 0 12px rgba(192,132,252,0.95)" }}
              />
            </div>
          </div>

          {/* Center 3D Glossy Tilted Instagram Emblem */}
          <div className="relative z-10 flex items-center justify-center">
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-[24px] p-[3px] transition-transform duration-500 hover:scale-105"
              style={{
                animation: "fmIgFloat3d 4.5s ease-in-out infinite",
                background:
                  "linear-gradient(135deg, #4f5bd5 0%, #962fbf 34%, #d62976 64%, #fa7e1e 86%, #feda75 100%)",
                boxShadow:
                  "0 14px 36px rgba(214,41,118,0.55), 0 0 55px rgba(139,92,246,0.45), inset 0 2px 6px rgba(255,255,255,0.45)",
              }}
            >
              <div className="w-full h-full rounded-[21px] flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/25 pointer-events-none" />
                <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow">
                  <rect
                    x="12"
                    y="12"
                    width="40"
                    height="40"
                    rx="12"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="4.4"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="10"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="4.4"
                  />
                  <circle cx="44.5" cy="19.5" r="2.8" fill="#ffffff" />
                </svg>
              </div>
            </div>
          </div>

          {/* Orbital Node 1: Mutuals (Top-Right) */}
          <OrbitNodeCard
            positionClass="top-2.5 right-2 sm:top-3.5 sm:right-5"
            orbClass="-left-3 -bottom-2"
            orbGradient="radial-gradient(circle at 32% 30%, #bbf7d0 0%, #22c55e 52%, #064e3b 100%)"
            orbGlow="0 0 22px rgba(34,197,94,0.85)"
            borderGlow="border-emerald-400/45 bg-emerald-950/50 shadow-[0_0_24px_rgba(34,197,94,0.22)]"
            label="Mutuals"
            count={metrics.mutualsCount}
            icon={<UsersGlyph className="w-4 h-4 text-emerald-400" />}
            active={hoveredRelation === "mutual"}
            onHover={(v) => setHoveredRelation(v ? "mutual" : null)}
            onClick={() => onSelectRelation?.("mutual")}
          />

          {/* Orbital Node 2: Doesn't Follow You Back (Mid-Left, well clear of bottom-right) */}
          <OrbitNodeCard
            positionClass="left-1.5 bottom-[84px] sm:left-3 sm:bottom-[86px]"
            orbClass="-right-3 -bottom-2.5"
            orbGradient="radial-gradient(circle at 32% 30%, #fbcfe8 0%, #f43f5e 55%, #881337 100%)"
            orbGlow="0 0 22px rgba(244,63,94,0.85)"
            borderGlow="border-rose-400/45 bg-rose-950/45 shadow-[0_0_24px_rgba(244,63,94,0.22)]"
            label="Doesn't Follow You Back"
            count={metrics.nfbCount}
            icon={
              <span className="w-4 h-4 rounded-full bg-rose-500/30 border border-rose-400/70 flex items-center justify-center text-[10px] font-bold text-rose-300">
                ×
              </span>
            }
            active={hoveredRelation === "not_following_back"}
            onHover={(v) => setHoveredRelation(v ? "not_following_back" : null)}
            onClick={() => onSelectRelation?.("not_following_back")}
          />

          {/* Orbital Node 3: You Don't Follow Back (Bottom-Right) */}
          <OrbitNodeCard
            positionClass="bottom-2.5 right-2 sm:bottom-3 sm:right-5"
            orbClass="-left-3.5 -top-2.5"
            orbGradient="radial-gradient(circle at 32% 30%, #bae6fd 0%, #3b82f6 52%, #1e3a8a 100%)"
            orbGlow="0 0 24px rgba(59,130,246,0.85)"
            borderGlow="border-sky-400/45 bg-sky-950/50 shadow-[0_0_24px_rgba(59,130,246,0.22)]"
            label="You Don't Follow Back"
            count={metrics.ydfbCount}
            icon={<SingleUserGlyph className="w-4 h-4 text-sky-400" />}
            active={hoveredRelation === "you_dont_follow_back"}
            onHover={(v) => setHoveredRelation(v ? "you_dont_follow_back" : null)}
            onClick={() => onSelectRelation?.("you_dont_follow_back")}
          />

          {/* Interactive Preview Pill on Hover */}
          {sampleHandles.length > 0 && (
            <div className="absolute bottom-2 left-2 z-20 px-2.5 py-1 rounded-full bg-black/80 border border-white/15 text-[10px] text-gray-200 backdrop-blur-md pointer-events-none">
              {sampleHandles.map((u) => `@${u.username}`).join(" · ")}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Overall Stats Card */}
        <div className="relative rounded-2xl border border-purple-500/35 bg-[#080a1c]/85 p-5 backdrop-blur-md shadow-[0_0_32px_rgba(139,92,246,0.14)] overflow-hidden flex flex-col justify-between">
          <div className="pointer-events-none absolute -bottom-10 inset-x-10 h-16 bg-gradient-to-r from-purple-600/25 via-sky-500/20 to-emerald-500/25 blur-2xl" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_12px_rgba(168,85,247,0.4)]">
                <TrendIcon className="w-4 h-4 text-purple-300" />
              </span>
              <h3 className="text-base font-bold tracking-tight text-white">Overall Stats</h3>
            </div>
            <span className="text-[11px] text-indigo-300/70">
              {metrics.hasRealHistory ? "vs previous scan" : "live snapshot"}
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/10 text-center my-auto py-2">
            {/* Stat 1: Doesn't Follow Back */}
            <button
              type="button"
              onMouseEnter={() => setHoveredRelation("not_following_back")}
              onMouseLeave={() => setHoveredRelation(null)}
              onClick={() => onSelectRelation?.("not_following_back")}
              className={`px-2 py-2 rounded-xl transition ${
                hoveredRelation === "not_following_back" ? "bg-rose-500/10" : "hover:bg-white/[0.03]"
              }`}
            >
              <div className="flex justify-center mb-2.5">
                <UsersGlyph className="w-8 h-8 text-purple-400 drop-shadow-[0_0_12px_rgba(168,85,247,0.75)]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white">
                {metrics.nfbCount.toLocaleString()}
              </div>
              <div className="text-[11px] text-indigo-200/75 mt-1 leading-tight">
                Doesn&apos;t Follow
                <br />
                You Back
              </div>
              <div className="mt-2.5 text-xs font-bold text-rose-400 flex items-center justify-center gap-1">
                <span>{metrics.nfbDelta.positive ? "↗" : "↘"}</span>
                <span>{metrics.nfbDelta.text}</span>
              </div>
            </button>

            {/* Stat 2: You Don't Follow Back */}
            <button
              type="button"
              onMouseEnter={() => setHoveredRelation("you_dont_follow_back")}
              onMouseLeave={() => setHoveredRelation(null)}
              onClick={() => onSelectRelation?.("you_dont_follow_back")}
              className={`px-2 py-2 rounded-xl transition ${
                hoveredRelation === "you_dont_follow_back" ? "bg-sky-500/10" : "hover:bg-white/[0.03]"
              }`}
            >
              <div className="flex justify-center mb-2.5">
                <SingleUserGlyph className="w-8 h-8 text-sky-400 drop-shadow-[0_0_12px_rgba(56,189,248,0.75)]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white">
                {metrics.ydfbCount.toLocaleString()}
              </div>
              <div className="text-[11px] text-indigo-200/75 mt-1 leading-tight">
                You Don&apos;t
                <br />
                Follow Back
              </div>
              <div className="mt-2.5 text-xs font-bold text-sky-400 flex items-center justify-center gap-1">
                <span>{metrics.ydfbDelta.positive ? "↗" : "↘"}</span>
                <span>{metrics.ydfbDelta.text}</span>
              </div>
            </button>

            {/* Stat 3: Mutuals */}
            <button
              type="button"
              onMouseEnter={() => setHoveredRelation("mutual")}
              onMouseLeave={() => setHoveredRelation(null)}
              onClick={() => onSelectRelation?.("mutual")}
              className={`px-2 py-2 rounded-xl transition ${
                hoveredRelation === "mutual" ? "bg-emerald-500/10" : "hover:bg-white/[0.03]"
              }`}
            >
              <div className="flex justify-center mb-2.5">
                <UsersGlyph className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.75)]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white">
                {metrics.mutualsCount.toLocaleString()}
              </div>
              <div className="text-[11px] text-indigo-200/75 mt-1 leading-tight">
                Mutuals
                <br />
                &nbsp;
              </div>
              <div className="mt-2.5 text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
                <span>{metrics.mutualsDelta.positive ? "↗" : "↘"}</span>
                <span>{metrics.mutualsDelta.text}</span>
              </div>
            </button>
          </div>
        </div>

        {/* BOTTOM-LEFT: Follow Distribution Donut Card */}
        <div className="relative rounded-2xl border border-indigo-500/35 bg-[#080a1c]/85 p-5 backdrop-blur-md shadow-[0_0_32px_rgba(99,102,241,0.14)] overflow-hidden">
          <div className="pointer-events-none absolute -bottom-12 -left-10 w-48 h-32 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="flex items-center gap-2.5 mb-4">
            <span className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_12px_rgba(168,85,247,0.4)]">
              <PieGlyph className="w-4 h-4 text-purple-300" />
            </span>
            <h3 className="text-base font-bold tracking-tight text-white">
              Follow Distribution
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <DonutChart
              nfbPct={metrics.nfbPct}
              ydfbPct={metrics.ydfbPct}
              mutualsPct={metrics.mutualsPct}
              centerPct={centerPct}
              centerLabel={centerLabel}
              hoveredRelation={hoveredRelation}
              onHoverRelation={setHoveredRelation}
            />

            <div className="flex-1 w-full space-y-3">
              {(
                [
                  {
                    key: "not_following_back" as const,
                    pct: metrics.nfbPct,
                    dotClass: "bg-rose-500 shadow-[0_0_10px_#f43f5e]",
                  },
                  {
                    key: "you_dont_follow_back" as const,
                    pct: metrics.ydfbPct,
                    dotClass: "bg-sky-500 shadow-[0_0_10px_#3b82f6]",
                  },
                  {
                    key: "mutual" as const,
                    pct: metrics.mutualsPct,
                    dotClass: "bg-emerald-500 shadow-[0_0_10px_#22c55e]",
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setHoveredRelation(item.key)}
                  onMouseLeave={() => setHoveredRelation(null)}
                  onClick={() => onSelectRelation?.(item.key)}
                  className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-left transition ${
                    hoveredRelation === item.key ? "bg-white/10" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs text-indigo-100/90">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dotClass}`} />
                    <span>{CATEGORY_META[item.key].label}</span>
                  </span>
                  <span className="text-xs font-bold tabular-nums text-white">
                    {item.pct}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM-RIGHT: Follow Trends Line Chart Card */}
        <div className="relative rounded-2xl border border-purple-500/35 bg-[#080a1c]/85 p-5 backdrop-blur-md shadow-[0_0_32px_rgba(236,72,153,0.12)] overflow-hidden">
          <div className="pointer-events-none absolute -bottom-10 right-10 w-56 h-24 rounded-full bg-fuchsia-500/15 blur-2xl" />
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_12px_rgba(168,85,247,0.4)]">
                <TrendIcon className="w-4 h-4 text-purple-300" />
              </span>
              <h3 className="text-base font-bold tracking-tight text-white">Follow Trends</h3>
            </div>

            <div className="flex flex-col gap-1 text-[10.5px] text-indigo-100/85">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
                Doesn&apos;t Follow Back
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-500 shadow-[0_0_8px_#3b82f6]" />
                You Don&apos;t Follow Back
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#22c55e]" />
                Mutuals
              </span>
            </div>
          </div>

          <FollowTrendsChart
            trends={metrics.trends}
            hoveredIdx={hoveredTrendIdx}
            onHoverIdx={setHoveredTrendIdx}
            highlightedRelation={hoveredRelation}
          />
        </div>
      </div>
    </div>
  );
}

function OrbitNodeCard({
  positionClass,
  orbClass,
  orbGradient,
  orbGlow,
  borderGlow,
  label,
  count,
  icon,
  active,
  onHover,
  onClick,
}: {
  positionClass: string;
  orbClass: string;
  orbGradient: string;
  orbGlow: string;
  borderGlow: string;
  label: string;
  count: number;
  icon: React.ReactNode;
  active: boolean;
  onHover: (hovering: boolean) => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onClick={onClick}
      className={`absolute z-20 ${positionClass} group text-left transition-transform duration-300 ${
        active ? "scale-105" : "hover:scale-105"
      }`}
    >
      {/* Glowing 3D Sphere Planet */}
      <span
        className={`absolute ${orbClass} w-7 h-7 sm:w-8 sm:h-8 rounded-full pointer-events-none transition-transform duration-300 group-hover:scale-110`}
        style={{ background: orbGradient, boxShadow: orbGlow }}
      />
      <div
        className={`relative flex items-center gap-2.5 px-3 py-2 rounded-2xl border backdrop-blur-md transition ${borderGlow}`}
      >
        <div className="shrink-0">{icon}</div>
        <div>
          <div className="text-[10.5px] font-medium text-indigo-100/90 leading-tight max-w-[110px]">
            {label}
          </div>
          <div className="text-base sm:text-lg font-extrabold tabular-nums text-white leading-tight mt-0.5">
            {count.toLocaleString()}
          </div>
        </div>
      </div>
    </button>
  );
}

function DonutChart({
  nfbPct,
  ydfbPct,
  mutualsPct,
  centerPct,
  centerLabel,
  hoveredRelation,
  onHoverRelation,
}: {
  nfbPct: number;
  ydfbPct: number;
  mutualsPct: number;
  centerPct: number;
  centerLabel: string;
  hoveredRelation: GalaxyRelation | null;
  onHoverRelation: (rel: GalaxyRelation | null) => void;
}) {
  const size = 156;
  const cx = size / 2;
  const cy = size / 2;
  const r = 56;
  const circumference = 2 * Math.PI * r;

  const segments: { key: GalaxyRelation; pct: number; color: string }[] = [
    { key: "not_following_back", pct: nfbPct, color: "#f43f5e" },
    { key: "you_dont_follow_back", pct: ydfbPct, color: "#3b82f6" },
    { key: "mutual", pct: mutualsPct, color: "#22c55e" },
  ];

  const activeSegs = segments.filter((s) => s.pct > 0);
  const gapPx = activeSegs.length > 1 ? 8 : 0;
  let offset = 0;

  return (
    <div className="relative w-[156px] h-[156px] shrink-0 flex items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <defs>
          <filter id="donutNeon" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="18"
        />
        {activeSegs.map((seg) => {
          const rawLen = (seg.pct / 100) * circumference;
          const drawLen = Math.max(rawLen - gapPx, 2);
          const dashOffset = -offset;
          offset += rawLen;
          const isFocus = hoveredRelation === seg.key;
          return (
            <circle
              key={seg.key}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={isFocus ? "21" : "18"}
              strokeLinecap="round"
              strokeDasharray={`${drawLen} ${circumference - drawLen}`}
              strokeDashoffset={dashOffset}
              filter="url(#donutNeon)"
              className="cursor-pointer transition-all duration-200"
              opacity={hoveredRelation && !isFocus ? 0.45 : 1}
              onMouseEnter={() => onHoverRelation(seg.key)}
              onMouseLeave={() => onHoverRelation(null)}
            />
          );
        })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
        <span className="text-xl font-extrabold tabular-nums text-white leading-none">
          {centerPct}%
        </span>
        <span className="text-[10px] text-indigo-200/80 mt-1 leading-tight line-clamp-2">
          {centerLabel}
        </span>
      </div>
    </div>
  );
}

function FollowTrendsChart({
  trends,
  hoveredIdx,
  onHoverIdx,
  highlightedRelation,
}: {
  trends: ReturnType<typeof computeCosmicMetrics>["trends"];
  hoveredIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
  highlightedRelation: GalaxyRelation | null;
}) {
  const width = 380;
  const height = 148;
  const padL = 36;
  const padR = 14;
  const padT = 12;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDataVal = Math.max(
    ...trends.flatMap((t) => [t.notFollowingBack, t.youDontFollowBack, t.mutuals]),
    1
  );
  const { max: yMax, ticks } = computeYAxisScale(maxDataVal);

  const toX = (idx: number) =>
    padL + (trends.length <= 1 ? plotW / 2 : (idx / (trends.length - 1)) * plotW);
  const toY = (val: number) => padT + plotH - (val / yMax) * plotH;

  const series: {
    key: GalaxyRelation;
    color: string;
    pts: [number, number][];
    vals: number[];
  }[] = [
    {
      key: "not_following_back",
      color: "#ec4899",
      pts: trends.map((t, i) => [toX(i), toY(t.notFollowingBack)]),
      vals: trends.map((t) => t.notFollowingBack),
    },
    {
      key: "you_dont_follow_back",
      color: "#3b82f6",
      pts: trends.map((t, i) => [toX(i), toY(t.youDontFollowBack)]),
      vals: trends.map((t) => t.youDontFollowBack),
    },
    {
      key: "mutual",
      color: "#22c55e",
      pts: trends.map((t, i) => [toX(i), toY(t.mutuals)]),
      vals: trends.map((t) => t.mutuals),
    },
  ];

  const hoveredPoint = hoveredIdx !== null ? trends[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[150px] overflow-visible">
        <defs>
          <filter id="lineNeon" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal Gridlines + Y-axis labels */}
        {ticks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                fill="rgba(199,210,254,0.65)"
                fontSize="9.5"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Vertical Gridlines + X-axis labels */}
        {trends.map((t, i) => {
          const x = toX(i);
          return (
            <g key={i}>
              {t.label && (
                <>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={height - 5}
                    textAnchor="middle"
                    fill="rgba(199,210,254,0.75)"
                    fontSize="10"
                  >
                    {t.label}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Glowing Curves & Nodes */}
        {series.map((s) => {
          const path = buildSmoothSvgPath(s.pts);
          const dimmed = highlightedRelation && highlightedRelation !== s.key;
          return (
            <g key={s.key} opacity={dimmed ? 0.3 : 1} className="transition-opacity">
              <path
                d={path}
                fill="none"
                stroke={s.color}
                strokeWidth="2.6"
                strokeLinecap="round"
                filter="url(#lineNeon)"
              />
              {s.pts.map(([px, py], i) => (
                <circle
                  key={i}
                  cx={px}
                  cy={py}
                  r={hoveredIdx === i ? 4.8 : 3.5}
                  fill={s.color}
                  stroke="#080a1c"
                  strokeWidth="1.2"
                  filter="url(#lineNeon)"
                />
              ))}
            </g>
          );
        })}

        {/* Invisible Hover Columns */}
        {trends.map((_, i) => {
          const x = toX(i);
          const colW = plotW / Math.max(trends.length, 1);
          return (
            <rect
              key={i}
              x={x - colW / 2}
              y={padT}
              width={colW}
              height={plotH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => onHoverIdx(i)}
              onMouseLeave={() => onHoverIdx(null)}
            />
          );
        })}
      </svg>

      {hoveredPoint && (
        <div className="absolute top-0 right-1 px-2.5 py-1.5 rounded-lg bg-[#0d1129]/95 border border-purple-400/35 text-[10px] text-white shadow-lg pointer-events-none flex items-center gap-2.5">
          {hoveredPoint.label && (
            <span className="text-indigo-300 font-semibold">{hoveredPoint.label}:</span>
          )}
          <span className="text-rose-400 font-bold">{hoveredPoint.notFollowingBack}</span>
          <span className="text-sky-400 font-bold">{hoveredPoint.youDontFollowBack}</span>
          <span className="text-emerald-400 font-bold">{hoveredPoint.mutuals}</span>
        </div>
      )}
    </div>
  );
}

function UsersGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="7.5" r="3.2" />
      <path d="M6.2 18.5c0-3 2.6-5 5.8-5s5.8 2 5.8 5v.8H6.2v-.8z" />
      <circle cx="5.2" cy="9.5" r="2.3" opacity="0.82" />
      <path d="M1.5 18.5c0-2.1 1.6-3.6 3.8-3.9-.6.9-1 2.1-1 3.5v.8H1.5v-.4z" opacity="0.75" />
      <circle cx="18.8" cy="9.5" r="2.3" opacity="0.82" />
      <path d="M22.5 18.5c0-2.1-1.6-3.6-3.8-3.9.6.9 1 2.1 1 3.5v.8h2.8v-.4z" opacity="0.75" />
    </svg>
  );
}

function SingleUserGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <circle cx="12" cy="7.5" r="3.8" />
      <path d="M5 19.2c0-3.4 3.1-5.7 7-5.7s7 2.3 7 5.7v.8H5v-.8z" />
    </svg>
  );
}

function TrendIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M17 7h4v4" />
    </svg>
  );
}

function PieGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M11 2.5A9.5 9.5 0 1 0 21.5 13H11V2.5z" opacity="0.9" />
      <path d="M13 2.5V11h8.5A9.5 9.5 0 0 0 13 2.5z" opacity="0.55" />
    </svg>
  );
}
