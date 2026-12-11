import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasSupabaseUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const hasAdminSecret = Boolean(process.env.ADMIN_SECRET?.trim());

  let dbConnected = false;
  let dbError: string | null = null;

  if (hasSupabaseUrl && hasServiceKey) {
    try {
      const { error } = await supabaseServer
        .from("pro_licenses")
        .select("key_code", { count: "exact", head: true });
      if (!error) {
        dbConnected = true;
      } else {
        dbError = error.message;
      }
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database check failed";
    }
  }

  const ok = hasSupabaseUrl && hasServiceKey && hasAdminSecret && dbConnected;

  return NextResponse.json(
    {
      ok,
      status: ok ? "healthy" : "degraded",
      env: {
        supabaseUrl: hasSupabaseUrl,
        supabaseServiceKey: hasServiceKey,
        adminSecret: hasAdminSecret,
      },
      database: {
        connected: dbConnected,
        error: dbError,
      },
      timestamp: new Date().toISOString(),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
