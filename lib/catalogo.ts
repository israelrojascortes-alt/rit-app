import "server-only";
import ExcelJS from "exceljs";
import { db } from "./db";
import { CONTRATOS_SEMILLA } from "./catalogo-semilla";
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

/** La primera vez carga los contratos acreditados de la planilla de dotaciones (una sola instancia lo hace). */
export function asegurarCatalogo(): Promise<void> {
  if (!g.__ritCatalogo)
    g.__ritCatalogo = (async () => {
      const d = await db();
      await d.query("CREATE TABLE IF NOT EXISTS catalogo_seed (id INTEGER PRIMARY KEY)");
      const marca = await d.query("INSERT INTO catalogo_seed (id) VALUES (1) ON CONFLICT DO NOTHING RETURNING id");
      if (marca.length === 0) return;
      await d.tx(async (q) => {
        for (const c of CONTRATOS_SEMILLA) await guardar(q, { tipo: "contrato", valor: c.c, empresa: c.e, gerencia: c.g, superintendencia: c.s, servicio: c.n });
      });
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
 * Importa una planilla con el formato de «Dotaciones acreditadas» (hoja con columnas Gerencia,
 * Dirección/Superintendencia, Razón Social, Contrato, Nombre del Servicio y Estado). Agrega o actualiza; no borra.
 */
export async function importarPlanilla(buf: ArrayBuffer): Promise<{ contratos: number; hoja: string }> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const norm = (s: unknown) => limpio(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  for (const ws of wb.worksheets) {
    for (let h = 1; h <= Math.min(10, ws.rowCount); h++) {
      const cab = (ws.getRow(h).values as unknown[]).map(norm);
      const col = (pred: (s: string) => boolean) => cab.findIndex((s) => typeof s === "string" && pred(s));
      const cG = col((s) => s === "gerencia");
      const cS = col((s) => s.includes("superintendencia") || s.startsWith("direccion"));
      const cE = col((s) => s.includes("razon social"));
      const cC = col((s) => s === "contrato");
      const cN = col((s) => s.includes("nombre del servicio"));
      const cEst = col((s) => s.includes("estado"));
      // Solo la hoja de contratos (la que trae superintendencia y servicio); se ignora la nómina de trabajadores.
      if (cG < 0 || cE < 0 || cC < 0 || cS < 0 || cN < 0) continue;
      const items: NuevoItem[] = [];
      ws.eachRow((row, n) => {
        if (n <= h) return;
        const v = row.values as unknown[];
        const val = (c: number) => (c >= 0 ? limpio((v[c] as { result?: unknown })?.result ?? v[c]) : "");
        if (!val(cC) || !val(cG)) return;
        if (cEst >= 0 && val(cEst) && !/acreditado/i.test(val(cEst))) return;
        const sup = val(cS);
        items.push({ tipo: "contrato", valor: val(cC), gerencia: val(cG), superintendencia: /no encontrado/i.test(sup) ? "" : sup, empresa: val(cE), servicio: val(cN) });
      });
      await asegurarCatalogo();
      await (await db()).tx(async (q) => {
        for (const it of items) await guardar(q, it);
      });
      return { contratos: items.length, hoja: ws.name };
    }
  }
  throw new Error("No se encontró una hoja con las columnas Gerencia, Razón Social y Contrato.");
}
