import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { verifyAdminCookie } from "@/lib/security";
import { readLocalAuditDb } from "@/lib/localAuditStore";
import { computeFollowDiff, IgUser } from "@/lib/followStats";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!verifyAdminCookie(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const eventFilter = url.searchParams.get("event")?.trim() || "";
  const searchFilter = url.searchParams.get("q")?.trim().toLowerCase() || "";

  const localDb = readLocalAuditDb();

  // Attempt Supabase reads too (graceful if offline or schema not migrated yet)
  const [usersRes, logsRes, licensesRes, snapshotsRes] = await Promise.all([
    supabaseServer
      .from("app_users")
      .select("*")
      .order("last_seen_at", { ascending: false })
      .limit(300),
    supabaseServer
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300),
    supabaseServer
      .from("pro_licenses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabaseServer
      .from("snapshots")
      .select(
        "id, user_id, account_username, synced_at, followers_count, following_count, mutuals_count, you_dont_follow_back_count, raw_followers, raw_following, source, created_at"
      )
      .order("synced_at", { ascending: false })
      .limit(100),
  ]);

  // Merge Users (local + Supabase by user ID)
  const userMap = new Map<string, any>();
  for (const u of Object.values(localDb.users)) {
    userMap.set(u.id, u);
  }
  for (const u of usersRes.data || []) {
    const prev = userMap.get(u.id);
    if (!prev || new Date(u.last_seen_at).getTime() >= new Date(prev.last_seen_at).getTime()) {
      userMap.set(u.id, u);
    }
  }
  const users = Array.from(userMap.values()).sort(
    (a, b) => new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime()
  );

  // Merge Activity Logs (dedupe by created_at + event_type + user_id)
  const logSeen = new Set<string>();
  let logs = [...localDb.logs, ...(logsRes.data || [])]
    .filter((l) => {
      const k = `${l.id || ""}`;
      const sig = `${l.user_id || ""}|${l.event_type}|${String(l.created_at).slice(0, 19)}`;
      if (logSeen.has(k) || logSeen.has(sig)) return false;
      logSeen.add(k);
      logSeen.add(sig);
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  if (eventFilter) {
    logs = logs.filter((l) => l.event_type === eventFilter);
  }
  if (searchFilter) {
    logs = logs.filter(
      (l) =>
        (l.ig_username || "").toLowerCase().includes(searchFilter) ||
        (l.user_id || "").toLowerCase().includes(searchFilter) ||
        (l.event_type || "").toLowerCase().includes(searchFilter)
    );
  }

  // Merge Licenses
  const licMap = new Map<string, any>();
  for (const l of Object.values(localDb.licenses)) {
    licMap.set(l.key_code, l);
  }
  for (const l of licensesRes.data || []) {
    licMap.set(l.key_code, l);
  }
  const licenses = Array.from(licMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  // Merge Snapshots (including full lists for A-to-Z inspection!)
  const cloudSnaps = (snapshotsRes.data || []).map((sn: any) => {
    const rawFollowers: IgUser[] = Array.isArray(sn.raw_followers) ? sn.raw_followers : [];
    const rawFollowing: IgUser[] = Array.isArray(sn.raw_following) ? sn.raw_following : [];
    const diff = computeFollowDiff(rawFollowers, rawFollowing);
    return {
      id: sn.id,
      user_id: sn.user_id,
      account_username: sn.account_username || null,
      synced_at: sn.synced_at,
      followers_count: sn.followers_count,
      following_count: sn.following_count,
      mutuals_count: sn.mutuals_count || diff.mutuals.length,
      not_following_back_count: diff.notFollowingBack.length,
      you_dont_follow_back_count:
        sn.you_dont_follow_back_count || diff.youDontFollowBack.length,
      not_following_back: diff.notFollowingBack,
      you_dont_follow_back: diff.youDontFollowBack,
      mutuals: diff.mutuals,
      source: sn.source || "web",
      created_at: sn.created_at,
    };
  });

  const snapSeen = new Set<string>();
  const snapshots = [...localDb.snapshots, ...cloudSnaps]
    .filter((s) => {
      const sig = `${s.user_id}|${s.synced_at}`;
      if (snapSeen.has(s.id) || snapSeen.has(sig)) return false;
      snapSeen.add(s.id);
      snapSeen.add(sig);
      return true;
    })
    .sort((a, b) => new Date(b.synced_at).getTime() - new Date(a.synced_at).getTime());

  const now = Date.now();
  const dayAgo = now - 24 * 60 * 60 * 1000;

  const summary = {
    totalUsers: users.length,
    proUsers: users.filter((u) => u.plan === "pro").length,
    freeUsers: users.filter((u) => u.plan !== "pro").length,
    totalScans: users.reduce((acc, u) => acc + (u.total_scans || 0), 0),
    totalPdfs: users.reduce((acc, u) => acc + (u.pdf_downloads || 0), 0),
    totalSnapshots: snapshots.length,
    activeLicenses: licenses.filter((l) => l.active).length,
    eventsLast24h: logs.filter((l) => new Date(l.created_at).getTime() >= dayAgo).length,
  };

  return NextResponse.json(
    {
      storageMode:
        usersRes.error || logsRes.error ? "local-first (file DB)" : "local + supabase",
      summary,
      users,
      logs: logs.slice(0, 300),
      licenses,
      snapshots: snapshots.slice(0, 150),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
