/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { AjusteCartilla } from "./AjusteCartilla";
import { RF, RF_NA, RF_NA_NOMBRE, etiquetaRf } from "@/lib/rf";
import { ETIQUETA_PREP, ITEMS_PREPARACION, MAX_ACTIVIDADES_POR_TURNO, RESPUESTAS_PREP, type ItemKey, type RespuestaPrep } from "@/lib/validacion";
import { fechaHoraCL } from "@/lib/fechas";

/** Datos mínimos para dibujar la cartilla: sirve tanto para una RIT guardada como para el borrador en edición. */
export type CartillaData = {
  id?: number;
  creadoEn?: string;
  fecha: string;
  turno: string;
  centroTrabajo: string;
  gerencia: string;
  superintendencia: string;
  area: string;
  supervisor: string;
  nAsistentes: number | string;
  eecc: string;
  nContrato: string;
  nombreContrato: string;
  rfs: string[];
  actividades: ({ descripcion: string; analisis: { rf: string; riesgo: string; consecuencia: string; controles: string[] }[] } & Record<ItemKey, RespuestaPrep>)[];
  aportes: { propuesta: string; responsable: string; fecha: string | null }[];
  reconocimientos: { quien: string; motivo: string }[];
};

/** Ancho natural de la cartilla (A3 horizontal menos márgenes) en píxeles CSS. */
export const CARTILLA_ANCHO_PX = Math.round(406 * 3.7795);

/** Filas que ocupa la tabla de actividades: cada actividad usa una fila por riesgo, con dos como mínimo. */
export const filasCartilla = (actividades: { analisis: unknown[] }[]) =>
  Array.from({ length: MAX_ACTIVIDADES_POR_TURNO }, (_, k) => Math.max(2, actividades[k]?.analisis.length ?? 0)).reduce((a, b) => a + b, 0);

/**
 * La cartilla debe caber en una sola hoja A3 horizontal (283 mm útiles de alto).
 * Cuando el turno trae muchos riesgos se reduce la letra y el alto de las filas en vez de pasar a una segunda hoja.
 * Tramos medidos sobre la cartilla impresa; 1 = tamaño normal.
 */
export function escalaCartilla(filas: number) {
  if (filas <= 18) return 1;
  if (filas <= 24) return 0.8;
  return 0.64;
}

/** Casilla de verificación. Con `escala` sigue el tamaño reducido de la tabla de actividades. */
const Box = ({ on, escala = false }: { on?: boolean | null; escala?: boolean }) => (
  <span
    className={`inline-flex items-center justify-center border border-grafito font-bold leading-none ${
      escala ? "h-[calc(3.2mm*var(--e))] w-[calc(3.2mm*var(--e))] text-[calc(2.6mm*var(--e))]" : "h-[3.2mm] w-[3.2mm] text-[2.6mm]"
    } ${on ? "bg-grafito text-white" : ""}`}
  >
    {on ? "✓" : ""}
  </span>
);

