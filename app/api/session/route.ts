import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { attachUserCookie } from "@/lib/userSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIpHash, sha256Hex } from "@/lib/security";
import { recordUserActivity } from "@/lib/telemetryServer";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`session:${getClientIpHash(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Retry in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token.trim() : "";

  if (!token || token.length < 8) {
    return NextResponse.json({ error: "Sync token is required." }, { status: 400 });
  }

  const tokenHash = sha256Hex(token);
  let { data: tokenRow, error } = await supabaseServer
    .from("sync_tokens")
    .select("user_id, revoked, expires_at")
    .or(`token_hash.eq.${tokenHash},token.eq.${token}`)
    .maybeSingle();

  if (error && /column .* does not exist|schema cache/i.test(error.message || "")) {
    const legacyRes = await supabaseServer
      .from("sync_tokens")
      .select("user_id")
      .eq("token", token)
      .maybeSingle();
    tokenRow = legacyRes.data ? { ...legacyRes.data, revoked: false, expires_at: null } : null;
    error = legacyRes.error;
  }

  if (error || !tokenRow) {
    return NextResponse.json({ error: "Invalid sync token." }, { status: 401 });
  }
  if (tokenRow.revoked) {
    return NextResponse.json({ error: "This sync token has been revoked." }, { status: 401 });
  }
  if (tokenRow.expires_at && new Date(tokenRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This sync token has expired." }, { status: 401 });
  }

  await recordUserActivity({
    userId: tokenRow.user_id,
    eventType: "session_restored",
    source: "web",
    req,
  });

  const res = NextResponse.json({ ok: true });
  return attachUserCookie(res, tokenRow.user_id);
}
