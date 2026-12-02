import { Shell } from "@/components/Shell";
import { ConfigCatalogo } from "@/components/ConfigCatalogo";
import { obtenerCatalogo } from "@/lib/catalogo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración" };

export default async function Configuracion() {
  const catalogo = await obtenerCatalogo();
  return (
    <Shell eyebrow="Panel GSSO" title="Configuración de listas">
      <ConfigCatalogo inicial={catalogo} />
    </Shell>
  );
}
