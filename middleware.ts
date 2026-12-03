import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ADMIN, esSelloValido } from "@/lib/admin";

/**
 * Solo el administrador (sesión iniciada en /admin) puede cambiar las listas y los ajustes.
 * Llenar RIT, ver el panel y proyectar siguen abiertos durante el piloto.
 */
export async function middleware(req: NextRequest) {
  const ruta = req.nextUrl.pathname;
  // Leer las listas es abierto (las usa el formulario); iniciar y cerrar sesión también.
  if (ruta === "/api/catalogo" && req.method === "GET") return NextResponse.next();
  if (ruta === "/api/admin/login" || ruta === "/api/admin/salir") return NextResponse.next();
  if (await esSelloValido(req.cookies.get(COOKIE_ADMIN)?.value)) return NextResponse.next();
  if (ruta.startsWith("/api/")) return NextResponse.json({ error: "Solo para el administrador" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/admin";
  url.search = `?volver=${encodeURIComponent(ruta)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/configuracion/:path*", "/api/catalogo/:path*", "/api/admin/:path*"] };
