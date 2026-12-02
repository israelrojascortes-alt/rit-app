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
