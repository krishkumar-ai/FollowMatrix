import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { computeFollowDiff, IgUser } from "@/lib/followStats";
import { getUserIdFromCookie } from "@/lib/userSession";
import { readLocalAuditDb } from "@/lib/localAuditStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromCookie(req);

  // 1. Check local audit store for real synced extension snapshots (works offline/local without Vercel)
  const localDb = readLocalAuditDb();
  const realLocalSnaps = localDb.snapshots.filter(
    (s) => !s.is_demo && s.account_username && s.account_username !== "krish_personal"
  );

  if (userId) {
    const { data, error } = await supabaseServer
      .from("snapshots")
      .select(
        "id, synced_at, account_username, followers_count, following_count, raw_followers, raw_following"
      )
      .eq("user_id", userId)
      .order("synced_at", { ascending: false })
      .limit(10);

    const rows = !error ? data || [] : [];
    if (rows.length > 0) {
      const formatted = rows.map((row) => {
        const rawFollowers: IgUser[] = Array.isArray(row.raw_followers)
          ? row.raw_followers
          : [];
        const rawFollowing: IgUser[] = Array.isArray(row.raw_following)
          ? row.raw_following
          : [];
        const diff = computeFollowDiff(rawFollowers, rawFollowing);
        return {
          id: row.id,
          synced_at: row.synced_at,
          account_username: row.account_username || null,
          followers_count: row.followers_count,
          following_count: row.following_count,
          not_following_back: diff.notFollowingBack,
          you_dont_follow_back: diff.youDontFollowBack,
          mutuals: diff.mutuals,
          followers: rawFollowers,
        };
      });

      const { data: userRow } = await supabaseServer
        .from("app_users")
        .select("plan, ig_username")
        .eq("id", userId)
        .maybeSingle();

      return NextResponse.json(
        {
          hasSession: true,
          userPlan: userRow?.plan || null,
          igUsername: userRow?.ig_username || formatted[0]?.account_username || null,
          snapshot: formatted[0],
          history: formatted,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  // Fallback / Local Bridge: return latest real extension-synced snapshots from localAuditStore
  if (realLocalSnaps.length > 0) {
    const primaryUid = realLocalSnaps[0].user_id;
    const userHistory = realLocalSnaps
      .filter((s) => s.user_id === primaryUid)
      .map((s) => ({
        id: s.id,
        synced_at: s.synced_at,
        account_username: s.account_username,
        followers_count: s.followers_count,
        following_count: s.following_count,
        not_following_back: s.not_following_back || [],
        you_dont_follow_back: s.you_dont_follow_back || [],
        mutuals: s.mutuals || [],
        followers: [...(s.mutuals || []), ...(s.you_dont_follow_back || [])],
      }));

    const localUser = localDb.users[primaryUid];
    return NextResponse.json(
      {
        hasSession: true,
        userPlan: localUser?.plan || null,
        igUsername:
          localUser?.ig_username || userHistory[0]?.account_username || null,
        snapshot: userHistory[0],
        history: userHistory,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { snapshot: null, history: [], hasSession: Boolean(userId) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
