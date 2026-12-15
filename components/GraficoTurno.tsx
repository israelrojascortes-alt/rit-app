/**
 * Dos gráficos del panel que no dependen de la fecha:
 *  · GraficoTurno: reparto de las RIT entre el turno A y el turno B.
 *  · GraficoPreparacion: en qué ítem de preparación se responde NO.
 * Ambos son componentes de servidor: SVG y HTML, sin JavaScript de cliente.
 */

const NARANJO = "#E4450D";
const NARANJO_OSCURO = "#C23B0B";
const GRAFITO = "#333333";
const GRAFITO_MEDIO = "#5A5A5A";

const num = (n: number) => n.toLocaleString("es-CL");

export function GraficoTurno({ datos }: { datos: { turno: string; n: number; dias: number }[] }) {
  const a = datos.find((d) => d.turno === "A")?.n ?? 0;
  const b = datos.find((d) => d.turno === "B")?.n ?? 0;
  const diasA = datos.find((d) => d.turno === "A")?.dias ?? 0;
  const diasB = datos.find((d) => d.turno === "B")?.dias ?? 0;
  const total = a + b;
  if (total === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;
  const pctA = Math.round((a / total) * 100);
  const pctB = 100 - pctA;

  const filas: [string, number, number, number, string][] = [
    ["Turno A", a, pctA, diasA, NARANJO],
    ["Turno B", b, pctB, diasB, GRAFITO],
  ];

  return (
    <div>
      {/* Barra apilada: muestra de una mirada si los dos turnos reportan parejo. */}
      <div className="flex h-9 w-full overflow-hidden rounded-lg" role="img" aria-label={`Turno A ${pctA}%, turno B ${pctB}%`}>
        {a > 0 && (
          <div className="flex items-center justify-center text-xs font-bold text-white" style={{ width: `${pctA}%`, background: NARANJO }}>
            {pctA >= 12 ? `A · ${pctA}%` : ""}
          </div>
        )}
        {b > 0 && (
          <div className="flex items-center justify-center text-xs font-bold text-white" style={{ width: `${pctB}%`, background: GRAFITO }}>
            {pctB >= 12 ? `B · ${pctB}%` : ""}
          </div>
        )}
      </div>

      <ul className="mt-4 space-y-3">
        {filas.map(([rotulo, n, pct, dias, color]) => (
          <li key={rotulo} className="flex items-baseline justify-between gap-3">
            <span className="flex items-baseline gap-2">
              <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: color }} />
              <span className="text-sm font-semibold">{rotulo}</span>
            </span>
            <span className="text-right">
              <span className="text-2xl font-bold tabular-nums">{num(n)}</span>
              <span className="ml-1 text-xs text-grafito-medio">RIT · {pct}%</span>
              {dias > 0 && <span className="block text-xs text-grafito-medio">{num(Math.round(n / dias))} por día ({dias} {dias === 1 ? "día" : "días"})</span>}
            </span>
          </li>
        ))}
      </ul>

      {Math.abs(a - b) > 0 && (
        <p className="mt-3 border-t border-grafito-linea pt-2 text-xs text-grafito-medio">
          Diferencia entre turnos: <b className="text-grafito">{num(Math.abs(a - b))} RIT</b>
        </p>
      )}
    </div>
  );
}

