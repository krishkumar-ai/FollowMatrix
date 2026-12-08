import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { computeFollowDiff, IgUser } from "@/lib/followStats";
import { getUserIdFromCookie } from "@/lib/userSession";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = getUserIdFromCookie(req);
  if (!userId) {
    return NextResponse.json(
      { snapshot: null, hasSession: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabaseServer
    .from("snapshots")
    .select("synced_at, followers_count, following_count, raw_followers, raw_following")
    .eq("user_id", userId)
    .order("synced_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to load snapshot" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!data) {
    return NextResponse.json(
      { snapshot: null, hasSession: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawFollowers: IgUser[] = Array.isArray(data.raw_followers)
    ? data.raw_followers
    : [];
  const rawFollowing: IgUser[] = Array.isArray(data.raw_following)
    ? data.raw_following
    : [];
  const diff = computeFollowDiff(rawFollowers, rawFollowing);

  return NextResponse.json(
    {
      hasSession: true,
      snapshot: {
        synced_at: data.synced_at,
        followers_count: data.followers_count,
        following_count: data.following_count,
        not_following_back: diff.notFollowingBack,
        you_dont_follow_back: diff.youDontFollowBack,
        mutuals: diff.mutuals,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
