import { NextResponse } from "next/server";

/**
 * Sin inicio de sesión: el panel, la configuración y la exportación quedan abiertos (versión de demostración).
 * Para producción se recomienda el inicio de sesión corporativo (Entra ID) — ver README.
 */
export function middleware() {
  return NextResponse.next();
}

export const config = { matcher: [] };
