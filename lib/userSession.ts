import { NextRequest, NextResponse } from "next/server";

export const USER_COOKIE_NAME = "fm_uid";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getUserIdFromCookie(req: NextRequest): string | null {
  const raw = req.cookies.get(USER_COOKIE_NAME)?.value?.trim();
  if (!raw || !UUID_RE.test(raw)) return null;
  return raw;
}

export function attachUserCookie(res: NextResponse, userId: string): NextResponse {
  res.cookies.set({
    name: USER_COOKIE_NAME,
    value: userId,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
