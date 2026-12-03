import { NextResponse } from "next/server";
import { guardarAjuste, panelDemoActivo } from "@/lib/ajustes";
import { generarDemo } from "@/lib/demo";
import { borrarRitsReales, contarRits, eliminarRit, listarEliminadas, restaurarRit } from "@/lib/rit-repo";
import { listarSolicitudes, resolverSolicitud } from "@/lib/solicitudes";
import { CORREO_AVISOS, correoConfigurado } from "@/lib/correo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function estado() {
  const [panelDemo, conteo, solicitudes, eliminadas] = await Promise.all([
    panelDemoActivo(),
    contarRits(),
    listarSolicitudes(),
    listarEliminadas(),
  ]);
  return { panelDemo, ...conteo, solicitudes, eliminadasLista: eliminadas, correoConfigurado: correoConfigurado(), correoAvisos: CORREO_AVISOS };
}

/** Acciones del administrador (el middleware exige sesión). */
export async function GET() {
  return NextResponse.json(await estado());
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { accion?: string; confirmacion?: string; ritId?: number; solicitudId?: number; motivo?: string } | null;
  try {
    switch (b?.accion) {
      case "activar-demo": {
        // Si aún no hay datos de demostración, se generan al activar.
        if ((await contarRits()).demo === 0) await generarDemo();
        await guardarAjuste("panel_demo", "1");
        break;
      }
      case "desactivar-demo":
        await guardarAjuste("panel_demo", "0");
        break;
      case "regenerar-demo":
        await generarDemo();
        break;
      case "borrar-reales":
        if (b.confirmacion !== "BORRAR") return NextResponse.json({ error: "Escriba BORRAR para confirmar." }, { status: 400 });
        await borrarRitsReales();
        break;
      case "eliminar-rit": {
        if (!b.ritId) return NextResponse.json({ error: "Falta el número de la RIT." }, { status: 400 });
        const ok = await eliminarRit(b.ritId, (b.motivo ?? "Eliminada por el administrador").trim() || "Eliminada por el administrador");
        if (!ok) return NextResponse.json({ error: "Esa RIT no existe o ya estaba eliminada." }, { status: 400 });
        break;
      }
      case "restaurar-rit": {
        if (!b.ritId) return NextResponse.json({ error: "Falta el número de la RIT." }, { status: 400 });
        const ok = await restaurarRit(b.ritId);
        if (!ok) return NextResponse.json({ error: "Esa RIT no está eliminada." }, { status: 400 });
        break;
      }
      case "aprobar-solicitud":
      case "rechazar-solicitud": {
        if (!b.solicitudId) return NextResponse.json({ error: "Falta la solicitud." }, { status: 400 });
        const r = await resolverSolicitud(b.solicitudId, b.accion === "aprobar-solicitud");
        if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
        break;
      }
      default:
        return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo completar la acción" }, { status: 500 });
  }
  return NextResponse.json(await estado());
}
