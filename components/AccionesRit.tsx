"use client";

import { useState } from "react";
import { useEsAdmin } from "./SoloAdmin";

type Pendiente = { id: number; solicitante: string; motivo: string; creadoEn: string } | null;

/**
 * Eliminación de una RIT enviada.
 * - Administrador: elimina o restaura de inmediato, y resuelve la solicitud si hay una.
 * - Resto de los usuarios: solicita la eliminación; la RIT se mantiene hasta que el administrador aprueba.
 */
export function AccionesRit({ ritId, eliminada, pendiente, correoAvisos }: { ritId: number; eliminada: boolean; pendiente: Pendiente; correoAvisos: string }) {
  const admin = useEsAdmin();
  const [abierto, setAbierto] = useState(false);
  const [solicitante, setSolicitante] = useState("");
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<{ correo: boolean; mailto: string } | null>(null);

  async function accionAdmin(accion: string, extra: Record<string, string | number> = {}) {
    setOcupado(true);
    setError(null);
    const r = await fetch("/api/admin/accion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, ritId, ...extra }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setOcupado(false);
    if (!r?.ok) return setError(d?.error ?? "No se pudo completar la acción.");
    window.location.reload();
  }

  async function solicitar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setError(null);
    const r = await fetch(`/api/rit/${ritId}/solicitud`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ solicitante, motivo }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setOcupado(false);
    if (!r?.ok) return setError(d?.error ?? "No se pudo enviar la solicitud.");
    const mailto = `mailto:${d.correoAvisos}?subject=${encodeURIComponent(d.asunto)}&body=${encodeURIComponent(d.cuerpo)}`;
    setListo({ correo: !!d.correo, mailto });
  }

  if (eliminada)
    return admin ? (
      <div className="mt-6 card space-y-3 border-2 border-dashed border-grafito-linea">
        <h2 className="section-title">Esta RIT está eliminada</h2>
        <p className="text-sm text-grafito-medio">No aparece en el Panel GSSO ni en el Excel. Puede devolverla al panel.</p>
        {error && <p className="text-sm font-semibold text-naranjo-oscuro" role="alert">{error}</p>}
        <button type="button" className="btn-dark" disabled={ocupado} onClick={() => accionAdmin("restaurar-rit")}>{ocupado ? "Restaurando…" : "Restaurar esta RIT"}</button>
      </div>
    ) : null;

  return (
    <div className="mt-6 card space-y-3">
      <h2 className="section-title">Eliminar esta RIT</h2>

      {pendiente && (
        <div className="rounded-xl bg-naranjo-claro p-3 text-sm text-naranjo-oscuro">
          <p><b>Hay una solicitud de eliminación esperando aprobación.</b></p>
          <p className="mt-1">Solicita: {pendiente.solicitante} · Motivo: {pendiente.motivo}</p>
          {admin && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn bg-naranjo-oscuro text-white hover:bg-black" disabled={ocupado} onClick={() => accionAdmin("aprobar-solicitud", { solicitudId: pendiente.id })}>Aprobar y eliminar</button>
              <button type="button" className="btn-ghost" disabled={ocupado} onClick={() => accionAdmin("rechazar-solicitud", { solicitudId: pendiente.id })}>Rechazar</button>
            </div>
          )}
        </div>
      )}

      {admin ? (
        <>
          <p className="text-sm text-grafito-medio">Como administrador puede eliminarla de inmediato. Deja de contar en el panel y en el Excel, y queda en <b>Administrador</b> por si hay que restaurarla.</p>
          {error && <p className="text-sm font-semibold text-naranjo-oscuro" role="alert">{error}</p>}
          {abierto ? (
            <div className="flex flex-wrap items-end gap-2">
              <label className="block flex-1"><span className="label">Motivo</span><input className="input" placeholder="Duplicada, datos equivocados…" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
              <button type="button" className="btn bg-naranjo-oscuro text-white hover:bg-black" disabled={ocupado} onClick={() => accionAdmin("eliminar-rit", { motivo })}>{ocupado ? "Eliminando…" : "Confirmar eliminación"}</button>
              <button type="button" className="btn-ghost" onClick={() => setAbierto(false)}>Cancelar</button>
            </div>
          ) : (
            <button type="button" className="btn bg-naranjo-oscuro text-white hover:bg-black" onClick={() => setAbierto(true)}>Eliminar esta RIT</button>
          )}
        </>
      ) : listo ? (
        <div className="rounded-xl bg-ok-claro p-3 text-sm text-ok">
          <p><b>Solicitud enviada.</b> La RIT se mantiene en el panel hasta que la GSSO la apruebe.</p>
          {listo.correo ? (
            <p className="mt-1">Se avisó por correo a {correoAvisos}.</p>
          ) : (
            <p className="mt-1">
              Si quiere avisar también por correo:{" "}
              <a href={listo.mailto} className="font-semibold underline">escribir a {correoAvisos}</a>
            </p>
          )}
        </div>
      ) : pendiente ? null : (
        <>
          <p className="text-sm text-grafito-medio">Si esta RIT quedó mal o está repetida, pida su eliminación. <b>La elimina solo la GSSO</b> después de revisar la solicitud.</p>
          {abierto ? (
            <form onSubmit={solicitar} className="space-y-3">
              <label className="block"><span className="label">Su nombre</span><input className="input" value={solicitante} onChange={(e) => setSolicitante(e.target.value)} required minLength={3} /></label>
              <label className="block"><span className="label">Motivo de la eliminación</span><textarea className="input" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={5} placeholder="RIT duplicada, turno equivocado, datos de otra cuadrilla…" /></label>
              {error && <p className="text-sm font-semibold text-naranjo-oscuro" role="alert">{error}</p>}
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar solicitud"}</button>
                <button type="button" className="btn-ghost" onClick={() => setAbierto(false)}>Cancelar</button>
              </div>
            </form>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => setAbierto(true)}>Solicitar eliminación</button>
          )}
        </>
      )}
    </div>
  );
}
