"use client";

import { useMemo, useState } from "react";
import { TIPOS, subcontrato, type Catalogo, type ItemCatalogo, type TipoCatalogo } from "@/lib/catalogo-tipos";

const LISTA: Record<TipoCatalogo, keyof Catalogo> = { gerencia: "gerencias", superintendencia: "superintendencias", eecc: "eecc", contrato: "contratos" };
const MAX_FILAS = 150;

/** Administra las listas que se ofrecen al llenar la RIT. Siempre se puede escribir un valor que no esté. */
export function ConfigCatalogo({ inicial }: { inicial: Catalogo }) {
  const [cat, setCat] = useState(inicial);
  const [tipo, setTipo] = useState<TipoCatalogo>("eecc");
  const [buscar, setBuscar] = useState("");
  const [nuevo, setNuevo] = useState({ valor: "", gerencia: "", superintendencia: "", empresa: "", servicio: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const items = cat[LISTA[tipo]];
  const filtrados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => [i.valor, i.gerencia, i.superintendencia, i.empresa, i.servicio].some((x) => x.toLowerCase().includes(q)));
  }, [items, buscar]);

  async function llamar(p: Promise<Response>, exito: string) {
    setOcupado(true);
    setMsg(null);
    try {
      const r = await p;
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "No se pudo guardar");
      setCat(d.catalogo ?? d);
      setMsg({ ok: true, t: typeof exito === "string" ? exito : "" });
      return d;
    } catch (e) {
      setMsg({ ok: false, t: e instanceof Error ? e.message : "No se pudo guardar" });
    } finally {
      setOcupado(false);
    }
  }

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevo.valor.trim()) return;
    const d = await llamar(fetch("/api/catalogo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, ...nuevo }) }), `«${nuevo.valor.trim()}» quedó en la lista.`);
    if (d) setNuevo({ valor: "", gerencia: "", superintendencia: "", empresa: "", servicio: "" });
  };
  const eliminar = (i: ItemCatalogo) => {
    if (!window.confirm(`¿Quitar «${i.valor}» de la lista? Las RIT ya enviadas no cambian.`)) return;
    llamar(fetch(`/api/catalogo?id=${i.id}`, { method: "DELETE" }), `«${i.valor}» se quitó de la lista.`);
  };
  const importar = async (file: File | undefined) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("archivo", file);
    const d = await llamar(fetch("/api/catalogo/importar", { method: "POST", body: fd }), "Planilla importada.");
    if (d?.contratos !== undefined) setMsg({ ok: true, t: `Planilla importada: ${d.contratos} contratos acreditados y ${d.subcontratos ?? 0} subcontratos (SC/SE).` });
  };

  const def = TIPOS.find((t) => t.tipo === tipo)!;
  const conGerencia = tipo === "superintendencia" || tipo === "contrato";

  return (
    <div className="space-y-5">
      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="section-title">Actualizar desde la planilla de dotaciones</h2>
          <p className="text-sm text-grafito-medio">Suba el Excel «Dotaciones acreditadas». Se leen los contratos acreditados (gerencia, superintendencia, empresa, contrato y servicio) y sus subcontratos SC/SE; no se guardan datos de trabajadores.</p>
        </div>
        <label className={`btn-dark shrink-0 cursor-pointer ${ocupado ? "opacity-60" : ""}`}>
          Subir planilla .xlsx
          <input type="file" accept=".xlsx" className="hidden" disabled={ocupado} onChange={(e) => importar(e.target.files?.[0])} />
        </label>
      </section>

      {msg && <p className={`rounded-lg px-4 py-3 text-sm font-semibold ${msg.ok ? "bg-ok/10 text-ok" : "bg-naranjo-claro text-naranjo-oscuro"}`} role="status">{msg.t}</p>}

      <div className="flex flex-wrap gap-2" role="tablist">
        {TIPOS.map((t) => (
          <button
            key={t.tipo}
            type="button"
            role="tab"
            aria-selected={tipo === t.tipo}
            onClick={() => { setTipo(t.tipo); setBuscar(""); }}
            className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${tipo === t.tipo ? "bg-naranjo text-white ring-naranjo" : "bg-white text-grafito ring-grafito-linea hover:bg-grafito-claro"}`}
          >
            {t.plural} <span className="ml-1 opacity-75">{cat[LISTA[t.tipo]].length}</span>
          </button>
        ))}
      </div>

      <form onSubmit={agregar} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto]">
        <label><span className="label">{tipo === "contrato" ? "N.º de contrato *" : `${def.singular} *`}</span>
          <input className="input" value={nuevo.valor} onChange={(e) => setNuevo({ ...nuevo, valor: e.target.value })} required />
        </label>
        {conGerencia && (
          <label><span className="label">Gerencia</span>
            <input className="input" list="cfg-gerencias" value={nuevo.gerencia} onChange={(e) => setNuevo({ ...nuevo, gerencia: e.target.value })} />
          </label>
        )}
        {tipo === "contrato" && (
          <>
            <label><span className="label">Superintendencia / Dirección</span>
              <input className="input" list="cfg-sup" value={nuevo.superintendencia} onChange={(e) => setNuevo({ ...nuevo, superintendencia: e.target.value })} />
            </label>
            <label><span className="label">Empresa colaboradora (EECC)</span>
              <input className="input" list="cfg-eecc" value={nuevo.empresa} onChange={(e) => setNuevo({ ...nuevo, empresa: e.target.value })} />
            </label>
            <label className="sm:col-span-2 lg:col-span-3"><span className="label">Servicio del contrato</span>
              <input className="input" value={nuevo.servicio} onChange={(e) => setNuevo({ ...nuevo, servicio: e.target.value })} />
            </label>
          </>
        )}
        <div className="flex items-end"><button className="btn-primary w-full" disabled={ocupado}>Agregar</button></div>
        <datalist id="cfg-gerencias">{cat.gerencias.map((g) => <option key={g.id} value={g.valor} />)}</datalist>
        <datalist id="cfg-sup">{cat.superintendencias.filter((s) => !nuevo.gerencia || s.gerencia === nuevo.gerencia).map((s) => <option key={s.id} value={s.valor} />)}</datalist>
        <datalist id="cfg-eecc">{cat.eecc.map((s) => <option key={s.id} value={s.valor} />)}</datalist>
      </form>

      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">{def.plural}</h2>
          <input className="input max-w-xs" placeholder="Buscar…" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar en la lista" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b-2 border-grafito text-xs text-grafito-medio">
              <tr>
                <th className="py-2 pr-3">{tipo === "contrato" ? "Contrato" : def.singular}</th>
                {conGerencia && <th className="pr-3">Gerencia</th>}
                {tipo === "contrato" && <><th className="pr-3">Superintendencia</th><th className="pr-3">EECC</th><th className="pr-3">Servicio</th></>}
                <th className="w-20"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-grafito-medio">Sin resultados.</td></tr>}
              {filtrados.slice(0, MAX_FILAS).map((i) => (
                <tr key={i.id} className="border-b border-grafito-linea align-top">
                  <td className="py-2 pr-3 font-semibold">
                    {i.valor}
                    {tipo === "contrato" && subcontrato(i.valor) && (
                      <span className="block text-xs font-normal text-grafito-medio">{subcontrato(i.valor)!.nombre} de {cat.contratos.find((c) => c.valor === subcontrato(i.valor)!.madre)?.empresa || subcontrato(i.valor)!.madre}</span>
                    )}
                  </td>
                  {conGerencia && <td className="pr-3">{i.gerencia}</td>}
                  {tipo === "contrato" && <><td className="pr-3">{i.superintendencia}</td><td className="pr-3">{i.empresa}</td><td className="pr-3 text-xs text-grafito-medio">{i.servicio}</td></>}
                  <td className="text-right"><button type="button" className="text-xs font-semibold text-naranjo-oscuro underline" onClick={() => eliminar(i)} disabled={ocupado}>Quitar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtrados.length > MAX_FILAS && <p className="mt-3 text-xs text-grafito-medio">Se muestran {MAX_FILAS} de {filtrados.length}. Use el buscador para encontrar el resto.</p>}
      </section>
    </div>
  );
}
