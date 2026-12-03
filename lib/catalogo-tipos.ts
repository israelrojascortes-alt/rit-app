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
