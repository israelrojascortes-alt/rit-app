import "server-only";
import { db } from "./db";

/** Códigos de 6 caracteres sin letras ni números que se confundan (0/O, 1/I/L). */
export const CODIGO_RE = /^[A-HJ-KMNP-Z2-9]{6}$/;
export const MAX_BYTES = 200_000;

export const DUENO_RE = /^[a-z0-9]{8,40}$/;
/** Si el celular dueño deja de enviar cambios por este tiempo, la pantalla queda libre para otro. */
const LIBERAR_TRAS = "20 minutes";

export type Vivo = { datos: unknown; foco: string; version: number; actualizado: string; libre: boolean };

/**
 * Guarda el borrador solo si la pantalla está libre o ya es de este celular (un celular por pantalla).
 * Devuelve la nueva versión, o null si la pantalla está tomada por otro celular.
 */
export async function guardarVivo(codigo: string, datos: unknown, foco: string, dueno: string): Promise<number | null> {
  const q = (await db()).query;
  const rows = await q<{ version: number }>(
    `INSERT INTO rit_vivo (codigo, datos, foco, dueno) VALUES ($1, $2::jsonb, $3, $4)
     ON CONFLICT (codigo) DO UPDATE SET datos = EXCLUDED.datos, foco = EXCLUDED.foco, dueno = EXCLUDED.dueno, version = rit_vivo.version + 1, actualizado = now()
       WHERE rit_vivo.dueno = EXCLUDED.dueno OR rit_vivo.dueno = '' OR rit_vivo.actualizado < now() - interval '${LIBERAR_TRAS}'
     RETURNING version`,
    [codigo, JSON.stringify(datos), foco.slice(0, 2000), dueno],
  );
  // Limpieza: las proyecciones sin cambios por más de 2 días se eliminan.
  if (Math.random() < 0.05) await q(`DELETE FROM rit_vivo WHERE actualizado < now() - interval '2 days'`);
  return rows[0]?.version ?? null;
}

/** El celular dueño suelta la pantalla (al enviar la RIT o detener la proyección); la cartilla sigue visible. */
export async function liberarVivo(codigo: string, dueno: string): Promise<void> {
  await (await db()).query(`UPDATE rit_vivo SET dueno = '', foco = '', version = version + 1 WHERE codigo = $1 AND dueno = $2`, [codigo, dueno]);
}

export async function leerVivo(codigo: string): Promise<Vivo | null> {
  const rows = await (await db()).query<{ datos: unknown; foco: string; version: number; actualizado: Date | string; libre: boolean }>(
    `SELECT datos, foco, version, actualizado, (dueno = '' OR actualizado < now() - interval '${LIBERAR_TRAS}') AS libre FROM rit_vivo WHERE codigo = $1`,
    [codigo],
  );
  const r = rows[0];
  if (!r) return null;
  const datos = typeof r.datos === "string" ? JSON.parse(r.datos) : r.datos;
  return { datos, foco: r.foco, version: r.version, actualizado: new Date(r.actualizado).toISOString(), libre: Boolean(r.libre) };
}
