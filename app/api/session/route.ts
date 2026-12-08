import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { attachUserCookie } from "@/lib/userSession";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token.trim() : "";

  if (!token) {
    return NextResponse.json({ error: "Sync token is required." }, { status: 400 });
  }

  const { data: tokenRow, error } = await supabaseServer
    .from("sync_tokens")
    .select("user_id")
    .eq("token", token)
    .maybeSingle();

  if (error || !tokenRow) {
    return NextResponse.json({ error: "Invalid sync token." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  return attachUserCookie(res, tokenRow.user_id);
}
