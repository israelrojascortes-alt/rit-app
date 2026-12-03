import { Shell } from "@/components/Shell";
import RitForm from "@/components/RitForm";
import { obtenerCatalogo } from "@/lib/catalogo";
import { CATALOGO_VACIO } from "@/lib/catalogo-tipos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nueva RIT" };

export default async function NuevaRit({ searchParams }: { searchParams: { prueba?: string } }) {
  const prueba = searchParams.prueba === "1";
  // Las listas viajan dentro de la página: así quedan disponibles también sin conexión.
  const catalogo = await obtenerCatalogo().catch(() => CATALOGO_VACIO);
  return (
    <Shell ancho eyebrow={prueba ? "Modo práctica · no se guarda" : "Cartilla · Reunión de planificación"} title={prueba ? "Practicar una RIT" : "Nueva Reunión de Inicio de Turno"}>
      <RitForm key={prueba ? "prueba" : "real"} catalogo={catalogo} />
    </Shell>
  );
}
