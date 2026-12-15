import type { EmpresaSinRit } from "@/lib/sin-rit";

const TOPE = 12;

function Fila({ e }: { e: EmpresaSinRit }) {
  const ger = !e.gerencia ? "" : e.nGer > 1 ? `${e.gerencia} +${e.nGer - 1} gerencia${e.nGer > 2 ? "s" : ""}` : e.gerencia;
  const detalle = [ger, e.contratos > 0 ? `${e.contratos} contrato${e.contratos > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 border-b border-grafito-linea/70 py-1.5 last:border-0">
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold" title={e.empresa}>{e.empresa}</span>
        {detalle && <span className="block truncate text-xs text-grafito-medio">{detalle}</span>}
      </span>
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${e.nunca ? "bg-naranjo-claro text-naranjo-oscuro" : "bg-grafito-claro text-grafito-medio"}`}>
        {e.nunca ? "Nunca" : "No en el período"}
      </span>
    </li>
  );
}

export function SinRit({ datos }: { datos: EmpresaSinRit[] }) {
  if (datos.length === 0) return <p className="text-sm text-grafito-medio">Todas las empresas del catálogo registran RIT en el período.</p>;
  const nunca = datos.filter((e) => e.nunca).length;
  const resto = datos.slice(TOPE);
  return (
    <>
      <p className="mb-3 text-sm text-grafito-medio">
        <b className="text-grafito">{datos.length}</b> empresa{datos.length === 1 ? "" : "s"} del catálogo sin RIT en el período
        {nunca > 0 && <> · <b className="text-naranjo-oscuro">{nunca}</b> no ha{nunca === 1 ? "" : "n"} enviado ninguna RIT desde que partió la plataforma</>}.
      </p>
      <ul>{datos.slice(0, TOPE).map((e) => <Fila key={e.empresa} e={e} />)}</ul>
      {resto.length > 0 && (
        <details className="group mt-3">
          <summary className="cursor-pointer list-none text-sm font-semibold text-naranjo-oscuro hover:underline">
            <span className="group-open:hidden">Ver las {resto.length} empresas restantes ▾</span>
            <span className="hidden group-open:inline">Ocultar las demás ▴</span>
          </summary>
          <ul className="mt-2 max-h-80 overflow-y-auto rounded-lg bg-grafito-claro/60 px-2.5">
            {resto.map((e) => <Fila key={e.empresa} e={e} />)}
          </ul>
        </details>
      )}
    </>
  );
}
