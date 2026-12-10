"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Summary = {
  totalUsers: number;
  proUsers: number;
  freeUsers: number;
  totalScans: number;
  totalPdfs: number;
  totalSnapshots: number;
  activeLicenses: number;
  eventsLast24h: number;
};

type AppUserRow = {
  id: string;
  ig_username: string | null;
  ig_user_id: string | null;
  plan: "free" | "pro";
  pro_key_used: string | null;
  total_scans: number;
  monthly_scans: number;
  usage_month: string | null;
  pdf_downloads: number;
  last_followers_count: number;
  last_following_count: number;
  source: string;
  first_seen_at: string;
  last_seen_at: string;
};

type ActivityLogRow = {
  id: string;
  user_id: string | null;
  ig_username: string | null;
  event_type: string;
  source: string;
  details: Record<string, unknown>;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: string;
};

type LicenseRow = {
  key_code: string;
  plan_tier: string;
  max_uses: number;
  used_count: number;
  active: boolean;
  expires_at: string | null;
  notes: string | null;
  created_at: string;
};

type SnapshotMetaRow = {
  id: string;
  user_id: string;
  account_username: string | null;
  synced_at: string;
  followers_count: number;
  following_count: number;
  mutuals_count: number;
  you_dont_follow_back_count: number;
  source: string;
};

type OverviewData = {
  summary: Summary;
  users: AppUserRow[];
  logs: ActivityLogRow[];
  licenses: LicenseRow[];
  snapshots: SnapshotMetaRow[];
  schemaWarnings?: string[];
};

