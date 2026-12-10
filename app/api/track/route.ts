import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachUserCookie, getUserIdFromCookie } from "@/lib/userSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { deriveExtensionUserId, getClientIpHash, isUuid } from "@/lib/security";
import { ActivityEventType, recordUserActivity } from "@/lib/telemetryServer";

const ALLOWED_EVENTS = new Set<ActivityEventType>([
  "sync_completed",
  "sync_failed",
  "demo_scan",
  "pdf_downloaded",
  "pro_activated",
  "plan_switched",
]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`track:${getClientIpHash(req)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  const body = await req.json().catch(() => null);
  const eventType = body?.eventType as ActivityEventType;
  if (!eventType || !ALLOWED_EVENTS.has(eventType)) {
    return NextResponse.json(
      { error: "Invalid eventType" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const source = body?.source === "extension" ? "extension" : "web";
  const igUserId =
    typeof body?.igUserId === "string" && body.igUserId.trim()
      ? body.igUserId.trim().slice(0, 64)
      : null;

  let finalUserId = getUserIdFromCookie(req) || "";
  let shouldAttachCookie = false;

  if (!finalUserId) {
    const rawClientId =
      typeof body?.clientId === "string" ? body.clientId.trim() : "";
    if (source === "extension" && igUserId) {
      finalUserId = deriveExtensionUserId(igUserId);
    } else if (isUuid(rawClientId)) {
      finalUserId = rawClientId;
    } else {
      finalUserId = randomUUID();
      if (source === "web") shouldAttachCookie = true;
    }
  }

  const igUsername =
    typeof body?.igUsername === "string"
      ? body.igUsername.trim().replace(/^@/, "").slice(0, 64)
      : null;

  const plan =
    body?.plan === "pro" ? "pro" : body?.plan === "free" ? "free" : undefined;

  const details =
    body?.details && typeof body.details === "object" && !Array.isArray(body.details)
      ? body.details
      : {};

  await recordUserActivity({
    userId: finalUserId,
    igUsername,
    igUserId,
    eventType,
    source,
    details,
    followersCount:
      typeof body?.followersCount === "number" ? body.followersCount : undefined,
    followingCount:
      typeof body?.followingCount === "number" ? body.followingCount : undefined,
    plan,
    proKeyUsed:
      typeof body?.proKeyUsed === "string" ? body.proKeyUsed.slice(0, 48) : undefined,
    req,
  });

  const res = NextResponse.json(
    { ok: true, userId: finalUserId },
    { headers: CORS_HEADERS }
  );
  return shouldAttachCookie ? attachUserCookie(res, finalUserId) : res;
}
