import "server-only";

/** Correo de la GSSO al que llegan los avisos de solicitudes de eliminación. */
export const CORREO_AVISOS = process.env.CORREO_AVISOS?.trim() || "RT_GERSEGURSALUDOCUP@codelco.cl";

/** El envío automático necesita RESEND_API_KEY en Vercel. Sin eso, la solicitud queda solo en el panel. */
export const correoConfigurado = () => !!process.env.RESEND_API_KEY;

/** Envía un aviso al correo de la GSSO. Nunca lanza: si falla, la solicitud ya quedó guardada. */
export async function enviarAviso(asunto: string, cuerpo: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const desde = process.env.CORREO_DESDE?.trim() || "RIT DRT <onboarding@resend.dev>";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: desde, to: [CORREO_AVISOS], subject: asunto, text: cuerpo }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
