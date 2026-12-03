import "server-only";
import { db } from "./db";

export async function leerAjuste(clave: string): Promise<string | null> {
  const rows = await (await db()).query<{ valor: string }>("SELECT valor FROM ajustes WHERE clave = $1", [clave]);
  return rows[0]?.valor ?? null;
}

export async function guardarAjuste(clave: string, valor: string): Promise<void> {
  await (await db()).query("INSERT INTO ajustes (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor", [clave, valor]);
}

/** ¿Se muestra el panel de demostración a todos? Lo activa el administrador. */
export const panelDemoActivo = async () => (await leerAjuste("panel_demo").catch(() => null)) === "1";
