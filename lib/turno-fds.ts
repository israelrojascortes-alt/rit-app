import "server-only";
import { db } from "./db";
import { normalizaGerencia } from "./gerencias";
import { diaCL } from "./fechas";
import type { Filtros } from "./rit-repo";

/**
 * Consolidado del «Turno SSO Fin de Semana» que pide el corporativo (bloque 4 de la pestaña DRT).
 *
 * El turno parte el viernes y termina el domingo; si hay feriado puede partir el jueves o terminar
 * el lunes. Por eso la planilla corporativa siempre trae cinco columnas (jueves a lunes) y marca
 * «no aplica» las que quedan fuera. Aquí se arma igual: el viernes se deduce del filtro de fechas
 * del panel y las cinco ranuras salen de ese viernes.
 */

/** Nombre del proceso como lo pide el corporativo, por gerencia. */
const PROCESO_DE: Record<string, string> = {
  "Gerencia de Mina": "MINA",
  "Gerencia Mantenimiento Mina": "MANTENIMIENTO MINA",
  "Gerencia de Recursos Mineros y Desarrollo": "GRMD",
  "Gerencia de Planta": "PLANTA",
  "Gerencia Mantenimiento Planta": "MANTENIMIENTO PLANTA",
  "Gerencia de Servicios y Suministros": "SERVICIO Y SUMINISTRO",
  "Gerencia de Administración": "ADMINISTRACIÓN",
  "Gerencia de Seguridad y Salud Ocupacional": "GSSO",
  "Gerencia de Proyectos": "PROYECTO",
  "Gerencia de Proyecto Lixiviación Clorurada": "PROYECTO",
  "Gerencia General": "GENERAL",
};

/** Orden en que el corporativo lista los procesos. */
const ORDEN = [
  "MINA", "MANTENIMIENTO MINA", "GRMD", "PLANTA", "MANTENIMIENTO PLANTA",
  "SERVICIO Y SUMINISTRO", "ADMINISTRACIÓN", "GSSO", "PROYECTO", "GENERAL",
];

