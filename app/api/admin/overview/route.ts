import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { verifyAdminCookie } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!verifyAdminCookie(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const eventFilter = url.searchParams.get("event")?.trim() || "";
  const searchFilter = url.searchParams.get("q")?.trim().toLowerCase() || "";

  const [usersRes, logsRes, licensesRes, snapshotsRes] = await Promise.all([
    supabaseServer
      .from("app_users")
      .select("*")
      .order("last_seen_at", { ascending: false })
      .limit(300),
    (() => {
      let q = supabaseServer
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300);
      if (eventFilter) q = q.eq("event_type", eventFilter);
      return q;
    })(),
    supabaseServer
      .from("pro_licenses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabaseServer
      .from("snapshots")
      .select(
        "id, user_id, account_username, synced_at, followers_count, following_count, mutuals_count, you_dont_follow_back_count, source, created_at"
      )
      .order("synced_at", { ascending: false })
      .limit(150),
  ]);

  const users = usersRes.data || [];
  let logs = logsRes.data || [];
  const licenses = licensesRes.data || [];
  let snapshots = snapshotsRes.data || [];

  // Fallback if snapshots doesn't have new columns yet
  if (snapshotsRes.error && /column .* does not exist/i.test(snapshotsRes.error.message || "")) {
    const legacySnaps = await supabaseServer
      .from("snapshots")
      .select("id, user_id, synced_at, followers_count, following_count, created_at")
      .order("synced_at", { ascending: false })
      .limit(150);
    snapshots = (legacySnaps.data || []).map((s) => ({
      ...s,
      account_username: null,
      mutuals_count: 0,
      you_dont_follow_back_count: 0,
      source: "web",
    }));
  }

  if (searchFilter) {
    logs = logs.filter(
      (l) =>
        (l.ig_username || "").toLowerCase().includes(searchFilter) ||
        (l.user_id || "").toLowerCase().includes(searchFilter) ||
        (l.event_type || "").toLowerCase().includes(searchFilter)
    );
  }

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
      summary,
      users,
      logs,
      licenses,
      snapshots,
      schemaWarnings: [
        usersRes.error?.message,
        logsRes.error?.message,
        licensesRes.error?.message,
      ].filter(Boolean),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
