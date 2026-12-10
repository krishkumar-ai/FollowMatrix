import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { randomUUID } from "crypto";
import { supabaseServer } from "@/lib/supabaseServer";
import { attachUserCookie, getUserIdFromCookie } from "@/lib/userSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIpHash, sha256Hex } from "@/lib/security";
import { recordUserActivity } from "@/lib/telemetryServer";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`gen_tok:${getClientIpHash(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const userId = getUserIdFromCookie(req) || randomUUID();
  const token = nanoid(32);
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString();

  let { error } = await supabaseServer.from("sync_tokens").insert({
    token,
    token_hash: tokenHash,
    user_id: userId,
    expires_at: expiresAt,
    revoked: false,
  });

  if (error && /column .* does not exist|schema cache/i.test(error.message || "")) {
    ({ error } = await supabaseServer.from("sync_tokens").insert({
      token,
      user_id: userId,
    }));
  }

  if (error) {
    console.error("SUPABASE INSERT ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create token" },
      { status: 500 }
    );
  }

  await recordUserActivity({
    userId,
    eventType: "token_generated",
    source: "web",
    details: { expiresAt },
    req,
  });

  const res = NextResponse.json({ token, expiresAt });
  return attachUserCookie(res, userId);
}