export default function AdminConsolePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [secretInput, setSecretInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [data, setData] = useState<OverviewData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [tab, setTab] = useState<"users" | "logs" | "snapshots" | "licenses">("users");
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");

  // New license form
  const [newKeyCode, setNewKeyCode] = useState("");
  const [newPlanTier, setNewPlanTier] = useState("1m");
  const [newMaxUses, setNewMaxUses] = useState("1");
  const [newExpiresDays, setNewExpiresDays] = useState("30");
  const [newNotes, setNewNotes] = useState("");
  const [creatingKey, setCreatingKey] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const params = new URLSearchParams();
      if (eventFilter) params.set("event", eventFilter);
      if (search.trim()) params.set("q", search.trim());
      const res = await fetch(`/api/admin/overview?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      setData(json);
    } finally {
      setLoadingData(false);
    }
  }, [eventFilter, search]);

  useEffect(() => {
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        setAuthenticated(Boolean(d.authenticated));
        setAuthChecked(true);
        if (d.authenticated) loadOverview();
      })
      .catch(() => setAuthChecked(true));
  }, [loadOverview]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: secretInput }),
    });
    const d = await res.json();
    if (!res.ok) {
      setAuthError(d.error || "Login failed");
      return;
    }
    setSecretInput("");
    setAuthenticated(true);
    loadOverview();
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  async function handleCreateLicense(e: FormEvent) {
    e.preventDefault();
    setCreatingKey(true);
    try {
      const res = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyCode: newKeyCode,
          planTier: newPlanTier,
          maxUses: Number(newMaxUses) || 1,
          expiresDays: Number(newExpiresDays) || 0,
          notes: newNotes,
        }),
      });
      if (res.ok) {
        setNewKeyCode("");
        setNewNotes("");
        loadOverview();
      }
    } finally {
      setCreatingKey(false);
    }
  }

  async function toggleLicense(keyCode: string, active: boolean) {
    await fetch("/api/admin/licenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", keyCode, active }),
    });
    loadOverview();
  }

  async function toggleUserPlan(userId: string, nextPlan: "free" | "pro") {
    await fetch("/api/admin/licenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, plan: nextPlan }),
    });
    loadOverview();
  }

  function exportAuditJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `followmatrix-admin-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredUsers = useMemo(() => {
    const list = data?.users || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        (u.ig_username || "").toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.pro_key_used || "").toLowerCase().includes(q)
    );
  }, [data, search]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#040614] text-white flex items-center justify-center text-sm">
        Checking owner session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#040614] text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-purple-500/35 bg-[#090c1f] p-6 shadow-[0_0_50px_rgba(139,92,246,0.2)]"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-1">
            FollowMatrix Owner Access
          </div>
          <h1 className="text-2xl font-extrabold">Admin Audit Console</h1>
          <p className="text-xs text-gray-400 mt-1 mb-5">
            Enter your server <code className="text-purple-300">ADMIN_SECRET</code> passphrase to inspect all users, sync history, PDF downloads, and license keys.
          </p>
          {!configured && (
            <div className="mb-4 p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
              <code>ADMIN_SECRET</code> is not set in environment variables yet.
            </div>
          )}
          <input
            type="password"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="Enter ADMIN_SECRET..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm mb-3 focus:outline-none focus:border-purple-400"
          />
          {authError && <p className="text-xs text-rose-400 mb-3">{authError}</p>}
          <div className="flex items-center justify-between gap-2">
            <Link href="/dashboard" className="text-xs text-gray-400 hover:text-white">
              ← Back to Dashboard
            </Link>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-ig1 via-ig2 to-ig3 text-xs font-bold text-white"
            >
              Unlock Console
            </button>
          </div>
        </form>
      </div>
    );
  }

  const s = data?.summary;

  return (
    <div className="min-h-screen bg-[#040614] text-white p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold bg-gradient-to-r from-purple-400 via-pink-400 to-amber-300 bg-clip-text text-transparent">
                FOLLOWMATRIX ADMIN
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                OWNER ACCESS
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Real-time audit trail: kisne, kab, kya, aur kitna use kiya
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadOverview}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:bg-white/10"
            >
              {loadingData ? "Refreshing..." : "Refresh"}
            </button>
            <button
              onClick={exportAuditJson}
              className="px-3 py-1.5 rounded-lg border border-purple-400/40 bg-purple-500/15 text-xs font-semibold hover:bg-purple-500/25"
            >
              Export JSON
            </button>
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:bg-white/10"
            >
              Dashboard
            </Link>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-rose-500/35 text-rose-300 text-xs hover:bg-rose-500/15"
            >
              Lock
            </button>
          </div>
        </header>

        {data?.schemaWarnings && data.schemaWarnings.length > 0 && (
          <div className="mb-5 p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-200">
            <b>Supabase Schema Notice:</b> Run the updated <code>schema.sql</code> in Supabase SQL Editor to enable full tracking ({data.schemaWarnings.join(" | ")}).
          </div>
        )}

        {/* KPI Cards */}
        {s && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
            <Kpi label="Total Users" value={s.totalUsers} />
            <Kpi label="Pro Users" value={s.proUsers} tone="amber" />
            <Kpi label="Free Users" value={s.freeUsers} />
            <Kpi label="Total Scans" value={s.totalScans} tone="blue" />
            <Kpi label="PDF Exports" value={s.totalPdfs} tone="purple" />
            <Kpi label="Snapshots" value={s.totalSnapshots} tone="green" />
            <Kpi label="Active Keys" value={s.activeLicenses} tone="amber" />
            <Kpi label="Events (24h)" value={s.eventsLast24h} tone="green" />
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "users", label: `Users (${data?.users.length ?? 0})` },
                { id: "logs", label: `Activity Logs (${data?.logs.length ?? 0})` },
                { id: "snapshots", label: `Snapshots (${data?.snapshots.length ?? 0})` },
                { id: "licenses", label: `Pro Keys (${data?.licenses.length ?? 0})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  tab === t.id
                    ? "bg-purple-600/30 border-purple-400 text-white"
                    : "bg-white/[0.03] border-white/10 text-gray-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tab === "logs" && (
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#090c1f] border border-white/15 text-xs"
              >
                <option value="">All events</option>
                <option value="sync_completed">sync_completed</option>
                <option value="demo_scan">demo_scan</option>
                <option value="pdf_downloaded">pdf_downloaded</option>
                <option value="pro_activated">pro_activated</option>
                <option value="token_generated">token_generated</option>
                <option value="session_restored">session_restored</option>
                <option value="sync_failed">sync_failed</option>
              </select>
            )}
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter @username or UUID..."
              className="px-3 py-1.5 rounded-lg bg-[#090c1f] border border-white/15 text-xs w-56"
            />
          </div>
        </div>

        {/* Tab 1: Users */}
        {tab === "users" && (
          <div className="rounded-2xl border border-white/10 bg-[#080b1c] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] text-gray-300 border-b border-white/10">
                <tr>
                  <th className="p-3">IG Username / ID</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Scans (Total / Month)</th>
                  <th className="p-3">PDFs</th>
                  <th className="p-3">Followers / Following</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Key Used</th>
                  <th className="p-3">Last Seen</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      <div className="font-semibold text-white">
                        {u.ig_username ? `@${u.ig_username}` : "Web Visitor"}
                      </div>
                      <div className="text-[10px] text-gray-500 font-mono">{u.id}</div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.plan === "pro"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                            : "bg-white/10 text-gray-300"
                        }`}
                      >
                        {u.plan.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono">
                      {u.total_scans} / {u.monthly_scans}
                    </td>
                    <td className="p-3 font-mono">{u.pdf_downloads}</td>
                    <td className="p-3 font-mono">
                      {u.last_followers_count} / {u.last_following_count}
                    </td>
                    <td className="p-3">{u.source}</td>
                    <td className="p-3 font-mono text-[11px] text-purple-300">
                      {u.pro_key_used || "—"}
                    </td>
                    <td className="p-3 text-gray-400">
                      {new Date(u.last_seen_at).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() =>
                          toggleUserPlan(u.id, u.plan === "pro" ? "free" : "pro")
                        }
                        className="px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10 text-[11px]"
                      >
                        Set {u.plan === "pro" ? "Free" : "Pro"}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-gray-500">
                      No users recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Activity Logs */}
        {tab === "logs" && (
          <div className="rounded-2xl border border-white/10 bg-[#080b1c] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] text-gray-300 border-b border-white/10">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Event</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Details</th>
                  <th className="p-3">IP Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.logs || []).map((l) => (
                  <tr key={l.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 text-gray-400 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">
                        {l.ig_username ? `@${l.ig_username}` : "—"}
                      </div>
                      <div className="text-[10px] text-gray-500 font-mono">
                        {l.user_id || "anon"}
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                        {l.event_type}
                      </span>
                    </td>
                    <td className="p-3">{l.source}</td>
                    <td className="p-3 font-mono text-[11px] text-gray-300 max-w-md truncate">
                      {JSON.stringify(l.details)}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-gray-500">
                      {l.ip_hash || "—"}
                    </td>
                  </tr>
                ))}
                {(data?.logs || []).length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-gray-500">
                      No activity logs yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Snapshots */}
        {tab === "snapshots" && (
          <div className="rounded-2xl border border-white/10 bg-[#080b1c] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] text-gray-300 border-b border-white/10">
                <tr>
                  <th className="p-3">Synced At</th>
                  <th className="p-3">Account</th>
                  <th className="p-3">User ID</th>
                  <th className="p-3">Followers</th>
                  <th className="p-3">Following</th>
                  <th className="p-3">Mutuals</th>
                  <th className="p-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.snapshots || []).map((sn) => (
                  <tr key={sn.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 text-gray-400">
                      {new Date(sn.synced_at).toLocaleString()}
                    </td>
                    <td className="p-3 font-semibold">
                      {sn.account_username ? `@${sn.account_username}` : "—"}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-gray-400">
                      {sn.user_id}
                    </td>
                    <td className="p-3 font-mono">{sn.followers_count}</td>
                    <td className="p-3 font-mono">{sn.following_count}</td>
                    <td className="p-3 font-mono text-emerald-300">{sn.mutuals_count}</td>
                    <td className="p-3">{sn.source}</td>
                  </tr>
                ))}
                {(data?.snapshots || []).length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500">
                      No snapshots stored yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Pro License Keys */}
        {tab === "licenses" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateLicense}
              className="rounded-2xl border border-purple-500/30 bg-[#080b1c] p-4 flex flex-wrap items-end gap-3"
            >
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">
                  Key Code (blank = auto)
                </label>
                <input
                  value={newKeyCode}
                  onChange={(e) => setNewKeyCode(e.target.value)}
                  placeholder="FM-PRO-VIP01"
                  className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs w-40"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Tier</label>
                <select
                  value={newPlanTier}
                  onChange={(e) => setNewPlanTier(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs"
                >
                  <option value="1w">1 Week (₹9)</option>
                  <option value="1m">1 Month (₹29)</option>
                  <option value="3m">3 Months (₹79)</option>
                  <option value="6m">6 Months (₹149)</option>
                  <option value="lifetime">Lifetime</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">Max Uses</label>
                <input
                  type="number"
                  min={1}
                  value={newMaxUses}
                  onChange={(e) => setNewMaxUses(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs w-24"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">
                  Expires (days, 0=never)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newExpiresDays}
                  onChange={(e) => setNewExpiresDays(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs w-28"
                />
              </div>
              <div className="flex-1 min-w-[150px]">
                <label className="block text-[10px] text-gray-400 mb-1">Notes</label>
                <input
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Buyer @username / UPI ref"
                  className="w-full px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={creatingKey}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 text-xs font-bold text-white"
              >
                {creatingKey ? "Creating..." : "+ Generate Pro Key"}
              </button>
            </form>

            <div className="rounded-2xl border border-white/10 bg-[#080b1c] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.04] text-gray-300 border-b border-white/10">
                  <tr>
                    <th className="p-3">Key Code</th>
                    <th className="p-3">Tier</th>
                    <th className="p-3">Usage</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Expires</th>
                    <th className="p-3">Notes</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(data?.licenses || []).map((lic) => (
                    <tr key={lic.key_code} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-mono font-bold text-amber-300">
                        {lic.key_code}
                      </td>
                      <td className="p-3">{lic.plan_tier}</td>
                      <td className="p-3 font-mono">
                        {lic.used_count} / {lic.max_uses}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            lic.active
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-300"
                          }`}
                        >
                          {lic.active ? "ACTIVE" : "REVOKED"}
                        </span>
                      </td>
                      <td className="p-3 text-gray-400">
                        {lic.expires_at
                          ? new Date(lic.expires_at).toLocaleDateString()
                          : "Never"}
                      </td>
                      <td className="p-3 text-gray-300">{lic.notes || "—"}</td>
                      <td className="p-3">
                        <button
                          onClick={() => toggleLicense(lic.key_code, !lic.active)}
                          className="px-2.5 py-1 rounded-md border border-white/15 hover:bg-white/10 text-[11px]"
                        >
                          {lic.active ? "Revoke" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "amber" | "blue" | "purple" | "green";
}) {
  const color =
    tone === "amber"
      ? "text-amber-300"
      : tone === "blue"
        ? "text-sky-300"
        : tone === "purple"
          ? "text-purple-300"
          : tone === "green"
            ? "text-emerald-300"
            : "text-white";
  return (
    <div className="rounded-xl border border-white/10 bg-[#080b1c] p-3.5">
      <div className={`text-xl font-extrabold tabular-nums ${color}`}>{value}</div>
      <div className="text-[11px] text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}
