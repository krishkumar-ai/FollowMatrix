import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  attachAdminCookie,
  clearAdminCookie,
  getClientIpHash,
  isValidAdminSecret,
  verifyAdminCookie,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const configured = Boolean(process.env.ADMIN_SECRET?.trim());
  const authenticated = configured && verifyAdminCookie(req);
  return NextResponse.json(
    { configured, authenticated },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json(
      { error: "ADMIN_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  const rl = checkRateLimit(`admin_login:${getClientIpHash(req)}`, 10, 300_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Retry in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const secret = typeof body?.secret === "string" ? body.secret.trim() : "";

  if (!isValidAdminSecret(secret)) {
    return NextResponse.json({ error: "Invalid admin passphrase." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  return attachAdminCookie(res);
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  return clearAdminCookie(res);
}