const fechaLarga = (f: string) => (f ? new Date(f + "T12:00:00").toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");

export function Cartilla({ rit, borrador = false }: { rit: CartillaData; borrador?: boolean }) {
  const td = "border border-[#BDBDBD] px-[1.2mm] align-middle";
  const th = "border border-[#BDBDBD] bg-grafito px-[1mm] py-[0.8mm] text-center font-bold text-white";
  const turno = rit.turno || "";
  // Escala inicial según el número de filas; AjusteCartilla la corrige midiendo el alto real.
  const e = escalaCartilla(filasCartilla(rit.actividades));

  return (
    <article
      data-cartilla
      style={{ "--e": e, "--a": e < 1 ? 1 : 0 } as CSSProperties}
      className="relative w-[406mm] bg-white text-[2.75mm] leading-tight text-[#2B2B2B] print:w-full"
    >
      <AjusteCartilla />
      {/* Encabezado institucional */}
      <header className="flex items-center justify-between px-[7mm] pb-[2mm] pt-[3mm]">
        <div className="flex items-center gap-[3mm]">
          <img src="/logos/codelco.png" alt="Codelco" className="h-[11mm] w-auto" />
          <span className="h-[9mm] w-[0.5mm] bg-naranjo" />
          <div>
            <p className="text-[2.3mm] font-bold uppercase tracking-[0.18em] text-grafito-medio">División</p>
            <p className="text-[5mm] font-bold text-grafito">Radomiro Tomic</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[3.4mm] font-bold">Gerencia de Seguridad y Salud Ocupacional</p>
          <p className="text-grafito-medio">
            {rit.id ? `RIT N.º ${rit.id}${rit.creadoEn ? ` · enviada ${fechaHoraCL(rit.creadoEn)}` : ""}` : "Vista previa · aún no enviada"}
          </p>
        </div>
      </header>
      <div className="flex items-center justify-between bg-naranjo px-[7mm] py-[2mm] text-white">
        <h1 className="text-[5.6mm] font-bold">REUNIÓN DE INICIO DE TURNO (RIT)</h1>
        <span data-c="banda" className="px-[1mm] text-[3.4mm] font-bold tracking-[0.2em]">{borrador ? "BORRADOR · " : ""}TURNO {turno || "–"}</span>
      </div>

      <div className="space-y-[calc(3mm-1.2mm*var(--a))] px-[7mm] py-[calc(3mm-1.2mm*var(--a))]">
        {/* Identificación */}
        <table className="w-full table-fixed border-collapse">
          <tbody>
            {[
              [["Centro de trabajo", rit.centroTrabajo, "centroTrabajo"], ["Gerencia", rit.gerencia, "gerencia"], ["Superintendencia / Dirección", rit.superintendencia, "superintendencia"], ["Área / Frente de trabajo", rit.area, "area"]],
              [["Fecha", fechaLarga(rit.fecha), "fecha"], ["Turno", rit.turno, "turno"], ["Supervisor a cargo", rit.supervisor, "supervisor"], ["N.º de asistentes", rit.nAsistentes ? String(rit.nAsistentes) : "", "nAsistentes"]],
              [["Empresa colaboradora (EECC)", rit.eecc, "eecc"], ["N.º de contrato", rit.nContrato, "nContrato"], ["Servicio del contrato", rit.nombreContrato, "nombreContrato"], ["", "", ""]],
            ].map((row, i) => (
              <tr key={i}>
                {row.map(([k, v, key], j) => (
                  <td key={j} data-k={key || undefined} className={`${td} h-[calc(6mm-1.2mm*var(--a))]`}>
                    {k && (<><b className="text-grafito">{k}:</b> {v}</>)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* RF del turno */}
        <div data-z="rf" className="rounded-[1.5mm] bg-grafito-claro px-[3mm] py-[calc(2mm-0.8mm*var(--a))]">
          <p className="mb-[calc(1.5mm-0.7mm*var(--a))] font-bold tracking-wide text-grafito">
            <span className="mr-[1.5mm] inline-block h-[2.4mm] w-[2.4mm] bg-naranjo" />
            RIESGOS DE FATALIDAD PRESENTES EN EL TURNO
          </p>
          <div className="grid grid-cols-7 gap-x-[3mm] gap-y-[calc(1.4mm-0.7mm*var(--a))]">
            {RF.map((r) => (
              <div key={r.code} data-rf={r.code} className="flex items-center gap-[1.4mm]">
                <Box on={rit.rfs.includes(r.code)} />
                <b className="text-naranjo-oscuro">{r.code}</b>
                <span className="truncate">{r.name}</span>
              </div>
            ))}
            <div data-rf={RF_NA} className="flex items-center gap-[1.4mm]">
              <Box on={rit.rfs.includes(RF_NA)} />
              <b className="text-grafito">N/A</b>
              <span className="truncate">{RF_NA_NOMBRE}</span>
            </div>
          </div>
        </div>

        {/* Actividades del turno · la letra y el alto de las filas se reducen cuando hay muchos riesgos */}
        <table className="w-full table-fixed border-collapse text-[calc(2.75mm*var(--e))] leading-[1.18] [&_th]:py-[calc(0.8mm*var(--e))] [&_th]:text-[calc(2.75mm*var(--e))]">
          {/* Apretada: las columnas de preparación ceden ancho a riesgo y consecuencia, así el texto envuelve menos y la letra baja menos. */}
          <colgroup>
            <col className="w-[calc(48mm-4mm*var(--a))]" />
            {ITEMS_PREPARACION.map((i) => (<col key={i.key} className="w-[calc(21mm-6mm*var(--a))]" />))}
            <col className="w-[calc(13mm-2mm*var(--a))]" />
            <col className="w-[calc(66mm+12mm*var(--a))]" />
            <col className="w-[calc(62mm+10mm*var(--a))]" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th rowSpan={2} className={th}>ACTIVIDAD{turno ? ` · TURNO ${turno}` : ""}</th>
              <th colSpan={4} className={th}>¿ESTAMOS PREPARADOS PARA EJECUTARLA?</th>
              <th colSpan={4} className={`${th} bg-naranjo`}>ANÁLISIS DE RIESGO Y CONTROLES</th>
            </tr>
            <tr>
              {ITEMS_PREPARACION.map((i) => (<th key={i.key} className={`${th} !text-[calc(2.3mm*var(--e))]`}>{i.label.toUpperCase()}</th>))}
              {["RF N.º", "RIESGO / EVENTO TOP", "CONSECUENCIA", "CONTROLES CRÍTICOS VERIFICADOS"].map((h) => (<th key={h} className={`${th} bg-naranjo-oscuro`}>{h}</th>))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: MAX_ACTIVIDADES_POR_TURNO }).map((_, k) => {
              const a = rit.actividades[k];
              const rows = Math.max(2, a?.analisis.length ?? 0);
              return Array.from({ length: rows }).map((__, m) => {
                const x = a?.analisis[m];
                return (
                  <tr
                    key={`${k}-${m}`}
                    data-act={k}
                    data-an={m}
                    // Recuadro sin actividad: queda para escribir a mano, pero AjusteCartilla lo suelta si falta espacio.
                    data-relleno={a ? undefined : k}
                    className={m === 0 ? "border-t-[0.4mm] border-t-grafito" : ""}
                  >
                    {m === 0 && (
                      <td rowSpan={rows} data-c="desc" className={`${td} align-top`}>
                        <b className="text-naranjo-oscuro">{turno}{k + 1}</b> {a?.descripcion}
                      </td>
                    )}
                    {m === 0 && ITEMS_PREPARACION.map((it) => (
                      <td key={it.key} rowSpan={rows} data-c={`prep ${it.key}`} className={`${td} text-center ${a?.[it.key] === "no" ? "bg-naranjo-claro" : ""}`}>
                        {/* Cada opción viaja junta con su casilla; si las tres no caben en el ancho, la última baja de línea en vez de salirse. */}
                        <span className="flex flex-wrap items-center justify-center gap-x-[calc(1mm*var(--e))] gap-y-[calc(0.3mm*var(--e))] text-[calc(2mm*var(--e))] font-bold leading-none text-grafito-medio">
                          {RESPUESTAS_PREP.map((v) => (
                            <span key={v} className="inline-flex items-center gap-[calc(0.5mm*var(--e))] whitespace-nowrap">
                              {ETIQUETA_PREP[v]} <Box escala on={a?.[it.key] === v} />
                            </span>
                          ))}
                        </span>
                      </td>
                    ))}
                    <td data-c="an rf" className={`${td} h-[calc(5.6mm*var(--e))] font-bold ${x?.rf === RF_NA ? "text-grafito-medio" : "text-naranjo-oscuro"}`}>{x ? etiquetaRf(x.rf) : ""}</td>
                    <td data-c="an riesgo" className={td}>{x?.riesgo}</td>
                    <td data-c="an cons" className={td}>{x?.consecuencia}</td>
                    <td data-c="an ctrl" className={td}>{x?.controles.join(", ")}</td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>

        {/* Aportes y reconocimientos */}
        <div className="grid grid-cols-[60%_1fr] gap-[5mm]">
          {[
            { z: "aportes", t: "APORTES A LA GESTIÓN DE RIESGOS (ÚLTIMO DÍA)", h: ["PROPUESTA", "RESPONSABLE", "FECHA"], rows: rit.aportes.map((a) => [a.propuesta, a.responsable, a.fecha ?? ""]) },
            { z: "recon", t: "RECONOCIMIENTOS (ÚLTIMO DÍA)", h: ["QUIÉN", "MOTIVO"], rows: rit.reconocimientos.map((r) => [r.quien, r.motivo]) },
          ].map((b) => (
            <div key={b.t} data-z={b.z}>
              <p className="mb-[1mm] font-bold tracking-wide text-grafito">
                <span className="mr-[1.5mm] inline-block h-[2.2mm] w-[2.2mm] bg-naranjo" />
                {b.t}
              </p>
              <table className="w-full border-collapse">
                <thead><tr>{b.h.map((h) => (<th key={h} className={th}>{h}</th>))}</tr></thead>
                <tbody>
                  {Array.from({ length: Math.max(3, b.rows.length) }).map((_, i) => (
                    <tr key={i} data-i={i}>{b.h.map((h, j) => (<td key={h} className={`${td} h-[calc(5mm-1mm*var(--a))]`}>{b.rows[i]?.[j]}</td>))}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>

      <footer className="flex items-center justify-between border-b-[2mm] border-naranjo px-[7mm] py-[2mm] text-grafito-medio">
        <div className="flex items-center gap-[5mm]">
          <span className="flex items-center gap-[1.5mm]"><img src="/logos/seguridad-salud-bienestar.png" alt="" className="h-[6mm]" /> Seguridad, Salud y Bienestar</span>
          <span className="flex items-center gap-[1.5mm]"><img src="/logos/5-valores.png" alt="" className="h-[6mm]" /> 5 valores que nos unen</span>
        </div>
        <span>GCSSO · Dirección Corporativa de Seguridad · © 2026 Codelco Chile · Uso interno</span>
      </footer>
    </article>
  );
}
