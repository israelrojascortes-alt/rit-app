/**
 * Fechas y horas en hora de Chile.
 * El servidor corre en UTC, así que toda hora que se muestre o se compare con «hoy»
 * tiene que pasar por aquí: si no, entre las 21:00 y la medianoche el día cambia antes de tiempo.
 */
export const TZ = "America/Santiago";

const cache = new Map<string, Intl.DateTimeFormat>();
const fmt = (clave: string, opciones: Intl.DateTimeFormatOptions) => {
  let f = cache.get(clave);
  if (!f) { f = new Intl.DateTimeFormat(clave.startsWith("iso") ? "en-CA" : "es-CL", { timeZone: TZ, ...opciones }); cache.set(clave, f); }
  return f;
};

const aFecha = (v: string | number | Date) => (v instanceof Date ? v : new Date(v));

/** Hora de Chile en formato 24 h: «09:42». */
export function horaCL(v: string | number | Date | null | undefined): string {
  if (!v) return "";
  const d = aFecha(v);
  if (Number.isNaN(d.getTime())) return "";
  return fmt("hora", { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

/** Fecha y hora de Chile: «15-12-2026 09:42». */
export function fechaHoraCL(v: string | number | Date | null | undefined): string {
  if (!v) return "";
  const d = aFecha(v);
  if (Number.isNaN(d.getTime())) return "";
  const f = fmt("fecha", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  return `${f.replace(/\//g, "-")} ${horaCL(d)}`;
}

/** Día de Chile en ISO (AAAA-MM-DD); `offset` en días desde hoy. */
export function diaCL(offset = 0): string {
  return fmt("iso", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + offset * 86400000));
}

/** Fecha de Chile en ISO (AAAA-MM-DD) para una marca de tiempo. */
export function fechaISOCL(v: string | number | Date | null | undefined): string {
  if (!v) return "";
  const d = aFecha(v);
  if (Number.isNaN(d.getTime())) return "";
  return fmt("iso", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Hora del día (0–23) en Chile, para agrupar. */
export function horaNumCL(v: string | number | Date | null | undefined): number | null {
  const h = horaCL(v);
  return h ? Number(h.slice(0, 2)) : null;
}
