import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { getClientIpHash, isUuid } from "@/lib/security";

export type ActivityEventType =
  | "sync_completed"
  | "sync_failed"
  | "demo_scan"
  | "pdf_downloaded"
  | "pro_activated"
  | "plan_switched"
  | "token_generated"
  | "session_restored";

export type RecordActivityInput = {
  userId?: string | null;
  igUsername?: string | null;
  igUserId?: string | null;
  eventType: ActivityEventType;
  source?: "web" | "extension";
  details?: Record<string, unknown>;
  followersCount?: number;
  followingCount?: number;
  plan?: "free" | "pro";
  proKeyUsed?: string | null;
  req?: NextRequest;
};

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function recordUserActivity(input: RecordActivityInput): Promise<void> {
  const nowIso = new Date().toISOString();
  const monthKey = currentMonthKey();
  const source = input.source === "extension" ? "extension" : "web";
  const cleanUserId = isUuid(input.userId) ? input.userId.trim() : null;
  const cleanUsername = input.igUsername
    ? String(input.igUsername).trim().replace(/^@/, "").slice(0, 64)
    : null;

  try {
    if (cleanUserId) {
      const { data: existing } = await supabaseServer
        .from("app_users")
        .select(
          "id, ig_username, ig_user_id, plan, pro_key_used, total_scans, monthly_scans, usage_month, pdf_downloads, last_followers_count, last_following_count"
        )
        .eq("id", cleanUserId)
        .maybeSingle();

      const isScan =
        input.eventType === "sync_completed" || input.eventType === "demo_scan";
      const isPdf = input.eventType === "pdf_downloaded";

      const prevMonthly =
        existing?.usage_month === monthKey ? existing.monthly_scans || 0 : 0;

      const resolvedUsername =
        cleanUsername && !/^ig_\d+$/i.test(cleanUsername)
          ? cleanUsername
          : existing?.ig_username || cleanUsername || null;

      await supabaseServer.from("app_users").upsert(
        {
          id: cleanUserId,
          ig_username: resolvedUsername,
          ig_user_id: input.igUserId || existing?.ig_user_id || null,
          plan: input.plan || existing?.plan || "free",
          pro_key_used: input.proKeyUsed || existing?.pro_key_used || null,
          total_scans: (existing?.total_scans || 0) + (isScan ? 1 : 0),
          monthly_scans: prevMonthly + (isScan ? 1 : 0),
          usage_month: monthKey,
          pdf_downloads: (existing?.pdf_downloads || 0) + (isPdf ? 1 : 0),
          last_followers_count:
            typeof input.followersCount === "number"
              ? input.followersCount
              : existing?.last_followers_count || 0,
          last_following_count:
            typeof input.followingCount === "number"
              ? input.followingCount
              : existing?.last_following_count || 0,
          source,
          first_seen_at: existing ? undefined : nowIso,
          last_seen_at: nowIso,
        },
        { onConflict: "id" }
      );
    }

    await supabaseServer.from("activity_logs").insert({
      user_id: cleanUserId,
      ig_username: cleanUsername,
      event_type: input.eventType,
      source,
      details: input.details || {},
      ip_hash: input.req ? getClientIpHash(input.req) : null,
      user_agent: input.req
        ? (input.req.headers.get("user-agent") || "").slice(0, 180)
        : null,
    });
  } catch (err) {
    console.warn("Telemetry record skipped:", err);
  }
}
