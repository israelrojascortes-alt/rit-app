import { NextResponse } from "next/server";
import { COOKIE_ADMIN, COOKIE_ADMIN_UI, DURACION_SESION, credencialesValidas, selloAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { usuario?: unknown; clave?: unknown } | null;
  const usuario = typeof b?.usuario === "string" ? b.usuario : "";
  const clave = typeof b?.clave === "string" ? b.clave : "";
  const sello = await selloAdmin();
  if (!sello) return NextResponse.json({ error: "El acceso de administrador no está configurado en el servidor." }, { status: 503 });
  if (!credencialesValidas(usuario, clave)) {
    await new Promise((r) => setTimeout(r, 800)); // frena intentos repetidos
    return NextResponse.json({ error: "Usuario o clave incorrectos." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  const base = { path: "/", maxAge: DURACION_SESION, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
  res.cookies.set(COOKIE_ADMIN, sello, { ...base, httpOnly: true });
  res.cookies.set(COOKIE_ADMIN_UI, "1", base);
  return res;
}
