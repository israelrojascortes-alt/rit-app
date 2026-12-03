"use client";

import Link from "next/link";
import { useState } from "react";

type Estado = { panelDemo: boolean; reales: number; demo: number };

/** Inicio de sesión y herramientas del administrador. */
export function AdminPanel({ inicial, volver }: { inicial: Estado | null; volver: string }) {
  const [estado, setEstado] = useState<Estado | null>(inicial);
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado("login");
    setMsg(null);
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario, clave }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setOcupado(null);
    if (!r?.ok) return setMsg({ ok: false, t: d?.error ?? "No se pudo iniciar sesión." });
    // Recarga completa: así el menú muestra las opciones de administrador.
    window.location.href = volver || "/admin";
  }

  async function salir() {
    await fetch("/api/admin/salir", { method: "POST" }).catch(() => {});
    window.location.href = "/";
  }

  async function accion(nombre: string, texto: string, extra: Record<string, string> = {}) {
    setOcupado(nombre);
    setMsg(null);
    const r = await fetch("/api/admin/accion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion: nombre, ...extra }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setOcupado(null);
    if (r?.status === 401) return window.location.reload();
    if (!r?.ok) return setMsg({ ok: false, t: d?.error ?? "No se pudo completar la acción." });
    setEstado(d);
    setConfirmar("");
    setMsg({ ok: true, t: texto });
  }

  if (!estado)
    return (
      <form onSubmit={entrar} className="card mx-auto max-w-sm space-y-4">
        <p className="text-sm text-grafito-medio">Ingrese con el usuario y la clave de administrador para cambiar las listas y los ajustes del piloto. Llenar RIT y ver el panel no requiere clave.</p>
        <label className="block"><span className="label">Usuario</span><input className="input" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} required /></label>
        <label className="block"><span className="label">Clave</span><input className="input" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required /></label>
        {msg && <p className="text-sm font-semibold text-naranjo-oscuro" role="alert">{msg.t}</p>}
        <button type="submit" className="btn-primary w-full" disabled={ocupado === "login"}>{ocupado === "login" ? "Ingresando…" : "Ingresar"}</button>
      </form>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ok-claro p-4 text-sm text-ok">
        <p><b>Sesión de administrador activa</b> en este equipo (dura 12 horas).</p>
        <button type="button" className="btn-ghost" onClick={salir}>Salir del modo administrador</button>
      </div>
      {msg && <p className={`rounded-lg p-3 text-sm font-semibold ${msg.ok ? "bg-ok-claro text-ok" : "bg-naranjo-claro text-naranjo-oscuro"}`} role="status">{msg.t}</p>}

      <section className="card space-y-3">
        <h2 className="section-title">Listas de la RIT</h2>
        <p className="text-sm text-grafito-medio">Gerencias, superintendencias, empresas colaboradoras (EECC) y contratos que se ofrecen al llenar la RIT. También se actualizan subiendo la planilla de dotaciones.</p>
        <Link href="/configuracion" className="btn-dark inline-flex">Configurar listas →</Link>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Panel de demostración</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${estado.panelDemo ? "bg-ok-claro text-ok" : "bg-grafito-claro text-grafito-medio"}`}>{estado.panelDemo ? "Activo" : "Desactivado"}</span>
        </div>
        <p className="text-sm text-grafito-medio">
          Un panel con {estado.demo || 150} RIT ficticias armadas con las gerencias, empresas y contratos de las listas, para mostrar cómo se verá el seguimiento. Nunca se mezcla con los datos reales. Cuando está activo, en el Panel GSSO aparece el selector <b>Datos reales / Demostración</b>.
        </p>
        <div className="flex flex-wrap gap-2">
          {estado.panelDemo ? (
            <button type="button" className="btn-ghost" disabled={!!ocupado} onClick={() => accion("desactivar-demo", "Panel de demostración desactivado: el Panel GSSO muestra solo datos reales.")}>Desactivar demostración</button>
          ) : (
            <button type="button" className="btn-primary" disabled={!!ocupado} onClick={() => accion("activar-demo", "Panel de demostración activado.")}>{ocupado === "activar-demo" ? "Preparando datos…" : "Activar demostración"}</button>
          )}
          <button type="button" className="btn-ghost" disabled={!!ocupado} onClick={() => accion("regenerar-demo", "Datos de demostración generados de nuevo con las listas actuales.")}>{ocupado === "regenerar-demo" ? "Generando…" : "Regenerar datos ficticios"}</button>
          {estado.panelDemo && <Link href="/panel?vista=demo" className="btn-dark">Ver panel de demostración →</Link>}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">Datos reales</h2>
        <p className="text-sm text-grafito-medio">
          Hay <b>{estado.reales}</b> RIT reales guardadas. Antes de partir el piloto puede borrar las pruebas para que el panel real quede en cero. <b>No se puede deshacer</b> y no afecta la demostración.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block"><span className="label">Escriba BORRAR para confirmar</span><input className="input w-40 font-mono uppercase" value={confirmar} onChange={(e) => setConfirmar(e.target.value.toUpperCase())} /></label>
          <button type="button" className="btn bg-naranjo-oscuro text-white hover:bg-black" disabled={confirmar !== "BORRAR" || !!ocupado} onClick={() => accion("borrar-reales", "RIT reales borradas: el panel real quedó en cero.", { confirmacion: confirmar })}>
            Borrar todas las RIT reales
          </button>
        </div>
      </section>
    </div>
  );
}
