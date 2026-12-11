"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import ComparisonBarChart from "@/components/ComparisonBarChart";
import type { GalaxyMode, GalaxyPerson } from "@/components/FollowerGalaxy";
import { Component as AiLoader } from "@/components/ui/ai-loader";
import {
  computeAdvancedMetrics,
  computeFollowDiff,
  computeHistoryDiff,
  FREE_MONTHLY_SCAN_LIMIT,
  IgUser,
  isValidProKey,
  PRO_PLANS,
} from "@/lib/followStats";
import { downloadFollowMatrixPdf } from "@/lib/pdfReport";

const FollowerGalaxy = dynamic(() => import("@/components/FollowerGalaxy"), {
  ssr: false,
  loading: () => (
    <div className="h-[490px] rounded-2xl border border-purple-500/25 bg-[#050612] flex items-center justify-center text-sm text-indigo-300">
      Loading Cosmic Follow Matrix...
    </div>
  ),
});

type ThemeId = "nebula" | "cyber" | "emerald" | "royal" | "frost";

const THEME_STYLES: Record<
  ThemeId,
  { label: string; page: string; card: string; accent: string; light: boolean }
> = {
  nebula: {
    label: "Midnight Nebula",
    page: "bg-black text-white",
    card: "bg-white/[0.04] border-white/10",
    accent: "#a855f7",
    light: false,
  },
  cyber: {
    label: "Cyber Neon",
    page: "bg-[#040812] text-cyan-50",
    card: "bg-cyan-500/[0.06] border-cyan-400/20",
    accent: "#06b6d4",
    light: false,
  },
  emerald: {
    label: "Emerald Matrix",
    page: "bg-[#030a07] text-emerald-50",
    card: "bg-emerald-500/[0.06] border-emerald-400/20",
    accent: "#10b981",
    light: false,
  },
  royal: {
    label: "Royal Gold",
    page: "bg-[#0b0906] text-amber-50",
    card: "bg-amber-500/[0.06] border-amber-400/25",
    accent: "#f59e0b",
    light: false,
  },
  frost: {
    label: "Minimal Frost",
    page: "bg-slate-50 text-slate-900",
    card: "bg-white border-slate-200",
    accent: "#6366f1",
    light: true,
  },
};

type StoredSnapshot = {
  id: string;
  synced_at: string;
  followers_count: number;
  following_count: number;
  not_following_back: IgUser[];
  you_dont_follow_back: IgUser[];
  mutuals: IgUser[];
  followers?: IgUser[];
};

type ProfileStore = {
  id: string;
  username: string;
  snapshots: StoredSnapshot[];
};

type WebState = {
  plan: "free" | "pro";
  theme: ThemeId;
  galaxyMode: GalaxyMode;
  activeProfileId: string;
  scanUsage: { month: string; count: number };
  profiles: Record<string, ProfileStore>;
};

const STORAGE_KEY = "followmatrix_web_state_v1";

function getMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function createSampleProfiles(): Record<string, ProfileStore> {
  const prevFollowers: IgUser[] = [
    { username: "alex_dev" },
    { username: "mia_design" },
    { username: "rohan_clicks" },
    { username: "priya_vibes" },
    { username: "fan_rahul" },
    { username: "fan_neha" },
    { username: "old_classmate" },
  ];
  const currFollowers: IgUser[] = [
    { username: "alex_dev" },
    { username: "mia_design" },
    { username: "rohan_clicks" },
    { username: "fan_rahul" },
    { username: "fan_neha" },
    { username: "new_creator_99" },
  ];
  const currFollowing: IgUser[] = [
    { username: "alex_dev" },
    { username: "mia_design" },
    { username: "rohan_clicks" },
    { username: "cristiano" },
    { username: "mkbhd" },
    { username: "unfollowed_brand" },
  ];

  const prevDiff = computeFollowDiff(prevFollowers, currFollowing);
  const currDiff = computeFollowDiff(currFollowers, currFollowing);

  const creatorFollowers: IgUser[] = [
    { username: "studio_one" },
    { username: "collab_art" },
    { username: "admirer_22" },
  ];
  const creatorFollowing: IgUser[] = [
    { username: "studio_one" },
    { username: "figma_official" },
  ];
  const creatorDiff = computeFollowDiff(creatorFollowers, creatorFollowing);

  return {
    personal: {
      id: "personal",
      username: "krish_personal",
      snapshots: [
        {
          id: "snap-2",
          synced_at: new Date().toISOString(),
          followers_count: currFollowers.length,
          following_count: currFollowing.length,
          not_following_back: currDiff.notFollowingBack,
          you_dont_follow_back: currDiff.youDontFollowBack,
          mutuals: currDiff.mutuals,
          followers: currFollowers,
        },
        {
          id: "snap-1",
          synced_at: new Date(Date.now() - 86400 * 1000 * 4).toISOString(),
          followers_count: prevFollowers.length,
          following_count: currFollowing.length,
          not_following_back: prevDiff.notFollowingBack,
          you_dont_follow_back: prevDiff.youDontFollowBack,
          mutuals: prevDiff.mutuals,
          followers: prevFollowers,
        },
      ],
    },
    creator: {
      id: "creator",
      username: "followmatrix_studio",
      snapshots: [
        {
          id: "snap-c1",
          synced_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
          followers_count: creatorFollowers.length,
          following_count: creatorFollowing.length,
          not_following_back: creatorDiff.notFollowingBack,
          you_dont_follow_back: creatorDiff.youDontFollowBack,
          mutuals: creatorDiff.mutuals,
          followers: creatorFollowers,
        },
      ],
    },
  };
}

