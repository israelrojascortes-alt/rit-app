import Link from "next/link";

/**
 * Lista de barras del panel (empresas y contratos).
 * Muestra las primeras `tope` filas y deja el resto en un bloque desplegable con desplazamiento,
 * sin JavaScript de cliente: lo hace el <details> del navegador.
 */
export type FilaBarra = {
  clave: string;
  titulo: string;
  /** Línea pequeña bajo el título: empresa y gerencia. */
  sub?: string;
  n: number;
  personas: number;
  href: string;
  /** Resalta la fila por la que está filtrado el panel. */
  activa?: boolean;
  color?: string;
};

const num = (n: number) => n.toLocaleString("es-CL");

function Fila({ f, max }: { f: FilaBarra; max: number }) {
  return (
    <li>
      <Link
        href={f.href}
        title={f.sub ? `${f.titulo} · ${f.sub}` : f.titulo}
        className="grid grid-cols-[minmax(0,150px)_1fr_minmax(62px,auto)] items-center gap-2 rounded px-1 py-1 hover:bg-grafito-claro sm:grid-cols-[minmax(0,300px)_1fr_minmax(72px,auto)] lg:grid-cols-[minmax(0,420px)_1fr_minmax(78px,auto)]"
      >
        <span className="min-w-0">
          <span className={`block truncate text-sm ${f.activa ? "font-bold text-naranjo-oscuro" : "font-semibold"}`}>{f.titulo}</span>
          {f.sub && <span className="block truncate text-xs text-grafito-medio">{f.sub}</span>}
        </span>
        <span className="h-4 rounded-sm" style={{ width: `${Math.max(2, (f.n / max) * 100)}%`, background: f.color ?? "#E4450D" }} />
        <span className="text-right">
          <span className="block text-sm font-semibold tabular-nums">{num(f.n)}</span>
          <span className="block text-xs text-grafito-medio tabular-nums">{num(f.personas)} pers.</span>
        </span>
      </Link>
    </li>
  );
}

export function ListaBarras({ filas, tope, rotuloResto, fem }: { filas: FilaBarra[]; tope: number; rotuloResto: string; fem?: boolean }) {
  if (filas.length === 0) return <p className="text-sm text-grafito-medio">Sin datos en el período.</p>;
  const max = Math.max(1, ...filas.map((f) => f.n));
  const resto = filas.slice(tope);
  const art = fem ? "las" : "los";
  return (
    <>
      <ul className="space-y-1">{filas.slice(0, tope).map((f) => <Fila key={f.clave} f={f} max={max} />)}</ul>
      {resto.length > 0 && (
        <details className="group mt-3">
          <summary className="cursor-pointer list-none text-sm font-semibold text-naranjo-oscuro hover:underline">
            <span className="group-open:hidden">Ver {art} {resto.length} {rotuloResto} restantes ▾</span>
            <span className="hidden group-open:inline">Ocultar {fem ? "las" : "los"} demás ▴</span>
          </summary>
          <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto rounded-lg bg-grafito-claro/60 p-2.5">
            {resto.map((f) => <Fila key={f.clave} f={f} max={max} />)}
          </ul>
        </details>
      )}
    </>
  );
}
