/** Tipos del catálogo, compartidos entre servidor y navegador. */
export type TipoCatalogo = "gerencia" | "superintendencia" | "eecc" | "contrato";
export type ItemCatalogo = { id: number; tipo: TipoCatalogo; valor: string; gerencia: string; superintendencia: string; empresa: string; servicio: string };
export type Catalogo = {
  gerencias: ItemCatalogo[];
  superintendencias: ItemCatalogo[];
  eecc: ItemCatalogo[];
  contratos: ItemCatalogo[];
};
export const CATALOGO_VACIO: Catalogo = { gerencias: [], superintendencias: [], eecc: [], contratos: [] };
export const TIPOS: { tipo: TipoCatalogo; plural: string; singular: string }[] = [
  { tipo: "gerencia", plural: "Gerencias", singular: "Gerencia" },
  { tipo: "superintendencia", plural: "Superintendencias / Direcciones", singular: "Superintendencia / Dirección" },
  { tipo: "eecc", plural: "Empresas colaboradoras (EECC)", singular: "Empresa colaboradora" },
  { tipo: "contrato", plural: "Contratos", singular: "Contrato" },
];

/** Empresa Codelco: se elige cuando la RIT es de personal propio (no lleva contrato). */
export const CODELCO = "CODELCO";
export const esCodelco = (s: string) => /^codelco\b/i.test(s.trim());

/** Subcontratos: «SC05-4600031247» (subcontrato) o «SE01-…» (SSEE). Devuelve tipo y contrato madre. */
export function subcontrato(codigo: string): { tipo: "SC" | "SE"; nombre: string; madre: string } | null {
  const m = /^(SC|SE)\d*-(\S+)$/i.exec(codigo.trim());
  if (!m) return null;
  const tipo = m[1].toUpperCase() as "SC" | "SE";
  return { tipo, nombre: tipo === "SC" ? "Subcontrato" : "SSEE", madre: m[2] };
}

/**
 * Resume el servicio del contrato para que quepa en la RIT y en la cartilla.
 * Los datos de abastecimiento traen textos de hasta 255 caracteres, con el objeto del contrato
 * completo. Se quita el preámbulo, se corta en una palabra entera y se marca con «…».
 */
const SIN_ACENTOS = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const PREAMBULO = "EL OBJETO DEL CONTRATO ES QUE LA CONTRAPARTE EJECUTE O ENTREGUE A CODELCO LO SIGUIENTE";

export function resumirServicio(servicio: string, max = 120): string {
  let t = servicio.replace(/\s+/g, " ").trim();
  const i = SIN_ACENTOS(t).indexOf(PREAMBULO);
  if (i >= 0) t = t.slice(i + PREAMBULO.length).replace(/^[\s:.\-–—]+/, "");
  t = t.replace(/^(CW|CM|SC|SE)\s*[-–]\s*/i, "");
  t = t.replace(/^CONTRATO\s*(N[°º.]?\s*)?\d{6,}\s*[-–:]?\s*/i, "");
  t = t.replace(/[“”"]/g, "").trim();
  if (t.length <= max) return t;
  return t.slice(0, max).replace(/\s+\S*$/, "").replace(/[\s,.;:\-–]+$/, "") + "…";
}
