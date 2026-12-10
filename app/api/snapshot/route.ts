import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { computeFollowDiff, IgUser } from "@/lib/followStats";
import { getUserIdFromCookie } from "@/lib/userSession";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return NextResponse.json(
      { snapshot: null, history: [], hasSession: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  let { data, error } = await supabaseServer
    .from("snapshots")
    .select(
      "id, synced_at, account_username, followers_count, following_count, raw_followers, raw_following"
    )
    .eq("user_id", userId)
    .order("synced_at", { ascending: false })
    .limit(10);

  if (error && /column .* does not exist|schema cache/i.test(error.message || "")) {
    const legacy = await supabaseServer
      .from("snapshots")
      .select("id, synced_at, followers_count, following_count, raw_followers, raw_following")
      .eq("user_id", userId)
      .order("synced_at", { ascending: false })
      .limit(10);
    data = legacy.data
      ? legacy.data.map((r) => ({ ...r, account_username: null }))
      : null;
    error = legacy.error;
  }

  if (error) {
    return NextResponse.json(
      { error: "Failed to load snapshot" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rows = data || [];
  if (rows.length === 0) {
    return NextResponse.json(
      { snapshot: null, history: [], hasSession: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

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

  // Check if server-side app_users record exists for this user's plan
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
