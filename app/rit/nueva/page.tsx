import { Shell } from "@/components/Shell";
import RitForm from "@/components/RitForm";
import { obtenerCatalogo } from "@/lib/catalogo";
import { CATALOGO_VACIO } from "@/lib/catalogo-tipos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nueva RIT" };

export default async function NuevaRit() {
  // Las listas viajan dentro de la página: así quedan disponibles también sin conexión.
  const catalogo = await obtenerCatalogo().catch(() => CATALOGO_VACIO);
  return (
    <Shell ancho eyebrow="Cartilla · Reunión de planificación" title="Nueva Reunión de Inicio de Turno">
      <RitForm catalogo={catalogo} />
    </Shell>
  );
}
