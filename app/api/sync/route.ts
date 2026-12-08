import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { computeFollowDiff, IgUser } from "@/lib/followStats";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: { ...CORS_HEADERS, ...(init?.headers || {}) },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace("Bearer ", "").trim();

  if (!token) {
    return jsonResponse({ error: "Missing sync token" }, { status: 401 });
  }

  const { data: tokenRow, error: tokenErr } = await supabaseServer
    .from("sync_tokens")
    .select("user_id")
    .eq("token", token)
    .single();

  if (tokenErr || !tokenRow) {
    return jsonResponse({ error: "Invalid sync token" }, { status: 401 });
  }

  const userId = tokenRow.user_id;
  const body = await req.json();
  const followers: IgUser[] = Array.isArray(body.followers) ? body.followers : [];
  const following: IgUser[] = Array.isArray(body.following) ? body.following : [];
  const syncedAt: string = body.syncedAt || new Date().toISOString();

  const { notFollowingBack, youDontFollowBack } = computeFollowDiff(followers, following);

  const { error: insertErr } = await supabaseServer.from("snapshots").insert({
    user_id: userId,
    synced_at: syncedAt,
    followers_count: followers.length,
    following_count: following.length,
    not_following_back: notFollowingBack.map((u) => u.username),
    raw_followers: followers,
    raw_following: following,
  });

  if (insertErr) {
    return jsonResponse({ error: "Failed to store snapshot" }, { status: 500 });
  }

  await supabaseServer
    .from("sync_tokens")
    .update({ last_used_at: new Date().toISOString() })
    .eq("token", token);

  return jsonResponse({
    ok: true,
    notFollowingBackCount: notFollowingBack.length,
    youDontFollowBackCount: youDontFollowBack.length,
    notFollowingBack: notFollowingBack.map((u) => u.username),
  });
}
