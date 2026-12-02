import { Shell } from "@/components/Shell";
import { IngresarCodigo } from "@/components/IngresarCodigo";

export const metadata = { title: "Proyectar RIT en vivo" };

export default function Vivo() {
  return (
    <Shell eyebrow="Pantalla de la sala" title="Proyectar RIT en vivo">
      <div className="card mx-auto max-w-xl space-y-4">
        <p className="text-[15px] text-grafito-medio">
          Abra esta página en el computador conectado al proyector o la TV e inicie la proyección: aparecerá un <b>código QR</b>. Quien llena la RIT lo escanea con el celular y la cartilla se verá en grande mientras la completa.
        </p>
        <IngresarCodigo />
      </div>
    </Shell>
  );
}
