import { cookies } from "next/headers";
import { Shell } from "@/components/Shell";
import { AdminPanel } from "@/components/AdminPanel";
import { COOKIE_ADMIN, esSelloValido } from "@/lib/admin";
import { panelDemoActivo } from "@/lib/ajustes";
import { contarRits } from "@/lib/rit-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administrador" };

export default async function Admin({ searchParams }: { searchParams: { volver?: string } }) {
  const admin = await esSelloValido(cookies().get(COOKIE_ADMIN)?.value);
  const estado = admin ? { panelDemo: await panelDemoActivo(), ...(await contarRits()) } : null;
  const volver = searchParams.volver?.startsWith("/") ? searchParams.volver : "";
  return (
    <Shell eyebrow="Solo administrador" title="Acceso de administrador">
      <AdminPanel inicial={estado} volver={volver} />
    </Shell>
  );
}
