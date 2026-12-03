import { NextResponse, type NextRequest } from "next/server";

/**
 * Solo el administrador (PANEL_USER / PANEL_PASS) puede cambiar las listas de configuración.
 * El resto de la app (llenar RIT, panel, proyección) es abierto durante el piloto.
 */
export function middleware(req: NextRequest) {
  // Leer las listas es abierto (las usa el formulario); agregar, quitar e importar requieren clave.
  if (req.nextUrl.pathname === "/api/catalogo" && req.method === "GET") return NextResponse.next();
  const user = process.env.PANEL_USER, pass = process.env.PANEL_PASS;
  if (!user || !pass) return new NextResponse("Configuración de administrador no disponible", { status: 503 });
  const h = req.headers.get("authorization");
  if (h?.startsWith("Basic ")) {
    const [u, ...resto] = atob(h.slice(6)).split(":");
    if (u === user && resto.join(":") === pass) return NextResponse.next();
  }
  return new NextResponse("Acceso solo para el administrador", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Administrador RIT", charset="UTF-8"' } });
}

export const config = { matcher: ["/configuracion/:path*", "/api/catalogo/:path*"] };
