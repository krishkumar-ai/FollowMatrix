import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { randomUUID } from "crypto";
import { supabaseServer } from "@/lib/supabaseServer";
import { attachUserCookie, getUserIdFromCookie } from "@/lib/userSession";

export async function POST(req: NextRequest) {
  const userId = getUserIdFromCookie(req) || randomUUID();
  const token = nanoid(32);

  const { error } = await supabaseServer.from("sync_tokens").insert({
    token,
    user_id: userId,
  });

  if (error) {
    console.error("SUPABASE INSERT ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create token" },
      { status: 500 }
    );
  }

  const res = NextResponse.json({ token });
  return attachUserCookie(res, userId);
}
