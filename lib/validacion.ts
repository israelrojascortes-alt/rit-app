import { z } from "zod";
import { RF_BY_CODE, RF_NA } from "./rf";

export const MAX_ACTIVIDADES_POR_TURNO = 6;
export type Turno = "A" | "B";
export const MAX_ANALISIS_POR_ACTIVIDAD = 10;
export const ITEMS_PREPARACION = [
  { key: "instructivos", label: "Instructivos y/o PTS" },
  { key: "materiales", label: "Materiales" },
  { key: "herramientas", label: "Herramientas" },
  { key: "epp", label: "EPP" },
] as const;
export type ItemKey = (typeof ITEMS_PREPARACION)[number]["key"];

/** Respuesta de cada ítem de preparación. null = todavía sin responder. */
export const RESPUESTAS_PREP = ["si", "no", "na"] as const;
export type RespuestaPrep = (typeof RESPUESTAS_PREP)[number] | null;
export const ETIQUETA_PREP: Record<string, string> = { si: "SÍ", no: "NO", na: "N/A" };

/** Acepta lo guardado por versiones anteriores, que usaban true/false. */
export const normalizaPrep = (v: unknown): RespuestaPrep =>
  v === true ? "si" : v === false ? "no" : v === "si" || v === "no" || v === "na" ? v : null;

const texto = (max = 1000) => z.string().trim().max(max, `No puede pasar de ${max} caracteres`);
const rfCode = z.string().refine((c) => c === "" || c === RF_NA || c in RF_BY_CODE, "RF no válido");

/** Control tomado del catálogo del RF (p. ej. RF01-CCP2); cualquier otro texto es un control propio de terreno. */
export const CONTROL_DE_CATALOGO = /^RF\d{2}-CC[PM]\d$/;
export const MAX_CONTROLES_POR_RIESGO = 20;
const siNo = z.preprocess((v) => (v === true ? "si" : v === false ? "no" : v), z.enum(RESPUESTAS_PREP).nullable());

export const analisisSchema = z.object({
  rf: rfCode,
  riesgo: texto(),
  consecuencia: texto(),
  controles: z.array(texto(200).min(1, "Escriba el control")).max(MAX_CONTROLES_POR_RIESGO, `Máximo ${MAX_CONTROLES_POR_RIESGO} controles por riesgo`),
});

export const actividadSchema = z.object({
  descripcion: texto(1000).min(3, "Describa la actividad"),
  instructivos: siNo,
  materiales: siNo,
  herramientas: siNo,
  epp: siNo,
  analisis: z.array(analisisSchema).max(MAX_ANALISIS_POR_ACTIVIDAD, `Máximo ${MAX_ANALISIS_POR_ACTIVIDAD} riesgos por actividad`),
});

export const ritSchema = z
  .object({
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
    turno: z.enum(["A", "B"], { error: "Seleccione el turno (A o B)" }),
    centroTrabajo: texto(120).default("División Radomiro Tomic"),
    gerencia: texto(120).min(2, "Indique la gerencia"),
    superintendencia: texto(120).default(""),
    area: texto(160).min(2, "Indique el área o frente de trabajo"),
    supervisor: texto(120).min(3, "Indique el supervisor a cargo"),
    nAsistentes: z.coerce.number().int().min(1, "Indique el N.º de asistentes").max(500, "El N.º de asistentes no puede pasar de 500"),
    eecc: texto(160).default(""),
    nContrato: texto(40).default(""),
    nombreContrato: texto(200).default(""),
    rfs: z.array(rfCode).max(40, "Máximo 40 riesgos de fatalidad en el turno"),
    actividades: z.array(actividadSchema).min(1, "Registre al menos una actividad").max(MAX_ACTIVIDADES_POR_TURNO, `Máximo ${MAX_ACTIVIDADES_POR_TURNO} actividades por turno`),
    aportes: z.array(z.object({ propuesta: texto().min(1), responsable: texto(120), fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")) })).max(10, "Máximo 10 aportes"),
    reconocimientos: z.array(z.object({ quien: texto(120).min(1), motivo: texto() })).max(10, "Máximo 10 reconocimientos"),
  })
  .superRefine((r, ctx) => {
    if (r.rfs.includes(RF_NA) && r.rfs.length > 1)
      ctx.addIssue({ code: "custom", message: "Si marca «No aplica Riesgo de Fatalidad» no puede marcar otros RF del turno", path: ["rfs"] });
    r.actividades.forEach((a, i) => {
      if (ITEMS_PREPARACION.some((it) => a[it.key] === null))
        ctx.addIssue({ code: "custom", message: `Actividad ${r.turno}${i + 1}: responda SÍ, NO o N/A en los 4 ítems de preparación`, path: ["actividades", i] });
    });
    r.actividades.forEach((a, i) =>
      a.analisis.forEach((an, j) => {
        if (an.rf && an.rf !== RF_NA && !r.rfs.includes(an.rf))
          ctx.addIssue({ code: "custom", message: `${an.rf} se analiza en una actividad pero no está marcado como RF del turno`, path: ["actividades", i, "analisis", j, "rf"] });
        // Los controles propios de terreno son texto libre; solo los del catálogo deben ser del RF de la fila.
        if (an.controles.some((c) => CONTROL_DE_CATALOGO.test(c) && !c.startsWith(an.rf + "-")))
          ctx.addIssue({ code: "custom", message: "Los controles del catálogo deben corresponder al RF de la fila", path: ["actividades", i, "analisis", j, "controles"] });
      }),
    );
  });

export type RitInput = z.infer<typeof ritSchema>;
export type ActividadInput = z.infer<typeof actividadSchema>;
export type AnalisisInput = z.infer<typeof analisisSchema>;

/** Una actividad no está preparada si algún ítem fue marcado NO (N/A no cuenta). */
export const noPreparada = (a: Pick<ActividadInput, ItemKey>) => ITEMS_PREPARACION.some((i) => a[i.key] === "no");