export function procesoDe(gerencia: string): string {
  const canon = normalizaGerencia(gerencia);
  return PROCESO_DE[canon] ?? canon.replace(/^Gerencia\s+(de\s+)?/i, "").toUpperCase();
}

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const aDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const aISO = (d: Date) => d.toISOString().slice(0, 10);
const masDias = (iso: string, n: number) => aISO(new Date(aDate(iso).getTime() + n * 86400000));
const dow = (iso: string) => aDate(iso).getUTCDay(); // 0 domingo … 6 sábado
const ddmm = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}`;

/** Viernes que ancla el turno, deducido del rango filtrado. */
export function viernesAncla(desde?: string, hasta?: string): string {
  if (desde) {
    // Si el rango contiene un viernes, ese manda; si no, el viernes anterior al inicio del rango.
    const fin = hasta ?? diaCL();
    for (let d = desde; d <= fin; d = masDias(d, 1)) if (dow(d) === 5) return d;
    let d = desde;
    while (dow(d) !== 5) d = masDias(d, -1);
    return d;
  }
  // Sin filtro de fechas: el viernes de la semana en curso. El lunes es la excepción,
  // porque ese día todavía se está cerrando el fin de semana que recién pasó.
  const hoy = hasta ?? diaCL();
  const w = dow(hoy);
  return w === 1 ? masDias(hoy, -3) : masDias(hoy, 5 - (w === 0 ? 7 : w));
}

export type DiaTurno = { fecha: string; etiqueta: string; aplica: boolean };
export type FilaTurno = {
  n: number;
  tipo: "Codelco" | "EECC";
  proceso: string;
  empresa: string;
  contrato: string;
  dias: { rits: number; personas: number }[];
};
export type TurnoFDS = {
  codigo: string;
  viernes: string;
  primerDia: string;
  ultimoDia: string;
  dias: DiaTurno[];
  filas: FilaTurno[];
  totales: { rits: number; personas: number }[];
};

type Celda = { gerencia: string; tipo: string; empresa: string; contrato: string; fecha: string; rits: number; personas: number };

export async function turnoFDS(f: Filtros): Promise<TurnoFDS> {
  const viernes = viernesAncla(f.desde, f.hasta);
  const jueves = masDias(viernes, -1);
  const lunes = masDias(viernes, 3);

  const dias: DiaTurno[] = [0, 1, 2, 3, 4].map((i) => {
    const fecha = masDias(jueves, i);
    // Dentro del turno: lo que el filtro incluye; sin filtro, el viernes a domingo de siempre.
    const dentro = (f.desde ? fecha >= f.desde : fecha >= viernes) && (f.hasta ? fecha <= f.hasta : fecha <= masDias(viernes, 2));
    return { fecha, etiqueta: `${DIAS[dow(fecha)]} ${ddmm(fecha)}${dentro ? "" : " · no aplica"}`, aplica: dentro };
  });

  const d = await db();
  const ES_CODELCO = `(r.eecc = '' OR UPPER(r.eecc) LIKE 'CODELCO%')`;
  const cond = ["r.demo = $1", "NOT r.eliminada", "r.fecha >= $2", "r.fecha <= $3"];
  const params: unknown[] = [f.vista === "demo", jueves, lunes];
  if (f.gerencia) { params.push(f.gerencia); cond.push(`r.gerencia = $${params.length}`); }
  if (f.turno) { params.push(f.turno); cond.push(`r.turno = $${params.length}`); }
  if (f.eecc) { params.push(f.eecc); cond.push(`(CASE WHEN ${ES_CODELCO} THEN 'CODELCO' ELSE r.eecc END) = $${params.length}`); }

  // Una fila por gerencia + empresa + contrato + día. El personal propio va sin empresa ni contrato.
  const celdas = await d.query<Celda>(
    `SELECT r.gerencia,
            (CASE WHEN ${ES_CODELCO} THEN 'Codelco' ELSE 'EECC' END) AS tipo,
            (CASE WHEN ${ES_CODELCO} THEN '' ELSE r.eecc END) AS empresa,
            (CASE WHEN ${ES_CODELCO} THEN '' ELSE COALESCE(NULLIF(TRIM(r.n_contrato), ''), '') END) AS contrato,
            to_char(r.fecha, 'YYYY-MM-DD') AS fecha,
            COUNT(*)::int AS rits, COALESCE(SUM(r.n_asistentes), 0)::int AS personas
       FROM rit r WHERE ${cond.join(" AND ")}
      GROUP BY 1, 2, 3, 4, 5`,
    params,
  );

  const vacio = () => dias.map(() => ({ rits: 0, personas: 0 }));
  const mapa = new Map<string, FilaTurno>();
  for (const c of celdas) {
    const proceso = procesoDe(c.gerencia);
    const tipo = c.tipo === "Codelco" ? "Codelco" : "EECC";
    const clave = tipo === "Codelco" ? `${proceso}|C` : `${proceso}|${c.empresa}|${c.contrato}`;
    let fila = mapa.get(clave);
    if (!fila) {
      fila = { n: 0, tipo, proceso, empresa: tipo === "Codelco" ? "NA" : c.empresa, contrato: tipo === "Codelco" ? "NA" : c.contrato, dias: vacio() };
      mapa.set(clave, fila);
    }
    const i = dias.findIndex((x) => x.fecha === c.fecha);
    if (i >= 0) { fila.dias[i].rits += Number(c.rits); fila.dias[i].personas += Number(c.personas); }
  }

  // El corporativo abre cada proceso con su fila de Codelco, aunque venga en cero.
  for (const fila of [...mapa.values()]) {
    const clave = `${fila.proceso}|C`;
    if (!mapa.has(clave)) mapa.set(clave, { n: 0, tipo: "Codelco", proceso: fila.proceso, empresa: "NA", contrato: "NA", dias: vacio() });
  }

  const pos = (p: string) => { const i = ORDEN.indexOf(p); return i < 0 ? ORDEN.length : i; };
  const filas = [...mapa.values()].sort((a, b) =>
    pos(a.proceso) - pos(b.proceso) ||
    a.proceso.localeCompare(b.proceso, "es") ||
    (a.tipo === b.tipo ? a.empresa.localeCompare(b.empresa, "es") : a.tipo === "Codelco" ? -1 : 1),
  );
  filas.forEach((x, i) => { x.n = i + 1; });

  const totales = dias.map((_, i) => ({
    rits: filas.reduce((s, x) => s + x.dias[i].rits, 0),
    personas: filas.reduce((s, x) => s + x.dias[i].personas, 0),
  }));

  const activos = dias.filter((x) => x.aplica);
  return {
    codigo: `TFDS-${viernes}`,
    viernes,
    primerDia: activos[0]?.fecha ?? viernes,
    ultimoDia: activos[activos.length - 1]?.fecha ?? masDias(viernes, 2),
    dias, filas, totales,
  };
}
