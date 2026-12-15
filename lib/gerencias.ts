/**
 * Normalización del nombre de la gerencia.
 *
 * En terreno el campo se escribe libre y llega de tres formas: la sigla (GAD, GRMD),
 * el nombre sin la palabra «Gerencia» (Mantenimiento Mina) y variantes de mayúsculas
 * o acentos. Cada variante abría su propia fila en los conteos del panel.
 */

/** Las diez gerencias de la División Radomiro Tomic, tal como deben quedar escritas. */
export const GERENCIAS_DRT = [
  "Gerencia General",
  "Gerencia de Administración",
  "Gerencia de Mina",
  "Gerencia de Planta",
  "Gerencia de Proyectos",
  "Gerencia de Recursos Mineros y Desarrollo",
  "Gerencia de Seguridad y Salud Ocupacional",
  "Gerencia de Servicios y Suministros",
  "Gerencia Mantenimiento Mina",
  "Gerencia Mantenimiento Planta",
] as const;

/** Otras gerencias que aparecen en las RIT y también deben quedar escritas igual. */
export const GERENCIAS_OTRAS = ["Gerencia de Proyecto Lixiviación Clorurada"] as const;

/** Siglas de uso corriente en la división. */
const SIGLAS: Record<string, string> = {
  GG: "Gerencia General",
  GAD: "Gerencia de Administración",
  GMIN: "Gerencia de Mina",
  GMI: "Gerencia de Mina",
  GPLA: "Gerencia de Planta",
  GPL: "Gerencia de Planta",
  GPRO: "Gerencia de Proyectos",
  GPY: "Gerencia de Proyectos",
  GRMD: "Gerencia de Recursos Mineros y Desarrollo",
  GSSO: "Gerencia de Seguridad y Salud Ocupacional",
  GSS: "Gerencia de Servicios y Suministros",
  GMM: "Gerencia Mantenimiento Mina",
  GMP: "Gerencia Mantenimiento Planta",
  GPLC: "Gerencia de Proyecto Lixiviación Clorurada",
};

/** Escrituras sueltas que vienen del campo libre y corresponden a una gerencia conocida. */
const EQUIVALENCIAS: Record<string, string> = {
  "GERENCIA PROYECTO": "Gerencia de Proyectos",
  PROYECTO: "Gerencia de Proyectos",
};

/** Sigla con que se nombra cada gerencia en la división (una sola por gerencia). */
const SIGLA_DE: Record<string, string> = {
  "Gerencia General": "GG",
  "Gerencia de Administración": "GAD",
  "Gerencia de Mina": "GM",
  "Gerencia de Planta": "GPL",
  "Gerencia de Proyectos": "GPRO",
  "Gerencia de Recursos Mineros y Desarrollo": "GRMD",
  "Gerencia de Seguridad y Salud Ocupacional": "GSSO",
  "Gerencia de Servicios y Suministros": "GSS",
  "Gerencia Mantenimiento Mina": "GMM",
  "Gerencia Mantenimiento Planta": "GMP",
  "Gerencia de Proyecto Lixiviación Clorurada": "GPLC",
};

const clave = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Nombre sin el prefijo «Gerencia (de)», para reconocer «Mantenimiento Mina» o «Planta». */
const sinPrefijo = (k: string) => k.replace(/^GERENCIA\s+(DE\s+)?/, "");

const PORCLAVE = new Map<string, string>();
for (const g of [...GERENCIAS_DRT, ...GERENCIAS_OTRAS]) {
  PORCLAVE.set(clave(g), g);
  PORCLAVE.set(sinPrefijo(clave(g)), g);
}
for (const [k, g] of Object.entries(EQUIVALENCIAS)) PORCLAVE.set(k, g);

/**
 * Sigla de la gerencia («Gerencia Mantenimiento Planta» → «GMP»).
 * Si no la reconoce devuelve el nombre tal cual, para no inventar siglas.
 */
export function siglaGerencia(valor: string | null | undefined): string {
  const canon = normalizaGerencia(valor);
  return SIGLA_DE[canon] ?? canon;
}

/**
 * ¿El nombre corresponde a una gerencia que la plataforma tiene mapeada?
 * Sirve para avisar en la cartilla cuando alguien escribe una gerencia que no reconocemos,
 * que es casi siempre un error de tipeo.
 */
export function gerenciaConocida(valor: string | null | undefined): boolean {
  const limpio = (valor ?? "").replace(/\s+/g, " ").trim();
  if (!limpio) return false;
  const k = clave(limpio);
  return !!SIGLAS[k.replace(/\s/g, "")] || PORCLAVE.has(k);
}

/**
 * Devuelve el nombre canónico de la gerencia.
 * Si no reconoce el nombre lo deja como está, solo con los espacios ordenados y,
 * si no empieza con «Gerencia», se lo antepone.
 */
export function normalizaGerencia(valor: string | null | undefined): string {
  const limpio = (valor ?? "").replace(/\s+/g, " ").trim();
  if (!limpio) return "";
  const k = clave(limpio);
  const porSigla = SIGLAS[k.replace(/\s/g, "")];
  if (porSigla) return porSigla;
  const conocida = PORCLAVE.get(k);
  if (conocida) return conocida;
  return /^GERENCIA\b/.test(k) ? limpio : `Gerencia ${limpio}`;
}
