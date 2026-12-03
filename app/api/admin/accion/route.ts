import { NextResponse } from "next/server";
import { guardarAjuste, panelDemoActivo } from "@/lib/ajustes";
import { generarDemo } from "@/lib/demo";
import { borrarRitsReales, contarRits } from "@/lib/rit-repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function estado() {
  return { panelDemo: await panelDemoActivo(), ...(await contarRits()) };
}

/** Acciones del administrador (el middleware exige sesión). */
export async function GET() {
  return NextResponse.json(await estado());
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { accion?: string; confirmacion?: string } | null;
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
      default:
        return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo completar la acción" }, { status: 500 });
  }
  return NextResponse.json(await estado());
}
