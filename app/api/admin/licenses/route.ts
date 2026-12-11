import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { supabaseServer } from "@/lib/supabaseServer";
import { verifyAdminCookie } from "@/lib/security";
import { clearDemoAuditData, readLocalAuditDb, writeLocalAuditDb } from "@/lib/localAuditStore";

export async function POST(req: NextRequest) {
  if (!verifyAdminCookie(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  if (action === "clear_demo") {
    clearDemoAuditData();
    await supabaseServer
      .from("app_users")
      .delete()
      .eq("ig_username", "krish_personal")
      .then(() => {}, () => {});
    await supabaseServer
      .from("activity_logs")
      .delete()
      .or("event_type.eq.demo_scan,ig_username.eq.krish_personal")
      .then(() => {}, () => {});
    return NextResponse.json({ ok: true });
  }

  const db = readLocalAuditDb();

  if (action === "toggle") {
    const keyCode = String(body?.keyCode || "").trim().toUpperCase();
    const active = Boolean(body?.active);
    if (db.licenses[keyCode]) {
      db.licenses[keyCode].active = active;
      writeLocalAuditDb(db);
    }
    await supabaseServer
      .from("pro_licenses")
      .update({ active })
      .eq("key_code", keyCode)
      .then(() => {}, () => {});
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

  const newLic = {
    key_code: customCode,
    plan_tier: planTier,
    max_uses: maxUses,
    used_count: 0,
    active: true,
    expires_at: expiresAt,
    notes,
    created_at: new Date().toISOString(),
  };

  db.licenses[customCode] = newLic;
  writeLocalAuditDb(db);

  await supabaseServer
    .from("pro_licenses")
    .insert({
      key_code: customCode,
      plan_tier: planTier,
      max_uses: maxUses,
      active: true,
      expires_at: expiresAt,
      notes,
    })
    .then(() => {}, () => {});

  return NextResponse.json({ ok: true, license: newLic });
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

  const db = readLocalAuditDb();
  if (db.users[userId]) {
    db.users[userId].plan = plan;
    writeLocalAuditDb(db);
  }

  await supabaseServer
    .from("app_users")
    .update({ plan })
    .eq("id", userId)
    .then(() => {}, () => {});

  return NextResponse.json({ ok: true, userId, plan });
}
