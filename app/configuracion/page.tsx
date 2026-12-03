import Link from "next/link";
import { Shell } from "@/components/Shell";
import { ConfigCatalogo } from "@/components/ConfigCatalogo";
import { obtenerCatalogo } from "@/lib/catalogo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración" };

export default async function Configuracion() {
  const catalogo = await obtenerCatalogo();
  return (
    <Shell eyebrow="Solo administrador" title="Configuración de listas" actions={<Link href="/admin" className="btn bg-white/15 text-white ring-1 ring-white/60 hover:bg-white/25">← Administrador</Link>}>
      <ConfigCatalogo inicial={catalogo} />
    </Shell>
  );
}
