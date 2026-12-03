import { NextResponse } from "next/server";
import { crearSolicitud } from "@/lib/solicitudes";
import { obtenerRit } from "@/lib/rit-repo";
import { CORREO_AVISOS, correoConfigurado, enviarAviso } from "@/lib/correo";

export const dynamic = "force-dynamic";

/**
 * Solicitud de eliminación de una RIT. Abierta a cualquier usuario del piloto: no elimina nada,
 * queda esperando la aprobación del administrador y se avisa al correo de la GSSO.
 */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  const b = (await req.json().catch(() => null)) as { solicitante?: string; motivo?: string } | null;
  const solicitante = (b?.solicitante ?? "").trim();
  const motivo = (b?.motivo ?? "").trim();
  if (solicitante.length < 3) return NextResponse.json({ error: "Escriba su nombre." }, { status: 422 });
  if (motivo.length < 5) return NextResponse.json({ error: "Escriba el motivo de la eliminación." }, { status: 422 });

  const r = await crearSolicitud(id, solicitante, motivo);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.yaPendiente ? 409 : 400 });

  const rit = await obtenerRit(id).catch(() => null);
  const base = new URL(req.url).origin;
  const detalle = [
    `Solicitud de eliminación de la RIT N.º ${id}.`,
    "",
    `Solicitante: ${solicitante}`,
    `Motivo: ${motivo}`,
    "",
    rit ? `RIT: ${rit.fecha} · turno ${rit.turno} · ${rit.gerencia} · ${rit.area}` : "",
    rit ? `Supervisor: ${rit.supervisor} · EECC: ${rit.eecc || "CODELCO"} ${rit.nContrato}` : "",
    "",
    `Ver la RIT: ${base}/rit/${id}`,
    `Aprobar o rechazar: ${base}/admin`,
    "",
    "La RIT sigue en el panel hasta que el administrador apruebe la solicitud.",
  ]
    .filter((l) => l !== undefined)
    .join("\n");
  const enviado = await enviarAviso(`RIT N.º ${id}: solicitud de eliminación`, detalle);

  return NextResponse.json({
    ok: true,
    correo: enviado,
    correoConfigurado: correoConfigurado(),
    correoAvisos: CORREO_AVISOS,
    // Para el enlace "avisar por correo" cuando el envío automático no está habilitado.
    asunto: `RIT N.º ${id}: solicitud de eliminación`,
    cuerpo: detalle,
  });
}
