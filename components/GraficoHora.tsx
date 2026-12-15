/**
 * Distribución horaria de los envíos (hora de Chile).
 * Dice si la RIT se está llenando al inicio del turno o a última hora, que es la diferencia
 * entre una reunión real y una planilla llenada después.
 */
const NARANJO = "#E4450D";
const NARANJO_OSCURO = "#C23B0B";
const NARANJO_CLARO = "#F3A98E";
const GRAFITO_MEDIO = "#5A5A5A";
const LINEA = "#D9D9D9";

const num = (n: number) => n.toLocaleString("es-CL");
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function GraficoHora({ datos }: { datos: { hora: number; n: number }[] }) {
  const porHora = Array.from({ length: 24 }, (_, h) => datos.find((d) => d.hora === h)?.n ?? 0);
  const total = porHora.reduce((a, b) => a + b, 0);
  if (total === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;

  const max = Math.max(...porHora);
  const punta = porHora.indexOf(max);
  // Mediana: la hora en que se acumula la mitad de los envíos.
  let acum = 0;
  let mediana = 0;
  for (let h = 0; h < 24; h++) { acum += porHora[h]; if (acum >= total / 2) { mediana = h; break; } }

  const ANCHO_H = 24, ALTO = 130, TOP = 14, EJE = 16, IZQ = 4;
  const ancho = IZQ + 24 * ANCHO_H + 4;
  const alto = TOP + ALTO + EJE;

  return (
    <div>
      <div className="max-w-full min-w-0 overflow-x-auto">
        <svg viewBox={`0 0 ${ancho} ${alto}`} width="100%" style={{ maxWidth: ancho, minWidth: Math.min(ancho, 460) }} role="img" aria-label="RIT enviadas por hora del día">
          <line x1={IZQ} y1={TOP + ALTO + 0.5} x2={ancho - 4} y2={TOP + ALTO + 0.5} stroke={LINEA} />
          {porHora.map((n, h) => {
            const alt = max > 0 ? (n / max) * ALTO : 0;
            const x = IZQ + h * ANCHO_H;
            return (
              <g key={h}>
                <rect x={x + 2} y={TOP + ALTO - alt} width={ANCHO_H - 4} height={Math.max(n > 0 ? 1.5 : 0, alt)} rx={2}
                  fill={h === punta ? NARANJO_OSCURO : n >= max / 2 ? NARANJO : NARANJO_CLARO}>
                  <title>{`${hh(h)} · ${num(n)} RIT (${Math.round((n / total) * 100)}%)`}</title>
                </rect>
                {h % 3 === 0 && (
                  <text x={x + ANCHO_H / 2} y={TOP + ALTO + 12} textAnchor="middle" fontSize="9" fill={GRAFITO_MEDIO}>{String(h).padStart(2, "0")}</text>
                )}
              </g>
            );
          })}
          <text x={IZQ + punta * ANCHO_H + ANCHO_H / 2} y={TOP + ALTO - (max / max) * ALTO - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={NARANJO_OSCURO}>
            {num(max)}
          </text>
        </svg>
      </div>
      <p className="mt-2 border-t border-grafito-linea pt-2 text-xs text-grafito-medio">
        Hora punta: <b className="text-grafito">{hh(punta)}</b> con {num(max)} RIT ({Math.round((max / total) * 100)}% del total).
        La mitad de las RIT se envía hasta las <b className="text-grafito">{`${String(mediana).padStart(2, "0")}:59`}</b>.
      </p>
    </div>
  );
}
