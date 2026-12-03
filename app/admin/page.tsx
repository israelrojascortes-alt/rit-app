import { cookies } from "next/headers";
import { Shell } from "@/components/Shell";
import { AdminPanel, type EstadoAdmin } from "@/components/AdminPanel";
import { COOKIE_ADMIN, esSelloValido } from "@/lib/admin";
import { panelDemoActivo } from "@/lib/ajustes";
import { contarRits, listarEliminadas } from "@/lib/rit-repo";
import { listarSolicitudes } from "@/lib/solicitudes";
import { CORREO_AVISOS, correoConfigurado } from "@/lib/correo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administrador" };

async function estadoAdmin(): Promise<EstadoAdmin> {
  const [panelDemo, conteo, solicitudes, eliminadasLista] = await Promise.all([
    panelDemoActivo(),
    contarRits(),
    listarSolicitudes(),
    listarEliminadas(),
  ]);
  return { panelDemo, ...conteo, solicitudes, eliminadasLista, correoConfigurado: correoConfigurado(), correoAvisos: CORREO_AVISOS };
}

export default async function Admin({ searchParams }: { searchParams: { volver?: string } }) {
  const admin = await esSelloValido(cookies().get(COOKIE_ADMIN)?.value);
  const estado = admin ? await estadoAdmin() : null;
  const volver = searchParams.volver?.startsWith("/") ? searchParams.volver : "";
  return (
    <Shell eyebrow="Solo administrador" title="Acceso de administrador">
      <AdminPanel inicial={estado} volver={volver} />
    </Shell>
  );
}
