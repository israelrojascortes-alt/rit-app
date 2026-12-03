/**
 * Sesión de administrador: una cookie con un sello derivado de PANEL_USER / PANEL_PASS.
 * Funciona en el middleware (Edge) y en el servidor. Cambiar la clave en Vercel cierra todas las sesiones.
 */
export const COOKIE_ADMIN = "rit_admin";
/** Cookie visible para el navegador: solo indica que hay que mostrar las opciones de administrador. */
export const COOKIE_ADMIN_UI = "rit_admin_ui";
export const DURACION_SESION = 12 * 60 * 60; // segundos

export async function selloAdmin(): Promise<string | null> {
  const user = process.env.PANEL_USER, pass = process.env.PANEL_PASS;
  if (!user || !pass) return null;
  const datos = new TextEncoder().encode(`${user}\n${pass}\nrit-admin-v1`);
  const hash = await crypto.subtle.digest("SHA-256", datos);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function esSelloValido(valor: string | undefined): Promise<boolean> {
  const sello = await selloAdmin();
  return !!sello && !!valor && valor === sello;
}

export function credencialesValidas(usuario: string, clave: string): boolean {
  const user = process.env.PANEL_USER, pass = process.env.PANEL_PASS;
  return !!user && !!pass && usuario.trim() === user && clave === pass;
}
