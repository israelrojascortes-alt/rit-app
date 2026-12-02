/**
 * RIT guardadas sin conexión (en este equipo). Se envían solas cuando vuelve la señal.
 * Solo se usa en el navegador.
 */
const KEY = "rit-pendientes";
export const EVENTO = "rit-pendientes";
export type Pendiente = { id: string; creada: string; datos: unknown; error?: string };

export function leerPendientes(): Pendiente[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function escribir(l: Pendiente[]) {
  localStorage.setItem(KEY, JSON.stringify(l));
  window.dispatchEvent(new Event(EVENTO));
}
export function agregarPendiente(datos: unknown) {
  escribir([...leerPendientes(), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, creada: new Date().toISOString(), datos }]);
}

let enCurso: Promise<number> | null = null;
/** Intenta enviar las RIT pendientes. Devuelve cuántas se enviaron. */
export function enviarPendientes(): Promise<number> {
  if (enCurso) return enCurso;
  enCurso = (async () => {
    let enviadas = 0;
    for (const p of leerPendientes()) {
      if (p.error) continue;
      let res: Response;
      try {
        res = await fetch("/api/rit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p.datos) });
      } catch {
        break; // sigue sin señal: se reintentará después
      }
      const resto = leerPendientes().filter((x) => x.id !== p.id);
      if (res.ok) {
        enviadas++;
        escribir(resto);
      } else if (res.status >= 400 && res.status < 500) {
        const d = await res.json().catch(() => ({}));
        escribir([...resto, { ...p, error: (d.errores ?? ["El servidor rechazó la RIT"]).join(" · ") }]);
      } else break;
    }
    return enviadas;
  })().finally(() => {
    enCurso = null;
  });
  return enCurso;
}
export function quitarPendiente(id: string) {
  escribir(leerPendientes().filter((x) => x.id !== id));
}