export default function Dashboard() {
  const [webState, setWebState] = useState<WebState>({
    plan: "free",
    theme: "nebula",
    galaxyMode: "vortex",
    activeProfileId: "synced",
    scanUsage: { month: getMonthKey(), count: 0 },
    profiles: {},
  });
  const [loading, setLoading] = useState(true);
  const [syncingText, setSyncingText] = useState<string | null>(null);
  const [selectedSnapIdx, setSelectedSnapIdx] = useState(0);
  const [search, setSearch] = useState("");
  const [showMutuals, setShowMutuals] = useState(false);
  const [copiedList, setCopiedList] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("1m");
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseError, setLicenseError] = useState<string | null>(null);

  const [restoreToken, setRestoreToken] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      let saved: WebState | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {
        saved = null;
      }

      const month = getMonthKey();
      const base: WebState = saved
        ? {
            ...saved,
            scanUsage:
              saved.scanUsage?.month === month
                ? saved.scanUsage
                : { month, count: 0 },
          }
        : {
            plan: "free",
            theme: "nebula",
            galaxyMode: "vortex",
            activeProfileId: "synced",
            scanUsage: { month, count: 0 },
            profiles: {},
          };

      try {
        const res = await fetch("/api/snapshot", { cache: "no-store" });
        const data = await res.json();
        if (data?.userPlan === "pro") {
          base.plan = "pro";
        }
        if (data?.snapshot) {
          const histList =
            Array.isArray(data.history) && data.history.length > 0
              ? data.history
              : [data.snapshot];
          const realName =
            data.igUsername ||
            data.snapshot.account_username ||
            "instagram_account";
          // Replace stale demo profile automatically when real synced data exists
          delete base.profiles["personal"];
          delete base.profiles["creator"];
          base.profiles["synced"] = {
            id: "synced",
            username: realName,
            snapshots: histList.map((s: StoredSnapshot) => ({
              id: s.id || "cloud-latest",
              synced_at: s.synced_at,
              followers_count: s.followers_count,
              following_count: s.following_count,
              not_following_back: s.not_following_back || [],
              you_dont_follow_back: s.you_dont_follow_back || [],
              mutuals: s.mutuals || [],
              followers: s.followers,
            })),
          };
          base.activeProfileId = "synced";
        }
      } catch {
        // Offline / local mode fallback
      }

      setWebState(base);
      setLoading(false);
    }
    init();
  }, []);

  function persist(next: WebState) {
    setWebState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function loadDemoData() {
    if (
      webState.plan !== "pro" &&
      webState.scanUsage.count >= FREE_MONTHLY_SCAN_LIMIT
    ) {
      setShowModal(true);
      return;
    }
    setSyncingText("Analyzing followers & building Follow Matrix...");
    setTimeout(() => {
      const sample = createSampleProfiles();
      persist({
        ...webState,
        activeProfileId: "personal",
        scanUsage: {
          month: getMonthKey(),
          count: webState.scanUsage.count + 1,
        },
        profiles: {
          ...webState.profiles,
          ...(webState.plan === "pro" ? sample : { personal: sample.personal }),
        },
      });
      setSelectedSnapIdx(0);
      setSyncingText(null);
      const demoSnap = sample.personal.snapshots[0];
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "demo_scan",
          source: "web",
          igUsername: "krish_personal",
          plan: webState.plan,
          followersCount: demoSnap.followers_count,
          followingCount: demoSnap.following_count,
          details: {
            notFollowingBackCount: demoSnap.not_following_back.length,
            youDontFollowBackCount: demoSnap.you_dont_follow_back.length,
            mutualsCount: demoSnap.mutuals.length,
          },
          snapshotData: {
            id: demoSnap.id,
            syncedAt: demoSnap.synced_at,
            notFollowingBack: demoSnap.not_following_back,
            youDontFollowBack: demoSnap.you_dont_follow_back,
            mutuals: demoSnap.mutuals,
          },
        }),
      }).catch(() => {});
    }, 650);
  }

  async function handleRestoreSession(e: FormEvent) {
    e.preventDefault();
    if (!restoreToken.trim()) return;
    setRestoreError(null);
    setSyncingText("Syncing snapshot from session token...");
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: restoreToken.trim() }),
      });
      const d = await res.json();
      if (!res.ok) {
        setRestoreError(d.error || "Invalid sync token.");
        setSyncingText(null);
        return;
      }
      window.location.reload();
    } catch {
      setRestoreError("Network error while restoring session.");
      setSyncingText(null);
    }
  }

  async function activateProKey(demo = false) {
    setLicenseError(null);
    try {
      const res = await fetch("/api/license/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          demo,
          key: licenseInput,
          source: "web",
          igUsername: activeProfile?.username || null,
        }),
      });
      const d = await res.json();
      if (!res.ok || !d?.ok) {
        setLicenseError(d?.error || "Invalid license key. Try demo key: FM-PRO-2026");
        return;
      }
      setShowModal(false);
      persist({ ...webState, plan: "pro" });
    } catch {
      if (!demo && !isValidProKey(licenseInput)) {
        setLicenseError("Invalid license key. Try demo key: FM-PRO-2026");
        return;
      }
      setShowModal(false);
      persist({ ...webState, plan: "pro" });
    }
  }

  const isPro = webState.plan === "pro";
  const theme = THEME_STYLES[isPro ? webState.theme : "nebula"];
  const profiles = Object.values(webState.profiles);
  const activeProfile =
    webState.profiles[webState.activeProfileId] || profiles[0] || null;
  const snapshots = activeProfile?.snapshots || [];
  const snapshot = snapshots[selectedSnapIdx] || snapshots[0] || null;
  const prevSnapshot = snapshots[selectedSnapIdx + 1] || null;

  const historyDiff = useMemo(() => {
    if (!isPro || !snapshot || !prevSnapshot) return null;
    const currFollowers = snapshot.followers || [
      ...snapshot.mutuals,
      ...snapshot.you_dont_follow_back,
    ];
    const prevFollowers = prevSnapshot.followers || [
      ...prevSnapshot.mutuals,
      ...prevSnapshot.you_dont_follow_back,
    ];
    return computeHistoryDiff(currFollowers, prevFollowers);
  }, [isPro, snapshot, prevSnapshot]);

  const metrics = useMemo(() => {
    if (!snapshot) return null;
    return computeAdvancedMetrics(
      snapshot.followers_count,
      snapshot.following_count,
      snapshot.mutuals.length
    );
  }, [snapshot]);

  const galaxyPeople = useMemo<GalaxyPerson[]>(() => {
    if (!snapshot) return [];
    return [
      ...snapshot.not_following_back.map((u) => ({
        username: u.username,
        full_name: u.full_name,
        relation: "not_following_back" as const,
      })),
      ...snapshot.you_dont_follow_back.map((u) => ({
        username: u.username,
        full_name: u.full_name,
        relation: "you_dont_follow_back" as const,
      })),
      ...snapshot.mutuals.map((u) => ({
        username: u.username,
        full_name: u.full_name,
        relation: "mutual" as const,
      })),
    ];
  }, [snapshot]);

  const q = search.trim().toLowerCase();
  const filterUsers = (users: IgUser[]) =>
    !q
      ? users
      : users.filter(
          (u) =>
            u.username.toLowerCase().includes(q) ||
            (u.full_name || "").toLowerCase().includes(q)
        );

  const notFollowingBackFiltered = snapshot
    ? filterUsers(snapshot.not_following_back)
    : [];
  const youDontFollowBackFiltered = snapshot
    ? filterUsers(snapshot.you_dont_follow_back)
    : [];
  const mutualsFiltered = snapshot ? filterUsers(snapshot.mutuals) : [];

  const unifiedSearchResults = useMemo(() => {
    if (!q || !snapshot) return [];
    return [
      ...notFollowingBackFiltered.map((u) => ({
        user: u,
        section: "Doesn't follow you back" as const,
        tone: "red" as const,
      })),
      ...youDontFollowBackFiltered.map((u) => ({
        user: u,
        section: "You don't follow back" as const,
        tone: "blue" as const,
      })),
      ...mutualsFiltered.map((u) => ({
        user: u,
        section: "Mutuals" as const,
        tone: "green" as const,
      })),
    ];
  }, [q, snapshot, notFollowingBackFiltered, youDontFollowBackFiltered, mutualsFiltered]);

  function copyUsernames(label: string, users: IgUser[]) {
    navigator.clipboard.writeText(users.map((u) => `@${u.username}`).join("\n"));
    setCopiedList(label);
    setTimeout(() => setCopiedList(null), 1600);
  }

  function handleDownloadPdf() {
    if (!snapshot || !activeProfile) return;
    downloadFollowMatrixPdf({
      accountName: activeProfile.username,
      syncedAt: snapshot.synced_at,
      followersCount: snapshot.followers_count,
      followingCount: snapshot.following_count,
      notFollowingBack: snapshot.not_following_back,
      youDontFollowBack: snapshot.you_dont_follow_back,
      mutuals: snapshot.mutuals,
      newUnfollowers: historyDiff?.newUnfollowers || [],
      newFollowers: historyDiff?.newFollowers || [],
      followBackRate: metrics?.followBackRate,
      reciprocityScore: metrics?.reciprocityScore,
      fanRatio: metrics?.fanRatio,
    });
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "pdf_downloaded",
        source: "web",
        igUsername: activeProfile.username,
        plan: webState.plan,
        followersCount: snapshot.followers_count,
        followingCount: snapshot.following_count,
        details: {
          notFollowingBackCount: snapshot.not_following_back.length,
          youDontFollowBackCount: snapshot.you_dont_follow_back.length,
        },
      }),
    }).catch(() => {});
  }

  const scansLeft = Math.max(FREE_MONTHLY_SCAN_LIMIT - webState.scanUsage.count, 0);

  return (
    <div className={`min-h-screen transition-colors ${theme.page}`}>
      <main className="max-w-6xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-extrabold bg-gradient-to-r from-ig1 via-ig2 to-ig3 bg-clip-text text-transparent">
              FOLLOWMATRIX
            </h1>
            {isPro ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white">
                PRO ✦ UNLIMITED
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-white/15 bg-white/5 text-gray-300">
                FREE · {scansLeft}/{FREE_MONTHLY_SCAN_LIMIT} scans left this month
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isPro && profiles.length > 0 && (
              <select
                value={activeProfile?.id || ""}
                onChange={(e) => {
                  setSelectedSnapIdx(0);
                  persist({ ...webState, activeProfileId: e.target.value });
                }}
                className="px-3 py-1.5 rounded-lg text-xs border border-white/15 bg-black/40 text-inherit"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id} className="bg-zinc-900 text-white">
                    @{p.username} ({p.snapshots.length})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={loadDemoData}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/15 hover:bg-white/10"
            >
              Simulate Scan / Demo
            </button>

            {isPro ? (
              <button
                onClick={() => persist({ ...webState, plan: "free", theme: "nebula" })}
                className="px-3 py-1.5 rounded-lg text-xs border border-white/15 hover:bg-white/10"
              >
                Switch to Free View
              </button>
            ) : (
              <button
                onClick={() => setShowModal(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white"
              >
                Go Pro ₹9+
              </button>
            )}

            <Link href="/" className="text-xs opacity-70 hover:opacity-100 ml-1">
              ← Home
            </Link>
          </div>
        </div>

        {isPro && (
          <div
            className={`flex flex-wrap items-center gap-3 p-3.5 rounded-xl border mb-6 ${theme.card}`}
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="opacity-70 font-semibold uppercase">Theme</span>
              <select
                value={webState.theme}
                onChange={(e) =>
                  persist({ ...webState, theme: e.target.value as ThemeId })
                }
                className="px-2.5 py-1 rounded-md border border-white/15 bg-black/40 text-inherit"
              >
                {Object.entries(THEME_STYLES).map(([id, t]) => (
                  <option key={id} value={id} className="bg-zinc-900 text-white">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {snapshots.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="opacity-70 font-semibold uppercase">History</span>
                <select
                  value={selectedSnapIdx}
                  onChange={(e) => setSelectedSnapIdx(Number(e.target.value) || 0)}
                  className="px-2.5 py-1 rounded-md border border-white/15 bg-black/40 text-inherit"
                >
                  {snapshots.map((s, idx) => (
                    <option key={s.id} value={idx} className="bg-zinc-900 text-white">
                      {idx === 0 ? "Latest · " : ""}
                      {new Date(s.synced_at).toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {snapshot && (
              <button
                onClick={handleDownloadPdf}
                className="ml-auto px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-ig1 via-ig2 to-ig3 text-white"
              >
                Download PDF Report
              </button>
            )}
          </div>
        )}

        {(loading || syncingText) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040614]/90 backdrop-blur-md p-6">
            <AiLoader
              label="Syncing"
              subtitle={syncingText || "Syncing Follow Matrix snapshot..."}
            />
          </div>
        )}

        {!loading && !snapshot && (
          <div className={`border rounded-2xl p-6 max-w-xl ${theme.card}`}>
            <h2 className="font-semibold text-base mb-1">No scan data loaded yet</h2>
            <p className="text-sm opacity-75 mb-4">
              Click <b>Simulate Scan / Demo</b> above to preview the Free Bar Graph &amp;
              Pro Cosmic Follow Matrix Analytics, or use our Chrome extension directly on instagram.com.
            </p>
            <form onSubmit={handleRestoreSession} className="flex gap-2">
              <input
                value={restoreToken}
                onChange={(e) => setRestoreToken(e.target.value)}
                placeholder="Have a legacy sync token? Paste here..."
                className="flex-1 px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold"
              >
                Load
              </button>
            </form>
            {restoreError && (
              <p className="text-xs text-red-400 mt-2">{restoreError}</p>
            )}
          </div>
        )}

        {snapshot && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
              <Stat
                label="Followers"
                value={snapshot.followers_count}
                cardClass={theme.card}
              />
              <Stat
                label="Following"
                value={snapshot.following_count}
                cardClass={theme.card}
              />
              <Stat
                label="Doesn't follow back"
                value={snapshot.not_following_back.length}
                tone="red"
                cardClass={theme.card}
              />
              <Stat
                label="You don't follow back"
                value={snapshot.you_dont_follow_back.length}
                tone="blue"
                cardClass={theme.card}
              />
              <Stat
                label="Mutuals"
                value={snapshot.mutuals.length}
                tone="green"
                cardClass={theme.card}
              />
            </div>

            {isPro && metrics && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <Stat
                  label="Follow-back rate"
                  value={`${metrics.followBackRate}%`}
                  tone="amber"
                  cardClass={theme.card}
                />
                <Stat
                  label="Reciprocity score"
                  value={`${metrics.reciprocityScore}%`}
                  tone="green"
                  cardClass={theme.card}
                />
                <Stat
                  label="Follower / Following ratio"
                  value={`${metrics.fanRatio}x`}
                  tone="blue"
                  cardClass={theme.card}
                />
              </div>
            )}

            {isPro && historyDiff && (
              <div className={`border rounded-xl p-4 mb-5 text-xs ${theme.card}`}>
                <b>Scan History Diff (since previous scan): </b>
                <span className="text-red-400 font-semibold">
                  -{historyDiff.newUnfollowers.length} unfollowed
                </span>{" "}
                (
                {historyDiff.newUnfollowers.map((u) => `@${u}`).join(", ") || "none"})
                {" · "}
                <span className="text-emerald-400 font-semibold">
                  +{historyDiff.newFollowers.length} new followers
                </span>{" "}
                ({historyDiff.newFollowers.map((u) => `@${u}`).join(", ") || "none"})
              </div>
            )}

            {!isPro ? (
              <div className="space-y-4">
                <ComparisonBarChart
                  followers={snapshot.followers_count}
                  following={snapshot.following_count}
                  mutuals={snapshot.mutuals.length}
                  notFollowingBack={snapshot.not_following_back.length}
                  youDontFollowBack={snapshot.you_dont_follow_back.length}
                  lightMode={theme.light}
                />
                <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm">
                    <b>Pro Unlocked Experience:</b> Cosmic Orbit Dashboard, Overall Stats,
                    Follow Distribution &amp; Trends, Previous Scan History, Custom PDF Reports,
                    Multi-Account &amp; Custom Themes.
                  </div>
                  <button
                    onClick={() => setShowModal(true)}
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-500 to-rose-500 text-white shrink-0"
                  >
                    Unlock Pro (Starts ₹9)
                  </button>
                </div>
              </div>
            ) : (
              <FollowerGalaxy
                people={galaxyPeople}
                snapshots={snapshots.map((s) => ({
                  syncedAt: s.synced_at,
                  notFollowingBackCount: s.not_following_back.length,
                  youDontFollowBackCount: s.you_dont_follow_back.length,
                  mutualsCount: s.mutuals.length,
                }))}
                onSelectRelation={(rel) => {
                  if (rel === "mutual") setShowMutuals(true);
                  const el = document.getElementById("user-lists-anchor");
                  el?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            )}

            <div id="user-lists-anchor" className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any @username or name across all sections..."
                className={`w-full sm:w-96 px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:border-purple-400/60 ${theme.card}`}
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => (isPro ? handleDownloadPdf() : setShowModal(true))}
                  className="text-xs px-3 py-2 rounded-lg border border-white/15 hover:bg-white/10"
                >
                  {isPro ? "Download PDF Report" : "🔒 Download PDF (Pro)"}
                </button>
                <button
                  onClick={() => setShowMutuals((v) => !v)}
                  className="text-xs px-3 py-2 rounded-lg border border-white/15 hover:bg-white/10"
                >
                  {showMutuals ? "Hide Mutuals" : `Show Mutuals (${snapshot.mutuals.length})`}
                </button>
              </div>
            </div>

            {q && (
              <section className={`mt-4 border rounded-xl p-5 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="font-semibold text-sm">
                      Global Search Results{" "}
                      <span className="opacity-65">({unifiedSearchResults.length} matches)</span>
                    </h2>
                    <p className="text-xs opacity-65">
                      Showing where &ldquo;{search.trim()}&rdquo; lies across Doesn&apos;t follow back, You don&apos;t follow back &amp; Mutuals
                    </p>
                  </div>
                  <button
                    onClick={() => setSearch("")}
                    className="text-xs px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10"
                  >
                    Clear
                  </button>
                </div>
                {unifiedSearchResults.length === 0 ? (
                  <p className="text-sm opacity-60">
                    No follower or following matched &ldquo;{search.trim()}&rdquo;.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-72 overflow-y-auto pr-1">
                    {unifiedSearchResults.map(({ user: u, section, tone }) => {
                      const badgeCls =
                        tone === "red"
                          ? "bg-red-500/15 border-red-500/35 text-red-300"
                          : tone === "blue"
                            ? "bg-sky-500/15 border-sky-500/35 text-sky-300"
                            : "bg-emerald-500/15 border-emerald-500/35 text-emerald-300";
                      const tagCls =
                        tone === "red"
                          ? "bg-red-500/25 text-red-200"
                          : tone === "blue"
                            ? "bg-sky-500/25 text-sky-200"
                            : "bg-emerald-500/25 text-emerald-200";
                      return (
                        <a
                          key={`${tone}-${u.username}`}
                          href={`https://www.instagram.com/${encodeURIComponent(u.username)}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition hover:brightness-110 ${badgeCls}`}
                        >
                          <span className="font-semibold">@{u.username}</span>
                          {u.full_name && (
                            <span className="opacity-75">({u.full_name})</span>
                          )}
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${tagCls}`}>
                            {section}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
              <UserListCard
                title="Doesn't follow you back"
                subtitle="You follow them, they don't follow you"
                users={notFollowingBackFiltered}
                tone="red"
                copied={copiedList === "nfb"}
                onCopy={() => copyUsernames("nfb", notFollowingBackFiltered)}
                cardClass={theme.card}
              />
              <UserListCard
                title="Who you don't follow back"
                subtitle="They follow you, you don't follow them"
                users={youDontFollowBackFiltered}
                tone="blue"
                copied={copiedList === "ydfb"}
                onCopy={() => copyUsernames("ydfb", youDontFollowBackFiltered)}
                cardClass={theme.card}
              />
            </div>

            {showMutuals && (
              <div className="mt-6">
                <UserListCard
                  title="Mutuals"
                  subtitle="You both follow each other"
                  users={mutualsFiltered}
                  tone="green"
                  copied={copiedList === "mutuals"}
                  onCopy={() => copyUsernames("mutuals", mutualsFiltered)}
                  cardClass={theme.card}
                />
              </div>
            )}

            <p className="text-xs opacity-60 mt-6">
              Account: @{activeProfile?.username} · Last synced:{" "}
              {new Date(snapshot.synced_at).toLocaleString()}
            </p>
          </>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#101018] text-white border border-white/15 p-6">
              <h3 className="text-lg font-bold">Upgrade to FOLLOWMATRIX Pro</h3>
              <p className="text-xs text-gray-400 mt-1">
                Choose a plan for unlimited scans, Cosmic Analytics, PDF reports, history &amp; themes:
              </p>
              <div className="grid grid-cols-2 gap-2 mt-3 mb-4">
                {PRO_PLANS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlanId(p.id)}
                    className={`text-left rounded-xl border px-3 py-2.5 transition ${
                      selectedPlanId === p.id
                        ? "border-amber-400 bg-amber-500/15"
                        : "border-white/15 bg-black/40 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{p.label}</span>
                      <span className="text-amber-300 font-bold">{p.price}</span>
                    </div>
                    {p.tag && (
                      <div className="text-[10px] text-emerald-300 mt-0.5">{p.tag}</div>
                    )}
                  </button>
                ))}
              </div>
              <input
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
                placeholder="Enter license key (Demo key: FM-PRO-2026)"
                className="w-full px-3 py-2 rounded-lg bg-black border border-white/20 text-xs mb-2"
              />
              {licenseError && (
                <p className="text-xs text-red-400 mb-2">{licenseError}</p>
              )}
              <div className="flex justify-end gap-2 mt-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-white/20 text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={() => activateProKey(true)}
                  className="px-3 py-1.5 rounded-lg border border-white/20 text-xs hover:bg-white/10"
                >
                  Preview Pro Demo
                </button>
                <button
                  onClick={() => activateProKey(false)}
                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-ig1 via-ig2 to-ig3 text-xs font-semibold"
                >
                  Activate Key
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function UserListCard({
  title,
  subtitle,
  users,
  tone,
  copied,
  onCopy,
  cardClass,
}: {
  title: string;
  subtitle: string;
  users: IgUser[];
  tone: "red" | "blue" | "green";
  copied: boolean;
  onCopy: () => void;
  cardClass: string;
}) {
  const pillClass =
    tone === "red"
      ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
      : tone === "blue"
        ? "bg-sky-500/10 border-sky-500/30 text-sky-400 hover:bg-sky-500/20"
        : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20";

  return (
    <section className={`border rounded-xl p-5 ${cardClass}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="font-semibold">
            {title} <span className="opacity-60 text-sm">({users.length})</span>
          </h2>
          <p className="text-xs opacity-65">{subtitle}</p>
        </div>
        {users.length > 0 && (
          <button
            onClick={onCopy}
            className="text-xs px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10 shrink-0"
          >
            {copied ? "Copied ✓" : "Copy list"}
          </button>
        )}
      </div>
      {users.length === 0 ? (
        <p className="text-sm opacity-60">No accounts in this list.</p>
      ) : (
        <div className="flex flex-wrap gap-2 max-h-80 overflow-y-auto pr-1">
          {users.map((u) => (
            <a
              key={u.username}
              href={`https://www.instagram.com/${encodeURIComponent(u.username)}/`}
              target="_blank"
              rel="noopener noreferrer"
              title={u.full_name || `@${u.username}`}
              className={`px-3 py-1 rounded-full border text-sm transition ${pillClass}`}
            >
              @{u.username}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  tone,
  cardClass,
}: {
  label: string;
  value: number | string;
  tone?: "red" | "blue" | "green" | "amber";
  cardClass: string;
}) {
  const valueColor =
    tone === "red"
      ? "text-red-400"
      : tone === "blue"
        ? "text-sky-400"
        : tone === "green"
          ? "text-emerald-400"
          : tone === "amber"
            ? "text-amber-400"
            : "";

  return (
    <div className={`border rounded-xl p-4 ${cardClass}`}>
      <div className={`text-2xl font-bold ${valueColor}`}>{value}</div>
      <div className="text-xs opacity-65 mt-1">{label}</div>
    </div>
  );
}