/** Personas (asistentes) y RIT separadas entre Codelco y las empresas colaboradoras. */
export function GraficoOrigen({ datos }: { datos: { origen: string; rits: number; personas: number }[] }) {
  const cod = datos.find((d) => d.origen === "CODELCO") ?? { rits: 0, personas: 0 };
  const ee = datos.find((d) => d.origen === "EECC") ?? { rits: 0, personas: 0 };
  const total = cod.personas + ee.personas;
  if (cod.rits + ee.rits === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;
  const pctCod = total > 0 ? Math.round((cod.personas / total) * 100) : 0;
  const pctEe = total > 0 ? 100 - pctCod : 0;

  const filas: [string, number, number, number, string][] = [
    ["Codelco", cod.personas, cod.rits, pctCod, GRAFITO],
    ["EECC", ee.personas, ee.rits, pctEe, NARANJO],
  ];

  return (
    <div>
      <div className="flex h-9 w-full overflow-hidden rounded-lg" role="img" aria-label={`Codelco ${pctCod}% de las personas, EECC ${pctEe}%`}>
        {cod.personas > 0 && (
          <div className="flex items-center justify-center text-xs font-bold text-white" style={{ width: `${pctCod}%`, background: GRAFITO }}>
            {pctCod >= 30 ? `Codelco · ${pctCod}%` : pctCod >= 10 ? `${pctCod}%` : ""}
          </div>
        )}
        {ee.personas > 0 && (
          <div className="flex items-center justify-center text-xs font-bold text-white" style={{ width: `${pctEe}%`, background: NARANJO }}>
            {pctEe >= 30 ? `EECC · ${pctEe}%` : pctEe >= 10 ? `${pctEe}%` : ""}
          </div>
        )}
      </div>

      <ul className="mt-4 space-y-3">
        {filas.map(([rotulo, personas, rits, pct, color]) => (
          <li key={rotulo} className="flex items-baseline justify-between gap-3">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: color }} />
              <span className="truncate text-sm font-semibold">{rotulo}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="text-2xl font-bold tabular-nums">{num(personas)}</span>
              <span className="ml-1 text-xs text-grafito-medio">personas · {pct}%</span>
              <span className="block text-xs text-grafito-medio">
                {num(rits)} RIT{rits > 0 ? ` · ${num(Math.round(personas / rits))} por RIT` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-grafito-linea pt-2 text-xs text-grafito-medio">
        Personas que participaron en las RIT del período: <b className="text-grafito">{num(total)}</b>. Una persona se cuenta en cada RIT en que participa.
      </p>
    </div>
  );
}

export type ItemPreparacion = { item: string; no: number; na: number; si: number; sinResp: number };

export function GraficoPreparacion({ datos, actividades }: { datos: ItemPreparacion[]; actividades: number }) {
  if (actividades === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;
  const max = Math.max(1, ...datos.map((d) => d.no));
  const naTotal = datos.reduce((s, d) => s + d.na, 0);
  const sinRespTotal = datos.reduce((s, d) => s + d.sinResp, 0);

  return (
    <div>
      <ul className="space-y-2.5">
        {datos.map((d) => {
          // Con miles de actividades el redondeo deja en «0%» cifras que no son cero: se marcan como «<1%».
          const crudo = (d.no / actividades) * 100;
          const pct = crudo > 0 && crudo < 0.5 ? "<1%" : `${Math.round(crudo)}%`;
          return (
            <li key={d.item} className="grid grid-cols-[minmax(0,130px)_1fr_86px] items-center gap-2 text-sm sm:grid-cols-[minmax(0,160px)_1fr_96px]">
              <span className="truncate font-semibold" title={d.item}>{d.item}</span>
              <span className="h-5 rounded-sm" style={{ width: `${Math.max(d.no === 0 ? 0 : 2, (d.no / max) * 100)}%`, background: d.no === max && d.no > 0 ? NARANJO_OSCURO : NARANJO }} />
              <span className="text-right tabular-nums">
                <b>{num(d.no)}</b>
                <span className="ml-1 text-xs text-grafito-medio">{pct}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 border-t border-grafito-linea pt-2 text-xs" style={{ color: GRAFITO_MEDIO }}>
        Sobre <b className="text-grafito">{num(actividades)}</b> actividades registradas en el período.
        {naTotal > 0 && <> {num(naTotal)} respuestas «N/A · no aplica» no se cuentan como falta.</>}
        {sinRespTotal > 0 && <> {num(sinRespTotal)} ítems quedaron sin responder.</>}
      </p>
    </div>
  );
}
