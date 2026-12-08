"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { GalaxyPerson } from "@/components/FollowerGalaxy";

const FollowerGalaxy = dynamic(() => import("@/components/FollowerGalaxy"), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-center text-sm text-gray-400">
      Initializing 3D galaxy...
    </div>
  ),
});

type IgUser = { username: string; full_name?: string };

type Snapshot = {
  synced_at: string;
  followers_count: number;
  following_count: number;
  not_following_back: IgUser[];
  you_dont_follow_back: IgUser[];
  mutuals: IgUser[];
};

export default function Dashboard() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showMutuals, setShowMutuals] = useState(false);
  const [copiedList, setCopiedList] = useState<string | null>(null);

  const [restoreToken, setRestoreToken] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  async function loadSnapshot() {
    setLoading(true);
    try {
      const r = await fetch("/api/snapshot", { cache: "no-store" });
      const d = await r.json();
      setSnapshot(d.snapshot || null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSnapshot();
  }, []);

  async function handleRestoreSession(e: FormEvent) {
    e.preventDefault();
    if (!restoreToken.trim()) return;
    setRestoring(true);
    setRestoreError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: restoreToken.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRestoreError(data.error || "Invalid sync token.");
        return;
      }
      setRestoreToken("");
      await loadSnapshot();
    } finally {
      setRestoring(false);
    }
  }

  function copyUsernames(label: string, users: IgUser[]) {
    const text = users.map((u) => `@${u.username}`).join("\n");
    navigator.clipboard.writeText(text);
    setCopiedList(label);
    setTimeout(() => setCopiedList(null), 1800);
  }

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

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-ig1 via-ig2 to-ig3 bg-clip-text text-transparent">
          FOLLOWMATRIX Dashboard
        </h1>
        <div className="flex items-center gap-4">
          <button
            onClick={loadSnapshot}
            className="text-xs px-3 py-1.5 rounded-lg border border-white/15 text-gray-300 hover:bg-white/10"
          >
            Refresh
          </button>
          <Link href="/" className="text-sm text-gray-400 hover:text-white">
            ← back
          </Link>
        </div>
      </div>

      {loading && <p className="text-gray-400">Loading your snapshot...</p>}

      {!loading && !snapshot && (
        <div className="border border-white/10 rounded-xl p-6 bg-white/5 max-w-xl">
          <p className="text-gray-300 mb-2 font-medium">No synced data in this browser yet.</p>
          <p className="text-sm text-gray-400 mb-5">
            Generate a sync token on the home page, install the extension, and sync from
            instagram.com. Already synced with a token before? Paste it below to load your
            private dashboard:
          </p>
          <form onSubmit={handleRestoreSession} className="flex gap-2">
            <input
              value={restoreToken}
              onChange={(e) => setRestoreToken(e.target.value)}
              placeholder="Paste your sync token..."
              className="flex-1 px-3 py-2 rounded-lg bg-black border border-white/15 text-sm focus:outline-none focus:border-white/40"
            />
            <button
              type="submit"
              disabled={restoring}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-ig1 via-ig2 to-ig3 text-sm font-semibold disabled:opacity-50"
            >
              {restoring ? "Loading..." : "Load"}
            </button>
          </form>
          {restoreError && <p className="text-xs text-red-400 mt-2">{restoreError}</p>}
        </div>
      )}

      {snapshot && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <Stat label="Followers" value={snapshot.followers_count} />
            <Stat label="Following" value={snapshot.following_count} />
            <Stat
              label="Doesn't follow you back"
              value={snapshot.not_following_back.length}
              tone="red"
            />
            <Stat
              label="You don't follow back"
              value={snapshot.you_dont_follow_back.length}
              tone="blue"
            />
            <Stat label="Mutuals" value={snapshot.mutuals.length} tone="green" />
          </div>

          <FollowerGalaxy people={galaxyPeople} />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search @username or name..."
              className="w-full sm:w-72 px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-sm focus:outline-none focus:border-white/40"
            />
            <button
              onClick={() => setShowMutuals((v) => !v)}
              className="text-xs px-3 py-2 rounded-lg border border-white/15 text-gray-300 hover:bg-white/10"
            >
              {showMutuals ? "Hide Mutuals" : `Show Mutuals (${snapshot.mutuals.length})`}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
            <UserListCard
              title="Doesn't follow you back"
              subtitle="You follow them, they don't follow you"
              users={notFollowingBackFiltered}
              tone="red"
              copied={copiedList === "nfb"}
              onCopy={() => copyUsernames("nfb", notFollowingBackFiltered)}
            />
            <UserListCard
              title="Who you don't follow back"
              subtitle="They follow you, you don't follow them"
              users={youDontFollowBackFiltered}
              tone="blue"
              copied={copiedList === "ydfb"}
              onCopy={() => copyUsernames("ydfb", youDontFollowBackFiltered)}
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
              />
            </div>
          )}

          <p className="text-xs text-gray-500 mt-6">
            Last synced: {new Date(snapshot.synced_at).toLocaleString()}
          </p>
        </>
      )}
    </main>
  );
}

function UserListCard({
  title,
  subtitle,
  users,
  tone,
  copied,
  onCopy,
}: {
  title: string;
  subtitle: string;
  users: IgUser[];
  tone: "red" | "blue" | "green";
  copied: boolean;
  onCopy: () => void;
}) {
  const pillClass =
    tone === "red"
      ? "bg-red-500/10 border-red-500/30 text-red-300 hover:bg-red-500/20"
      : tone === "blue"
        ? "bg-sky-500/10 border-sky-500/30 text-sky-300 hover:bg-sky-500/20"
        : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20";

  return (
    <section className="border border-white/10 rounded-xl p-5 bg-white/[0.03]">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="font-semibold">
            {title} <span className="text-gray-400 text-sm">({users.length})</span>
          </h2>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
        {users.length > 0 && (
          <button
            onClick={onCopy}
            className="text-xs px-2.5 py-1 rounded-md border border-white/15 text-gray-300 hover:bg-white/10 shrink-0"
          >
            {copied ? "Copied ✓" : "Copy list"}
          </button>
        )}
      </div>
      {users.length === 0 ? (
        <p className="text-sm text-gray-500">No accounts in this list.</p>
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
}: {
  label: string;
  value: number;
  tone?: "red" | "blue" | "green";
}) {
  const valueColor =
    tone === "red"
      ? "text-red-400"
      : tone === "blue"
        ? "text-sky-400"
        : tone === "green"
          ? "text-emerald-400"
          : "";

  return (
    <div className="border border-white/10 rounded-xl p-4 bg-white/5">
      <div className={`text-2xl font-bold ${valueColor}`}>{value}</div>
      <div className="text-xs text-gray-400 mt-1">{label}</div>
    </div>
  );
}
