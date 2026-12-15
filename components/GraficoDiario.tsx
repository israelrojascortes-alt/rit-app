const NARANJO = "#E4450D";
const NARANJO_OSCURO = "#C23B0B";
const GRAFITO = "#333333";
const GRAFITO_MEDIO = "#5A5A5A";
const LINEA = "#D9D9D9";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Fecha "2026-12-14" sin pasar por zona horaria. */
const partes = (f: string) => f.split("-").map(Number) as [number, number, number];

/**
 * Serie diaria de RIT con la media del período.
 * Una barra por día, el número del día abajo y una banda por mes, para ubicarse cuando el período es largo.
 */
export function GraficoDiario({ datos }: { datos: { fecha: string; n: number }[] }) {
  if (datos.length === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;

  // El ancho por día se achica con períodos largos, para que la serie entre sin quedar microscópica.
  const n = datos.length;
  const ANCHO_DIA = n <= 14 ? 56 : n <= 31 ? 30 : n <= 60 ? 18 : n <= 120 ? 11 : 7;
  const ALTO_BARRAS = 150, TOP = 30, EJE_DIA = 18, EJE_MES = 26, IZQ = 38;
  const alto = TOP + ALTO_BARRAS + EJE_DIA + EJE_MES;
  const ancho = IZQ + datos.length * ANCHO_DIA + 12;

  const max = Math.max(...datos.map((d) => d.n));
  const media = datos.reduce((a, d) => a + d.n, 0) / datos.length;
  const tope = Math.max(1, max);
  const y = (n: number) => TOP + ALTO_BARRAS - (n / tope) * ALTO_BARRAS;
  // Con muchos días no caben todos los números: se muestra uno de cada paso.
  const paso = datos.length <= 32 ? 1 : datos.length <= 70 ? 2 : Math.ceil(datos.length / 35);

  // Tramos de mes para la banda inferior.
  const meses: { etiqueta: string; desde: number; hasta: number }[] = [];
  datos.forEach((d, i) => {
    const [a, m] = partes(d.fecha);
    const etiqueta = `${MESES[m - 1]} ${a}`;
    const ult = meses[meses.length - 1];
    if (ult && ult.etiqueta === etiqueta) ult.hasta = i;
    else meses.push({ etiqueta, desde: i, hasta: i });
  });

  return (
    // max-w-full + min-w-0: sin esto la tarjeta se estira al ancho del SVG y desborda la pantalla del celular.
    <div className="max-w-full min-w-0 overflow-x-auto">
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        width="100%"
        /* Nunca más grande que su tamaño natural; con períodos largos se mantiene un ancho mínimo y la tarjeta se desplaza. */
        style={{ maxWidth: ancho, minWidth: Math.min(ancho, 560) }}
        role="img"
        aria-label="RIT enviadas por día"
      >
        {[0, 0.5, 1].map((p) => (
          <g key={p}>
            <line x1={IZQ} y1={y(tope * p)} x2={ancho - 6} y2={y(tope * p)} stroke={LINEA} strokeWidth="1" />
            <text x={IZQ - 6} y={y(tope * p) + 3.5} textAnchor="end" fontSize="9" fill={GRAFITO_MEDIO}>{Math.round(tope * p)}</text>
          </g>
        ))}

        {datos.map((d, i) => {
          const x = IZQ + i * ANCHO_DIA;
          const altura = Math.max(2, TOP + ALTO_BARRAS - y(d.n));
          const sobreMedia = d.n >= media;
          return (
            <g key={d.fecha}>
              <title>{`${d.fecha}: ${d.n} RIT`}</title>
              <rect x={x + 3} y={y(d.n)} width={ANCHO_DIA - 6} height={altura} fill={sobreMedia ? NARANJO : "#F3A98E"} rx="1.5" />
              {(i % paso === 0 || i === datos.length - 1) && (
                <text x={x + ANCHO_DIA / 2} y={TOP + ALTO_BARRAS + 12} textAnchor="middle" fontSize="9" fill={GRAFITO_MEDIO}>
                  {partes(d.fecha)[2]}
                </text>
              )}
            </g>
          );
        })}

        {/* Media del período. La etiqueta va arriba, fuera del área de barras, para no taparlas. */}
        <line x1={IZQ} y1={y(media)} x2={ancho - 6} y2={y(media)} stroke={GRAFITO} strokeWidth="1.2" strokeDasharray="5 3" />
        <line x1={IZQ} y1={13} x2={IZQ + 16} y2={13} stroke={GRAFITO} strokeWidth="1.2" strokeDasharray="5 3" />
        <text x={IZQ + 21} y={16.5} fontSize="10" fontWeight="bold" fill={GRAFITO}>
          {`Media del período: ${Math.round(media)} RIT/día`}
        </text>

        {/* Banda de meses */}
        {meses.map((m, k) => {
          const x1 = IZQ + m.desde * ANCHO_DIA;
          const x2 = IZQ + (m.hasta + 1) * ANCHO_DIA;
          const yb = TOP + ALTO_BARRAS + EJE_DIA;
          return (
            <g key={m.etiqueta}>
              <rect x={x1 + 1} y={yb} width={x2 - x1 - 2} height={15} fill={k % 2 === 0 ? "#F3F3F3" : "#FCE9E1"} rx="2" />
              <text x={(x1 + x2) / 2} y={yb + 10.5} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill={k % 2 === 0 ? GRAFITO_MEDIO : NARANJO_OSCURO}>
                {x2 - x1 > 46 ? m.etiqueta.toUpperCase() : m.etiqueta.slice(0, 3).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * RIT por día de la semana, de lunes a domingo, comparando el promedio de cada día.
 * El orden es fijo: muestra el patrón semanal, no un ranking.
 * Se compara el promedio y no el total porque un período casi nunca trae la misma
 * cantidad de lunes que de martes, y el total haría parecer más activo al que se repitió más.
 */
export function GraficoSemana({ datos }: { datos: { dow: number; n: number; dias: number }[] }) {
  const porDow = new Map(datos.map((d) => [d.dow, d]));
  const serie = DIAS_SEMANA.map((etiqueta, i) => {
    const d = porDow.get(i + 1);
    const n = d?.n ?? 0;
    const dias = d?.dias ?? 0;
    return { etiqueta, n, dias, promedio: dias ? n / dias : 0 };
  });
  const total = serie.reduce((a, s) => a + s.n, 0);
  if (total === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;
  const max = Math.max(...serie.map((s) => s.promedio));

  return (
    <div className="flex h-[196px] items-end gap-1.5 sm:gap-2.5">
      {serie.map((s) => {
        const esMax = s.promedio === max && max > 0;
        const finDeSemana = s.etiqueta === "Sáb" || s.etiqueta === "Dom";
        return (
          <div
            key={s.etiqueta}
            title={`${s.etiqueta}: ${s.n.toLocaleString("es-CL")} RIT en ${s.dias} ${s.dias === 1 ? "día" : "días"}`}
            className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
          >
            <span className={`text-xs font-bold ${esMax ? "text-naranjo-oscuro" : "text-grafito"}`}>{Math.round(s.promedio).toLocaleString("es-CL")}</span>
            <div
              className={`w-full rounded-t ${esMax ? "bg-naranjo" : finDeSemana ? "bg-grafito-linea" : "bg-naranjo/45"}`}
              style={{ height: `${Math.max(3, (s.promedio / max) * 118)}px` }}
            />
            <span className={`text-xs ${esMax ? "font-bold text-grafito" : "text-grafito-medio"}`}>{s.etiqueta}</span>
            <span className="text-[10px] text-grafito-medio">{s.dias} {s.dias === 1 ? "día" : "días"}</span>
          </div>
        );
      })}
    </div>
  );
}
