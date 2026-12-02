"use client";

import { useEffect, useState } from "react";
import { EVENTO, enviarPendientes, leerPendientes, quitarPendiente, type Pendiente } from "@/lib/pendientes";

/** Aviso de conexión y envío automático de las RIT guardadas sin señal. */
export function Pendientes() {
  const [enLinea, setEnLinea] = useState(true);
  const [lista, setLista] = useState<Pendiente[]>([]);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const leer = () => setLista(leerPendientes());
    const intentar = async () => {
      setEnLinea(navigator.onLine);
      if (!navigator.onLine || leerPendientes().length === 0) return;
      const n = await enviarPendientes();
      if (n > 0) setAviso(n === 1 ? "Se envió 1 RIT guardada sin conexión." : `Se enviaron ${n} RIT guardadas sin conexión.`);
    };
    leer();
    intentar();
    const fuera = () => setEnLinea(false);
    window.addEventListener("online", intentar);
    window.addEventListener("offline", fuera);
    window.addEventListener(EVENTO, leer);
    window.addEventListener("storage", leer);
    const t = setInterval(intentar, 30000);
    return () => {
      window.removeEventListener("online", intentar);
      window.removeEventListener("offline", fuera);
      window.removeEventListener(EVENTO, leer);
      window.removeEventListener("storage", leer);
      clearInterval(t);
    };
  }, []);

  const conError = lista.filter((p) => p.error);
  const enEspera = lista.length - conError.length;
  if (enLinea && lista.length === 0 && !aviso) return null;

  return (
    <div className="print:hidden" role="status">
      {!enLinea && (
        <div className="bg-grafito px-4 py-2 text-center text-sm font-semibold text-white">
          Sin conexión · puede seguir llenando y enviando la RIT: quedará guardada en este equipo y se enviará al volver la señal.
        </div>
      )}
      {enEspera > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-naranjo-claro px-4 py-2 text-sm font-semibold text-naranjo-oscuro">
          {enEspera === 1 ? "1 RIT guardada sin conexión, pendiente de envío." : `${enEspera} RIT guardadas sin conexión, pendientes de envío.`}
          {enLinea && <button type="button" className="underline" onClick={() => enviarPendientes()}>Enviar ahora</button>}
        </div>
      )}
      {conError.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center justify-center gap-3 bg-naranjo px-4 py-2 text-sm font-semibold text-white">
          Una RIT guardada sin conexión no se pudo enviar: {p.error}
          <button type="button" className="underline" onClick={() => quitarPendiente(p.id)}>Descartar</button>
        </div>
      ))}
      {aviso && enLinea && enEspera === 0 && (
        <div className="flex items-center justify-center gap-3 bg-ok px-4 py-2 text-sm font-semibold text-white">
          {aviso}
          <button type="button" className="underline" onClick={() => setAviso("")}>Cerrar</button>
        </div>
      )}
    </div>
  );
}
