import { NextResponse } from "next/server";
import { COOKIE_ADMIN, COOKIE_ADMIN_UI } from "@/lib/admin";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_ADMIN, "", { path: "/", maxAge: 0 });
  res.cookies.set(COOKIE_ADMIN_UI, "", { path: "/", maxAge: 0 });
  return res;
}
