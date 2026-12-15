import "server-only";
import { db } from "./db";
import { normalizaGerencia } from "./gerencias";
import type { Filtros } from "./rit-repo";

/**
 * Empresas del catálogo que no registran RIT.
 * El universo son las empresas de los contratos cargados en /configuracion (más las EECC sueltas).
 * Se separan dos casos: las que nunca han enviado una RIT y las que sí lo han hecho, pero no en el período.
 */
export type EmpresaSinRit = {
  empresa: string;
  gerencia: string;
  nGer: number;
  contratos: number;
  /** true: no tiene ninguna RIT en toda la plataforma. false: tiene RIT, pero no en el período filtrado. */
  nunca: boolean;
};

const llave = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
const esCodelco = (s: string) => llave(s).startsWith("CODELCO") || llave(s) === "";

export async function empresasSinRit(f: Filtros): Promise<EmpresaSinRit[]> {
  const d = await db();
  const demo = f.vista === "demo";

  // Universo: empresas de los contratos del catálogo y empresas colaboradoras cargadas aparte.
  // Solo contratos madre: los subcontratos (SC…-) y servicios SSEE (SE…-) no hacen RIT propias.
  // Oper. Norte queda fuera: son contratos distritales que no participan del piloto de DRT.
  const cat = await d.query<{ empresa: string; contratos: number; gerencia: string; nGer: number }>(
    `SELECT empresa, COUNT(*)::int AS contratos,
            mode() WITHIN GROUP (ORDER BY gerencia) AS gerencia,
            COUNT(DISTINCT NULLIF(gerencia, ''))::int AS "nGer"
       FROM catalogo
      WHERE tipo = 'contrato' AND TRIM(empresa) <> ''
        AND valor !~* '^(SC|SE)[0-9]*-'
        AND gerencia !~* 'oper[a-z.]*\\s*norte'
      GROUP BY 1`,
  );

  // RIT del período filtrado y RIT de toda la plataforma (misma vista, sin las eliminadas).
  const cond: string[] = ["r.demo = $1", "NOT r.eliminada"];
  const params: unknown[] = [demo];
  if (f.desde) { params.push(f.desde); cond.push(`r.fecha >= $${params.length}`); }
  if (f.hasta) { params.push(f.hasta); cond.push(`r.fecha <= $${params.length}`); }
  if (f.gerencia) { params.push(f.gerencia); cond.push(`r.gerencia = $${params.length}`); }
  if (f.turno) { params.push(f.turno); cond.push(`r.turno = $${params.length}`); }
  const [periodo, siempre] = await Promise.all([
    d.query<{ eecc: string }>(`SELECT DISTINCT r.eecc FROM rit r WHERE ${cond.join(" AND ")}`, params),
    d.query<{ eecc: string }>(`SELECT DISTINCT r.eecc FROM rit r WHERE r.demo = $1 AND NOT r.eliminada`, [demo]),
  ]);
  const enPeriodo = new Set(periodo.map((x) => llave(x.eecc)));
  const alguna = new Set(siempre.map((x) => llave(x.eecc)));

  const porEmpresa = new Map<string, EmpresaSinRit>();
  for (const c of cat) {
    const k = llave(c.empresa);
    if (!k || esCodelco(c.empresa) || enPeriodo.has(k)) continue;
    const previo = porEmpresa.get(k);
    if (previo) { previo.contratos += Number(c.contratos); continue; }
    porEmpresa.set(k, {
      empresa: c.empresa.trim(),
      gerencia: normalizaGerencia(c.gerencia ?? ""),
      nGer: Number(c.nGer),
      contratos: Number(c.contratos),
      nunca: !alguna.has(k),
    });
  }
  return [...porEmpresa.values()].sort((a, b) =>
    a.nunca === b.nunca ? a.empresa.localeCompare(b.empresa, "es") : a.nunca ? -1 : 1,
  );
}
