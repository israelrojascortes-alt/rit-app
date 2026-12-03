import "server-only";
import { db } from "./db";
import { eliminarRit } from "./rit-repo";

export type EstadoSolicitud = "pendiente" | "aprobada" | "rechazada";

export type Solicitud = {
  id: number;
  ritId: number;
  solicitante: string;
  motivo: string;
  estado: EstadoSolicitud;
  creadoEn: string;
  resueltoEn: string | null;
  /** Datos de la RIT, para que el administrador decida sin abrirla. */
  fecha: string;
  area: string;
  supervisor: string;
  eecc: string;
  eliminada: boolean;
};

const iso = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : d ? String(d).slice(0, 10) : null);
const fila = (r: Record<string, unknown>): Solicitud => ({
  id: Number(r.id),
  ritId: Number(r.rit_id),
  solicitante: String(r.solicitante),
  motivo: String(r.motivo),
  estado: String(r.estado) as EstadoSolicitud,
  creadoEn: new Date(r.creado_en as string).toISOString(),
  resueltoEn: r.resuelto_en ? new Date(r.resuelto_en as string).toISOString() : null,
  fecha: iso(r.fecha) ?? "",
  area: String(r.area ?? ""),
  supervisor: String(r.supervisor ?? ""),
  eecc: String(r.eecc ?? ""),
  eliminada: r.eliminada === true,
});

const SELECT = `SELECT s.*, r.fecha, r.area, r.supervisor, r.eecc, r.eliminada
                  FROM solicitud_baja s JOIN rit r ON r.id = s.rit_id`;

/** Solicitud pendiente de una RIT, si existe (para no pedir dos veces lo mismo). */
export async function solicitudPendiente(ritId: number): Promise<Solicitud | null> {
  const rows = await (await db()).query(`${SELECT} WHERE s.rit_id = $1 AND s.estado = 'pendiente'`, [ritId]);
  return rows[0] ? fila(rows[0]) : null;
}

/**
 * Registra la solicitud de eliminación de una RIT. No elimina nada: la RIT sigue en el panel
 * hasta que el administrador aprueba.
 */
export async function crearSolicitud(ritId: number, solicitante: string, motivo: string): Promise<{ ok: boolean; error?: string; yaPendiente?: Solicitud }> {
  const d = await db();
  const [rit] = await d.query(`SELECT id, eliminada FROM rit WHERE id = $1`, [ritId]);
  if (!rit) return { ok: false, error: "Esa RIT no existe." };
  if (rit.eliminada === true) return { ok: false, error: "Esa RIT ya fue eliminada." };
  const pendiente = await solicitudPendiente(ritId);
  if (pendiente) return { ok: false, yaPendiente: pendiente, error: "Esta RIT ya tiene una solicitud esperando aprobación." };
  try {
    await d.query(`INSERT INTO solicitud_baja (rit_id, solicitante, motivo) VALUES ($1, $2, $3)`, [
      ritId,
      solicitante.trim().slice(0, 120),
      motivo.trim().slice(0, 500),
    ]);
  } catch {
    // Carrera con otra solicitud simultánea: el índice único deja solo una pendiente.
    const otra = await solicitudPendiente(ritId);
    if (otra) return { ok: false, yaPendiente: otra, error: "Esta RIT ya tiene una solicitud esperando aprobación." };
    return { ok: false, error: "No se pudo registrar la solicitud." };
  }
  return { ok: true };
}

/** Pendientes primero, después las últimas resueltas. */
export async function listarSolicitudes(limit = 40): Promise<Solicitud[]> {
  const rows = await (await db()).query(
    `${SELECT} ORDER BY (s.estado = 'pendiente') DESC, s.creado_en DESC LIMIT ${Number(limit)}`,
  );
  return rows.map(fila);
}

export async function contarPendientes(): Promise<number> {
  const [r] = await (await db()).query(`SELECT COUNT(*)::int AS n FROM solicitud_baja WHERE estado = 'pendiente'`);
  return Number(r?.n ?? 0);
}

/** Aprueba (elimina la RIT) o rechaza una solicitud pendiente. */
export async function resolverSolicitud(id: number, aprobar: boolean): Promise<{ ok: boolean; error?: string; ritId?: number }> {
  const d = await db();
  const rows = await d.query(
    `UPDATE solicitud_baja SET estado = $2, resuelto_en = now() WHERE id = $1 AND estado = 'pendiente'
     RETURNING rit_id, solicitante, motivo`,
    [id, aprobar ? "aprobada" : "rechazada"],
  );
  const s = rows[0];
  if (!s) return { ok: false, error: "La solicitud ya fue resuelta." };
  const ritId = Number(s.rit_id);
  if (aprobar) await eliminarRit(ritId, `Solicitado por ${String(s.solicitante)}: ${String(s.motivo)}`);
  return { ok: true, ritId };
}
