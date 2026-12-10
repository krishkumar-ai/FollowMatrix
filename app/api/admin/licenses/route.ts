import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { supabaseServer } from "@/lib/supabaseServer";
import { verifyAdminCookie } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyAdminCookie(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  if (action === "toggle") {
    const keyCode = String(body?.keyCode || "").trim().toUpperCase();
    const active = Boolean(body?.active);
    const { error } = await supabaseServer
      .from("pro_licenses")
      .update({ active })
      .eq("key_code", keyCode);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const customCode =
    typeof body?.keyCode === "string" && body.keyCode.trim()
      ? body.keyCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "")
      : `FM-PRO-${nanoid(6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;

  const planTier = ["1w", "1m", "3m", "6m", "lifetime", "demo"].includes(body?.planTier)
    ? body.planTier
    : "1m";
  const maxUses = Math.min(Math.max(Number(body?.maxUses) || 1, 1), 999999);
  const expiresDays = Number(body?.expiresDays) || 0;
  const expiresAt =
    expiresDays > 0
      ? new Date(Date.now() + expiresDays * 24 * 60 * 60 * 1000).toISOString()
      : null;
  const notes = typeof body?.notes === "string" ? body.notes.slice(0, 140) : "";

  const { data, error } = await supabaseServer
    .from("pro_licenses")
    .insert({
      key_code: customCode,
      plan_tier: planTier,
      max_uses: maxUses,
      active: true,
      expires_at: expiresAt,
      notes,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, license: data });
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminCookie(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const userId = String(body?.userId || "").trim();
  const plan = body?.plan === "pro" ? "pro" : "free";

  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const { error } = await supabaseServer
    .from("app_users")
    .update({ plan })
    .eq("id", userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, userId, plan });
}
