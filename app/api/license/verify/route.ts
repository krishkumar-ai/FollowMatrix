import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { isValidProKey } from "@/lib/followStats";
import { attachUserCookie, getUserIdFromCookie } from "@/lib/userSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { deriveExtensionUserId, getClientIpHash } from "@/lib/security";
import { recordUserActivity } from "@/lib/telemetryServer";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`lic:${getClientIpHash(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many attempts. Retry in ${rl.retryAfterSec}s.` },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  const body = await req.json().catch(() => ({}));
  const demo = Boolean(body?.demo);
  const rawKey = typeof body?.key === "string" ? body.key.trim().toUpperCase() : "";
  const keyToCheck = demo ? "FM-PRO-2026" : rawKey;

  if (!keyToCheck) {
    return NextResponse.json(
      { ok: false, error: "License key is required." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const source = body?.source === "extension" ? "extension" : "web";
  const igUserId =
    typeof body?.igUserId === "string" && body.igUserId.trim()
      ? body.igUserId.trim().slice(0, 64)
      : null;
  const igUsername =
    typeof body?.igUsername === "string"
      ? body.igUsername.trim().replace(/^@/, "").slice(0, 64)
      : null;

  let userId = getUserIdFromCookie(req);
  let attachWebCookie = false;
  if (!userId) {
    if (source === "extension" && igUserId) {
      userId = deriveExtensionUserId(igUserId);
    } else {
      userId = randomUUID();
      if (source === "web") attachWebCookie = true;
    }
  }

  // Check Supabase pro_licenses table first
  let planTier = "demo";
  const { data: licenseRow, error: licErr } = await supabaseServer
    .from("pro_licenses")
    .select("key_code, plan_tier, max_uses, used_count, active, expires_at")
    .eq("key_code", keyToCheck)
    .maybeSingle();

  if (!licErr && licenseRow) {
    if (!licenseRow.active) {
      return NextResponse.json(
        { ok: false, error: "This license key has been deactivated." },
        { status: 403, headers: CORS_HEADERS }
      );
    }
    if (
      licenseRow.expires_at &&
      new Date(licenseRow.expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json(
        { ok: false, error: "This license key has expired." },
        { status: 403, headers: CORS_HEADERS }
      );
    }
    if (licenseRow.used_count >= licenseRow.max_uses) {
      return NextResponse.json(
        { ok: false, error: "This license key has reached its activation limit." },
        { status: 403, headers: CORS_HEADERS }
      );
    }

    planTier = licenseRow.plan_tier || "pro";
    await supabaseServer
      .from("pro_licenses")
      .update({ used_count: (licenseRow.used_count || 0) + 1 })
      .eq("key_code", licenseRow.key_code);
  } else {
    // Fallback if schema hasn't seeded custom keys or key isn't in pro_licenses
    if (!isValidProKey(keyToCheck)) {
      return NextResponse.json(
        { ok: false, error: "Invalid Pro license key. Try demo key: FM-PRO-2026" },
        { status: 401, headers: CORS_HEADERS }
      );
    }
  }

  await recordUserActivity({
    userId,
    igUsername,
    igUserId,
    eventType: "pro_activated",
    source,
    plan: "pro",
    proKeyUsed: keyToCheck,
    details: { planTier, demo, keyCode: keyToCheck },
    req,
  });

  const res = NextResponse.json(
    { ok: true, plan: "pro", planTier, keyCode: keyToCheck },
    { headers: CORS_HEADERS }
  );
  return attachWebCookie ? attachUserCookie(res, userId) : res;
}
