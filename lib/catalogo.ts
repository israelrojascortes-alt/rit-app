import "server-only";
import ExcelJS from "exceljs";
import { db } from "./db";
import { CONTRATOS_SEMILLA } from "./catalogo-semilla";
import { SUBCONTRATOS_SEMILLA } from "./catalogo-semilla-sub";
import { CODELCO } from "./catalogo-tipos";
import type { Catalogo, ItemCatalogo, TipoCatalogo } from "./catalogo-tipos";

type Q = (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export type NuevoItem = { tipo: TipoCatalogo; valor: string; gerencia?: string; superintendencia?: string; empresa?: string; servicio?: string };

const limpio = (s: unknown) => String(s ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
const clave = (i: NuevoItem) => (i.tipo === "superintendencia" ? `${limpio(i.gerencia)}|${limpio(i.valor)}` : limpio(i.valor)).toLowerCase();

/** Inserta o actualiza un ítem; además agrega la gerencia, superintendencia y empresa que mencione. */
async function guardar(q: Q, i: NuevoItem) {
  const it = { ...i, valor: limpio(i.valor), gerencia: limpio(i.gerencia), superintendencia: limpio(i.superintendencia), empresa: limpio(i.empresa), servicio: limpio(i.servicio) };
  if (!it.valor) return;
  await q(
    `INSERT INTO catalogo (tipo, clave, valor, gerencia, superintendencia, empresa, servicio) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (tipo, clave) DO UPDATE SET valor = EXCLUDED.valor, gerencia = EXCLUDED.gerencia, superintendencia = EXCLUDED.superintendencia, empresa = EXCLUDED.empresa, servicio = EXCLUDED.servicio`,
    [it.tipo, clave(it), it.valor, it.gerencia, it.superintendencia, it.empresa, it.servicio],
  );
  if (it.tipo !== "gerencia" && it.gerencia) await guardar(q, { tipo: "gerencia", valor: it.gerencia });
  if (it.tipo === "contrato") {
    if (it.superintendencia) await guardar(q, { tipo: "superintendencia", valor: it.superintendencia, gerencia: it.gerencia });
    if (it.empresa) await guardar(q, { tipo: "eecc", valor: it.empresa });
  }
}

const g = globalThis as unknown as { __ritCatalogo?: Promise<void> };

/** Cargas iniciales: cada una se aplica una sola vez por base de datos (se marca en catalogo_seed). */
const SEMILLAS: { id: number; items: () => NuevoItem[] }[] = [
  { id: 1, items: () => CONTRATOS_SEMILLA.map((c) => ({ tipo: "contrato", valor: c.c, empresa: c.e, gerencia: c.g, superintendencia: c.s, servicio: c.n })) },
  {
    id: 2,
    items: () => [
      { tipo: "eecc", valor: CODELCO },
      ...SUBCONTRATOS_SEMILLA.map((c): NuevoItem => ({ tipo: "contrato", valor: c.c, empresa: c.e, gerencia: c.g, superintendencia: c.s, servicio: c.n })),
    ],
  },
];

/** La primera vez carga los contratos acreditados de la planilla de dotaciones (una sola instancia lo hace). */
export function asegurarCatalogo(): Promise<void> {
  if (!g.__ritCatalogo)
    g.__ritCatalogo = (async () => {
      const d = await db();
      await d.query("CREATE TABLE IF NOT EXISTS catalogo_seed (id INTEGER PRIMARY KEY)");
      for (const sem of SEMILLAS) {
        await d.tx(async (q) => {
          const marca = await q("INSERT INTO catalogo_seed (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id", [sem.id]);
          if (marca.length === 0) return;
          for (const it of sem.items()) await guardar(q, it);
        });
      }
    })().catch((e) => {
      g.__ritCatalogo = undefined;
      throw e;
    });
  return g.__ritCatalogo;
}

export async function obtenerCatalogo(): Promise<Catalogo> {
  await asegurarCatalogo();
  const rows = await (await db()).query<ItemCatalogo & Record<string, unknown>>(
    `SELECT id, tipo, valor, gerencia, superintendencia, empresa, servicio FROM catalogo ORDER BY valor`,
  );
  const de = (t: TipoCatalogo) => rows.filter((r) => r.tipo === t).map((r) => ({ ...r, id: Number(r.id) }) as ItemCatalogo);
  return { gerencias: de("gerencia"), superintendencias: de("superintendencia"), eecc: de("eecc"), contratos: de("contrato") };
}

export async function agregarItem(i: NuevoItem) {
  await asegurarCatalogo();
  await (await db()).tx((q) => guardar(q, i));
}

export async function eliminarItem(id: number) {
  await (await db()).query("DELETE FROM catalogo WHERE id = $1", [id]);
}

/**
 * Importa una planilla con el formato de «Dotaciones acreditadas»:
 * - hoja de contratos (Gerencia, Dirección/Superintendencia, Razón Social, Contrato, Nombre del Servicio, Estado);
 * - hoja BDD, de la que solo se leen los subcontratos SC/SE (contrato madre, razón social, código); no se guardan datos de trabajadores.
 * Agrega o actualiza; no borra.
 */
export async function importarPlanilla(buf: ArrayBuffer): Promise<{ contratos: number; subcontratos: number; hoja: string }> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const norm = (s: unknown) => limpio(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  type Hoja = { ws: ExcelJS.Worksheet; h: number; col: (pred: (s: string) => boolean) => number };
  const hojas: Hoja[] = [];
  for (const ws of wb.worksheets)
    for (let h = 1; h <= Math.min(10, ws.rowCount); h++) {
      const cab = (ws.getRow(h).values as unknown[]).map(norm);
      const col = (pred: (s: string) => boolean) => cab.findIndex((s) => typeof s === "string" && pred(s));
      if (col((s) => s === "contrato") >= 0 && col((s) => s === "gerencia") >= 0) {
        hojas.push({ ws, h, col });
        break;
      }
    }
  const celda = (row: ExcelJS.Row) => {
    const v = row.values as unknown[];
    return (c: number) => (c >= 0 ? limpio((v[c] as { result?: unknown })?.result ?? v[c]) : "");
  };

  // 1) Contratos principales.
  const principales: NuevoItem[] = [];
  let hojaContratos = "";
  for (const { ws, h, col } of hojas) {
    const cG = col((s) => s === "gerencia");
    const cS = col((s) => s.includes("superintendencia") || s.startsWith("direccion"));
    const cE = col((s) => s.includes("razon social"));
    const cC = col((s) => s === "contrato");
    const cN = col((s) => s.includes("nombre del servicio"));
    const cEst = col((s) => s.includes("estado"));
    if (cE < 0 || cS < 0 || cN < 0) continue;
    hojaContratos = ws.name;
    ws.eachRow((row, n) => {
      if (n <= h) return;
      const val = celda(row);
      if (!val(cC) || !val(cG)) return;
      if (cEst >= 0 && val(cEst) && !/acreditado/i.test(val(cEst))) return;
      const sup = val(cS);
      principales.push({ tipo: "contrato", valor: val(cC), gerencia: val(cG), superintendencia: /no encontrado/i.test(sup) ? "" : sup, empresa: val(cE), servicio: val(cN) });
    });
    break;
  }

  // 2) Subcontratos SC/SE (heredan superintendencia y servicio del contrato madre).
  await asegurarCatalogo();
  const existentes = (await (await db()).query<{ valor: string; superintendencia: string; servicio: string }>("SELECT valor, superintendencia, servicio FROM catalogo WHERE tipo = 'contrato'"));
  const madres = new Map<string, { superintendencia?: string; servicio?: string }>(existentes.map((c) => [c.valor, c]));
  for (const p of principales) madres.set(p.valor, p);
  const subs = new Map<string, NuevoItem>();
  for (const { ws, h, col } of hojas) {
    const cMadre = col((s) => s.includes("contrato madre"));
    const cE = col((s) => s.includes("razon social"));
    const cC = col((s) => s === "contrato");
    const cG = col((s) => s === "gerencia");
    if (cMadre < 0 || cE < 0) continue;
    ws.eachRow((row, n) => {
      if (n <= h) return;
      const val = celda(row);
      const cod = val(cC);
      if (!/^(SC|SE)\d*-/i.test(cod) || subs.has(cod)) return;
      const m = madres.get(val(cMadre));
      subs.set(cod, { tipo: "contrato", valor: cod, gerencia: val(cG), superintendencia: m?.superintendencia ?? "", empresa: val(cE), servicio: m?.servicio ?? "" });
    });
  }

  if (!principales.length && !subs.size) throw new Error("No se encontró una hoja con las columnas Gerencia, Razón Social y Contrato.");
  await (await db()).tx(async (q) => {
    for (const it of [...principales, ...subs.values()]) await guardar(q, it);
  });
  return { contratos: principales.length, subcontratos: subs.size, hoja: hojaContratos || hojas[0]?.ws.name || "" };
}
